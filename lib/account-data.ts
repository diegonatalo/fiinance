/**
 * Os direitos da pessoa sobre a conta (LGPD, art. 18): corrigir o nome e levar os dados
 * num arquivo. Pura: a tela e a Server Action usam daqui.
 */
import { NAME_MAX } from "@/lib/auth-form";
import type { Asset } from "@/types/fii";

/** Mensagem de erro para o nome digitado em Conta, ou `undefined` se está bom. */
export const nameError = (name: string): string | undefined => {
  const trimmed = name.trim();
  if (!trimmed) return "Informe seu nome.";
  if (trimmed.length > NAME_MAX) return `O nome pode ter no máximo ${NAME_MAX} caracteres.`;
  return undefined;
};

/** Formato do arquivo "Baixar meus dados". */
export const EXPORT_VERSION = 1;

export type AccountExport = {
  app: "fiinance";
  version: typeof EXPORT_VERSION;
  exportedAt: string;
  account: { name: string; email: string };
  assets: Omit<Asset, "id">[];
};

/** Tudo o que a conta guarda e a pessoa digitou: nome, e-mail e a carteira (sem os ids internos). */
export const accountExport = (
  account: { name: string; email: string },
  assets: Asset[],
  now: Date,
): AccountExport => ({
  app: "fiinance",
  version: EXPORT_VERSION,
  exportedAt: now.toISOString(),
  account: { name: account.name, email: account.email },
  assets: assets.map((asset) => ({
    ticker: asset.ticker,
    type: asset.type,
    segment: asset.segment,
    risk: asset.risk,
    shares: asset.shares,
    averagePrice: asset.averagePrice,
    lastDividend: asset.lastDividend,
    rating: asset.rating,
  })),
});

/** Nome do arquivo baixado, com a data do dia no fuso do aparelho (`fiinance-meus-dados-2026-12-10.json`). */
export const exportFileName = (now: Date): string => {
  const twoDigits = (n: number) => String(n).padStart(2, "0");
  const date = [now.getFullYear(), twoDigits(now.getMonth() + 1), twoDigits(now.getDate())].join("-");
  return `fiinance-meus-dados-${date}.json`;
};
