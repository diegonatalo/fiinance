import { describe, expect, it } from "vitest";
import { AMBIGUOUS_DECIMAL_ERROR, liveMoneyError, readMoney } from "@/lib/numbers";
import { DIVIDEND_RULE, PRICE_RULE } from "@/lib/validation";

describe("readMoney", () => {
  it.each([
    ["1,10", 1.1],
    ["1.100,00", 1100],
    ["12.50", 12.5],
    ["0.125", null],
    ["1000", 1000],
    ["0", 0],
  ])("preço %j vale %s", (text, expected) => {
    const read = readMoney(text, PRICE_RULE);
    if (expected === null) expect(read.error).toBe("Use no máximo 2 casas decimais");
    else expect(read).toEqual({ value: expected, error: null });
  });

  it("em branco não é valor nem erro", () => {
    expect(readMoney("  ", PRICE_RULE)).toEqual({ value: null, error: null });
  });

  it.each(["1.100", "1.125", "12.500", "9.305", "1.000.000"])(
    "recusa %j: pontos em grupos de 3 sem vírgula são ambíguos em reais (FIN-14)",
    (text) => {
      expect(readMoney(text, DIVIDEND_RULE)).toEqual({ value: null, error: AMBIGUOUS_DECIMAL_ERROR });
    },
  );

  it("não arredonda: recusa mais casas do que o campo guarda", () => {
    expect(readMoney("9,305", PRICE_RULE).error).toBe("Use no máximo 2 casas decimais");
    expect(readMoney("0,12345", DIVIDEND_RULE).error).toBe("Use no máximo 4 casas decimais");
    expect(readMoney("0,00001", DIVIDEND_RULE).error).toBe("Use no máximo 4 casas decimais");
    expect(readMoney("0,1235", DIVIDEND_RULE)).toEqual({ value: 0.1235, error: null });
  });

  it("recusa negativo, texto inválido e valor acima do máximo", () => {
    expect(readMoney("-1", PRICE_RULE).error).toBe("Valor inválido");
    expect(readMoney("abc", PRICE_RULE).error).toBe("Valor inválido");
    expect(readMoney("10000,01", DIVIDEND_RULE).error).toMatch(/^O máximo é R\$\s10\.000,00$/);
    expect(readMoney("10000", DIVIDEND_RULE)).toEqual({ value: 10000, error: null });
  });
});

describe("liveMoneyError", () => {
  const live = (text: string) => liveMoneyError(text, readMoney(text, PRICE_RULE));

  it("não reclama do que ainda está sendo digitado nem do campo vazio", () => {
    expect(live("1,")).toBeUndefined();
    expect(live("")).toBeUndefined();
    expect(live("9,30")).toBeUndefined();
  });

  it("explica casas a mais, o ponto ambíguo e o zero", () => {
    expect(live("9,305")).toBe("Use no máximo 2 casas decimais");
    expect(live("1.100")).toBe(AMBIGUOUS_DECIMAL_ERROR);
    expect(live("0")).toBe("Informe um valor maior que zero");
  });
});
