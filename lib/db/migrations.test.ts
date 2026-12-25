// @vitest-environment node
import { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrationFiles, migrationStatements } from "@/lib/db/migration-files";

/*
 * A migração 0001 calcula a posição de cada fundo a partir das operações da versão
 * anterior, e a 0002 apaga as tabelas dessas operações. Roda contra um Postgres de verdade (o service do CI), num schema próprio,
 * tudo dentro de uma transação desfeita no fim: nada fica no banco. O `SET LOCAL` vale
 * só para a transação; um `SET` comum ficaria na conexão do pooler do Neon e mandaria
 * as consultas do app para o schema do teste. Sem DATABASE_URL, é pulado.
 */

const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
const schema = `migration_test_${Date.now().toString(36)}`;

const statements = (file: string) => migrationStatements(file, schema);

describe.skipIf(!url)("migrações 0001 e 0002 (posição a partir das operações, depois sem as tabelas antigas)", () => {
  const db = new Client({ connectionString: url });

  beforeAll(async () => {
    await db.connect();
    await db.query("BEGIN");
    await db.query(`CREATE SCHEMA "${schema}"`);
    await db.query(`SET LOCAL search_path TO "${schema}"`);
    for (const sql of statements("0000_init.sql")) await db.query(sql);

    await db.query(`INSERT INTO "user" (id, name, email) VALUES ('u', 'Pessoa', 'p@exemplo.test')`);
    await db.query(`
      INSERT INTO assets (user_id, id, ticker, type, segment) VALUES
        ('u', 'hglg', 'HGLG11', 'tijolo', 'logística'),
        ('u', 'knri', 'KNRI11', 'tijolo', 'lajes'),
        ('u', 'mxrf', 'MXRF11', 'papel', 'CDI'),
        ('u', 'xpml', 'XPML11', 'tijolo', 'shoppings'),
        ('u', 'novo', 'BTLG11', 'tijolo', 'híbrido')`);
    await db.query(`
      INSERT INTO transactions (user_id, id, asset_id, type, date, shares, price_cents) VALUES
        -- 10 a R$ 100 e 10 a R$ 120: 20 a R$ 110; vender 5 mantém o preço médio
        ('u', 't1', 'hglg', 'compra', '2026-01-10', 10, 10000),
        ('u', 't2', 'hglg', 'compra', '2026-02-10', 10, 12000),
        ('u', 't3', 'hglg', 'venda',  '2026-03-10', 5, 13000),
        -- zerou e comprou de novo: só a compra nova conta no preço médio
        ('u', 't4', 'knri', 'compra', '2026-01-10', 4, 15000),
        ('u', 't5', 'knri', 'venda',  '2026-02-10', 4, 16000),
        ('u', 't6', 'knri', 'compra', '2026-03-10', 2, 14000),
        -- preço médio com fração de centavo é arredondado: 3 a R$ 9,80 e 1 a R$ 9,81 = 9,8025
        ('u', 't7', 'mxrf', 'compra', '2026-01-10', 3, 980),
        ('u', 't8', 'mxrf', 'compra', '2026-01-11', 1, 981),
        -- vendeu tudo
        ('u', 't9', 'xpml', 'compra', '2026-01-10', 3, 10000),
        ('u', 't10', 'xpml', 'venda', '2026-02-10', 3, 11000)`);
    await db.query(`
      INSERT INTO payouts (user_id, id, asset_id, date, shares, total_cents) VALUES
        ('u', 'p1', 'hglg', '2026-02-15', 20, 2000),
        ('u', 'p2', 'hglg', '2026-03-15', 15, 1650),
        ('u', 'p3', 'mxrf', '2026-02-15', 4, 33)`);

    for (const sql of statements("0001_asset_snapshot.sql")) await db.query(sql);
  });

  afterAll(async () => {
    await db.query("ROLLBACK");
    await db.end();
  });

  const asset = async (id: string) => {
    const { rows } = await db.query(
      `SELECT segment, risk, shares, average_price_cents, last_dividend_hundredth_cents, rating FROM assets WHERE id = $1`,
      [id],
    );
    return rows[0];
  };

  it("vendas tiram cotas e mantêm o preço médio", async () => {
    expect(await asset("hglg")).toMatchObject({ shares: 15, average_price_cents: 11000 });
  });

  it("depois de zerar, só as compras novas contam", async () => {
    expect(await asset("knri")).toMatchObject({ shares: 2, average_price_cents: 14000 });
  });

  it("arredonda o preço médio para centavos", async () => {
    expect(await asset("mxrf")).toMatchObject({ shares: 4, average_price_cents: 980 });
  });

  it("fundo vendido e fundo sem operações ficam sem cotas", async () => {
    expect(await asset("xpml")).toMatchObject({ shares: 0, average_price_cents: 0 });
    expect(await asset("novo")).toMatchObject({ shares: 0, average_price_cents: 0 });
  });

  it("o último rendimento é o valor por cota do provento mais recente", async () => {
    // R$ 16,50 ÷ 15 = R$ 1,10; R$ 0,33 ÷ 4 = R$ 0,0825
    expect(await asset("hglg")).toMatchObject({ last_dividend_hundredth_cents: 11_000 });
    expect(await asset("mxrf")).toMatchObject({ last_dividend_hundredth_cents: 825 });
    expect(await asset("knri")).toMatchObject({ last_dividend_hundredth_cents: 0 });
  });

  it("renomeia os segmentos de tijolo e tira o indexador do papel", async () => {
    expect(await asset("hglg")).toMatchObject({ segment: "logístico" });
    expect(await asset("knri")).toMatchObject({ segment: "lajes corporativas" });
    expect(await asset("novo")).toMatchObject({ segment: "híbrido" });
    expect(await asset("mxrf")).toMatchObject({ segment: null, risk: null });
  });

  it("todo fundo começa com nota 5", async () => {
    const { rows } = await db.query(`SELECT DISTINCT rating FROM assets`);
    expect(rows).toEqual([{ rating: 5 }]);
  });

  // por último: depende das tabelas antigas, que os testes acima ainda leem
  it("a migração 0002 apaga as tabelas antigas, com dados, e mantém os fundos (FIN-08)", async () => {
    for (const sql of statements("0002_drop_legacy_tables.sql")) await db.query(sql);
    const { rows } = await db.query(
      `SELECT table_name FROM information_schema.tables WHERE table_schema = $1 ORDER BY table_name`,
      [schema],
    );
    expect(rows.map((row) => row.table_name)).toEqual([
      "account",
      "assets",
      "rate_limit",
      "session",
      "user",
      "verification",
    ]);
    expect(await asset("hglg")).toMatchObject({ shares: 15, average_price_cents: 11000 });
  });
});

describe.skipIf(!url)("migração 0005 (um só preço médio, com as 4 casas)", () => {
  const priceSchema = `${schema}_price`;
  const db = new Client({ connectionString: url });

  beforeAll(async () => {
    await db.connect();
    await db.query("BEGIN");
    await db.query(`CREATE SCHEMA "${priceSchema}"`);
    await db.query(`SET LOCAL search_path TO "${priceSchema}"`);
    const files = migrationFiles();
    const target = files.findIndex((file) => file.startsWith("0005_"));
    for (const file of files.slice(0, target)) {
      for (const sql of migrationStatements(file, priceSchema)) await db.query(sql);
    }
    await db.query(`INSERT INTO "user" (id, name, email) VALUES ('u', 'Pessoa', 'p@exemplo.test')`);
    await db.query(`
      INSERT INTO assets (user_id, id, ticker, type, average_price_cents, average_price_hundredth_cents) VALUES
        ('u', 'old', 'HGLG11', 'tijolo', 10150, NULL),
        ('u', 'empty', 'KNRI11', 'tijolo', 0, NULL),
        ('u', 'precise', 'MXRF11', 'papel', 934, 93367),
        -- meio centavo: 9,3350 vira 934 centavos, no banco e no app
        ('u', 'half', 'KNCR11', 'papel', 934, 93350),
        -- a versão que só conhecia os centavos gravou por último
        ('u', 'stale', 'VISC11', 'tijolo', 950, 93367),
        ('u', 'highest', 'BRCR11', 'tijolo', 100000000, NULL)`);
    for (const sql of migrationStatements(files[target], priceSchema)) await db.query(sql);
  });

  afterAll(async () => {
    await db.query("ROLLBACK");
    await db.end();
  });

  it("preenche o que só existia em centavos e mantém o preço que o app mostrava", async () => {
    const { rows } = await db.query(`SELECT id, average_price_hundredth_cents AS price FROM assets`);
    // o pg devolve bigint como texto
    expect(Object.fromEntries(rows.map((row) => [row.id, Number(row.price)]))).toEqual({
      old: 1_015_000,
      empty: 0,
      precise: 93_367,
      half: 93_350,
      stale: 95_000,
      highest: 10_000_000_000,
    });
  });

  it("não aceita mais um fundo sem o preço médio", async () => {
    await db.query("SAVEPOINT missing_price");
    await expect(
      db.query(`INSERT INTO assets (user_id, id, ticker, type) VALUES ('u', 'none', 'XPML11', 'tijolo')`),
    ).rejects.toMatchObject({ code: "23502" });
    await db.query("ROLLBACK TO SAVEPOINT missing_price");
  });

  // por último: a inserção acima ainda roda no formato da 0005
  it("a migração 0006 apaga a coluna arredondada e mantém o preço médio", async () => {
    const drop = migrationFiles().find((file) => file.startsWith("0006_"))!;
    for (const sql of migrationStatements(drop, priceSchema)) await db.query(sql);
    const { rows } = await db.query(`SELECT * FROM assets WHERE id = 'old'`);
    expect(rows[0]).not.toHaveProperty("average_price_cents");
    expect(Number(rows[0].average_price_hundredth_cents)).toBe(1_015_000);
  });
});
