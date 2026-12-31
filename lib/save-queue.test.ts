import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SAVED } from "@/lib/data/save-result";
import { createSaveQueue, type SaveQueueState } from "@/lib/save-queue";

const flush = () => vi.waitFor(() => Promise.resolve());

describe("createSaveQueue", () => {
  beforeEach(() => void vi.spyOn(console, "error").mockImplementation(() => {}));
  afterEach(() => void vi.restoreAllMocks());

  const setup = () => {
    const states: SaveQueueState[] = [];
    const queue = createSaveQueue((state) => states.push(state));
    return { queue, last: () => states.at(-1) };
  };

  it("segura a fila na que falhou e, ao tentar de novo, segue na ordem", async () => {
    const { queue, last } = setup();
    const order: string[] = [];
    const first = vi.fn().mockRejectedValueOnce(new Error("sem rede")).mockResolvedValue(SAVED);
    queue.enqueue(first, () => order.push("first"));
    queue.enqueue(async () => SAVED, () => order.push("second"));
    await vi.waitFor(() => expect(last()).toEqual({ pending: 2, failure: "network", sending: false }));
    expect(order).toEqual([]);
    queue.retry();
    await vi.waitFor(() => expect(last()).toEqual({ pending: 0, failure: null, sending: false }));
    expect(order).toEqual(["first", "second"]);
  });

  it("não envia duas vezes ao mesmo tempo, por mais que se peça", async () => {
    const { queue, last } = setup();
    let answer: (result: unknown) => void = () => {};
    const run = vi.fn(() => new Promise<unknown>((resolve) => (answer = resolve)));
    queue.enqueue(run, () => {});
    queue.retry();
    queue.retry();
    await flush();
    expect(run).toHaveBeenCalledOnce();
    answer(SAVED);
    await vi.waitFor(() => expect(last()?.pending).toBe(0));
    queue.retry();
    expect(run).toHaveBeenCalledOnce();
  });

  it("uma recusa definitiva sai da fila e não segura as próximas", async () => {
    const { queue, last } = setup();
    const results: unknown[] = [];
    queue.enqueue(async () => ({ ok: false, conflict: "limit" }), (result) => results.push(result));
    queue.enqueue(async () => SAVED, (result) => results.push(result));
    await vi.waitFor(() => expect(last()?.pending).toBe(0));
    expect(results).toEqual([{ ok: false, conflict: "limit" }, SAVED]);
  });

  it("flush espera o envio em andamento, tenta de novo o que falhou e diz se ficou algo por salvar", async () => {
    const { queue, last } = setup();
    const run = vi.fn().mockRejectedValueOnce(new Error("sem rede")).mockRejectedValueOnce(new Error("sem rede")).mockResolvedValue(SAVED);
    queue.enqueue(run, () => {});
    expect(await queue.flush()).toBe(false);
    expect(await queue.flush()).toBe(false);
    expect(await queue.flush()).toBe(true);
    expect(run).toHaveBeenCalledTimes(3);

    queue.enqueue(vi.fn().mockRejectedValue(new Error("sem rede")), () => {});
    await queue.flush();
    queue.discard();
    expect(last()).toEqual({ pending: 0, failure: null, sending: false });
    expect(await queue.flush()).toBe(true);
  });
});
