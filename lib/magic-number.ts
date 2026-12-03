import { toCents, toHundredthCents } from "@/lib/validation";

export type MagicNumberResult = {
  magicNumber: number;
  missing: number;
  progress: number;
  reached: boolean;
  missingContribution: number;
};

/**
 * Número mágico = preço da cota ÷ provento por cota, arredondado para cima.
 *
 * A conta é feita em inteiros, na mesma precisão que o banco guarda: preço em
 * centavos e provento em centésimos de centavo. Dividir os floats direto erra
 * por um fio (9,30 ÷ 0,093 = 100,00000000000001) e o `ceil` vira 101.
 * Valor com mais casas do que essa precisão devolve null em vez de ser
 * arredondado: a conta nunca usa um número diferente do digitado (a tela
 * explica o motivo com `readMoney`).
 */
export function calculateMagicNumber(
  dividend: number,
  price: number,
  currentShares: number,
): MagicNumberResult | null {
  const priceCents = toCents(price, Number.MAX_SAFE_INTEGER);
  const dividendHundredthCents = toHundredthCents(dividend, Number.MAX_SAFE_INTEGER);
  if (!priceCents || !dividendHundredthCents) return null;

  // preço em centésimos de centavo, como o provento; `%` entre inteiros é exato
  const priceHundredthCents = priceCents * 100;
  const remainder = priceHundredthCents % dividendHundredthCents;
  const magicNumber =
    (priceHundredthCents - remainder) / dividendHundredthCents + (remainder > 0 ? 1 : 0);

  const missing = Math.max(0, magicNumber - currentShares);
  return {
    magicNumber,
    missing,
    progress: Math.min(100, (currentShares / magicNumber) * 100),
    reached: currentShares >= magicNumber,
    missingContribution: (missing * priceCents) / 100,
  };
}
