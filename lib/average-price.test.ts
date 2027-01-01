import { describe, expect, it } from "vitest";
import { applyBuy } from "@/lib/average-price";
import { positionValue } from "@/lib/summary";
import { LIMITS } from "@/lib/validation";
import type { Asset } from "@/types/fii";

const asset: Asset = {
  id: "a",
  ticker: "HGLG11",
  type: "tijolo",
  segment: "logístico",
  risk: null,
  shares: 10,
  averagePrice: 10,
  lastDividend: 1,
  rating: 5,
};

describe("applyBuy", () => {
  it("soma as cotas e guarda o novo preço médio com 4 casas", () => {
    const buy = applyBuy(asset, 20, 11.11);
    expect(buy).toEqual({ ok: true, asset: { ...asset, shares: 30, averagePrice: 10.74 } });
    expect(applyBuy(asset, 5, 10.5)).toMatchObject({ asset: { shares: 15, averagePrice: 10.1667 } });
  });

  it("o total investido continua perto do que foi pago, mesmo com muitas cotas", () => {
    const buy = applyBuy({ ...asset, shares: 10_000, averagePrice: 9.3 }, 5_000, 9.41);
    expect(buy).toMatchObject({ ok: true, asset: { shares: 15_000, averagePrice: 9.3367 } });
    // pago: R$ 140.050,00. Em centavos (R$ 9,34) o total daria R$ 140.100,00
    if (buy.ok) expect(Math.abs(positionValue(buy.asset) - 140_050)).toBeLessThan(1);
  });

  it("aceita chegar exatamente ao limite de cotas", () => {
    const buy = applyBuy(asset, LIMITS.shares - 10, 10);
    expect(buy.ok).toBe(true);
  });

  it("recusa passar do limite de cotas, como o servidor", () => {
    const buy = applyBuy(asset, LIMITS.shares, 10);
    expect(buy.ok).toBe(false);
    if (!buy.ok) expect(buy.error).toMatch(/acima do limite de 10\.000\.000/);
  });

  it("recusa um preço médio acima do limite", () => {
    const buy = applyBuy({ ...asset, shares: 1 }, 1_000, 2_000_000);
    expect(buy.ok).toBe(false);
    if (!buy.ok) expect(buy.error).toMatch(/preço médio passaria do limite/);
  });

  it.each([
    ["o perfil de risco", { type: "papel", segment: null, risk: null }],
    ["o segmento", { segment: null }],
    ["o preço médio", { averagePrice: 0 }],
  ] as const)("fundo antigo sem %s no cadastro: diz o que falta e onde completar", (field, gap) => {
    expect(applyBuy({ ...asset, ...gap }, 5, 10)).toEqual({
      ok: false,
      error: `Falta ${field} no cadastro de HGLG11: edite o fundo em Carteira e volte aqui.`,
    });
  });

  it("recusa cotas fracionadas, zero ou preço inválido", () => {
    expect(applyBuy(asset, 1.5, 10).ok).toBe(false);
    expect(applyBuy(asset, 0, 10).ok).toBe(false);
    expect(applyBuy(asset, 1, Number.NaN).ok).toBe(false);
  });
});
