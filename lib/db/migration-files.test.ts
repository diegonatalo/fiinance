// @vitest-environment node
import { readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { allMigrationStatements, migrationFiles, migrationStatements } from "@/lib/db/migration-files";

describe("migrações para os testes com banco (FIN-16)", () => {
  it("o journal lista todo .sql do drizzle/, em ordem", () => {
    const files = migrationFiles();
    const onDisk = readdirSync(path.join(process.cwd(), "drizzle")).filter((f) => f.endsWith(".sql"));
    expect([...files].sort()).toEqual(onDisk.sort());
    expect(files).toEqual([...files].sort());
    expect(files[0]).toBe("0000_init.sql");
  });

  it("aponta as tabelas para o schema do teste", () => {
    const statements = migrationStatements("0000_init.sql", "teste_x");
    expect(statements.length).toBeGreaterThan(1);
    expect(statements.join("\n")).not.toContain('"public".');
    expect(statements.some((s) => s.includes('"teste_x".'))).toBe(true);
  });

  it("junta todas as migrações", () => {
    const total = migrationFiles().reduce((n, file) => n + migrationStatements(file, "s").length, 0);
    expect(allMigrationStatements("s")).toHaveLength(total);
  });
});
