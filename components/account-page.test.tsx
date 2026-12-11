import { render, screen } from "@testing-library/react";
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
vi.mock("@/lib/data/actions", () => ({ exportMyData: vi.fn() }));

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
