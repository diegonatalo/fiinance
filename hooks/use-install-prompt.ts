import { useSyncExternalStore } from "react";
import { INSTALL_PROMPT_GLOBAL, installState, type InstallState } from "@/lib/install";

/** O evento do Chrome e do Edge; ainda não está nos tipos do TypeScript. */
type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

type InstallWindow = Window & { [INSTALL_PROMPT_GLOBAL]?: InstallPromptEvent | null };

const STANDALONE_QUERY = "(display-mode: standalone)";

const savedPrompt = () => (window as InstallWindow)[INSTALL_PROMPT_GLOBAL] ?? null;

function subscribe(onChange: () => void) {
  const media = window.matchMedia(STANDALONE_QUERY);
  const installed = () => {
    (window as InstallWindow)[INSTALL_PROMPT_GLOBAL] = null;
    onChange();
  };
  window.addEventListener("fiinance:installable", onChange);
  window.addEventListener("appinstalled", installed);
  media.addEventListener("change", onChange);
  return () => {
    window.removeEventListener("fiinance:installable", onChange);
    window.removeEventListener("appinstalled", installed);
    media.removeEventListener("change", onChange);
  };
}

function snapshot(): InstallState {
  return installState({
    standalone:
      window.matchMedia(STANDALONE_QUERY).matches || (navigator as Navigator & { standalone?: boolean }).standalone === true,
    hasPrompt: savedPrompt() !== null,
    userAgent: navigator.userAgent,
    touchPoints: navigator.maxTouchPoints ?? 0,
  });
}

/** No servidor não dá para saber: nada de botão até a hidratação. */
const serverSnapshot = (): InstallState => "unsupported";

/**
 * Se dá para instalar o app neste navegador e a ação de instalar. `install`
 * abre a janela do próprio navegador; o evento só vale uma vez.
 */
export function useInstallPrompt() {
  const state = useSyncExternalStore(subscribe, snapshot, serverSnapshot);

  async function install() {
    const prompt = savedPrompt();
    if (!prompt) return;
    await prompt.prompt();
    await prompt.userChoice;
    (window as InstallWindow)[INSTALL_PROMPT_GLOBAL] = null;
    window.dispatchEvent(new Event("fiinance:installable"));
  }

  return { state, install };
}
