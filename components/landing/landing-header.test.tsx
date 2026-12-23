import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LandingHeader } from "@/components/landing/landing-header";

describe("LandingHeader", () => {
  beforeEach(() => {
    // o jsdom não implementa scrollIntoView
    Element.prototype.scrollIntoView = vi.fn();
  });

  it("os links das seções são âncoras da própria página e levam o foco à seção", () => {
    render(
      <>
        <LandingHeader />
        <section id="recursos">Seção de recursos</section>
      </>,
    );
    const link = screen.getByRole("link", { name: "Recursos" });
    expect(link).toHaveAttribute("href", "#recursos");
    fireEvent.click(link);
    expect(screen.getByText("Seção de recursos")).toHaveFocus();
  });

  it("nas páginas legais não há links de seção", () => {
    render(<LandingHeader sections={false} />);
    expect(screen.queryByRole("navigation", { name: "Seções da página" })).toBeNull();
  });
});
