import { describe, expect, it } from "vitest";
import { simulateAveragePrice } from "@/lib/average-price";
import { calculateMagicNumber } from "@/lib/magic-number";

describe("simulateAveragePrice", () => {
  it("calcula o novo preço médio de uma compra adicional", () => {
    const result = simulateAveragePrice(100, 10, 100, 8);
    expect(result).toMatchObject({
      newAveragePrice: 9,
      totalShares: 200,
      contribution: 800,
      newTotalInvested: 1800,
      variation: -1,
      variationPct: -10,
    });
  });

  it("aceita começar sem cotas", () => {
    expect(simulateAveragePrice(0, 10, 50, 12)?.newAveragePrice).toBe(12);
  });

  it.each([
    [-1, 10, 1, 10],
    [1, 0, 1, 10],
    [1, 10, 0, 10],
    [1, 10, 1, 0],
    [Number.NaN, 10, 1, 10],
    [1, 10, 1, Infinity],
  ])("devolve null para entrada inválida (%s, %s, %s, %s)", (a, b, c, d) => {
    expect(simulateAveragePrice(a, b, c, d)).toBeNull();
  });
});

describe("calculateMagicNumber", () => {
  it("arredonda para cima preço ÷ provento", () => {
    const result = calculateMagicNumber(1, 95, 40);
    expect(result).toMatchObject({
      magicNumber: 95,
      missing: 55,
      reached: false,
      missingContribution: 55 * 95,
    });
    expect(calculateMagicNumber(1.1, 100, 0)?.magicNumber).toBe(91);
  });

  it("marca como atingido e limita o progresso a 100%", () => {
    const result = calculateMagicNumber(1, 100, 250);
    expect(result).toMatchObject({ reached: true, missing: 0, progress: 100 });
  });

  it("calcula o progresso proporcional", () => {
    expect(calculateMagicNumber(1, 100, 25)?.progress).toBe(25);
  });

  it.each([
    // FIN-02: em float, 9.3 / 0.093 = 100.00000000000001 e o ceil dava 101
    [0.093, 9.3, 100],
    [0.093, 9.31, 101],
    [0.093, 9.29, 100],
    [0.1, 10, 100],
    [0.1, 10.01, 101],
    [0.07, 7, 100],
    [0.0825, 9.9, 120],
    [0.0825, 9.91, 121],
    [1.1, 110, 100],
    [0.3, 0.9, 3],
  ])("divisão exata não ganha uma cota a mais (provento %s, preço %s)", (dividend, price, expected) => {
    expect(calculateMagicNumber(dividend, price, 0)?.magicNumber).toBe(expected);
  });

  it("o aporte que falta é cotas que faltam × preço, sem resto de float", () => {
    expect(calculateMagicNumber(0.093, 9.3, 40)).toMatchObject({ missing: 60, missingContribution: 558 });
  });

  it("devolve null sem provento ou preço válidos", () => {
    expect(calculateMagicNumber(0, 100, 1)).toBeNull();
    expect(calculateMagicNumber(1, -5, 1)).toBeNull();
    expect(calculateMagicNumber(Number.NaN, 100, 1)).toBeNull();
    // FIN-15: mais casas do que o banco guarda não é arredondado em silêncio
    expect(calculateMagicNumber(0.00001, 100, 1)).toBeNull();
    expect(calculateMagicNumber(0.12345, 100, 1)).toBeNull();
    expect(calculateMagicNumber(1, 9.305, 1)).toBeNull();
  });
});
