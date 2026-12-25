// @vitest-environment node
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { migrationFiles } from "@/lib/db/migration-files";

/*
 * As tabelas da versão anterior (`transactions`, `payouts` e `user_settings`, FIN-08)
 * saíram em duas etapas: primeiro o app parou de usá-las (PR #37), depois a migração
 * 0002 as apagou. Elas só aparecem nas migrações e no teste da migração 0001, que
 * converte os dados delas. Este teste impede que o código volte a citá-las.
 *
 * O mesmo vale para a coluna `average_price_cents`, o preço médio arredondado: a migração
 * 0005 levou o que só existia nela para `average_price_hundredth_cents`.
 */

const ROOT = process.cwd();
const FOLDERS = ["app", "components", "hooks", "lib", "types", "e2e"];
const FILES = ["proxy.ts"];
/** os únicos lugares onde as tabelas antigas ainda podem aparecer */
const ALLOWED = new Set(["lib/db/migrations.test.ts", "lib/db/legacy-tables.test.ts"]);
const LEGACY = /\b(transactions|payouts|userSettings|user_settings|averagePriceCents|average_price_cents)\b/;
const TABLES = ["transactions", "payouts", "user_settings"];

function sourceFiles(dir: string): string[] {
  return readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((entry) => {
    const rel = `${dir}/${entry.name}`;
    if (entry.isDirectory()) return sourceFiles(rel);
    return /\.(ts|tsx)$/.test(entry.name) ? [rel] : [];
  });
}

describe("tabelas da versão anterior", () => {
  it("nenhum código do app nem o schema usa as tabelas antigas ou o preço médio arredondado", () => {
    const files = [...FOLDERS.flatMap(sourceFiles), ...FILES].filter((file) => !ALLOWED.has(file));
    expect(files).toContain("lib/db/schema.ts");
    expect(files.length).toBeGreaterThan(20);
    const users = files.filter((file) => LEGACY.test(readFileSync(path.join(ROOT, file), "utf8")));
    expect(users).toEqual([]);
  });

  it("a última migração que as cita é a que as apaga", () => {
    const sql = (file: string) => readFileSync(path.join(ROOT, "drizzle", file), "utf8");
    for (const table of TABLES) {
      const citing = migrationFiles().filter((file) => sql(file).includes(`"${table}"`));
      expect(sql(citing.at(-1)!)).toContain(`DROP TABLE "${table}";`);
    }
  });
});
