// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { rateLimit } from "@/lib/db/schema";
import { WRITE_RATE } from "@/lib/write-rate";
import { countWrite } from "./write-limit";

/*
 * A consulta de verdade (janela, upsert atômico) roda contra o Postgres em
 * `actions.test.ts` e `actions-lock.test.ts`; aqui, só a decisão a partir da contagem.
 */

vi.mock("server-only", () => ({}));
const db = vi.hoisted(() => ({ insert: vi.fn() }));
vi.mock("@/lib/db", () => ({ db }));

/** O banco responde `count` depois de contar esta gravação. */
const counted = (count: number) => {
  const values = vi.fn(() => ({ onConflictDoUpdate: () => ({ returning: async () => [{ count }] }) }));
  db.insert.mockImplementation(() => ({ values }));
  return values;
};

beforeEach(() => db.insert.mockReset());

describe("countWrite", () => {
  it("conta a gravação da conta na tabela de limite do Better Auth, com chave própria", async () => {
    const values = counted(1);
    expect(await countWrite("u1", 1000)).toBe(true);
    expect(db.insert).toHaveBeenCalledWith(rateLimit);
    expect(values).toHaveBeenCalledWith({
      id: "fiinance:writes:u1",
      key: "fiinance:writes:u1",
      count: 1,
      lastRequest: 1000,
    });
  });

  it("aceita até o teto da janela e recusa acima dele", async () => {
    counted(WRITE_RATE.max);
    expect(await countWrite("u1")).toBe(true);
    counted(WRITE_RATE.max + 1);
    expect(await countWrite("u1")).toBe(false);
  });

  it("o teto é folgado para quem usa a tela: pelo menos uma gravação por segundo", () => {
    expect(WRITE_RATE.max / (WRITE_RATE.windowMs / 1000)).toBeGreaterThanOrEqual(1);
  });
});
