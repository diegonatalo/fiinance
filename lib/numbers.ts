/** Inteiro com ponto de milhar e sem vírgula: "1.000", "12.500", "-1.234.567". */
const THOUSANDS_ONLY = /^-?[1-9]\d{0,2}(\.\d{3})+$/;

/**
 * Converte texto digitado para número, aceitando o formato brasileiro.
 * "1.234,56" -> 1234.56 · "12,5" -> 12.5 · "12.5" -> 12.5 · "1.000" -> 1000
 * Sem vírgula, pontos em grupos de 3 dígitos são separador de milhar, como a
 * tela mostra os números ("1.000" é mil, nunca 1); "12.5" e "0.125" seguem decimais.
 * Retorna NaN quando o texto é vazio ou inválido.
 */
export function parseDecimal(text: string): number {
  const clean = text.trim().replace(/\s/g, "");
  if (!clean) return NaN;
  const normalized =
    clean.includes(",") || THOUSANDS_ONLY.test(clean)
      ? clean.replace(/\./g, "").replace(",", ".")
      : clean;
  if (!/^-?\d*\.?\d+$/.test(normalized)) return NaN;
  return Number(normalized);
}

/** Como `parseDecimal`, mas devolve 0 quando inválido (útil para campos opcionais). */
export function parseDecimalOrZero(text: string): number {
  const n = parseDecimal(text);
  return Number.isFinite(n) ? n : 0;
}
