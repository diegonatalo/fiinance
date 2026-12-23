import { z } from "zod";
import { BRICK_SEGMENTS, MAX_RATING, MIN_RATING, RISK_PROFILES, type Asset } from "@/types/fii";
import { LIMITS, TICKER_REGEX, toUnits } from "@/lib/validation";

/*
 * Schemas zod do que chega às Server Actions. Tudo entra como `unknown`, porque o
 * navegador pode mandar qualquer coisa. Os schemas são usados com `safeParse`, e as
 * funções devolvem o valor normalizado ou null. Pura: roda nos testes sem banco.
 */

export const idSchema = z.string().min(1).max(LIMITS.idLength);

/** Id gerado no navegador, ou null. */
export function validId(v: unknown): string | null {
  const parsed = idSchema.safeParse(v);
  return parsed.success ? parsed.data : null;
}

/** Valor em reais que vira unidades inteiras de `1/scale` real (ver `toUnits`). */
const moneyUnits = (scale: number, max: number) =>
  z.number().transform((value, ctx) => {
    const units = toUnits(value, scale, max);
    if (units !== null) return units;
    ctx.addIssue({ code: "custom", message: "valor fora do limite ou com casas demais" });
    return z.NEVER;
  });

const commonFields = {
  id: idSchema,
  ticker: z.string().trim().toUpperCase().regex(TICKER_REGEX),
  shares: z.number().int().min(0).max(LIMITS.shares),
  rating: z.number().int().min(MIN_RATING).max(MAX_RATING),
  averagePrice: moneyUnits(10_000, LIMITS.averagePriceHundredthCents),
  lastDividend: moneyUnits(10_000, LIMITS.dividendHundredthCents),
};

/** Fundo vindo do navegador. Tijolo leva segmento e nunca perfil de risco; papel, o contrário. */
export const assetSchema = z
  .discriminatedUnion("type", [
    z.object({ ...commonFields, type: z.literal("tijolo"), segment: z.enum(BRICK_SEGMENTS) }),
    z.object({ ...commonFields, type: z.literal("papel"), risk: z.enum(RISK_PROFILES) }),
  ])
  // com cotas, o preço médio é obrigatório
  .refine((a) => a.shares === 0 || a.averagePrice > 0, { message: "preço médio obrigatório com cotas" })
  .transform(
    (a): Asset => ({
      id: a.id,
      ticker: a.ticker,
      type: a.type,
      segment: a.type === "tijolo" ? a.segment : null,
      risk: a.type === "papel" ? a.risk : null,
      shares: a.shares,
      averagePrice: a.averagePrice / 10_000,
      lastDividend: a.lastDividend / 10_000,
      rating: a.rating,
    }),
  );

/**
 * O fundo como a tela o leu do banco, para `updateAsset` conferir se ele ainda é esse. Só
 * serve para comparar, então aceita o que o cadastro recusaria e uma linha antiga pode ter
 * (papel sem perfil de risco, tijolo sem segmento, cotas sem preço médio).
 */
export const seenAssetSchema = z
  .object({
    ...commonFields,
    type: z.enum(["tijolo", "papel"]),
    segment: z.enum(BRICK_SEGMENTS).nullable(),
    risk: z.enum(RISK_PROFILES).nullable(),
  })
  .transform((a): Asset => ({ ...a, averagePrice: a.averagePrice / 10_000, lastDividend: a.lastDividend / 10_000 }));

/** Fundo que a tela tinha lido, ou null quando o que veio não é um fundo. */
export function normalizeSeenAsset(raw: unknown): Asset | null {
  const parsed = seenAssetSchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
}

/** Fundo normalizado, ou null quando o que veio não é um fundo válido. */
export function normalizeAsset(raw: unknown): Asset | null {
  const parsed = assetSchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
}
