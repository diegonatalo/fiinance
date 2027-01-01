import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DiversificationCards } from "@/components/diversification-card";
import { FeatureBento } from "@/components/landing/feature-bento";

describe("FeatureBento", () => {
  it("desenha e descreve os mesmos donuts que o painel tem", () => {
    const { unmount } = render(<DiversificationCards assets={[]} />);
    const donuts = screen.getAllByRole("figure").length;
    unmount();

    render(<FeatureBento />);
    const card = screen.getByRole("heading", { name: "Diversificação em donuts" }).closest("li")!;
    expect(card.querySelectorAll("svg")).toHaveLength(donuts);
    expect(card).toHaveTextContent("Tijolo por segmento e papel por risco.");
  });
});
