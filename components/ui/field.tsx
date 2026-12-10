"use client";

import { createContext, useContext, useId, type ReactNode } from "react";

type FieldContextValue = {
  /** id da mensagem de erro ou da dica, para o `aria-describedby` do campo */
  describedBy?: string;
  invalid: boolean;
  /** campo obrigatório: vira `aria-required` no campo */
  required?: boolean;
};

const FieldContext = createContext<FieldContextValue>({ invalid: false });

/** O que o `Field` em volta diz ao campo: se tem erro e qual texto o descreve. */
export const useFieldContext = () => useContext(FieldContext);

type FieldProps = {
  label: string;
  error?: string;
  hint?: string;
  /** Mostra o asterisco no rótulo (explicado no formulário) e marca o campo com `aria-required`. */
  required?: boolean;
  children: ReactNode;
};

export const Field = ({ label, error, hint, required, children }: FieldProps) => {
  const id = useId();
  const message = error || hint;
  const messageId = message ? `${id}-${error ? "error" : "hint"}` : undefined;

  // content-start: numa linha esticada pela vizinha, o espaço sobra embaixo, e não entre o rótulo e o campo.
  // A mensagem fica fora do <label> para não entrar no nome do campo; ela é ligada por aria-describedby.
  return (
    <div className="grid content-start gap-2">
      <label className="grid gap-2">
        <span className="text-[13px] text-muted">
          {label}
          {required && (
            <span aria-hidden="true" className="text-down">
              {" "}*
            </span>
          )}
        </span>
        <FieldContext.Provider value={{ describedBy: messageId, invalid: !!error, required }}>{children}</FieldContext.Provider>
      </label>
      {message && (
        <span id={messageId} className={error ? "text-xs text-down" : "text-xs text-subtle"}>
          {message}
        </span>
      )}
    </div>
  );
};
