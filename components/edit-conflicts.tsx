import { buttonClasses } from "@/components/ui/button";
import type { EditConflict } from "@/lib/edit-conflict";

type EditConflictsProps = {
  conflicts: EditConflict[];
  onDismiss: () => void;
};

/**
 * Aviso das edições que não foram salvas porque o fundo mudou em outro aparelho ou aba, com
 * o que a pessoa tinha digitado. Fica na tela até ela fechar.
 */
export const EditConflicts = ({ conflicts, onDismiss }: EditConflictsProps) => (
  // a região existe antes do aviso, para o leitor de tela anunciar
  <div role="alert">
    {conflicts.length > 0 && (
      <div className="border-b border-down/30 bg-down/10">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-3 px-5 py-3 text-sm text-fg sm:px-8">
          <div className="flex min-w-0 flex-col gap-3">
            {conflicts.map((conflict, i) => (
              <div key={i} className="flex flex-col gap-1">
                <p>
                  {conflict.ticker} mudou em outro aparelho ou aba, e a sua mudança não foi salva. A carteira já mostra o
                  que está salvo. Se a sua mudança ainda vale, edite o fundo de novo.
                </p>
                <ul className="list-disc pl-5">
                  {conflict.fields.map((field) => (
                    <li key={field.label}>
                      {field.label}: você informou {field.typed}; está salvo {field.saved}.
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <button type="button" onClick={onDismiss} className={buttonClasses("outline", "h-10")}>
            Entendi
          </button>
        </div>
      </div>
    )}
  </div>
);
