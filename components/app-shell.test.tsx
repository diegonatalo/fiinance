import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { AppShell } from "@/components/app-shell";
import { AccountContext } from "@/hooks/use-account";
import type { Portfolio } from "@/hooks/use-portfolio";
import { PortfolioContext } from "@/hooks/use-portfolio-context";
import type { EditConflict } from "@/lib/edit-conflict";

vi.mock("next/navigation", () => ({ usePathname: () => "/app/carteira" }));

const conflict: EditConflict = {
  ticker: "HGLG11",
  fields: [
    { label: "Cotas", typed: "120", saved: "150" },
    { label: "Nota", typed: "9", saved: "5" },
  ],
};

const Shell = ({ initial }: { initial: EditConflict[] }) => {
  const [conflicts, setConflicts] = useState(initial);
  const portfolio = {
    assets: [],
    saving: false,
    saveError: null,
    conflicts,
    dismissConflicts: () => setConflicts([]),
  } as unknown as Portfolio;
  return (
    <AccountContext value={{ id: "u", name: "Ana", email: "ana@exemplo.test" }}>
      <PortfolioContext value={portfolio}>
        <AppShell>Tela</AppShell>
      </PortfolioContext>
    </AccountContext>
  );
};

describe("AppShell: edição que não foi salva porque o fundo mudou", () => {
  it("mostra o que a pessoa digitou ao lado do que está salvo, até ela fechar", async () => {
    render(<Shell initial={[conflict]} />);
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("HGLG11 mudou em outro aparelho ou aba, e a sua mudança não foi salva.");
    expect(within(alert).getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "Cotas: você informou 120; está salvo 150.",
      "Nota: você informou 9; está salvo 5.",
    ]);
    await userEvent.click(within(alert).getByRole("button", { name: "Entendi" }));
    // a região continua na página, vazia, e o foco não cai no <body>
    expect(screen.getByRole("alert")).toBeEmptyDOMElement();
    expect(screen.getByRole("main")).toHaveFocus();
  });
});
