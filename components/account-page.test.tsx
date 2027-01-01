import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AccountContext, RenameAccountContext } from "@/hooks/use-account";
import { ToastContext } from "@/hooks/use-toast";

const authClient = vi.hoisted(() => ({
  signOut: vi.fn(),
  revokeOtherSessions: vi.fn(),
  deleteUser: vi.fn(),
  updateUser: vi.fn(),
}));
vi.mock("@/lib/auth-client", () => ({ authClient }));
const exportMyData = vi.hoisted(() => vi.fn());
vi.mock("@/lib/data/actions", () => ({ exportMyData }));

import { AccountPage } from "@/components/account-page";
import { PortfolioContext } from "@/hooks/use-portfolio-context";
import type { Portfolio } from "@/hooks/use-portfolio";

const flushSaves = vi.fn(async () => true);
const discardSaves = vi.fn();

const assign = vi.fn();
const notify = vi.fn();

const setup = () =>
  render(
    <ToastContext value={notify}>
      <AccountContext value={{ id: "ana", name: "Ana", email: "ana@exemplo.com" }}>
        <RenameAccountContext value={vi.fn()}>
          <PortfolioContext value={{ flushSaves, discardSaves } as unknown as Portfolio}>
            <AccountPage />
          </PortfolioContext>
        </RenameAccountContext>
      </AccountContext>
    </ToastContext>,
  );

beforeEach(() => {
  vi.stubGlobal("location", { ...window.location, origin: "http://localhost:3000", assign });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("AccountPage: sair", () => {
  it("sair encerra só esta sessão e volta para a página inicial", async () => {
    authClient.signOut.mockResolvedValue({ error: null });
    setup();
    await userEvent.click(screen.getByRole("button", { name: "Sair" }));
    expect(authClient.signOut).toHaveBeenCalled();
    expect(authClient.revokeOtherSessions).not.toHaveBeenCalled();
    expect(assign).toHaveBeenCalledWith(new URL("http://localhost:3000/"));
  });

  it("com mudanças que não dá para salvar, pergunta antes de encerrar a sessão", async () => {
    authClient.signOut.mockResolvedValue({ error: null });
    flushSaves.mockResolvedValueOnce(false).mockResolvedValueOnce(false);
    setup();
    await userEvent.click(screen.getByRole("button", { name: "Sair" }));
    await userEvent.click(await screen.findByRole("button", { name: "Continuar na conta" }));
    expect(authClient.signOut).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole("button", { name: "Sair" }));
    await userEvent.click(await screen.findByRole("button", { name: "Sair sem salvar" }));
    expect(authClient.signOut).toHaveBeenCalledOnce();
    // sem o que salvar, o navegador não pergunta de novo
    expect(discardSaves).toHaveBeenCalled();
    expect(assign).toHaveBeenCalledWith(new URL("http://localhost:3000/"));
  });

  it("sair de todos os aparelhos encerra os outros e depois este", async () => {
    authClient.revokeOtherSessions.mockResolvedValue({ error: null });
    authClient.signOut.mockResolvedValue({ error: null });
    setup();
    await userEvent.click(screen.getByRole("button", { name: "Sair de todos os aparelhos" }));
    expect(authClient.revokeOtherSessions).toHaveBeenCalled();
    expect(authClient.signOut).toHaveBeenCalled();
    expect(assign).toHaveBeenCalledWith(new URL("http://localhost:3000/"));
  });

  it("se não der para encerrar os outros aparelhos, avisa e continua na conta", async () => {
    authClient.revokeOtherSessions.mockRejectedValue(new Error("offline"));
    setup();
    await userEvent.click(screen.getByRole("button", { name: "Sair de todos os aparelhos" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível sair.");
    expect(authClient.signOut).not.toHaveBeenCalled();
    expect(assign).not.toHaveBeenCalled();
  });
});

describe("AccountPage: baixar os dados", () => {
  const click = (name: string) => userEvent.click(screen.getByRole("button", { name }));

  beforeEach(() => {
    exportMyData.mockResolvedValue({});
    vi.stubGlobal("URL", Object.assign(URL, { createObjectURL: () => "blob:x", revokeObjectURL: vi.fn() }));
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  });

  it("espera o que ainda está sendo salvo, para o arquivo não sair sem isso", async () => {
    let finish: (saved: boolean) => void = () => {};
    flushSaves.mockReturnValueOnce(new Promise((resolve) => (finish = resolve)));
    setup();
    await click("Baixar meus dados");
    expect(flushSaves).toHaveBeenCalledOnce();
    expect(exportMyData).not.toHaveBeenCalled();
    finish(true);
    await waitFor(() => expect(notify).toHaveBeenCalledWith("Seus dados foram baixados"));
  });

  it("com mudanças que não dá para salvar, avisa antes e não diz que o arquivo está completo", async () => {
    flushSaves.mockResolvedValueOnce(false).mockResolvedValueOnce(false);
    setup();
    await click("Baixar meus dados");
    expect(await screen.findByRole("dialog", { name: "Baixar sem as últimas mudanças?" })).toBeInTheDocument();
    await click("Cancelar");
    expect(exportMyData).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Baixar meus dados" })).toHaveFocus();

    await click("Baixar meus dados");
    await userEvent.click(await screen.findByRole("button", { name: "Baixar assim mesmo" }));
    await waitFor(() => expect(notify).toHaveBeenCalledWith("Seus dados foram baixados, sem as últimas mudanças"));
    expect(notify).toHaveBeenCalledOnce();
  });

  it("se o arquivo não sai com mudanças por salvar, não manda recarregar, o que as perderia", async () => {
    flushSaves.mockResolvedValueOnce(false);
    exportMyData.mockRejectedValue(new Error("offline"));
    setup();
    await click("Baixar meus dados");
    await userEvent.click(await screen.findByRole("button", { name: "Baixar assim mesmo" }));
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Não foi possível baixar seus dados.");
    expect(alert).not.toHaveTextContent(/recarregue/i);
  });
});

describe("AccountPage: o foco não se perde durante a operação", () => {
  it("depois de baixar os dados, continua no botão, que não baixa duas vezes", async () => {
    let answer: (file: unknown) => void = () => {};
    exportMyData.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    vi.stubGlobal("URL", Object.assign(URL, { createObjectURL: () => "blob:x", revokeObjectURL: vi.fn() }));
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    setup();
    const button = screen.getByRole("button", { name: "Baixar meus dados" });
    await userEvent.click(button);
    expect(button).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(button);
    expect(exportMyData).toHaveBeenCalledOnce();
    answer({});
    await waitFor(() => expect(button).not.toHaveAttribute("aria-disabled"));
    expect(button).toHaveFocus();
  });

  it("com a senha errada na exclusão, volta ao botão de excluir", async () => {
    authClient.deleteUser.mockResolvedValue({ error: { code: "INVALID_PASSWORD" } });
    setup();
    const button = screen.getByRole("button", { name: "Excluir conta" });
    await userEvent.click(button);
    const dialog = within(screen.getByRole("dialog"));
    await userEvent.type(dialog.getByLabelText("Sua senha"), "errada");
    await userEvent.click(dialog.getByRole("button", { name: "Excluir conta" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Senha incorreta.");
    expect(button).toHaveFocus();
  });
});

describe("AccountPage: salvar o nome", () => {
  const rename = async () => {
    setup();
    const field = screen.getByLabelText("Seu nome");
    await userEvent.clear(field);
    await userEvent.type(field, "Ana Souza");
    await userEvent.click(screen.getByRole("button", { name: "Salvar nome" }));
  };

  it("diz ao servidor de qual conta é a tela", async () => {
    authClient.updateUser.mockResolvedValue({ error: null });
    await rename();
    expect(authClient.updateUser).toHaveBeenCalledWith({
      name: "Ana Souza",
      fetchOptions: { headers: { "x-account-id": "ana" } },
    });
  });

  it("se outra conta entrou neste navegador, explica por que não salvou", async () => {
    authClient.updateUser.mockResolvedValue({ error: { code: "ACCOUNT_CHANGED" } });
    await rename();
    expect(await screen.findByText(/Outra conta entrou neste navegador/)).toBeInTheDocument();
  });
});
