import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { AppShell } from "@/components/app-shell";
import { AccountContext } from "@/hooks/use-account";
import type { Portfolio } from "@/hooks/use-portfolio";
import { PortfolioContext } from "@/hooks/use-portfolio-context";
import { SAVE_WAIT_MESSAGES, tickerTakenMessage } from "@/lib/data/save-result";
import type { EditConflict } from "@/lib/edit-conflict";

vi.mock("next/navigation", () => ({ usePathname: () => "/app/carteira" }));

const conflict: EditConflict = {
  ticker: "HGLG11",
  fields: [
    { label: "Cotas", typed: "120", saved: "150" },
    { label: "Nota", typed: "9", saved: "5" },
  ],
};

const Shell = ({ initial = [], ...state }: { initial?: EditConflict[] } & Partial<Portfolio>) => {
  const [conflicts, setConflicts] = useState(initial);
  const portfolio = {
    assets: [],
    saving: false,
    saveFailure: null,
    sending: false,
    refusals: [],
    retrySaves: vi.fn(),
    conflicts,
    dismissConflicts: () => setConflicts([]),
    ...state,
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
    const alert = screen.getByText(/mudou em outro aparelho/).closest<HTMLElement>("[role=alert]")!;
    expect(alert).toHaveTextContent("HGLG11 mudou em outro aparelho ou aba, e a sua mudança não foi salva.");
    expect(within(alert).getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "Cotas: você informou 120; está salvo 150.",
      "Nota: você informou 9; está salvo 5.",
    ]);
    await userEvent.click(within(alert).getByRole("button", { name: "Entendi" }));
    // a região continua na página, vazia, e o foco não cai no <body>
    expect(alert).toBeInTheDocument();
    expect(alert).toBeEmptyDOMElement();
    expect(screen.getByRole("main")).toHaveFocus();
  });
});

describe("AppShell: mudança que ainda não foi salva", () => {
  it("oferece tentar de novo, não repete durante o envio e, ao salvar, leva o foco para a tela", async () => {
    const retrySaves = vi.fn();
    const failed = { saving: true, saveFailure: "network", retrySaves } as const;
    const { rerender } = render(<Shell {...failed} />);
    expect(screen.getByText(SAVE_WAIT_MESSAGES.network).closest("[role=alert]")).not.toBeNull();
    expect(screen.queryByRole("button", { name: "Recarregar" })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
    expect(retrySaves).toHaveBeenCalledOnce();

    rerender(<Shell {...failed} sending />);
    const sending = screen.getByRole("button", { name: "Tentando…" });
    expect(sending).toHaveFocus();
    await userEvent.click(sending);
    expect(retrySaves).toHaveBeenCalledOnce();

    rerender(<Shell />);
    expect(screen.queryByText(SAVE_WAIT_MESSAGES.network)).toBeNull();
    expect(screen.getByRole("main")).toHaveFocus();
  });

  it("mostra o que o servidor recusou de vez, com o ticker", () => {
    render(<Shell refusals={[tickerTakenMessage("KNRI11")]} />);
    expect(screen.getByText(/^KNRI11 já está na sua carteira/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Recarregar" })).toBeInTheDocument();
  });
});
