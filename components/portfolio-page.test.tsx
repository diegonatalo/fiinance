import { render, screen } from "@testing-library/react";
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
