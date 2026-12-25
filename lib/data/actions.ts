"use server";

import { and, count, eq } from "drizzle-orm";
import { accountExport, type AccountExport } from "@/lib/account-data";
import { consumeRateLimit } from "@/lib/account-rate-limit";
import { db } from "@/lib/db";
import { assets, user } from "@/lib/db/schema";
import { getCurrentUser } from "@/lib/session";
import { loadPortfolio } from "./queries";
import { normalizeAsset, normalizeSeenAsset, validId } from "@/lib/schema";
import { LIMITS } from "@/lib/validation";
import { WRITE_RATE, writeLimitKey } from "@/lib/write-rate";
import type { Asset } from "@/types/fii";
import { assetFromRow, assetToRow, sameAsset } from "./rows";
import { SAVED, type SaveResult } from "./save-result";

/*
 * Cada ação confere a sessão de novo e valida o que chegou: elas são endpoints
 * públicos, e o navegador pode mandar qualquer coisa. Toda escrita é limitada
 * às linhas da própria pessoa (user_id).
 *
 * Cada gravação conta no limite da conta (`WRITE_RATE`, `lib/account-rate-limit.ts`),
 * antes de validar ou travar qualquer coisa: passando dele, a ação devolve "busy".
 *
 * O primeiro argumento é a conta para a qual a tela foi carregada. Ele não dá
 * acesso a nada: só faz a ação recusar quando outra conta entrou em outra aba,
 * em vez de gravar os dados de uma pessoa na conta da outra. As gravações devolvem
 * "signed-out", e a tela guarda a mudança até a pessoa entrar de novo.
 *
 * A tela reenvia a mesma gravação quando a resposta se perdeu: repetir qualquer uma delas
 * não grava duas vezes nem passa por cima do que mudou depois.
 */

/** A pessoa logada, se for a conta da tela; null se a sessão acabou ou outra conta entrou. */
async function currentOwner(owner: unknown) {
  const user = await getCurrentUser();
  return user && user.id === owner ? user : null;
}

const SIGNED_OUT: SaveResult = { ok: false, conflict: "signed-out" };
const BUSY: SaveResult = { ok: false, conflict: "busy" };

/** Conta uma gravação da conta e diz se ela ainda cabe em `WRITE_RATE`. */
const countWrite = (userId: string) => consumeRateLimit(writeLimitKey(userId), WRITE_RATE);

function valid<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) throw new Error("Dados inválidos.");
  return value;
}

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

const LIMIT_REACHED: SaveResult = { ok: false, conflict: "limit" };
const TICKER_TAKEN: SaveResult = { ok: false, conflict: "ticker-taken" };

/**
 * Quantos fundos a pessoa tem, com a linha dela em `user` travada até o fim da
 * transação: dois cadastros ao mesmo tempo (abas, script) contam um depois do
 * outro e não passam juntos do limite. `NO KEY UPDATE` não bloqueia o que só
 * referencia a linha (sessões, contas).
 */
async function lockAndCountAssets(tx: Tx, userId: string) {
  await tx.select({ id: user.id }).from(user).where(eq(user.id, userId)).for("no key update");
  const [{ total }] = await tx.select({ total: count() }).from(assets).where(eq(assets.userId, userId));
  return total;
}

/**
 * Põe o fundo na carteira. Se ele já está lá (o mesmo id: a resposta do primeiro envio se
 * perdeu, ou um clique repetido), não grava de novo; se já mudou depois disso, devolve o que
 * está salvo. Recusa quando o ticker é de outro fundo ou a carteira está cheia.
 */
const insertAsset = (userId: string, asset: Asset) =>
  db.transaction(async (tx): Promise<SaveResult> => {
    const row = assetToRow(userId, asset);
    const room = (await lockAndCountAssets(tx, userId)) < LIMITS.assetsPerUser;
    if (room) {
      const inserted = await tx.insert(assets).values(row).onConflictDoNothing().returning({ id: assets.id });
      if (inserted.length > 0) return SAVED;
    }
    const [same] = await tx
      .select()
      .from(assets)
      .where(and(eq(assets.userId, userId), eq(assets.id, row.id)));
    if (!same) return room ? TICKER_TAKEN : LIMIT_REACHED;
    const current = assetFromRow(same);
    return sameAsset(current, asset) ? SAVED : { ok: false, conflict: "changed", current };
  });

/* ---------- Fundos ---------- */

/** Cadastra o fundo; recusa quando o ticker já existe ou a carteira já tem `LIMITS.assetsPerUser` fundos. */
export async function addAsset(owner: unknown, asset: unknown): Promise<SaveResult> {
  const userId = (await currentOwner(owner))?.id;
  if (!userId) return SIGNED_OUT;
  if (!(await countWrite(userId))) return BUSY;
  return insertAsset(userId, valid(normalizeAsset(asset)));
}

/**
 * Grava o fundo editado, só se ele ainda é o que a tela leu (`seen`). Se mudou em outro
 * aparelho ou aba, não grava e devolve o que está salvo; se foi excluído ou o ticker novo já é
 * de outro fundo, avisa. Compara o
 * conteúdo, e não uma versão, porque uma versão não contaria o que a versão anterior do app
 * grava durante o deploy. A linha fica travada, para duas edições ao mesmo tempo não passarem juntas.
 */
export async function updateAsset(owner: unknown, asset: unknown, seen: unknown): Promise<SaveResult> {
  const userId = (await currentOwner(owner))?.id;
  if (!userId) return SIGNED_OUT;
  if (!(await countWrite(userId))) return BUSY;
  const edited = valid(normalizeAsset(asset));
  const before = valid(normalizeSeenAsset(seen));
  const row = assetToRow(userId, edited);
  const target = and(eq(assets.userId, userId), eq(assets.id, row.id));
  const newTicker = edited.ticker !== before.ticker;
  return db.transaction(async (tx): Promise<SaveResult> => {
    // quem cadastra trava a mesma linha: ninguém pega o ticker novo entre a conferência e a gravação
    if (newTicker) await lockAndCountAssets(tx, userId);
    const [stored] = await tx.select().from(assets).where(target).for("update");
    if (!stored) return { ok: false, conflict: "not-found" };
    const current = assetFromRow(stored);
    // a mesma edição enviada de novo (a resposta da primeira se perdeu) já está salva
    if (sameAsset(current, edited)) return SAVED;
    if (!sameAsset(current, before)) return { ok: false, conflict: "changed", current };
    if (newTicker) {
      const taken = await tx
        .select({ id: assets.id })
        .from(assets)
        .where(and(eq(assets.userId, userId), eq(assets.ticker, row.ticker)));
      if (taken.length > 0) return TICKER_TAKEN;
    }
    await tx
      .update(assets)
      .set({
        ticker: row.ticker,
        type: row.type,
        segment: row.segment,
        risk: row.risk,
        shares: row.shares,
        averagePriceCents: row.averagePriceCents,
        averagePriceHundredthCents: row.averagePriceHundredthCents,
        lastDividendHundredthCents: row.lastDividendHundredthCents,
        rating: row.rating,
      })
      .where(target);
    return SAVED;
  });
}

/** Apaga o fundo e o devolve como estava no banco, que pode não ser o que a tela mostrava. */
export async function removeAsset(owner: unknown, id: unknown): Promise<SaveResult> {
  const userId = (await currentOwner(owner))?.id;
  if (!userId) return SIGNED_OUT;
  if (!(await countWrite(userId))) return BUSY;
  const [row] = await db
    .delete(assets)
    .where(and(eq(assets.userId, userId), eq(assets.id, valid(validId(id)))))
    .returning();
  return row ? { ok: true, removed: assetFromRow(row) } : SAVED;
}

/**
 * "Desfazer" a exclusão: devolve o fundo como estava, inclusive um antigo que o cadastro de
 * hoje recusaria (papel sem perfil de risco), por isso valida como o que a tela leu.
 */
export async function restoreAsset(owner: unknown, asset: unknown): Promise<SaveResult> {
  const userId = (await currentOwner(owner))?.id;
  if (!userId) return SIGNED_OUT;
  if (!(await countWrite(userId))) return BUSY;
  return insertAsset(userId, valid(normalizeSeenAsset(asset)));
}

/* ---------- Seus dados ---------- */

/**
 * "Baixar meus dados" (LGPD, art. 18, V): a conta e a carteira como estão no banco, e não
 * como estão na tela, para o arquivo não perder uma gravação que falhou.
 */
export async function exportMyData(owner: unknown): Promise<AccountExport> {
  const user = await currentOwner(owner);
  if (!user) throw new Error("A conta da tela não está mais aberta neste navegador.");
  const { assets } = await loadPortfolio(user.id);
  return accountExport(user, assets, new Date());
}
