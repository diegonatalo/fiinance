import { describe, expect, it } from "vitest";
import { applyBuy } from "@/lib/average-price";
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
  it("soma as cotas e arredonda o novo preço médio para centavos", () => {
    const buy = applyBuy(asset, 20, 11.111);
    expect(buy).toEqual({ ok: true, asset: { ...asset, shares: 30, averagePrice: 10.74 } });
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

  it("recusa cotas fracionadas, zero ou preço inválido", () => {
    expect(applyBuy(asset, 1.5, 10).ok).toBe(false);
    expect(applyBuy(asset, 0, 10).ok).toBe(false);
    expect(applyBuy(asset, 1, Number.NaN).ok).toBe(false);
  });
});
