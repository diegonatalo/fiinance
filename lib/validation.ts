import type { AppData } from "@/types/fii";

/*
 * Limites e regras de valor, usados pelas telas e pelos schemas (`lib/schema.ts`).
 * Sem zod, para o navegador não carregar a biblioteca só por causa das constantes.
 */

export const EMPTY_DATA: AppData = { assets: [] };

export const TICKER_REGEX = /^[A-Z]{4}\d{2}B?$/;

/** Limites de tamanho de cada campo. Os valores cabem num `integer` do Postgres, menos o preço médio (`bigint`). */
export const LIMITS = {
  /** ids gerados no navegador (`uid`) */
  idLength: 64,
  /** cotas de um fundo */
  shares: 10_000_000,
  /** preço de uma cota: até R$ 1 milhão, em centavos */
  priceCents: 100_000_000,
  /** preço médio de uma cota: o mesmo máximo, em centésimos de centavo */
  averagePriceHundredthCents: 10_000_000_000,
  /** último rendimento por cota: até R$ 10 mil, em centésimos de centavo */
  dividendHundredthCents: 100_000_000,
  /** fundos numa carteira: o uso real tem dezenas; o teto impede encher o banco por script */
  assetsPerUser: 200,
} as const;

/** Campos em reais digitados na tela (`readMoney`): as casas e o máximo de cada um. Preço de compra é em centavos. */
export const PRICE_RULE = { places: 2, max: LIMITS.priceCents } as const;
/** preço médio: as 4 casas que as corretoras mostram e o banco guarda */
export const AVERAGE_PRICE_RULE = { places: 4, max: LIMITS.averagePriceHundredthCents } as const;
export const DIVIDEND_RULE = { places: 4, max: LIMITS.dividendHundredthCents } as const;

/** Reais em unidades de `1/scale` real; null com mais casas que a escala, negativo ou acima do máximo. */
export function toUnits(value: unknown, scale: number, max: number): number | null {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) return null;
  const units = Math.round(value * scale);
  if (Math.abs(value * scale - units) > 1e-6 || units > max) return null;
  return units;
}

/** Reais para centavos (até 2 casas); 0 é aceito. */
export const toCents = (value: unknown, max: number) => toUnits(value, 100, max);

/** Reais para centésimos de centavo (até 4 casas); 0 é aceito. */
export const toHundredthCents = (value: unknown, max: number) => toUnits(value, 10_000, max);
