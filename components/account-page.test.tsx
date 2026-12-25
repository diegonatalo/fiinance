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

const assign = vi.fn();

const setup = () =>
  render(
    <ToastContext value={vi.fn()}>
      <AccountContext value={{ id: "ana", name: "Ana", email: "ana@exemplo.com" }}>
        <RenameAccountContext value={vi.fn()}>
          <AccountPage />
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
