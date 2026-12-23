import { describe, expect, it } from "vitest";
import { assetFromRow, assetToRow, sameAsset } from "@/lib/data/rows";
import type { Asset } from "@/types/fii";

const createdAt = new Date("2026-01-10T12:00:00Z");

const mxrf: Asset = {
  id: "a",
  ticker: "MXRF11",
  type: "papel",
  segment: null,
  risk: "High Yield",
  shares: 750,
  averagePrice: 9.87,
  lastDividend: 0.0825,
  rating: 7,
};

describe("linhas do banco", () => {
  it("o fundo vai e volta igual, com dinheiro em inteiros", () => {
    const row = assetToRow("u1", mxrf);
    expect(row).toMatchObject({ userId: "u1", averagePriceCents: 987, averagePriceHundredthCents: 98_700, lastDividendHundredthCents: 825 });
    expect(assetFromRow({ ...row, createdAt })).toEqual(mxrf);
  });

  it("o preço médio com 4 casas vai e volta igual, e os centavos ficam para a versão anterior", () => {
    const row = assetToRow("u1", { ...mxrf, averagePrice: 9.3367 });
    expect(row).toMatchObject({ averagePriceCents: 934, averagePriceHundredthCents: 93_367 });
    expect(assetFromRow({ ...row, createdAt }).averagePrice).toBe(9.3367);
  });

  it("fundo gravado só em centavos continua com o preço que tinha", () => {
    const old = { ...assetToRow("u1", mxrf), averagePriceHundredthCents: null, createdAt };
    expect(assetFromRow(old).averagePrice).toBe(9.87);
  });

  it("se a versão anterior gravou outro preço depois, vale o dela, e não o preciso que ficou velho", () => {
    const row = { ...assetToRow("u1", { ...mxrf, averagePrice: 9.3367 }), averagePriceCents: 950, createdAt };
    expect(assetFromRow(row).averagePrice).toBe(9.5);
  });

  it("segmento ou risco fora da lista viram null", () => {
    const old = { ...assetToRow("u1", mxrf), createdAt };
    expect(assetFromRow({ ...old, risk: "CDI" as never }).risk).toBeNull();
    const brick = { ...old, type: "tijolo" as const, risk: null, segment: "lajes" as never };
    expect(assetFromRow(brick).segment).toBeNull();
    // papel nunca tem segmento, mesmo que a linha tenha sobrado com um
    expect(assetFromRow({ ...old, segment: "IPCA" as never }).segment).toBeNull();
  });
});

describe("sameAsset", () => {
  it("compara todos os campos, com o preço nas casas que o banco guarda", () => {
    expect(sameAsset(mxrf, { ...mxrf })).toBe(true);
    expect(sameAsset(mxrf, { ...mxrf, averagePrice: 9.87 + 1e-12 })).toBe(true);
    const changes: Partial<Asset>[] = [
      { id: "b" },
      { ticker: "KNCR11" },
      { type: "tijolo" },
      { segment: "outro" },
      { risk: null },
      { shares: 751 },
      { averagePrice: 9.8701 },
      { lastDividend: 0.0826 },
      { rating: 8 },
    ];
    for (const change of changes) expect(sameAsset(mxrf, { ...mxrf, ...change })).toBe(false);
  });
});
