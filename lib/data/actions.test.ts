// @vitest-environment node
import { readFileSync } from "node:fs";
import path from "node:path";
import { drizzle } from "drizzle-orm/node-postgres";
import { Client } from "pg";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import * as schema from "@/lib/db/schema";
import { LIMITS } from "@/lib/validation";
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
  userId: "u",
  /** a transação das ações vira um savepoint dentro da transação do teste */
  savepoint: null as unknown as <T>(run: () => Promise<T>) => Promise<T>,
}));

vi.mock("@/lib/session", () => ({
  getCurrentUser: async () => ({ id: shared.userId, name: "Pessoa", email: `${shared.userId}@exemplo.test` }),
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

const statements = (file: string) =>
  readFileSync(path.join(process.cwd(), "drizzle", file), "utf8")
    .replaceAll('"public".', `"${testSchema}".`)
    .split("--> statement-breakpoint")
    .map((s) => s.trim())
    .filter(Boolean);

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
    for (const file of ["0000_init.sql", "0001_asset_snapshot.sql"])
      for (const sql of statements(file)) await client.query(sql);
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
    expect(await actions.updateAsset("u", { ...hglg, rating: 9 })).toEqual({ ok: true });
    expect(await tickers()).toEqual([{ id: "hglg-1", ticker: "HGLG11", rating: 9 }]);
  });

  it("editar um fundo excluído em outro aparelho avisa em vez de dar certo (FIN-03)", async () => {
    const actions = await import("@/lib/data/actions");
    await actions.removeAsset("u", "hglg-1");
    expect(await actions.updateAsset("u", { ...hglg, rating: 3 })).toEqual({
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

  /* ---------- Entre contas (FIN-09) ---------- */

  it("outra conta não edita, não apaga e não toma o fundo de quem é dono", async () => {
    const actions = await import("@/lib/data/actions");
    const before = await tickers("u");
    shared.userId = "v";
    expect(await actions.updateAsset("v", { ...hglg, id: "hglg-2", rating: 1 })).toEqual({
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

  it("a ação recusa quando a tela é de outra conta, sem gravar nada", async () => {
    const actions = await import("@/lib/data/actions");
    const before = await tickers("u");
    shared.userId = "v";
    const other = { ...hglg, id: "hglg-x", ticker: "XPML11" };
    await expect(actions.addAsset("u", other)).rejects.toThrow("Outra conta entrou neste navegador.");
    await expect(actions.updateAsset("u", { ...hglg, id: "hglg-2", rating: 1 })).rejects.toThrow();
    await expect(actions.removeAsset("u", "hglg-2")).rejects.toThrow();
    await expect(actions.restoreAsset("u", other)).rejects.toThrow();
    expect(await tickers("u")).toEqual(before);
    expect(await tickers("v")).toEqual([]);
  });

  /* ---------- Limite de fundos (FIN-05) ---------- */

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
});
