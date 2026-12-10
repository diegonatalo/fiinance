import { describe, expect, it } from "vitest";
import { accountExport, exportFileName, nameError } from "@/lib/account-data";
import { NAME_MAX } from "@/lib/auth-form";
import type { Asset } from "@/types/fii";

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

describe("nameError", () => {
  it("aceita um nome com espaços nas pontas", () => {
    expect(nameError("  Ana  ")).toBeUndefined();
  });

  it("recusa nome vazio ou grande demais", () => {
    expect(nameError("   ")).toBe("Informe seu nome.");
    expect(nameError("a".repeat(NAME_MAX + 1))).toMatch(/no máximo/);
    expect(nameError("a".repeat(NAME_MAX))).toBeUndefined();
  });
});

describe("accountExport", () => {
  const now = new Date("2026-12-10T12:00:00Z");

  it("leva o nome, o e-mail e toda a carteira, sem os ids internos", () => {
    const file = accountExport({ name: "Ana", email: "ana@exemplo.test" }, [hglg], now);
    expect(file).toEqual({
      app: "fiinance",
      version: 1,
      exportedAt: "2026-12-10T12:00:00.000Z",
      account: { name: "Ana", email: "ana@exemplo.test" },
      assets: [
        {
          ticker: "HGLG11",
          type: "tijolo",
          segment: "logístico",
          risk: null,
          shares: 10,
          averagePrice: 160,
          lastDividend: 1.1,
          rating: 7,
        },
      ],
    });
  });

  it("não leva nada além de nome e e-mail da conta", () => {
    const account = { id: "u", name: "Ana", email: "ana@exemplo.test", token: "x" };
    expect(Object.keys(accountExport(account, [], now).account)).toEqual(["name", "email"]);
  });

  it("nomeia o arquivo com a data", () => {
    expect(exportFileName(now)).toBe("fiinance-meus-dados-2026-12-10.json");
  });
});
