import { useEffectEvent, useLayoutEffect, useRef, type ReactNode } from "react";
import { buttonClasses } from "@/components/ui/button";
import { SAVE_WAIT_MESSAGES, type SaveWait } from "@/lib/data/save-result";

type SaveNoticeProps = {
  /** por que as mudanças da fila não foram salvas */
  failure: SaveWait | null;
  sending: boolean;
  /** mudanças que o servidor recusou de vez */
  refusals: string[];
  onRetry: () => void;
  /** o aviso saiu da tela com o foco dentro dele */
  onFocusLost: () => void;
};

const Notice = ({ children, onFocusLost }: { children: ReactNode; onFocusLost: () => void }) => {
  const ref = useRef<HTMLDivElement>(null);
  const focusLost = useEffectEvent(onFocusLost);
  // ao sair, antes de o botão sumir da página: depois disso o foco já estaria no <body>
  useLayoutEffect(() => {
    const el = ref.current;
    return () => {
      if (el?.contains(document.activeElement)) focusLost();
    };
  }, []);
  return (
    <div ref={ref} className="border-b border-down/30 bg-down/10">
      <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-3 px-5 py-3 text-sm text-fg sm:px-8">
        {children}
      </div>
    </div>
  );
};

/** Aviso do que não foi salvo: a fila parada, com "Tentar de novo", e as mudanças recusadas pelo servidor. */
export const SaveNotice = ({ failure, sending, refusals, onRetry, onFocusLost }: SaveNoticeProps) => (
  // a região existe antes do aviso, para o leitor de tela anunciar
  <div role="alert">
    {failure && (
      <Notice onFocusLost={onFocusLost}>
        <p className="min-w-0">{SAVE_WAIT_MESSAGES[failure]}</p>
        <button
          type="button"
          aria-disabled={sending || undefined}
          onClick={() => !sending && onRetry()}
          className={buttonClasses("outline", "h-10")}
        >
          {sending ? "Tentando…" : "Tentar de novo"}
        </button>
      </Notice>
    )}
    {refusals.length > 0 && (
      <Notice onFocusLost={onFocusLost}>
        <div className="flex min-w-0 flex-col gap-1">
          {refusals.map((message) => (
            <p key={message}>{message}</p>
          ))}
        </div>
        <button type="button" onClick={() => window.location.reload()} className={buttonClasses("outline", "h-10")}>
          Recarregar
        </button>
      </Notice>
    )}
  </div>
);
