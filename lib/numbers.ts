import { formatBRL } from "@/lib/format";

/** Inteiro com ponto de milhar e sem vírgula: "1.000", "12.500", "-1.234.567". */
const THOUSANDS_ONLY = /^-?[1-9]\d{0,2}(\.\d{3})+$/;

const clean = (text: string) => text.replace(/\s/g, "");
/** Um valor em reais pode vir com o "R$" que a tela mostra. */
const cleanMoney = (text: string) => clean(text).replace(/^R\$/i, "");

/**
 * Converte texto digitado para número, aceitando o formato brasileiro.
 * "1.234,56" -> 1234.56 · "12,5" -> 12.5 · "12.5" -> 12.5 · "1.000" -> 1000
 * Sem vírgula, pontos em grupos de 3 dígitos são separador de milhar, como a
 * tela mostra os números ("1.000" é mil, nunca 1); "12.5" e "0.125" seguem decimais.
 * Serve para quantidades (cotas). Para valores em reais, use `readMoney`, que
 * recusa o caso ambíguo ("1.100" pode ser R$ 1,10 digitado com ponto).
 * Retorna NaN quando o texto é vazio ou inválido.
 */
export function parseDecimal(text: string): number {
  const value = clean(text);
  if (!value) return NaN;
  const normalized =
    value.includes(",") || THOUSANDS_ONLY.test(value) ? value.replace(/\./g, "").replace(",", ".") : value;
  if (!/^-?\d*\.?\d+$/.test(normalized)) return NaN;
  return Number(normalized);
}

export const AMBIGUOUS_DECIMAL_ERROR = "Use vírgula para decimais (ex.: 1,10)";

/** Até quantas casas um campo em reais aceita e o maior valor, em unidades dessas casas. */
export type MoneyRule = { places: 2 | 4; max: number };

export type NumberInput =
  /** campo em branco */
  | { value: null; error: null }
  | { value: number; error: null }
  | { value: null; error: string };

/**
 * Lê um valor em reais digitado e diz o que há de errado com ele, sem arredondar:
 * o número devolvido é exatamente o que a pessoa digitou. Recusa:
 * - pontos em grupos de 3 sem vírgula ("1.100"): em reais é ambíguo, e lido como
 *   milhar um rendimento de R$ 1,10 viraria R$ 1.100,00;
 * - mais casas do que o campo guarda (`places`), em vez de arredondar em silêncio;
 * - negativo, inválido ou acima do máximo.
 */
export function readMoney(text: string, { places, max }: MoneyRule): NumberInput {
  const value = cleanMoney(text);
  if (!value) return { value: null, error: null };
  if (THOUSANDS_ONLY.test(value)) return { value: null, error: AMBIGUOUS_DECIMAL_ERROR };
  const n = parseDecimal(value);
  if (!Number.isFinite(n) || n < 0) return { value: null, error: "Valor inválido" };
  const scale = 10 ** places;
  const units = n * scale;
  if (Math.abs(units - Math.round(units)) > 1e-6) {
    return { value: null, error: `Use no máximo ${places} casas decimais` };
  }
  if (Math.round(units) > max) return { value: null, error: `O máximo é ${formatBRL(max / scale)}` };
  return { value: n, error: null };
}

/** Lê uma quantidade de cotas digitada: inteira e nunca negativa. */
export function readShares(text: string): NumberInput {
  if (!clean(text)) return { value: null, error: null };
  const n = parseDecimal(text);
  return Number.isInteger(n) && n >= 0 ? { value: n, error: null } : { value: null, error: "Use um número inteiro" };
}

/**
 * O erro de um campo de uma conta feita ao vivo, enquanto a pessoa digita: espera o número
 * depois da vírgula ("1," ainda está pela metade) e o cifrão depois do "R".
 */
export function liveError(text: string, read: NumberInput): string | undefined {
  return /^R$|[.,]$/i.test(text.trim()) ? undefined : (read.error ?? undefined);
}

/** Como `liveError`, para os campos em que o zero não serve para a conta. */
export function livePositiveError(text: string, read: NumberInput): string | undefined {
  return liveError(text, read) ?? (read.value === 0 ? "Informe um valor maior que zero" : undefined);
}
