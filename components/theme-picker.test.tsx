import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ThemePicker } from "./theme-picker";

const setup = (choice: "light" | "dark" | null) => {
  const handlers = { onChoose: vi.fn(), onFollowSystem: vi.fn() };
  render(<ThemePicker choice={choice} {...handlers} />);
  return handlers;
};

describe("ThemePicker", () => {
  it("marca a escolha salva, ou Sistema quando não há", () => {
    setup(null);
    expect(screen.getByRole("button", { name: "Sistema" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Escuro" })).toHaveAttribute("aria-pressed", "false");
  });

  it("escolher um tema grava; Sistema volta a seguir o aparelho", async () => {
    const { onChoose, onFollowSystem } = setup("light");
    expect(screen.getByRole("button", { name: "Claro" })).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(screen.getByRole("button", { name: "Escuro" }));
    expect(onChoose).toHaveBeenCalledWith("dark");
    await userEvent.click(screen.getByRole("button", { name: "Sistema" }));
    expect(onFollowSystem).toHaveBeenCalled();
  });
});
