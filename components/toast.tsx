import { CheckCircleIcon } from "@phosphor-icons/react";
import { useEffect, useId, useRef, useState } from "react";
import type { ToastAction } from "@/hooks/use-toast";

/** Aviso simples: só confirma o que aconteceu. */
export const TOAST_MS = 2400;
/** Aviso com ação ("Desfazer"): tempo de sobra para chegar ao botão (e pausa com foco ou mouse). */
export const TOAST_ACTION_MS = 20_000;

export type ToastState = {
  /** Muda a cada aviso, para o cartão (e o tempo dele) recomeçar. */
  id: number;
  message: string;
  action?: ToastAction;
};

type ToastProps = {
  toast: ToastState | null;
  onDone: (id: number) => void;
};

/**
 * A região `role="status"` fica sempre montada (vazia sem aviso): o leitor de tela só
 * lê o que muda dentro de uma região que já estava na página.
 */
export const Toast = ({ toast, onDone }: ToastProps) => (
  <div role="status">{toast && <ToastCard key={toast.id} toast={toast} onDone={onDone} />}</div>
);

const ToastCard = ({ toast, onDone }: { toast: ToastState; onDone: (id: number) => void }) => {
  const { id, message, action } = toast;
  const messageId = useId();
  const actionRef = useRef<HTMLButtonElement>(null);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const paused = hovered || focused;

  // o aviso com ação leva o foco ao botão: quem acabou de excluir pelo teclado (ou com o
  // botão sumindo junto com a linha) chega ao "Desfazer" sem procurar, e o foco não cai no <body>
  useEffect(() => {
    if (action) actionRef.current?.focus();
  }, [action]);

  // com foco ou mouse em cima, o aviso espera; ao sair, o tempo recomeça
  useEffect(() => {
    if (paused) return;
    const t = setTimeout(() => onDone(id), action ? TOAST_ACTION_MS : TOAST_MS);
    return () => clearTimeout(t);
  }, [paused, id, action, onDone]);

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false);
      }}
      className="fixed bottom-[calc(5.5rem+env(safe-area-inset-bottom))] left-1/2 z-50 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3 text-sm font-medium text-fg shadow-xl md:bottom-6"
    >
      <CheckCircleIcon size={18} className="shrink-0 text-up" aria-hidden="true" />
      <span id={messageId}>{message}</span>
      {action && (
        <button
          ref={actionRef}
          onClick={() => {
            action.onClick();
            onDone(id);
          }}
          type="button"
          aria-describedby={messageId}
          className="shrink-0 rounded-lg px-2 py-1 font-semibold text-paper-strong hover:bg-paper/10"
        >
          {action.label}
        </button>
      )}
    </div>
  );
};
