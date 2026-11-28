import { targetWeights } from "./targets";
import type { Asset } from "@/types/fii";

/** Cotas × preço médio. */
export function positionValue(a: Asset): number {
  return a.shares * a.averagePrice;
}

/** Último rendimento × cotas: o que o fundo deve pagar no próximo mês. */
export function expectedIncome(a: Asset): number {
  return a.shares * a.lastDividend;
}

/**
 * Yield on cost ao ano, em %: o último rendimento repetido por 12 meses sobre o
 * preço médio. 0 sem preço médio.
 */
export function yieldOnCost(invested: number, monthlyIncome: number): number {
  return invested > 0 ? ((monthlyIncome * 12) / invested) * 100 : 0;
}

export type Summary = {
  totalInvested: number;
  totalShares: number;
  /** fundos com cotas */
  activeAssets: number;
  /** soma do último rendimento × cotas de cada fundo, por mês */
  expectedIncome: number;
  /** da carteira inteira, ao ano, em % */
  yieldOnCost: number;
};

export function calculateSummary(assets: Asset[]): Summary {
  const totalInvested = assets.reduce((acc, a) => acc + positionValue(a), 0);
  const income = assets.reduce((acc, a) => acc + expectedIncome(a), 0);
  return {
    totalInvested,
    totalShares: assets.reduce((acc, a) => acc + a.shares, 0),
    activeAssets: assets.filter((a) => a.shares > 0).length,
    expectedIncome: income,
    yieldOnCost: yieldOnCost(totalInvested, income),
  };
}

/** Uma linha da carteira: o investido, o peso no total e a meta. */
export type PositionRow = {
  asset: Asset;
  invested: number;
  /** fatia do total investido, em % */
  weight: number;
  /** % ideal, pela nota do fundo */
  target: number;
  /** peso − meta, em pontos percentuais: negativo é abaixo da meta */
  gap: number;
  /** proventos esperados do fundo, por mês */
  income: number;
  /** último rendimento × 12 ÷ preço médio, em % ao ano */
  yieldOnCost: number;
};

export function positionRows(assets: Asset[]): PositionRow[] {
  const total = assets.reduce((acc, a) => acc + positionValue(a), 0);
  const targets = targetWeights(assets);
  return assets.map((asset) => {
    const invested = positionValue(asset);
    const weight = total > 0 ? (invested / total) * 100 : 0;
    const target = targets.get(asset.id) ?? 0;
    const income = expectedIncome(asset);
    return {
      asset,
      invested,
      weight,
      target,
      gap: weight - target,
      income,
      // pelo preço médio, para valer também num fundo ainda sem cotas
      yieldOnCost: yieldOnCost(asset.averagePrice, asset.lastDividend),
    };
  });
}

/**
 * O fundo mais abaixo da meta (o menor `gap`), ou `null` quando nenhum está
 * abaixo dela por mais de 0,05 p.p. Num empate, fica o primeiro da lista.
 */
export function furthestBelowTarget(rows: PositionRow[]): PositionRow | null {
  return rows.reduce<PositionRow | null>(
    (worst, r) => (r.gap < -0.05 && (worst === null || r.gap < worst.gap) ? r : worst),
    null,
  );
}
