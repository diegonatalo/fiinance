import { readFileSync } from "node:fs";
import path from "node:path";

/*
 * As migrações do `drizzle/` para os testes que montam o banco num schema próprio.
 * A ordem vem do journal do drizzle-kit, a mesma do `drizzle-kit migrate`: uma
 * migração nova entra nos testes sem ninguém atualizar uma lista à mão.
 */

const DIR = path.join(process.cwd(), "drizzle");

type Journal = { entries: { idx: number; tag: string }[] };

/** Arquivos `.sql` na ordem em que o `drizzle-kit migrate` os aplica. */
export function migrationFiles(): string[] {
  const journal = JSON.parse(readFileSync(path.join(DIR, "meta", "_journal.json"), "utf8")) as Journal;
  return [...journal.entries].sort((a, b) => a.idx - b.idx).map((entry) => `${entry.tag}.sql`);
}

/** Os comandos de uma migração, apontados para `schema` em vez de `public`. */
export function migrationStatements(file: string, schema: string): string[] {
  return readFileSync(path.join(DIR, file), "utf8")
    .replaceAll('"public".', `"${schema}".`)
    .split("--> statement-breakpoint")
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Todas as migrações, em ordem, apontadas para `schema`. */
export function allMigrationStatements(schema: string): string[] {
  return migrationFiles().flatMap((file) => migrationStatements(file, schema));
}
