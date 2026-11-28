import type { Asset } from "@/types/fii";

/** % ideal de cada fundo: a nota dele ÷ a soma das notas, em %. */
export function targetWeights(assets: Asset[]): Map<string, number> {
  const sum = assets.reduce((acc, a) => acc + a.rating, 0);
  return new Map(assets.map((a) => [a.id, sum > 0 ? (a.rating / sum) * 100 : 0]));
}
