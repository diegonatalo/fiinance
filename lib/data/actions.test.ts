// @vitest-environment node
import { readFileSync } from "node:fs";
import path from "node:path";
import { drizzle } from "drizzle-orm/node-postgres";
import { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import * as schema from "@/lib/db/schema";
import type { Asset } from "@/types/fii";

/*
 * As ações de escrita dos fundos contra um Postgres de verdade (o service do CI),
 * num schema próprio e dentro de uma transação desfeita no fim, como em
 * `lib/db/migrations.test.ts`: nada fica no banco. A sessão é simulada. Sem
 * DATABASE_URL, é pulado.
 */

const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
const testSchema = `actions_test_${Date.now().toString(36)}`;

const shared = vi.hoisted(() => ({ db: null as unknown as object }));

vi.mock("@/lib/session", () => ({
  getCurrentUser: async () => ({ id: "u", name: "Pessoa", email: "p@exemplo.test" }),
}));
// `db` aponta para a conexão do teste, aberta só no beforeAll
vi.mock("@/lib/db", () => ({
  db: new Proxy({}, { get: (_, key) => Reflect.get(shared.db, key) }),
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
    await client.query(`INSERT INTO "user" (id, name, email) VALUES ('u', 'Pessoa', 'p@exemplo.test')`);
    shared.db = drizzle(client, { schema });
  });

  afterAll(async () => {
    await client.query("ROLLBACK");
    await client.end();
  });

  const tickers = async () =>
    (await client.query(`SELECT id, ticker, rating FROM assets ORDER BY id`)).rows as {
      id: string;
      ticker: string;
      rating: number;
    }[];

  it("editar um fundo que existe grava e confirma", async () => {
    const actions = await import("@/lib/data/actions");
    await actions.addAsset("u", hglg);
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
});
