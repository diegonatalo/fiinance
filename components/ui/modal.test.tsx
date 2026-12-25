import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Modal } from "@/components/ui/modal";

const setup = () => {
  const onClose = vi.fn();
  render(
    <Modal open title="Novo fundo" onClose={onClose}>
      <input aria-label="Ticker" />
    </Modal>,
  );
  // o próprio dialog é o fundo escuro
  return { onClose, backdrop: screen.getByRole("dialog"), field: screen.getByLabelText("Ticker") };
};

describe("Modal", () => {
  it("não fecha quando o gesto começa ou termina dentro da janela", () => {
    const { onClose, backdrop, field } = setup();
    // o navegador dispara o clique no ancestral comum, que é o fundo
    fireEvent.mouseDown(field);
    fireEvent.mouseUp(backdrop);
    fireEvent.click(backdrop);
    fireEvent.mouseDown(backdrop);
    fireEvent.mouseUp(field);
    fireEvent.click(backdrop);
    expect(onClose).not.toHaveBeenCalled();
  });

  it("fecha com o clique inteiro no fundo e com Esc, e não com o clique dentro", async () => {
    const { onClose, backdrop, field } = setup();
    await userEvent.click(field);
    expect(onClose).not.toHaveBeenCalled();
    await userEvent.click(backdrop);
    expect(onClose).toHaveBeenCalledTimes(1);
    await userEvent.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
