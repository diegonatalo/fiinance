import { describe, expect, it } from "vitest";
import { normalizeAsset, normalizeSeenAsset, validId } from "@/lib/schema";
import { LIMITS } from "@/lib/validation";

const asset = {
  id: "a",
  ticker: " mxrf11 ",
  type: "papel",
  risk: "High Yield",
  shares: 100,
  averagePrice: 9.87,
  lastDividend: 0.0825,
  rating: 7,
};
const brick = { ...asset, ticker: "HGLG11", type: "tijolo", risk: undefined, segment: "logístico" };

describe("validId", () => {
  it("aceita texto curto e recusa o resto", () => {
    expect(validId("abc")).toBe("abc");
    expect(validId("")).toBeNull();
    expect(validId(1)).toBeNull();
    expect(validId("x".repeat(LIMITS.idLength + 1))).toBeNull();
  });
});

describe("normalizeAsset", () => {
  it("normaliza o ticker e deixa o segmento vazio no papel", () => {
    expect(normalizeAsset({ ...asset, segment: "logístico" })).toEqual({
      id: "a",
      ticker: "MXRF11",
      type: "papel",
      segment: null,
      risk: "High Yield",
      shares: 100,
      averagePrice: 9.87,
      lastDividend: 0.0825,
      rating: 7,
    });
  });

  it.each(["fazendas", "desenvolvimento", "outro"])("aceita o segmento %s", (segment) => {
    expect(normalizeAsset({ ...brick, segment })).toMatchObject({ segment });
  });

  it("tijolo leva segmento e nunca perfil de risco", () => {
    expect(normalizeAsset({ ...brick, risk: "High Grade" })).toMatchObject({ segment: "logístico", risk: null });
  });

  it("aceita fundo sem cotas, sem preço médio e sem rendimento", () => {
    expect(normalizeAsset({ ...asset, shares: 0, averagePrice: 0, lastDividend: 0 })).not.toBeNull();
  });

  it("aceita o preço médio com 4 casas, até o limite", () => {
    expect(normalizeAsset({ ...asset, averagePrice: 9.3367 })).toMatchObject({ averagePrice: 9.3367 });
    expect(normalizeAsset({ ...asset, averagePrice: 999_999.9999 })).toMatchObject({ averagePrice: 999_999.9999 });
    expect(normalizeAsset({ ...asset, averagePrice: 1_000_000 })).toMatchObject({ averagePrice: 1_000_000 });
  });

  it.each([
    ["sem objeto", null],
    ["ticker inválido", { ...asset, ticker: "XX" }],
    ["tipo desconhecido", { ...asset, type: "outro" }],
    ["papel sem perfil de risco", { ...asset, risk: undefined }],
    ["perfil inexistente", { ...asset, risk: "CDI" }],
    ["tijolo sem segmento", { ...brick, segment: undefined }],
    ["segmento antigo", { ...brick, segment: "lajes" }],
    ["id vazio", { ...asset, id: "" }],
    ["cotas fracionadas", { ...asset, shares: 1.5 }],
    ["cotas negativas", { ...asset, shares: -1 }],
    ["cotas demais", { ...asset, shares: LIMITS.shares + 1 }],
    ["cotas sem preço médio", { ...asset, averagePrice: 0 }],
    ["preço com 5 casas", { ...asset, averagePrice: 9.87501 }],
    ["preço acima do limite", { ...asset, averagePrice: 1_000_000.01 }],
    ["rendimento com 5 casas", { ...asset, lastDividend: 0.08251 }],
    ["nota 0", { ...asset, rating: 0 }],
    ["nota 11", { ...asset, rating: 11 }],
    ["nota fracionada", { ...asset, rating: 7.5 }],
    ["nota em texto", { ...asset, rating: "7" }],
  ])("recusa %s", (_, raw) => {
    expect(normalizeAsset(raw)).toBeNull();
  });
});

describe("normalizeSeenAsset", () => {
  const seen = { ...asset, ticker: "MXRF11", segment: null };

  it("aceita o fundo como a tela o leu, inclusive o antigo sem perfil de risco ou sem preço médio", () => {
    expect(normalizeSeenAsset(seen)).toEqual(seen);
    expect(normalizeSeenAsset({ ...seen, risk: null, averagePrice: 0 })).toEqual({ ...seen, risk: null, averagePrice: 0 });
    expect(normalizeSeenAsset({ ...seen, averagePrice: 9.3367 })).toMatchObject({ averagePrice: 9.3367 });
  });

  it.each([
    ["nada (uma tela aberta antes desta versão)", undefined],
    ["sem o segmento", { ...seen, segment: undefined }],
    ["perfil inexistente", { ...seen, risk: "CDI" }],
    ["id grande demais", { ...seen, id: "x".repeat(LIMITS.idLength + 1) }],
  ])("recusa %s", (_, raw) => {
    expect(normalizeSeenAsset(raw)).toBeNull();
  });
});
