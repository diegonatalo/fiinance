import { describe, expect, it } from "vitest";
import { WRITE_RATE, writeLimitKey } from "@/lib/write-rate";

/*
 * A contagem em si fica em `lib/account-rate-limit.ts` (com o teste do modelo) e roda
 * contra o Postgres em `lib/data/actions.test.ts` e `lib/data/actions-lock.test.ts`.
 */

describe("WRITE_RATE", () => {
  it("o teto é folgado para quem usa a tela: pelo menos uma gravação por segundo", () => {
    expect(WRITE_RATE.max / (WRITE_RATE.windowMs / 1000)).toBeGreaterThanOrEqual(1);
  });

  it("o contador da conta tem chave própria do fiinance em rate_limit", () => {
    expect(writeLimitKey("u1")).toBe("fiinance:writes:u1");
  });
});
