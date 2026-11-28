import { DownloadSimpleIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { useInstallPrompt } from "@/hooks/use-install-prompt";

/** No cabeçalho: só aparece quando o navegador deixa instalar por um botão. */
export const InstallButton = () => {
  const { state, install } = useInstallPrompt();
  if (state !== "available") return null;
  return (
    <button
      type="button"
      onClick={install}
      aria-label="Instalar o app"
      title="Instalar o app"
      className="inline-flex size-11 items-center justify-center rounded-xl border border-line bg-surface text-fg transition-colors hover:bg-raised"
    >
      <DownloadSimpleIcon size={18} aria-hidden="true" />
    </button>
  );
};

const MESSAGES = {
  installed: "O FIInance já está instalado e aberto como app neste aparelho.",
  ios: "No iPhone ou iPad, abra no Safari, toque em Compartilhar e depois em Adicionar à Tela de Início.",
  unsupported:
    "Abra no Chrome ou no Edge (computador ou Android) e use o botão de instalar, ou o Safari no iPhone. Se o botão não aparecer, procure “Instalar app” no menu do navegador.",
} as const;

/** Na página da conta: como instalar em cada navegador. */
export const InstallCard = () => {
  const { state, install } = useInstallPrompt();
  return (
    <Card className="flex flex-col gap-4">
      <CardTitle>Instalar o app</CardTitle>
      <p className="text-sm text-muted">
        Instalado, o FIInance abre numa janela própria, com ícone na tela inicial ou na barra de tarefas.
      </p>
      {state === "available" ? (
        <div>
          <Button onClick={install}>
            <DownloadSimpleIcon size={16} aria-hidden="true" /> Instalar o FIInance
          </Button>
        </div>
      ) : (
        <p className="rounded-[14px] border border-line p-4 text-sm text-fg-soft">{MESSAGES[state]}</p>
      )}
    </Card>
  );
};
