"use server";

import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { assets } from "@/lib/db/schema";
import { getCurrentUser } from "@/lib/session";
import { normalizeAsset, validId } from "@/lib/validation";
import { assetToRow } from "./rows";
import { SAVED, type SaveResult } from "./save-result";

/*
 * Cada ação confere a sessão de novo e valida o que chegou: elas são endpoints
 * públicos, e o navegador pode mandar qualquer coisa. Toda escrita é limitada
 * às linhas da própria pessoa (user_id).
 *
 * O primeiro argumento é a conta para a qual a tela foi carregada. Ele não dá
 * acesso a nada: só faz a ação recusar quando outra conta entrou em outra aba,
 * em vez de gravar os dados de uma pessoa na conta da outra.
 */

async function requireUserId(owner: unknown) {
  const user = await getCurrentUser();
  if (!user) throw new Error("Sessão expirada. Entre de novo.");
  if (user.id !== owner) throw new Error("Outra conta entrou neste navegador.");
  return user.id;
}

function valid<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) throw new Error("Dados inválidos.");
  return value;
}

/* ---------- Fundos ---------- */

export async function addAsset(owner: unknown, asset: unknown) {
  const userId = await requireUserId(owner);
  await db.insert(assets).values(assetToRow(userId, valid(normalizeAsset(asset))));
}

/** Grava o fundo editado; avisa quando ele não existe mais (excluído em outro aparelho ou aba). */
export async function updateAsset(owner: unknown, asset: unknown): Promise<SaveResult> {
  const userId = await requireUserId(owner);
  const row = assetToRow(userId, valid(normalizeAsset(asset)));
  const updated = await db
    .update(assets)
    .set({
      ticker: row.ticker,
      type: row.type,
      segment: row.segment,
      risk: row.risk,
      shares: row.shares,
      averagePriceCents: row.averagePriceCents,
      lastDividendHundredthCents: row.lastDividendHundredthCents,
      rating: row.rating,
    })
    .where(and(eq(assets.userId, userId), eq(assets.id, row.id)))
    .returning({ id: assets.id });
  return updated.length > 0 ? SAVED : { ok: false, conflict: "not-found" };
}

/** Apaga o fundo (e, em cascata, o que sobrou da versão anterior: operações e proventos). */
export async function removeAsset(owner: unknown, id: unknown) {
  const userId = await requireUserId(owner);
  await db.delete(assets).where(and(eq(assets.userId, userId), eq(assets.id, valid(validId(id)))));
}

/**
 * "Desfazer" a exclusão: devolve o fundo como estava. Se o mesmo fundo já voltou
 * (clique repetido), está tudo certo; se o ticker foi cadastrado de novo como outro
 * fundo, avisa em vez de sumir em silêncio.
 */
export async function restoreAsset(owner: unknown, asset: unknown): Promise<SaveResult> {
  const userId = await requireUserId(owner);
  const row = assetToRow(userId, valid(normalizeAsset(asset)));
  const inserted = await db.insert(assets).values(row).onConflictDoNothing().returning({ id: assets.id });
  if (inserted.length > 0) return SAVED;
  const [same] = await db
    .select({ id: assets.id })
    .from(assets)
    .where(and(eq(assets.userId, userId), eq(assets.id, row.id)));
  return same ? SAVED : { ok: false, conflict: "ticker-taken" };
}
