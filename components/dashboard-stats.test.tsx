import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DashboardStats } from "@/components/dashboard-stats";
import { calculateSummary, furthestBelowTarget, positionRows } from "@/lib/summary";
import type { Asset } from "@/types/fii";

const visc = (shares: number): Asset => ({
  id: "v",
  ticker: "VISC11",
  type: "tijolo",
  segment: "shoppings",
  risk: null,
  shares,
  averagePrice: 100,
  lastDividend: 1,
  rating: 5,
});

const setup = (assets: Asset[]) =>
  render(
    <DashboardStats
      fundCount={assets.length}
      summary={calculateSummary(assets)}
      paperShare={0}
      behind={furthestBelowTarget(positionRows(assets))}
    />,
  );

describe("DashboardStats", () => {
  it("sem fundos, convida a cadastrar e não fala em meta atingida", () => {
    setup([]);
    expect(screen.getByText(/Sua carteira está vazia/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Cadastrar fundo" })).toBeInTheDocument();
    expect(screen.queryByText(/na meta ou acima/)).toBeNull();
    expect(screen.getByText("sem fundos na carteira")).toBeInTheDocument();
  });

  it("com fundos sem cotas, convida a informar as cotas", () => {
    setup([visc(0)]);
    expect(screen.queryByText(/carteira está vazia/)).toBeNull();
    expect(screen.getByText(/ainda estão sem cotas/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Informar as cotas" })).toHaveAttribute("href", "/app/carteira");
  });

  it("com cotas, só os números", () => {
    setup([visc(10)]);
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.getByText("todos na meta ou acima")).toBeInTheDocument();
  });
});
