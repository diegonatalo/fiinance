// @vitest-environment node
import { drizzle } from "drizzle-orm/node-postgres";
import { Client, Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { allMigrationStatements } from "@/lib/db/migration-files";
import * as schema from "@/lib/db/schema";
import { LIMITS } from "@/lib/validation";
import { writeLimitKey } from "@/lib/write-rate";
import type { Asset } from "@/types/fii";

/*
 * O teto de fundos com transações de verdade, em conexões diferentes ao mesmo
 * tempo (FIN-16). Em `actions.test.ts` a transação vira um savepoint na mesma
 * conexão, o que testa a contagem mas não a trava `FOR NO KEY UPDATE`: sem ela,
 * cadastros simultâneos contam o mesmo total e passam juntos do limite. O mesmo
 * vale para a trava da linha do fundo em edições simultâneas.
 *
 * Aqui as transações são confirmadas de verdade, então tudo vai para um schema
 * próprio, apagado no afterAll. O `search_path` é definido em cada conexão do
 * pool do teste, que é fechado no fim. Sem DATABASE_URL, é pulado.
 */

const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
const testSchema = `actions_lock_test_${Date.now().toString(36)}`;
/** cadastros ao mesmo tempo, cada um na sua conexão */
const RACERS = 6;

const shared = vi.hoisted(() => ({ db: null as unknown as object }));

// account-rate-limit.ts é server-only
vi.mock("server-only", () => ({}));
vi.mock("@/lib/session", () => ({
  getCurrentUser: async () => ({ id: "v", name: "Pessoa", email: "v@exemplo.test" }),
}));
vi.mock("@/lib/db", () => ({
  db: new Proxy({}, { get: (_, key) => Reflect.get(shared.db, key) }),
}));

const asset = (n: number): Asset => ({
  id: `race-${n}`,
  ticker: `RACE${String(n).padStart(2, "0")}`,
  type: "tijolo",
  segment: "logístico",
  risk: null,
  shares: 1,
  averagePrice: 10,
  lastDividend: 0.1,
  rating: 5,
});

describe.skipIf(!url)("gravações ao mesmo tempo", () => {
  const setup = new Client({ connectionString: url });
  const pool = new Pool({ connectionString: url, max: RACERS });
  pool.on("connect", (client) => {
    // a primeira consulta de cada conexão nova; as do teste entram na fila depois dela
    void client.query(`SET search_path TO "${testSchema}"`);
  });

  beforeAll(async () => {
    await setup.connect();
    await setup.query(`CREATE SCHEMA "${testSchema}"`);
    await setup.query(`SET search_path TO "${testSchema}"`);
    for (const sql of allMigrationStatements(testSchema)) await setup.query(sql);
    await setup.query(`INSERT INTO "user" (id, name, email) VALUES ('v', 'Pessoa', 'v@exemplo.test')`);
    // a um fundo do limite
    await setup.query(
      `INSERT INTO assets (user_id, id, ticker, type, risk, shares, average_price_hundredth_cents, last_dividend_hundredth_cents, rating)
       SELECT 'v', 'f' || n, 'FILL' || lpad((n % 100)::text, 2, '0') || CASE WHEN n >= 100 THEN 'B' ELSE '' END,
              'papel', 'High Grade', 0, 0, 0, 5
       FROM generate_series(1, $1) AS n`,
      [LIMITS.assetsPerUser - 1],
    );
    shared.db = drizzle(pool, { schema });
    // abre todas as conexões antes, para os cadastros começarem juntos
    const clients = await Promise.all(Array.from({ length: RACERS }, () => pool.connect()));
    for (const client of clients) client.release();
  });

  afterAll(async () => {
    await pool.end();
    await setup.query(`DROP SCHEMA IF EXISTS "${testSchema}" CASCADE`);
    await setup.end();
  });

  it("só um dos cadastros simultâneos passa, e a carteira para no limite", async () => {
    const actions = await import("@/lib/data/actions");
    const results = await Promise.all(Array.from({ length: RACERS }, (_, n) => actions.addAsset("v", asset(n))));
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    expect(results.filter((r) => !r.ok && r.conflict === "limit")).toHaveLength(RACERS - 1);
    const { rows } = await setup.query(`SELECT count(*)::int AS total FROM assets WHERE user_id = 'v'`);
    expect(rows[0].total).toBe(LIMITS.assetsPerUser);
    // o contador de gravações (upsert atômico) somou todos, sem perder nenhum
    const counter = await setup.query(`SELECT count FROM rate_limit WHERE key = $1`, [writeLimitKey("v")]);
    expect(counter.rows).toEqual([{ count: RACERS }]);
  });

  it("de edições simultâneas do mesmo fundo, só uma grava; as outras recebem o que ficou salvo", async () => {
    const actions = await import("@/lib/data/actions");
    const { rows } = await setup.query(`SELECT id FROM assets WHERE user_id = 'v' AND id LIKE 'race-%'`);
    const seen = asset(Number(rows[0].id.replace("race-", "")));
    const results = await Promise.all(
      Array.from({ length: RACERS }, (_, n) => actions.updateAsset("v", { ...seen, shares: 100 + n }, seen)),
    );
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    const winner = results.findIndex((r) => r.ok);
    const saved = { ...seen, shares: 100 + winner };
    expect(results.filter((r) => !r.ok)).toEqual(
      Array.from({ length: RACERS - 1 }, () => ({ ok: false, conflict: "changed", current: saved })),
    );
    const after = await setup.query(`SELECT shares FROM assets WHERE user_id = 'v' AND id = $1`, [seen.id]);
    expect(after.rows).toEqual([{ shares: saved.shares }]);
  });
});
