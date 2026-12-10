import { act, fireEvent, render, screen } from "@testing-library/react";
import { useEffect } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TOAST_ACTION_MS, TOAST_MS } from "@/components/toast";
import { ToastProvider } from "@/components/toast-provider";
import { useToast, type ToastAction } from "@/hooks/use-toast";

const ref: { notify: ReturnType<typeof useToast> | null } = { notify: null };
const notify: ReturnType<typeof useToast> = (message, action) => ref.notify?.(message, action);
const Capture = () => {
  const fn = useToast();
  useEffect(() => {
    ref.notify = fn;
  }, [fn]);
  return <button type="button">Excluir</button>;
};

const setup = () => render(<ToastProvider><Capture /></ToastProvider>);
const show = (message: string, action?: ToastAction) => act(() => notify(message, action));
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

describe("Toast", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("a região de status existe antes do aviso, e o aviso some sozinho", () => {
    setup();
    const region = screen.getByRole("status");
    expect(region).toBeEmptyDOMElement();
    show("MXRF11 adicionado à carteira");
    expect(region).toHaveTextContent("MXRF11 adicionado à carteira");
    wait(TOAST_MS);
    expect(region).toBeEmptyDOMElement();
  });

  it("com ação, leva o foco ao botão e não some enquanto ele tiver o foco", () => {
    setup();
    show("MXRF11 removido", { label: "Desfazer", onClick: vi.fn() });
    const undo = screen.getByRole("button", { name: "Desfazer" });
    expect(undo).toHaveFocus();
    expect(undo).toHaveAccessibleDescription("MXRF11 removido");
    wait(TOAST_ACTION_MS * 3);
    expect(undo).toBeInTheDocument();

    // fora do aviso, o tempo volta a correr: 20 s
    act(() => screen.getByRole("button", { name: "Excluir" }).focus());
    wait(TOAST_ACTION_MS - 1000);
    expect(undo).toBeInTheDocument();
    wait(1000);
    expect(screen.queryByRole("button", { name: "Desfazer" })).toBeNull();
  });

  it("espera com o mouse em cima", () => {
    setup();
    show("MXRF11 removido", { label: "Desfazer", onClick: vi.fn() });
    act(() => screen.getByRole("button", { name: "Excluir" }).focus());
    fireEvent.mouseEnter(screen.getByRole("button", { name: "Desfazer" }).parentElement!);
    wait(TOAST_ACTION_MS * 2);
    expect(screen.getByRole("button", { name: "Desfazer" })).toBeInTheDocument();
  });

  it("a ação que avisa de novo não apaga o aviso novo", () => {
    setup();
    show("MXRF11 removido", {
      label: "Desfazer",
      onClick: () => notify("MXRF11 já está na carteira de novo; não deu para desfazer"),
    });
    fireEvent.click(screen.getByRole("button", { name: "Desfazer" }));
    expect(screen.getByRole("status")).toHaveTextContent("não deu para desfazer");
  });
});
