import { render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { ToastProvider } from "@/components/toast-provider";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { PortfolioPage } from "@/components/portfolio-page";
import type { Portfolio } from "@/hooks/use-portfolio";
import { PortfolioContext } from "@/hooks/use-portfolio-context";
import { ToastContext } from "@/hooks/use-toast";
import { calculateSummary } from "@/lib/summary";
import { LIMITS } from "@/lib/validation";
import type { Asset } from "@/types/fii";

const fund = (i: number): Asset => ({
  id: `a${i}`,
  ticker: `FUND${String(i % 100).padStart(2, "0")}`,
  type: "papel",
  segment: null,
  risk: "High Grade",
  shares: 1,
  averagePrice: 10,
  lastDividend: 0.1,
  rating: 5,
});

function setup(count: number) {
  const assets = Array.from({ length: count }, (_, i) => fund(i));
  const portfolio = {
    assets,
    summary: calculateSummary(assets),
    saving: false,
    saveError: null,
    tickerInUse: () => undefined,
    addAsset: vi.fn(),
    updateAsset: vi.fn(),
    removeAsset: vi.fn(),
    restoreAsset: vi.fn(),
  } as unknown as Portfolio;
  const notify = vi.fn();
  render(
    <ToastContext value={notify}>
      <PortfolioContext value={portfolio}>
        <PortfolioPage />
      </PortfolioContext>
    </ToastContext>,
  );
  return { notify };
}

describe("PortfolioPage: limite de fundos", () => {
  it("abre o cadastro enquanto há espaço na carteira", async () => {
    const { notify } = setup(LIMITS.assetsPerUser - 1);
    await userEvent.click(screen.getAllByRole("button", { name: "Novo fundo" })[0]);
    expect(screen.getByRole("dialog", { name: "Novo fundo" })).toBeInTheDocument();
    expect(notify).not.toHaveBeenCalled();
  });

  it("com a carteira cheia, avisa em vez de abrir o cadastro", async () => {
    const { notify } = setup(LIMITS.assetsPerUser);
    await userEvent.click(screen.getAllByRole("button", { name: "Novo fundo" })[0]);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(notify).toHaveBeenCalledWith(expect.stringContaining(`limite de ${LIMITS.assetsPerUser} fundos`));
  });
});

/** Carteira com estado de verdade: excluir tira o fundo e o "Desfazer" o devolve. */
const StatefulPortfolio = ({ initial }: { initial: Asset[] }) => {
  const [assets, setAssets] = useState(initial);
  const portfolio = {
    assets,
    summary: calculateSummary(assets),
    saving: false,
    saveError: null,
    tickerInUse: () => undefined,
    addAsset: vi.fn(),
    updateAsset: vi.fn(),
    removeAsset: (id: string) => {
      const asset = assets.find((a) => a.id === id) ?? null;
      setAssets((prev) => prev.filter((a) => a.id !== id));
      return asset;
    },
    restoreAsset: (asset: Asset) => {
      setAssets((prev) => [...prev, asset]);
      return true;
    },
  } as unknown as Portfolio;
  return (
    <PortfolioContext value={portfolio}>
      <PortfolioPage />
    </PortfolioContext>
  );
};

describe("PortfolioPage: excluir e desfazer", () => {
  it("o foco vai ao \"Desfazer\" ao excluir e volta ao fundo ao desfazer", async () => {
    render(
      <ToastProvider>
        <StatefulPortfolio initial={[fund(1), fund(2)]} />
      </ToastProvider>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Excluir FUND01" }));
    expect(screen.queryByRole("button", { name: "Excluir FUND01" })).toBeNull();
    const undo = screen.getByRole("button", { name: "Desfazer" });
    expect(undo).toHaveFocus();
    expect(screen.getAllByRole("status").some((region) => within(region).queryByText("FUND01 removido"))).toBe(true);

    await userEvent.click(undo);
    expect(screen.getByRole("button", { name: "Excluir FUND01" })).toBeInTheDocument();
    // jsdom não tem checkVisibility: vale o primeiro botão do fundo (o cartão do celular)
    expect(document.activeElement).toHaveAttribute("data-asset-focus", "a1");
  });
});
