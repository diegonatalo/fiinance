import { formatNumber, formatPerShare } from "@/lib/format";
import type { Asset } from "@/types/fii";

/*
 * O que a pessoa mudou num fundo e não foi salvo, porque ele já tinha mudado em outro
 * aparelho ou aba. A tela passa a mostrar o valor salvo; aqui fica o que ela digitou.
 */

export type RefusedField = { label: string; typed: string; saved: string };
export type EditConflict = { ticker: string; fields: RefusedField[] };

const NONE = "nenhum";

const FIELDS: { label: string; read: (asset: Asset) => string }[] = [
  { label: "Ticker", read: (a) => a.ticker },
  { label: "Tipo", read: (a) => a.type },
  { label: "Segmento", read: (a) => a.segment ?? NONE },
  { label: "Perfil de risco", read: (a) => a.risk ?? NONE },
  { label: "Cotas", read: (a) => formatNumber(a.shares) },
  { label: "Preço médio", read: (a) => formatPerShare(a.averagePrice) },
  { label: "Último rendimento", read: (a) => formatPerShare(a.lastDividend) },
  { label: "Nota", read: (a) => String(a.rating) },
];

/**
 * Os campos que a pessoa mudou (de `seen` para `typed`) e que ficaram diferentes do que está
 * salvo; null quando o que ela mudou já está lá e não há nada a refazer.
 */
export function editConflict(seen: Asset, typed: Asset, saved: Asset): EditConflict | null {
  const fields = FIELDS.map(({ label, read }) => ({ label, before: read(seen), typed: read(typed), saved: read(saved) }))
    .filter((field) => field.typed !== field.before && field.typed !== field.saved)
    .map(({ label, typed, saved }) => ({ label, typed, saved }));
  return fields.length > 0 ? { ticker: saved.ticker, fields } : null;
}
