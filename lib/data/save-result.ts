import { LIMITS } from "@/lib/validation";
import type { Asset } from "@/types/fii";

/*
 * O que as ações que gravam devolvem. Em vez de lançar um erro (cuja mensagem o Next
 * esconde em produção), o servidor diz o que aconteceu e a tela avisa a pessoa.
 */

/** Recusas definitivas: enviar de novo daria a mesma resposta. */
export type SaveConflict =
  /** o fundo não existe mais no banco (excluído em outro aparelho ou aba) */
  | "not-found"
  /** já existe outro fundo com o mesmo ticker */
  | "ticker-taken"
  /** a carteira já tem o máximo de fundos (`LIMITS.assetsPerUser`) */
  | "limit";

/** Respostas que passam com o tempo: a mudança fica na fila para ser enviada de novo. */
type Waiting =
  /** gravações demais em pouco tempo (`WRITE_RATE`) */
  | "busy"
  /** a conta da tela não está mais aberta neste navegador (a sessão acabou ou outra conta entrou) */
  | "signed-out";

/** Por que uma mudança ainda não foi salva. `network`: a chamada falhou ou não trouxe a resposta da ação. */
export type SaveWait = Waiting | "network";

export type SaveResult =
  /** `removed`: o fundo como estava no banco ao ser excluído, para o "Desfazer" */
  | { ok: true; removed?: Asset }
  | { ok: false; conflict: SaveConflict | Waiting }
  /** o fundo mudou em outro aparelho ou aba depois que a tela o leu; `current` é o que está salvo */
  | { ok: false; conflict: "changed"; current: Asset };

/** O que sobra quando não é caso de esperar: salvou ou foi recusado de vez. */
export type FinalResult = Exclude<SaveResult, { conflict: SaveConflict | Waiting }> | { ok: false; conflict: SaveConflict };

export const SAVED: SaveResult = { ok: true };

export const SAVE_WAIT_MESSAGES: Record<SaveWait, string> = {
  network:
    "Não foi possível salvar as últimas mudanças. Elas continuam nesta tela: confira a conexão e tente de novo. Se você recarregar a página, elas se perdem.",
  busy: "Foram muitas mudanças em pouco tempo, e as últimas ainda não foram salvas. Elas continuam nesta tela: espere um minuto e tente de novo.",
  "signed-out":
    "Sua conta não está mais aberta neste navegador, e as últimas mudanças ainda não foram salvas. Elas continuam nesta tela: entre na sua conta em outra aba, volte aqui e tente de novo.",
};

export const SAVE_CONFLICT_MESSAGES: Record<SaveConflict, string> = {
  "not-found":
    "Esse fundo foi excluído em outro aparelho ou aba, e a mudança não foi salva. Recarregue a página para ver o que ficou salvo.",
  "ticker-taken":
    "Não deu para desfazer: já existe um fundo com esse ticker na carteira. Recarregue a página para ver o que ficou salvo.",
  limit: `A carteira chegou ao limite de ${LIMITS.assetsPerUser} fundos, e o último fundo não foi salvo. Recarregue a página e exclua um fundo para cadastrar outro.`,
};

/** O ticker de um cadastro ou de uma edição já é de outro fundo, que esta tela ainda não conhecia. */
export const tickerTakenMessage = (ticker: string) =>
  `${ticker} já está na sua carteira, salvo em outro aparelho ou aba, e a sua mudança não foi salva. Recarregue a página para ver o que ficou salvo.`;

/**
 * Por que a mudança precisa ser enviada de novo; null quando a resposta é final. O que não é
 * uma resposta das ações (uma página de login no lugar dela, por exemplo) nunca conta como salvo.
 */
export function saveWait(result: unknown): SaveWait | null {
  if (typeof result !== "object" || result === null) return "network";
  const { ok, conflict } = result as { ok?: unknown; conflict?: unknown };
  if (ok === true || conflict === "changed") return null;
  if (conflict === "busy" || conflict === "signed-out") return conflict;
  return typeof conflict === "string" && conflict in SAVE_CONFLICT_MESSAGES ? null : "network";
}
