import { describe, expect, it } from "vitest";
import { AMBIGUOUS_DECIMAL_ERROR, liveError, livePositiveError, readMoney, readShares } from "@/lib/numbers";
import { DIVIDEND_RULE, PRICE_RULE } from "@/lib/validation";

describe("readMoney", () => {
  it.each([
    ["1,10", 1.1],
    ["1.100,00", 1100],
    ["12.50", 12.5],
    ["0.125", null],
    ["1000", 1000],
    ["R$ 10,00", 10],
    ["r$1.234,56", 1234.56],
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

describe("livePositiveError", () => {
  const live = (text: string) => livePositiveError(text, readMoney(text, PRICE_RULE));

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

describe("readShares", () => {
  it.each(["-5", "1,5", "12.5", "abc"])("recusa %s", (text) => {
    expect(readShares(text)).toEqual({ value: null, error: "Use um número inteiro" });
  });

  it("aceita inteiros, com ou sem ponto de milhar, e o campo em branco", () => {
    expect(readShares("1.000")).toEqual({ value: 1000, error: null });
    expect(readShares("0")).toEqual({ value: 0, error: null });
    expect(readShares("  ")).toEqual({ value: null, error: null });
  });

  it("ao vivo, espera a vírgula terminar e aceita o zero", () => {
    expect(liveError("1,", readShares("1,"))).toBeUndefined();
    expect(liveError("0", readShares("0"))).toBeUndefined();
    expect(liveError("1,5", readShares("1,5"))).toBe("Use um número inteiro");
  });
});
