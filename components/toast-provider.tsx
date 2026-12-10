import { useCallback, useRef, useState, type ReactNode } from "react";
import { Toast, type ToastState } from "./toast";
import { ToastContext, type ToastAction } from "@/hooks/use-toast";

export const ToastProvider = ({ children }: { children: ReactNode }) => {
  const [toast, setToast] = useState<ToastState | null>(null);
  const nextId = useRef(0);

  const notify = useCallback((message: string, action?: ToastAction) => {
    nextId.current += 1;
    setToast({ id: nextId.current, message, action });
  }, []);
  // só fecha o aviso que acabou: um "Desfazer" que avisa de novo não apaga o aviso novo
  const dismiss = useCallback((id: number) => setToast((current) => (current?.id === id ? null : current)), []);

  return (
    <ToastContext value={notify}>
      {children}
      <Toast toast={toast} onDone={dismiss} />
    </ToastContext>
  );
};
