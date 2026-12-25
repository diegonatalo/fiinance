// @vitest-environment node
import { drizzle } from "drizzle-orm/node-postgres";
import { Client } from "pg";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { allMigrationStatements } from "@/lib/db/migration-files";
import * as schema from "@/lib/db/schema";
import { LIMITS } from "@/lib/validation";
import { WRITE_RATE, writeLimitKey } from "@/lib/write-rate";
import type { Asset } from "@/types/fii";

/*
 * As ações de escrita dos fundos contra um Postgres de verdade (o service do CI),
 * num schema próprio e dentro de uma transação desfeita no fim, como em
 * `lib/db/migrations.test.ts`: nada fica no banco. A sessão é simulada (a conta
 * logada é `shared.userId`). Sem DATABASE_URL, é pulado.
 */

const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
const testSchema = `actions_test_${Date.now().toString(36)}`;

const shared = vi.hoisted(() => ({
  db: null as unknown as { transaction: unknown },
  /** a conta "logada" nas ações */
  userId: "u" as string | null,
  /** a transação das ações vira um savepoint dentro da transação do teste */
  savepoint: null as unknown as <T>(run: () => Promise<T>) => Promise<T>,
}));

// account-rate-limit.ts é server-only
vi.mock("server-only", () => ({}));
vi.mock("@/lib/session", () => ({
  getCurrentUser: async () => shared.userId && ({ id: shared.userId, name: "Pessoa", email: `${shared.userId}@exemplo.test` }),
}));
// `db` aponta para a conexão do teste, aberta só no beforeAll. Um `db.transaction`
// de verdade mandaria COMMIT e gravaria o schema do teste no banco.
vi.mock("@/lib/db", () => ({
  db: new Proxy(
    {},
    {
      get: (_, key) =>
        key === "transaction"
          ? (run: (tx: unknown) => Promise<unknown>) => shared.savepoint(() => run(shared.db))
          : Reflect.get(shared.db, key),
    },
  ),
}));

const hglg: Asset = {
  id: "hglg-1",
  ticker: "HGLG11",
  type: "tijolo",
  segment: "logístico",
  risk: null,
  shares: 10,
  averagePrice: 160,
  lastDividend: 1.1,
  rating: 7,
};

describe.skipIf(!url)("ações dos fundos", () => {
  const client = new Client({ connectionString: url });

  beforeAll(async () => {
    await client.connect();
    await client.query("BEGIN");
    await client.query(`CREATE SCHEMA "${testSchema}"`);
    await client.query(`SET LOCAL search_path TO "${testSchema}"`);
    // todas as migrações do journal: o teste acompanha o schema real
    for (const sql of allMigrationStatements(testSchema)) await client.query(sql);
    await client.query(
      `INSERT INTO "user" (id, name, email) VALUES ('u', 'Pessoa', 'u@exemplo.test'), ('v', 'Outra', 'v@exemplo.test')`,
    );
    shared.db = drizzle(client, { schema });
    shared.savepoint = async (run) => {
      await client.query("SAVEPOINT action");
      try {
        const result = await run();
        await client.query("RELEASE SAVEPOINT action");
        return result;
      } catch (error) {
        await client.query("ROLLBACK TO SAVEPOINT action");
        throw error;
      }
    };
  });

  afterEach(() => {
    shared.userId = "u";
  });

  afterAll(async () => {
    await client.query("ROLLBACK");
    await client.end();
  });

  const tickers = async (userId = "u") =>
    (await client.query(`SELECT id, ticker, rating FROM assets WHERE user_id = $1 ORDER BY id`, [userId])).rows as {
      id: string;
      ticker: string;
      rating: number;
    }[];

  it("editar um fundo que existe grava e confirma", async () => {
    const actions = await import("@/lib/data/actions");
    expect(await actions.addAsset("u", hglg)).toEqual({ ok: true });
    expect(await actions.updateAsset("u", { ...hglg, rating: 9 }, hglg)).toEqual({ ok: true });
    expect(await tickers()).toEqual([{ id: "hglg-1", ticker: "HGLG11", rating: 9 }]);
  });

  it("editar um fundo excluído em outro aparelho avisa em vez de dar certo (FIN-03)", async () => {
    const actions = await import("@/lib/data/actions");
    await actions.removeAsset("u", "hglg-1");
    expect(await actions.updateAsset("u", { ...hglg, rating: 3 }, { ...hglg, rating: 9 })).toEqual({
      ok: false,
      conflict: "not-found",
    });
    expect(await tickers()).toEqual([]);
  });

  it("desfazer devolve o fundo, e repetir o desfazer não é erro", async () => {
    const actions = await import("@/lib/data/actions");
    expect(await actions.restoreAsset("u", hglg)).toEqual({ ok: true });
    expect(await actions.restoreAsset("u", hglg)).toEqual({ ok: true });
    expect(await tickers()).toEqual([{ id: "hglg-1", ticker: "HGLG11", rating: 7 }]);
  });

  it("desfazer com o ticker já recadastrado avisa (FIN-04)", async () => {
    const actions = await import("@/lib/data/actions");
    await actions.removeAsset("u", "hglg-1");
    await actions.addAsset("u", { ...hglg, id: "hglg-2" });
    expect(await actions.restoreAsset("u", hglg)).toEqual({ ok: false, conflict: "ticker-taken" });
    expect(await tickers()).toEqual([{ id: "hglg-2", ticker: "HGLG11", rating: 7 }]);
  });

  it("cadastrar de novo o mesmo fundo (a resposta se perdeu) não é erro nem duplica (PRJ-007-A001)", async () => {
    const actions = await import("@/lib/data/actions");
    const asset: Asset = { ...hglg, id: "again", ticker: "BTLG11" };
    expect(await actions.addAsset("u", asset)).toEqual({ ok: true });
    expect(await actions.addAsset("u", asset)).toEqual({ ok: true });
    expect((await tickers()).filter((row) => row.ticker === "BTLG11")).toHaveLength(1);
    // outro aparelho mudou o fundo entre os dois envios: fica o que está salvo
    const other: Asset = { ...asset, shares: 60 };
    await actions.updateAsset("u", other, asset);
    expect(await actions.addAsset("u", asset)).toEqual({ ok: false, conflict: "changed", current: other });
    await actions.removeAsset("u", "again");
  });

  it("ticker já salvo por outra aba é recusado no cadastro e na edição, sem exceção (PRJ-007-A004)", async () => {
    const actions = await import("@/lib/data/actions");
    const before = await tickers();
    const taken = { ok: false, conflict: "ticker-taken" };
    // "hglg-2" já é HGLG11
    expect(await actions.addAsset("u", { ...hglg, id: "dup" })).toEqual(taken);
    expect(await tickers()).toEqual(before);
    const knri: Asset = { ...hglg, id: "dup", ticker: "KNRI11" };
    await actions.addAsset("u", knri);
    expect(await actions.updateAsset("u", { ...knri, ticker: "HGLG11" }, knri)).toEqual(taken);
    expect(await actions.updateAsset("u", { ...knri, ticker: "XPML11" }, knri)).toEqual({ ok: true });
    await actions.removeAsset("u", "dup");
    expect(await tickers()).toEqual(before);
  });

  it("excluir devolve o fundo como estava no banco, e desfazer com ele não perde nada (PRJ-007-A003)", async () => {
    const actions = await import("@/lib/data/actions");
    const { loadPortfolio } = await import("@/lib/data/queries");
    const seen: Asset = { ...hglg, id: "undo", ticker: "VISC11" };
    const other: Asset = { ...seen, shares: 60, averagePrice: 158.3333 };
    await actions.addAsset("u", seen);
    await actions.updateAsset("u", other, seen);
    expect(await actions.removeAsset("u", "undo")).toEqual({ ok: true, removed: other });
    // a exclusão repetida não acha mais nada
    expect(await actions.removeAsset("u", "undo")).toEqual({ ok: true });
    expect(await actions.restoreAsset("u", other)).toEqual({ ok: true });
    expect((await loadPortfolio("u")).assets.find((asset) => asset.id === "undo")).toEqual(other);
    await actions.removeAsset("u", "undo");

    // um fundo de papel antigo, sem perfil de risco, também volta
    const legacy: Asset = { ...seen, type: "papel", segment: null, risk: null };
    expect(await actions.restoreAsset("u", legacy)).toEqual({ ok: true });
    expect(await actions.removeAsset("u", "undo")).toEqual({ ok: true, removed: legacy });
  });

  /* ---------- O fundo mudou em outro aparelho ---------- */

  it("a tela velha não grava por cima da posição salva em outro aparelho, e recebe o que está salvo", async () => {
    const actions = await import("@/lib/data/actions");
    const seen: Asset = { ...hglg, id: "two", ticker: "KNRI11" };
    await actions.addAsset("u", seen);
    // o outro aparelho soma 50 cotas; este ainda mostra 10 e muda só a nota
    const other: Asset = { ...seen, shares: 60, averagePrice: 158.3333 };
    expect(await actions.updateAsset("u", other, seen)).toEqual({ ok: true });
    expect(await actions.updateAsset("u", { ...seen, rating: 9 }, seen)).toEqual({
      ok: false,
      conflict: "changed",
      current: other,
    });
    const { loadPortfolio } = await import("@/lib/data/queries");
    const saved = async () => (await loadPortfolio("u")).assets.find((asset) => asset.id === "two");
    expect(await saved()).toEqual(other);

    // vendo o valor salvo, a edição passa; enviada de novo, continua certa
    expect(await actions.updateAsset("u", { ...other, rating: 9 }, other)).toEqual({ ok: true });
    expect(await actions.updateAsset("u", { ...other, rating: 9 }, other)).toEqual({ ok: true });
    expect(await saved()).toEqual({ ...other, rating: 9 });

    // uma tela aberta antes desta versão não diz o que leu: nada é gravado
    await expect(actions.updateAsset("u", { ...seen, rating: 1 }, undefined)).rejects.toThrow("Dados inválidos.");
    expect(await saved()).toEqual({ ...other, rating: 9 });
    await actions.removeAsset("u", "two");
  });

  it("edita um fundo de papel antigo, sem perfil de risco", async () => {
    await client.query(
      `INSERT INTO assets (user_id, id, ticker, type, shares, average_price_cents, last_dividend_hundredth_cents, rating)
       VALUES ('u', 'legacy', 'MXRF11', 'papel', 10, 980, 0, 5)`,
    );
    const actions = await import("@/lib/data/actions");
    const { loadPortfolio } = await import("@/lib/data/queries");
    const seen = (await loadPortfolio("u")).assets.find((asset) => asset.id === "legacy")!;
    expect(seen.risk).toBeNull();
    expect(await actions.updateAsset("u", { ...seen, risk: "High Grade" }, seen)).toEqual({ ok: true });
    await actions.removeAsset("u", "legacy");
  });

  /* ---------- Entre contas (FIN-09) ---------- */

  it("outra conta não edita, não apaga e não toma o fundo de quem é dono", async () => {
    const actions = await import("@/lib/data/actions");
    const before = await tickers("u");
    shared.userId = "v";
    expect(await actions.updateAsset("v", { ...hglg, id: "hglg-2", rating: 1 }, { ...hglg, id: "hglg-2" })).toEqual({
      ok: false,
      conflict: "not-found",
    });
    await actions.removeAsset("v", "hglg-2");
    // o mesmo id na conta "v" é um fundo dela, não o da conta "u"
    expect(await actions.restoreAsset("v", { ...hglg, id: "hglg-2", rating: 2 })).toEqual({ ok: true });
    expect(await tickers("u")).toEqual(before);
    expect(await tickers("v")).toEqual([{ id: "hglg-2", ticker: "HGLG11", rating: 2 }]);
    await actions.removeAsset("v", "hglg-2");
    expect(await tickers("v")).toEqual([]);
  });

  it("a ação recusa quando a tela é de outra conta ou a sessão acabou, sem gravar nada", async () => {
    const actions = await import("@/lib/data/actions");
    const before = await tickers("u");
    shared.userId = "v";
    const other = { ...hglg, id: "hglg-x", ticker: "XPML11" };
    const signedOut = { ok: false, conflict: "signed-out" };
    for (const session of ["v", null]) {
      shared.userId = session;
      expect(await actions.addAsset("u", other)).toEqual(signedOut);
      expect(await actions.updateAsset("u", { ...hglg, id: "hglg-2", rating: 1 }, { ...hglg, id: "hglg-2" })).toEqual(signedOut);
      expect(await actions.removeAsset("u", "hglg-2")).toEqual(signedOut);
      expect(await actions.restoreAsset("u", other)).toEqual(signedOut);
    }
    expect(await tickers("u")).toEqual(before);
    expect(await tickers("v")).toEqual([]);
  });

  /* ---------- Preço médio com 4 casas ---------- */

  const averagePrice = async (id: string) => {
    const { loadPortfolio } = await import("@/lib/data/queries");
    return (await loadPortfolio("u")).assets.find((asset) => asset.id === id)?.averagePrice;
  };

  it("o preço médio volta do banco com as 4 casas, até o maior valor", async () => {
    const actions = await import("@/lib/data/actions");
    await actions.addAsset("u", { ...hglg, id: "precise", ticker: "VISC11", averagePrice: 9.3367 });
    expect(await averagePrice("precise")).toBe(9.3367);
    await actions.addAsset("u", { ...hglg, id: "highest", ticker: "BRCR11", averagePrice: 1_000_000 });
    expect(await averagePrice("highest")).toBe(1_000_000);
    await actions.removeAsset("u", "highest");
  });

  it("durante o deploy, vale o que a versão anterior gravou só em centavos", async () => {
    // o cadastro da versão anterior não conhece a coluna nova
    await client.query(
      `INSERT INTO assets (user_id, id, ticker, type, segment, shares, average_price_cents, last_dividend_hundredth_cents, rating)
       VALUES ('u', 'old', 'BTLG11', 'tijolo', 'logístico', 10, 10150, 0, 5)`,
    );
    expect(await averagePrice("old")).toBe(101.5);
    // nem a edição: o preço preciso do fundo fica velho e deixa de valer
    await client.query(`UPDATE assets SET average_price_cents = 950 WHERE user_id = 'u' AND id = 'precise'`);
    expect(await averagePrice("precise")).toBe(9.5);
    await client.query(`DELETE FROM assets WHERE user_id = 'u' AND id IN ('old', 'precise')`);
  });

  /* ---------- Limite de fundos (FIN-05) ---------- */

  // A trava entre transações ao mesmo tempo fica em `actions-lock.test.ts`: aqui a
  // transação é um savepoint na mesma conexão e só a contagem é testada.
  it("com a carteira cheia, cadastrar e desfazer recusam sem gravar", async () => {
    const actions = await import("@/lib/data/actions");
    // enche a carteira da conta "v" direto no banco
    await client.query(
      `INSERT INTO assets (user_id, id, ticker, type, risk, shares, average_price_cents, last_dividend_hundredth_cents, rating)
       SELECT 'v', 'f' || n, 'FILL' || lpad((n % 100)::text, 2, '0') || CASE WHEN n >= 100 THEN 'B' ELSE '' END,
              'papel', 'High Grade', 0, 0, 0, 5
       FROM generate_series(1, $1) AS n`,
      [LIMITS.assetsPerUser - 1],
    );
    shared.userId = "v";
    expect(await actions.addAsset("v", { ...hglg, id: "last" })).toEqual({ ok: true });
    expect(await actions.addAsset("v", { ...hglg, id: "over", ticker: "XPML11" })).toEqual({
      ok: false,
      conflict: "limit",
    });
    expect(await actions.restoreAsset("v", { ...hglg, id: "over", ticker: "XPML11" })).toEqual({
      ok: false,
      conflict: "limit",
    });
    // desfazer repetido de um fundo que já está lá continua certo, mesmo cheio
    expect(await actions.restoreAsset("v", { ...hglg, id: "last" })).toEqual({ ok: true });
    const { rows } = await client.query(`SELECT count(*)::int AS total FROM assets WHERE user_id = 'v'`);
    expect(rows[0].total).toBe(LIMITS.assetsPerUser);
    // a conta "u" não é afetada pelo limite da outra
    shared.userId = "u";
    expect(await actions.addAsset("u", { ...hglg, id: "u-2", ticker: "XPML11" })).toEqual({ ok: true });
  });

  /* ---------- Limite de gravações por conta (FIN-05) ---------- */

  const counter = async (userId: string) =>
    (await client.query(`SELECT count, last_request FROM rate_limit WHERE key = $1`, [writeLimitKey(userId)]))
      .rows[0] as { count: number; last_request: string } | undefined;

  it("cada gravação conta uma vez na janela, e a janela vencida recomeça do 1", async () => {
    const { consumeRateLimit } = await import("@/lib/account-rate-limit");
    const countWrite = (userId: string, now: number) => consumeRateLimit(writeLimitKey(userId), WRITE_RATE, now);
    expect(await counter("w")).toBeUndefined();
    expect(await countWrite("w", 1_000)).toBe(true);
    expect(await countWrite("w", 2_000)).toBe(true);
    // a janela começa na primeira gravação e não anda com as seguintes
    expect(await counter("w")).toEqual({ count: 2, last_request: "1000" });
    expect(await countWrite("w", 1_000 + WRITE_RATE.windowMs)).toBe(true);
    expect(await counter("w")).toEqual({ count: 1, last_request: String(1_000 + WRITE_RATE.windowMs) });
  });

  it("passando do limite, as ações recusam sem gravar, só para a conta que passou", async () => {
    const actions = await import("@/lib/data/actions");
    const before = await tickers("u");
    // os testes anteriores já criaram o contador da conta "u": ele vai para o teto
    await client.query(`UPDATE rate_limit SET count = $2, last_request = $3 WHERE key = $1`, [
      writeLimitKey("u"),
      WRITE_RATE.max,
      Date.now(),
    ]);
    const busy = { ok: false, conflict: "busy" };
    expect(await actions.addAsset("u", { ...hglg, id: "u-3", ticker: "KNRI11" })).toEqual(busy);
    const xpml = { ...hglg, id: "u-2", ticker: "XPML11" };
    expect(await actions.updateAsset("u", { ...xpml, rating: 1 }, xpml)).toEqual(busy);
    expect(await actions.removeAsset("u", "u-2")).toEqual(busy);
    expect(await actions.restoreAsset("u", { ...hglg, id: "u-3", ticker: "KNRI11" })).toEqual(busy);
    expect(await tickers("u")).toEqual(before);
    // as recusadas também contam
    expect((await counter("u"))?.count).toBe(WRITE_RATE.max + 4);
    // a outra conta continua gravando
    shared.userId = "v";
    expect(await actions.removeAsset("v", "last")).toMatchObject({ ok: true, removed: { id: "last" } });
    // passada a janela, a conta volta a gravar
    await client.query(`UPDATE rate_limit SET last_request = $2 WHERE key = $1`, [
      writeLimitKey("u"),
      Date.now() - WRITE_RATE.windowMs,
    ]);
    shared.userId = "u";
    expect(await actions.updateAsset("u", { ...xpml, rating: 1 }, xpml)).toEqual({ ok: true });
  });

  /* ---------- Seus dados ---------- */

  it("baixar meus dados leva a conta e a carteira dela, nada da outra conta", async () => {
    const actions = await import("@/lib/data/actions");
    shared.userId = "v";
    const file = await actions.exportMyData("v");
    expect(file.app).toBe("fiinance");
    expect(file.account).toEqual({ name: "Pessoa", email: "v@exemplo.test" });
    const mine = (await client.query(`SELECT ticker FROM assets WHERE user_id = 'v' ORDER BY ticker`)).rows;
    expect(file.assets.map((asset) => asset.ticker).sort()).toEqual(mine.map((row) => row.ticker));
    // a tela de outra conta não baixa nada
    await expect(actions.exportMyData("u")).rejects.toThrow();
  });
});
