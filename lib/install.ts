/*
 * Instalar o app (PWA). Chrome, Edge e Android avisam que dá para instalar com o
 * evento `beforeinstallprompt`; o Safari do iPhone não tem esse evento, e a
 * instalação é pelo menu Compartilhar. Pura: o hook `use-install-prompt` lê o navegador.
 */

/** Onde o script do layout guarda o evento, se ele chegar antes do React. */
export const INSTALL_PROMPT_GLOBAL = "__fiinanceInstallPrompt";

/**
 * Script inline do layout: segura o evento desde o carregamento (ele pode
 * disparar antes da hidratação) e avisa o app quando ele chega.
 */
export const installCaptureScript = (): string =>
  `window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();` +
  `window[${JSON.stringify(INSTALL_PROMPT_GLOBAL)}]=e;` +
  `window.dispatchEvent(new Event("fiinance:installable"));});`;

/**
 * - available: o navegador deixa instalar por um botão;
 * - ios: só pelo menu Compartilhar > Adicionar à Tela de Início;
 * - installed: já está aberto como app;
 * - unsupported: o navegador não oferece (ou ainda não ofereceu) a instalação.
 */
export type InstallState = "available" | "ios" | "installed" | "unsupported";

export type InstallEnvironment = {
  /** aberto como app instalado (`display-mode: standalone`) */
  standalone: boolean;
  /** o navegador mandou o `beforeinstallprompt` */
  hasPrompt: boolean;
  userAgent: string;
  /** `navigator.maxTouchPoints`: o iPad se apresenta como Mac */
  touchPoints: number;
};

export function isIos(userAgent: string, touchPoints: number): boolean {
  return /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && touchPoints > 1);
}

export function installState(env: InstallEnvironment): InstallState {
  if (env.standalone) return "installed";
  if (env.hasPrompt) return "available";
  if (isIos(env.userAgent, env.touchPoints)) return "ios";
  return "unsupported";
}
