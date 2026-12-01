// @vitest-environment node
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/*
 * Primeira etapa da remoção das tabelas da versão anterior (`transactions`,
 * `payouts` e `user_settings`, FIN-08): o app não lê nem grava mais nelas. Elas
 * só aparecem no schema, nas migrações e no teste da migração 0001, que converte
 * os dados delas. Este teste impede que voltem a ser usadas antes da segunda
 * etapa, o PR com a migração que as apaga.
 */

const ROOT = process.cwd();
const FOLDERS = ["app", "components", "hooks", "lib", "types", "e2e"];
const FILES = ["proxy.ts"];
/** os únicos lugares onde as tabelas antigas ainda podem aparecer */
const ALLOWED = new Set(["lib/db/schema.ts", "lib/db/migrations.test.ts", "lib/db/legacy-tables.test.ts"]);
const LEGACY = /\b(transactions|payouts|userSettings|user_settings)\b/;

function sourceFiles(dir: string): string[] {
  return readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((entry) => {
    const rel = `${dir}/${entry.name}`;
    if (entry.isDirectory()) return sourceFiles(rel);
    return /\.(ts|tsx)$/.test(entry.name) ? [rel] : [];
  });
}

describe("tabelas da versão anterior", () => {
  it("nenhum código do app usa transactions, payouts ou user_settings", () => {
    const files = [...FOLDERS.flatMap(sourceFiles), ...FILES].filter((file) => !ALLOWED.has(file));
    expect(files.length).toBeGreaterThan(20);
    const users = files.filter((file) => LEGACY.test(readFileSync(path.join(ROOT, file), "utf8")));
    expect(users).toEqual([]);
  });

  it("o schema ainda as marca como fora de uso", () => {
    const schema = readFileSync(path.join(ROOT, "lib/db/schema.ts"), "utf8");
    for (const name of ["transactions", "payouts", "userSettings"])
      expect(schema).toMatch(new RegExp(`@deprecated[^\\n]*\\n(export const ${name} )`));
  });
});
