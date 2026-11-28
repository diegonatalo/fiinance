import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { DonutChart } from "./donut-chart";

const slices = [
  { name: "logístico", amount: 1500 },
  { name: "híbrido", amount: 500 },
];

const setup = () =>
  render(<DonutChart title="Tijolo por segmento" slices={slices} color={() => "red"} empty="Nada aqui." />);

describe("DonutChart", () => {
  it("a legenda mostra nome, % e valor de cada fatia", () => {
    setup();
    const figure = screen.getByRole("figure");
    expect(figure).toHaveTextContent("Logístico75,0%R$ 1.500,00");
    expect(figure).toHaveTextContent("Híbrido25,0%R$ 500,00");
  });

  it("o centro mostra sempre o total, mesmo com o mouse numa fatia", async () => {
    setup();
    expect(screen.getByText("R$ 2.000,00")).toBeInTheDocument();
    await userEvent.hover(screen.getByText("Híbrido"));
    expect(screen.getByText("R$ 2.000,00")).toBeInTheDocument();
    // a linha sob o mouse fica marcada e as outras apagadas
    expect(screen.getByText("Híbrido").closest("li")).toHaveClass("bg-raised");
    expect(screen.getByText("Logístico").closest("li")).toHaveClass("opacity-50");
  });

  it("sem nada investido, mostra o aviso", () => {
    render(<DonutChart title="Papel por risco" slices={[]} color={() => "red"} empty="Nada aqui." />);
    expect(screen.getByText("Nada aqui.")).toBeInTheDocument();
  });
});
