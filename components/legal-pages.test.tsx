import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PrivacyPage } from "@/components/legal-pages";

describe("PrivacyPage", () => {
  it("diz que o Resend recebe o e-mail, e não o nome, que os e-mails da conta não levam", () => {
    render(<PrivacyPage />);
    const resend = screen.getByText("Resend").closest("p");
    expect(resend).toHaveTextContent("Ele recebe só o seu e-mail e o conteúdo dessas mensagens");
    expect(resend).not.toHaveTextContent(/nome/);
  });
});
