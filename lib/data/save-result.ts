import { LIMITS } from "@/lib/validation";
import type { Asset } from "@/types/fii";

/*
 * O que as ações que podem "não achar" o fundo devolvem. Em vez de lançar um erro
 * (cuja mensagem o Next esconde em produção), o servidor diz o que aconteceu e a
 * tela avisa a pessoa.
 */

export type SaveConflict =
  /** o fundo não existe mais no banco (excluído em outro aparelho ou aba) */
  | "not-found"
  /** "Desfazer": já existe outro fundo com o mesmo ticker */
  | "ticker-taken"
  /** a carteira já tem o máximo de fundos (`LIMITS.assetsPerUser`) */
  | "limit"
  /** gravações demais em pouco tempo (`WRITE_RATE`); a mudança não foi salva */
  | "busy";

export type SaveResult =
  | { ok: true }
  | { ok: false; conflict: SaveConflict }
  /** o fundo mudou em outro aparelho ou aba depois que a tela o leu; `current` é o que está salvo */
  | { ok: false; conflict: "changed"; current: Asset };

export const SAVED: SaveResult = { ok: true };

export const SAVE_CONFLICT_MESSAGES: Record<SaveConflict, string> = {
  "not-found":
    "Esse fundo foi excluído em outro aparelho ou aba, e a mudança não foi salva. Recarregue a página para ver o que ficou salvo.",
  "ticker-taken":
    "Não deu para desfazer: já existe um fundo com esse ticker na carteira. Recarregue a página para ver o que ficou salvo.",
  limit: `A carteira chegou ao limite de ${LIMITS.assetsPerUser} fundos, e o último fundo não foi salvo. Recarregue a página e exclua um fundo para cadastrar outro.`,
  busy: "Foram muitas mudanças em pouco tempo, e a última não foi salva. Espere um minuto e recarregue a página para ver o que ficou salvo.",
};

/** A mensagem para a tela quando o servidor recusou; null quando salvou (ou a ação não informa nada). */
export function saveConflictMessage(result: unknown): string | null {
  if (typeof result !== "object" || result === null || !("ok" in result) || result.ok !== false) return null;
  const conflict = (result as { conflict?: unknown }).conflict;
  return typeof conflict === "string" && conflict in SAVE_CONFLICT_MESSAGES
    ? SAVE_CONFLICT_MESSAGES[conflict as SaveConflict]
    : null;
}

/** O fundo como está no banco, quando a edição foi recusada porque ele mudou; null nos outros casos. */
export function changedAsset(result: unknown): Asset | null {
  if (typeof result !== "object" || result === null) return null;
  const { conflict, current } = result as { conflict?: unknown; current?: Asset };
  return conflict === "changed" && current ? current : null;
}
