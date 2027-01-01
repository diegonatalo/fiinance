import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const authClient = vi.hoisted(() => ({
  signUp: { email: vi.fn() },
  signIn: { email: vi.fn() },
  sendVerificationEmail: vi.fn(),
  requestPasswordReset: vi.fn(),
}));
vi.mock("@/lib/auth-client", () => ({ authClient }));

import { AuthScreen } from "@/components/auth-screen";
import { ForgotPasswordScreen } from "@/components/forgot-password-screen";
import { ResetPasswordScreen } from "@/components/reset-password-screen";

/* A página pedida antes de entrar (`?de=`) acompanha a pessoa por todas as telas de conta. */

const QUERY = "?de=%2Fapp%2Fcarteira";
const at = (path: string) => window.history.replaceState(null, "", path);
const link = (name: string) => screen.getByRole("link", { name });
const click = (name: string) => userEvent.click(screen.getByRole("button", { name }));
const type = (label: string, text: string) => userEvent.type(screen.getByLabelText(label), text);

beforeEach(() => {
  for (const call of [authClient.signUp.email, authClient.sendVerificationEmail, authClient.requestPasswordReset]) {
    call.mockResolvedValue({ error: null });
  }
});
afterEach(() => {
  at("/");
  vi.clearAllMocks();
});

describe("página de destino entre as telas de conta", () => {
  it("entrar: os links para criar a conta e para trocar a senha levam o destino", () => {
    at(`/entrar${QUERY}`);
    render(<AuthScreen mode="sign-in" />);
    expect(link("Criar conta")).toHaveAttribute("href", `/cadastro${QUERY}`);
    expect(link("Esqueci minha senha")).toHaveAttribute("href", `/recuperar-senha${QUERY}`);
  });

  it("criar conta: o link do e-mail, o reenvio e a volta para entrar levam o destino", async () => {
    at(`/cadastro${QUERY}`);
    render(<AuthScreen mode="sign-up" />);
    expect(link("Entrar")).toHaveAttribute("href", `/entrar${QUERY}`);
    await type("Nome", "Ana");
    await type("E-mail", "ana@exemplo.com");
    await type("Senha", "senha-de-teste-123");
    await click("Criar conta");
    const callbackURL = `/confirmar-email${QUERY}`;
    expect(authClient.signUp.email).toHaveBeenCalledWith(expect.objectContaining({ callbackURL }));
    await userEvent.click(await screen.findByRole("button", { name: "Reenviar e-mail" }));
    expect(authClient.sendVerificationEmail).toHaveBeenCalledWith({ email: "ana@exemplo.com", callbackURL });
    expect(link("Voltar para entrar")).toHaveAttribute("href", `/entrar${QUERY}`);
  });

  it("esqueci minha senha: o link do e-mail e a volta levam o destino", async () => {
    at(`/recuperar-senha${QUERY}`);
    render(<ForgotPasswordScreen />);
    expect(link("Voltar para entrar")).toHaveAttribute("href", `/entrar${QUERY}`);
    await type("E-mail", "ana@exemplo.com");
    await click("Enviar link");
    expect(authClient.requestPasswordReset).toHaveBeenCalledWith({
      email: "ana@exemplo.com",
      redirectTo: `/redefinir-senha${QUERY}`,
    });
  });

  it("senha nova com o link vencido: pedir outro leva o destino", () => {
    at(`/redefinir-senha${QUERY}&error=INVALID_TOKEN`);
    render(<ResetPasswordScreen />);
    expect(link("Pedir um link novo")).toHaveAttribute("href", `/recuperar-senha${QUERY}`);
  });

  it.each(["", "?de=https%3A%2F%2Foutro.test", "?de=%2F%2Foutro.test", "?de=%2Fentrar"])(
    "sem destino, ou com um que não é do app (%s), os links saem limpos",
    (query) => {
      at(`/entrar${query}`);
      render(<AuthScreen mode="sign-in" />);
      expect(link("Criar conta")).toHaveAttribute("href", "/cadastro");
    },
  );
});
