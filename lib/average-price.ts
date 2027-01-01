import { formatBRL, formatNumber } from "@/lib/format";
import { normalizeAsset } from "@/lib/schema";
import { LIMITS } from "@/lib/validation";
import type { Asset } from "@/types/fii";

export type AveragePriceResult = {
  newAveragePrice: number;
  totalShares: number;
  contribution: number;
  newTotalInvested: number;
  variation: number;
  variationPct: number;
};

/** Com 0 cotas, é a primeira compra: o preço médio atual não existe, e o novo é o da compra. */
export function simulateAveragePrice(
  currentShares: number,
  currentPrice: number,
  newShares: number,
  newPrice: number,
): AveragePriceResult | null {
  if (
    !Number.isFinite(currentShares) ||
    currentShares < 0 ||
    (currentShares > 0 && !(Number.isFinite(currentPrice) && currentPrice > 0)) ||
    !Number.isFinite(newShares) ||
    newShares <= 0 ||
    !Number.isFinite(newPrice) ||
    newPrice <= 0
  ) {
    return null;
  }
  const currentTotal = currentShares > 0 ? currentShares * currentPrice : 0;
  const contribution = newShares * newPrice;
  const totalShares = currentShares + newShares;
  const newAveragePrice = (currentTotal + contribution) / totalShares;
  const variation = currentShares > 0 ? newAveragePrice - currentPrice : 0;
  return {
    newAveragePrice,
    totalShares,
    contribution,
    newTotalInvested: currentTotal + contribution,
    variation,
    variationPct: currentShares > 0 ? (variation / currentPrice) * 100 : 0,
  };
}

/**
 * O que falta no cadastro de um fundo antigo, de antes de o campo ser obrigatório; null quando está
 * completo. O servidor não grava um fundo assim: a pessoa completa o cadastro antes da compra.
 */
export function missingField(asset: Asset): string | null {
  if (asset.type === "papel" && asset.risk === null) return "o perfil de risco";
  if (asset.type === "tijolo" && asset.segment === null) return "o segmento";
  if (asset.shares > 0 && asset.averagePrice <= 0) return "o preço médio";
  return null;
}

/** Por que a calculadora não usa o fundo, e o que fazer. */
export const missingFieldMessage = (asset: Asset, field: string) =>
  `Falta ${field} no cadastro de ${asset.ticker}: edite o fundo em Carteira e volte aqui.`;

export type BuyResult = { ok: true; asset: Asset } | { ok: false; error: string };

/**
 * Soma uma compra à posição do fundo: cotas somadas e preço médio novo, com 4 casas (em
 * centavos, o total investido mudaria: 10.000 cotas a R$ 9,30 e 5.000 a R$ 9,41 perderiam R$ 50).
 * Confere o resultado com a mesma validação do servidor (`normalizeAsset`), para a
 * tela recusar antes de enviar o que o servidor recusaria.
 */
export function applyBuy(asset: Asset, shares: number, price: number): BuyResult {
  if (!Number.isInteger(shares) || shares <= 0 || !Number.isFinite(price) || price <= 0) {
    return { ok: false, error: "Informe uma compra válida, com cotas inteiras." };
  }
  const missing = missingField(asset);
  if (missing) return { ok: false, error: missingFieldMessage(asset, missing) };
  const total = asset.shares + shares;
  if (total > LIMITS.shares) {
    return {
      ok: false,
      error: `Com esta compra o fundo teria ${formatNumber(total)} cotas, acima do limite de ${formatNumber(LIMITS.shares)}.`,
    };
  }
  const averagePrice = Math.round(((asset.shares * asset.averagePrice + shares * price) / total) * 10_000) / 10_000;
  const updated = normalizeAsset({ ...asset, shares: total, averagePrice });
  if (!updated) {
    const error =
      averagePrice * 100 > LIMITS.priceCents
        ? `O novo preço médio passaria do limite de ${formatBRL(LIMITS.priceCents / 100)} por cota.`
        : "Esta compra deixaria o fundo com valores que não dá para salvar.";
    return { ok: false, error };
  }
  return { ok: true, asset: updated };
}
