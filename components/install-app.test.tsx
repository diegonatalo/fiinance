import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { INSTALL_PROMPT_GLOBAL } from "@/lib/install";
import { InstallButton, InstallCard } from "./install-app";

type Global = Record<string, unknown>;

/** Simula o script do layout: o navegador avisou que dá para instalar. */
const offerInstall = (outcome: "accepted" | "dismissed" = "accepted") => {
  const prompt = vi.fn().mockResolvedValue(undefined);
  act(() => {
    (window as unknown as Global)[INSTALL_PROMPT_GLOBAL] = { prompt, userChoice: Promise.resolve({ outcome }) };
    window.dispatchEvent(new Event("fiinance:installable"));
  });
  return prompt;
};

afterEach(() => {
  delete (window as unknown as Global)[INSTALL_PROMPT_GLOBAL];
  vi.restoreAllMocks();
});

describe("InstallButton", () => {
  it("só aparece quando o navegador deixa instalar e abre a janela dele", async () => {
    render(<InstallButton />);
    expect(screen.queryByRole("button", { name: "Instalar o app" })).toBeNull();

    const prompt = offerInstall();
    await userEvent.click(screen.getByRole("button", { name: "Instalar o app" }));
    expect(prompt).toHaveBeenCalled();
    // o evento só vale uma vez: o botão some
    expect(screen.queryByRole("button", { name: "Instalar o app" })).toBeNull();
  });

  it("some depois que o app é instalado", () => {
    render(<InstallButton />);
    offerInstall();
    expect(screen.getByRole("button", { name: "Instalar o app" })).toBeInTheDocument();
    act(() => {
      window.dispatchEvent(new Event("appinstalled"));
    });
    expect(screen.queryByRole("button", { name: "Instalar o app" })).toBeNull();
  });
});

describe("InstallCard", () => {
  it("sem o aviso do navegador, explica onde instalar", () => {
    render(<InstallCard />);
    expect(screen.getByText(/Abra no Chrome ou no Edge/)).toBeInTheDocument();
  });

  it("no iPhone, ensina o caminho pelo Compartilhar", () => {
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)");
    render(<InstallCard />);
    expect(screen.getByText(/Adicionar à Tela de Início/)).toBeInTheDocument();
  });

  it("com o aviso do navegador, mostra o botão de instalar", () => {
    render(<InstallCard />);
    offerInstall();
    expect(screen.getByRole("button", { name: /Instalar o FIInance/ })).toBeInTheDocument();
  });
});
