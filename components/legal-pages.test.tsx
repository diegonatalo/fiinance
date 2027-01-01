import { render, screen } from "@testing-library/react";
import { getCookies } from "better-auth/cookies";
import { describe, expect, it } from "vitest";
import { PrivacyPage } from "@/components/legal-pages";
import { SITE_URL } from "@/lib/site";

describe("PrivacyPage", () => {
  it("diz que o Resend recebe o e-mail, e não o nome, que os e-mails da conta não levam", () => {
    render(<PrivacyPage />);
    const resend = screen.getByText("Resend").closest("p");
    expect(resend).toHaveTextContent("Ele recebe só o seu e-mail e o conteúdo dessas mensagens");
    expect(resend).not.toHaveTextContent(/nome/);
  });

  it("cita o cookie de sessão com o nome que ele tem no site publicado e num endereço local", () => {
    render(<PrivacyPage />);
    for (const baseURL of [SITE_URL, "http://localhost:3000"]) {
      expect(screen.getByText(getCookies({ baseURL }).sessionToken.name)).toBeInTheDocument();
    }
  });

  it("descreve a contagem de e-mails por endereço e quando ela some", () => {
    render(<PrivacyPage />);
    const item = screen.getByText("Contagem de e-mails enviados para cada endereço:").closest("li");
    expect(item).toHaveTextContent(/hash/);
    expect(item).toHaveTextContent(/ou na hora, se você excluir a conta/);
  });

  it("diz que o vencido sai no primeiro login depois do prazo, como em lib/auth-cleanup.ts", () => {
    render(<PrivacyPage />);
    expect(screen.getByText("Limpeza automática:").closest("p")).toHaveTextContent(
      /no máximo uma vez por hora.*no primeiro login de qualquer pessoa depois do prazo/,
    );
    expect(screen.queryByText(/apagad[ao]s? automaticamente|some sozinho em 1 dia/)).toBeNull();
  });
});
