import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { usePortfolio, type NewAsset, type Persistence } from "@/hooks/use-portfolio";
import { sameAsset } from "@/lib/data/rows";
import { SAVE_CONFLICT_MESSAGES, SAVED, tickerTakenMessage } from "@/lib/data/save-result";
import { EMPTY_DATA } from "@/lib/validation";
import type { Asset } from "@/types/fii";

const mxrf: NewAsset = {
  ticker: "MXRF11",
  type: "papel",
  segment: null,
  risk: "High Yield",
  shares: 100,
  averagePrice: 10,
  lastDividend: 0.1,
  rating: 6,
};

/** Persistência falsa: grava cada chamada, na ordem. */
const fakePersistence = () => {
  const calls: [string, ...unknown[]][] = [];
  const record =
    (name: string) =>
    async (...args: unknown[]) => {
      calls.push([name, ...args]);
      return SAVED;
    };
  const persistence: Persistence = {
    addAsset: record("addAsset"),
    updateAsset: record("updateAsset"),
    removeAsset: record("removeAsset"),
    restoreAsset: record("restoreAsset"),
  };
  return { calls, persistence };
};

const setup = (persistence = fakePersistence().persistence) =>
  renderHook(() => usePortfolio(EMPTY_DATA, persistence)).result;

describe("usePortfolio", () => {
  it("cadastra o fundo e recalcula o resumo", () => {
    const p = setup();
    act(() => {
      p.current.addAsset(mxrf);
    });
    expect(p.current.assets).toHaveLength(1);
    expect(p.current.assets[0]).toMatchObject({ ticker: "MXRF11", id: expect.any(String) });
    expect(p.current.summary).toMatchObject({ totalInvested: 1000, expectedIncome: 10, activeAssets: 1 });
  });

  it("tickerInUse ignora espaços, caixa e o próprio fundo", () => {
    const p = setup();
    act(() => {
      p.current.addAsset(mxrf);
    });
    const id = p.current.assets[0].id;
    expect(p.current.tickerInUse(" mxrf11")?.id).toBe(id);
    expect(p.current.tickerInUse("MXRF11", id)).toBeUndefined();
  });

  it("atualiza o fundo inteiro, inclusive cotas e preço médio", () => {
    const p = setup();
    act(() => {
      p.current.addAsset(mxrf);
    });
    const id = p.current.assets[0].id;
    act(() => void p.current.updateAsset(p.current.assets[0], { ...mxrf, shares: 150, averagePrice: 9.8 }));
    expect(p.current.assets[0]).toEqual({ ...mxrf, shares: 150, averagePrice: 9.8, id });
    expect(p.current.summary.totalInvested).toBeCloseTo(1470);
  });

  it("remover devolve o fundo e restaurar traz de volta", () => {
    const p = setup();
    act(() => {
      p.current.addAsset(mxrf);
    });
    const id = p.current.assets[0].id;
    let removed: ReturnType<typeof p.current.removeAsset> = null;
    act(() => {
      removed = p.current.removeAsset(id);
    });
    expect(p.current.assets).toEqual([]);
    expect(removed).toMatchObject({ id, ticker: "MXRF11" });

    let restored = false;
    act(() => {
      restored = p.current.restoreAsset(removed!);
    });
    expect(restored).toBe(true);
    expect(p.current.assets).toHaveLength(1);
  });

  it("desfazer não duplica quando o ticker foi cadastrado de novo (FIN-04)", async () => {
    const { calls, persistence } = fakePersistence();
    const p = setup(persistence);
    act(() => {
      p.current.addAsset(mxrf);
    });
    let removed: ReturnType<typeof p.current.removeAsset> = null;
    act(() => {
      removed = p.current.removeAsset(p.current.assets[0].id);
    });
    act(() => {
      p.current.addAsset(mxrf);
    });
    let restored = true;
    act(() => {
      restored = p.current.restoreAsset(removed!);
    });
    expect(restored).toBe(false);
    expect(p.current.assets.map((a) => a.ticker)).toEqual(["MXRF11"]);
    await waitFor(() => expect(p.current.saving).toBe(false));
    expect(calls.map(([name]) => name)).toEqual(["addAsset", "removeAsset", "addAsset"]);
  });

  it("desfazer duas vezes devolve o fundo uma vez só", () => {
    const p = setup();
    act(() => {
      p.current.addAsset(mxrf);
    });
    let removed: ReturnType<typeof p.current.removeAsset> = null;
    act(() => {
      removed = p.current.removeAsset(p.current.assets[0].id);
    });
    act(() => {
      p.current.restoreAsset(removed!);
    });
    let again = true;
    act(() => {
      again = p.current.restoreAsset(removed!);
    });
    expect(again).toBe(false);
    expect(p.current.assets).toHaveLength(1);
  });

  /* ---------- O fundo mudou em outro aparelho ---------- */

  /** Servidor falso com um fundo: recusa a edição quando ele já não é o que a tela leu, como a ação de verdade. */
  const serverWith = (asset: Asset) => {
    const server = { asset };
    const { persistence } = fakePersistence();
    const updateAsset = vi.fn(async (edited: Asset, seen: Asset) => {
      if (!sameAsset(server.asset, seen)) return { ok: false, conflict: "changed", current: server.asset };
      server.asset = edited;
      return { ok: true };
    });
    const p = renderHook(() => usePortfolio({ assets: [asset] }, { ...persistence, updateAsset })).result;
    return { server, updateAsset, p };
  };
  const first: Asset = { ...mxrf, id: "a" };

  it("não grava por cima do que mudou em outro aparelho: mostra o salvo e guarda o que a pessoa digitou", async () => {
    const { server, p } = serverWith(first);
    server.asset = { ...first, shares: 150 };
    act(() => void p.current.updateAsset(p.current.assets[0], { ...mxrf, shares: 120 }));
    await waitFor(() => expect(p.current.saving).toBe(false));
    expect(server.asset.shares).toBe(150);
    expect(p.current.assets).toEqual([{ ...first, shares: 150 }]);
    expect(p.current.conflicts).toEqual([
      { ticker: "MXRF11", fields: [{ label: "Cotas", typed: "120", saved: "150" }] },
    ]);
    expect(p.current.refusals).toEqual([]);

    // editar de novo, agora vendo o valor salvo, funciona
    act(() => void p.current.updateAsset(p.current.assets[0], { ...mxrf, shares: 170 }));
    await waitFor(() => expect(p.current.saving).toBe(false));
    expect(server.asset.shares).toBe(170);
    act(() => p.current.dismissConflicts());
    expect(p.current.conflicts).toEqual([]);
  });

  it("uma edição feita em cima da recusada também não passa por cima do valor salvo", async () => {
    const { server, p } = serverWith(first);
    server.asset = { ...first, shares: 150 };
    act(() => void p.current.updateAsset(p.current.assets[0], { ...mxrf, shares: 120 }));
    act(() => void p.current.updateAsset(p.current.assets[0], { ...mxrf, shares: 120, rating: 9 }));
    await waitFor(() => expect(p.current.saving).toBe(false));
    expect(server.asset).toEqual({ ...first, shares: 150 });
    expect(p.current.assets).toEqual([{ ...first, shares: 150 }]);
    // nada do que foi digitado se perde
    expect(p.current.conflicts.flatMap((c) => c.fields.map((f) => `${f.label} ${f.typed}`))).toEqual([
      "Cotas 120",
      "Nota 9",
    ]);
  });

  it("edições seguidas do mesmo fundo são gravadas, cada uma em cima da anterior", async () => {
    const { server, updateAsset, p } = serverWith(first);
    act(() => void p.current.updateAsset(p.current.assets[0], { ...mxrf, shares: 120 }));
    act(() => void p.current.updateAsset(p.current.assets[0], { ...mxrf, shares: 120, rating: 9 }));
    await waitFor(() => expect(p.current.saving).toBe(false));
    expect(server.asset).toEqual({ ...first, shares: 120, rating: 9 });
    expect(updateAsset.mock.calls.map(([, seen]) => seen.shares)).toEqual([100, 120]);
    expect(p.current.conflicts).toEqual([]);
  });

  it("a mudança nova tenta de novo a que falhou, na ordem, e nada passa por cima do salvo", async () => {
    const { server, updateAsset, p } = serverWith(first);
    updateAsset.mockRejectedValueOnce(new Error("sem rede"));
    act(() => void p.current.updateAsset(p.current.assets[0], { ...mxrf, shares: 120 }));
    await waitFor(() => expect(p.current.saveFailure).toBe("network"));
    act(() => void p.current.updateAsset(p.current.assets[0], { ...mxrf, shares: 120, rating: 9 }));
    await waitFor(() => expect(p.current.saving).toBe(false));
    expect(server.asset).toEqual({ ...first, shares: 120, rating: 9 });
    expect(p.current.conflicts).toEqual([]);
  });

  it("avisa quando o servidor não acha o fundo editado (FIN-03)", async () => {
    const { persistence } = fakePersistence();
    const updateAsset = vi.fn().mockResolvedValue({ ok: false, conflict: "not-found" });
    const p = setup({ ...persistence, updateAsset });
    act(() => {
      p.current.addAsset(mxrf);
    });
    act(() => void p.current.updateAsset(p.current.assets[0], { ...mxrf, rating: 9 }));
    await waitFor(() => expect(p.current.refusals).toEqual([SAVE_CONFLICT_MESSAGES["not-found"]]));
    await waitFor(() => expect(p.current.saving).toBe(false));
  });

  it("avisa quando o servidor recusa o desfazer porque o ticker voltou em outro aparelho (FIN-04)", async () => {
    const { persistence } = fakePersistence();
    const restoreAsset = vi.fn().mockResolvedValue({ ok: false, conflict: "ticker-taken" });
    const p = setup({ ...persistence, restoreAsset });
    act(() => {
      p.current.addAsset(mxrf);
    });
    let removed: ReturnType<typeof p.current.removeAsset> = null;
    act(() => {
      removed = p.current.removeAsset(p.current.assets[0].id);
    });
    act(() => {
      p.current.restoreAsset(removed!);
    });
    await waitFor(() => expect(p.current.refusals).toEqual([SAVE_CONFLICT_MESSAGES["ticker-taken"]]));
  });

  it("não mostra erro quando o servidor confirma a gravação", async () => {
    const { persistence } = fakePersistence();
    const updateAsset = vi.fn().mockResolvedValue({ ok: true });
    const p = setup({ ...persistence, updateAsset });
    act(() => {
      p.current.addAsset(mxrf);
    });
    act(() => void p.current.updateAsset(p.current.assets[0], { ...mxrf, rating: 9 }));
    await waitFor(() => expect(p.current.saving).toBe(false));
    expect(updateAsset).toHaveBeenCalledOnce();
    expect(p.current.refusals).toEqual([]);
  });

  it("remover um fundo que não existe não faz nada", () => {
    const p = setup();
    let removed: ReturnType<typeof p.current.removeAsset> = null;
    act(() => {
      removed = p.current.removeAsset("x");
    });
    expect(removed).toBeNull();
  });

  it("grava cada mudança no banco, na ordem em que aconteceu", async () => {
    const { calls, persistence } = fakePersistence();
    const p = setup(persistence);
    act(() => {
      p.current.addAsset(mxrf);
    });
    const id = p.current.assets[0].id;
    act(() => void p.current.updateAsset(p.current.assets[0], { ...mxrf, rating: 9 }));
    act(() => {
      p.current.removeAsset(id);
    });
    expect(p.current.saving).toBe(true);
    await waitFor(() => expect(p.current.saving).toBe(false));
    expect(calls.map(([name]) => name)).toEqual(["addAsset", "updateAsset", "removeAsset"]);
    expect(calls[0][1]).toMatchObject({ id, ticker: "MXRF11" });
    expect(calls[1][1]).toMatchObject({ id, rating: 9 });
    // junto vai o fundo como estava, para o servidor conferir
    expect(calls[1][2]).toEqual({ ...mxrf, id });
    expect(calls[2][1]).toBe(id);
    expect(p.current.refusals).toEqual([]);
  });

  /* ---------- Falha ao salvar (PRJ-007-A001) ---------- */

  /**
   * Servidor falso com as regras das ações de verdade. Com `offline`, a chamada nem chega;
   * com `loseAnswer`, ele grava e a resposta se perde.
   */
  const fakeServer = (initial: Asset[] = []) => {
    const db = new Map(initial.map((a) => [a.id, a]));
    const net = { offline: false, loseAnswer: false, answer: null as unknown };
    const writes: string[] = [];
    const call = async (run: () => unknown) => {
      if (net.offline) throw new TypeError("Failed to fetch");
      if (net.answer) return net.answer;
      const result = run();
      if (net.loseAnswer) throw new TypeError("Failed to fetch");
      return result;
    };
    const insert = (asset: Asset) => {
      const same = db.get(asset.id);
      if (same) return sameAsset(same, asset) ? SAVED : { ok: false, conflict: "changed", current: same };
      if ([...db.values()].some((a) => a.ticker === asset.ticker)) return { ok: false, conflict: "ticker-taken" };
      writes.push(asset.ticker);
      db.set(asset.id, asset);
      return SAVED;
    };
    const persistence: Persistence = {
      addAsset: (asset) => call(() => insert(asset)),
      restoreAsset: (asset) => call(() => insert(asset)),
      updateAsset: (asset, seen) =>
        call(() => {
          const current = db.get(asset.id);
          if (!current) return { ok: false, conflict: "not-found" };
          if (sameAsset(current, asset)) return SAVED;
          if (!sameAsset(current, seen)) return { ok: false, conflict: "changed", current };
          if ([...db.values()].some((a) => a.id !== asset.id && a.ticker === asset.ticker)) {
            return { ok: false, conflict: "ticker-taken" };
          }
          writes.push(asset.ticker);
          db.set(asset.id, asset);
          return SAVED;
        }),
      removeAsset: (id) =>
        call(() => {
          const removed = db.get(id);
          db.delete(id);
          return { ok: true, removed };
        }),
    };
    const p = renderHook(() => usePortfolio({ assets: initial }, persistence)).result;
    const settled = () => waitFor(() => expect(p.current.saving).toBe(false));
    const failed = () => waitFor(() => expect(p.current).toMatchObject({ saveFailure: "network", sending: false }));
    return { db, net, writes, p, settled, failed, rows: () => [...db.values()] };
  };
  const add = (p: { current: ReturnType<typeof usePortfolio> }, asset: NewAsset) =>
    act(() => {
      p.current.addAsset(asset);
    });
  /** `true` quando o navegador pediria confirmação para fechar a aba. */
  const asksBeforeClosing = () => !window.dispatchEvent(new Event("beforeunload", { cancelable: true }));

  it("o cadastro que falhou fica na tela e é gravado ao tentar de novo, sem redigitar", async () => {
    const { net, p, settled, failed, rows } = fakeServer();
    net.offline = true;
    add(p, mxrf);
    await failed();
    expect(p.current.saving).toBe(true);
    expect(p.current.assets).toHaveLength(1);
    expect(asksBeforeClosing()).toBe(true);

    // ainda sem rede: tentar de novo não perde nada
    act(() => p.current.retrySaves());
    await failed();
    expect(rows()).toEqual([]);

    net.offline = false;
    act(() => p.current.retrySaves());
    await settled();
    expect(p.current.saveFailure).toBeNull();
    expect(rows()).toEqual(p.current.assets);
    expect(asksBeforeClosing()).toBe(false);
  });

  it("a volta da conexão tenta de novo sozinha", async () => {
    const { net, p, settled, failed, rows } = fakeServer();
    net.offline = true;
    add(p, mxrf);
    await failed();
    net.offline = false;
    act(() => void window.dispatchEvent(new Event("online")));
    await settled();
    expect(rows()).toHaveLength(1);
  });

  it("editar um fundo que nunca foi salvo não diz que ele foi excluído", async () => {
    const { net, p, settled, failed, rows } = fakeServer();
    net.offline = true;
    add(p, mxrf);
    await failed();
    act(() => void p.current.updateAsset(p.current.assets[0], { ...mxrf, shares: 120 }));
    await failed();
    net.offline = false;
    act(() => p.current.retrySaves());
    await settled();
    expect(p.current).toMatchObject({ refusals: [], conflicts: [] });
    expect(rows()).toEqual([expect.objectContaining({ ticker: "MXRF11", shares: 120 })]);
  });

  it("se só a resposta se perdeu, enviar de novo não grava duas vezes", async () => {
    const { net, writes, p, settled, failed } = fakeServer();
    net.loseAnswer = true;
    add(p, mxrf);
    await failed();
    net.loseAnswer = false;
    act(() => p.current.retrySaves());
    await settled();
    expect(writes).toEqual(["MXRF11"]);
    expect(p.current).toMatchObject({ refusals: [], conflicts: [], saveFailure: null });
  });

  it("se outro aparelho mudou o fundo antes da nova tentativa, vale o que está salvo", async () => {
    const { db, net, p, settled, failed } = fakeServer();
    net.loseAnswer = true;
    add(p, mxrf);
    await failed();
    const [{ id }] = p.current.assets;
    const other: Asset = { ...mxrf, id, shares: 500 };
    db.set(id, other);
    net.loseAnswer = false;
    act(() => p.current.retrySaves());
    await settled();
    expect(db.get(id)).toEqual(other);
    expect(p.current.assets).toEqual([other]);

    // o mesmo com uma edição que esperava a conexão: ela não é gravada, e o digitado aparece no aviso
    net.offline = true;
    act(() => void p.current.updateAsset(p.current.assets[0], { ...mxrf, shares: 510 }));
    await failed();
    db.set(id, { ...other, shares: 600 });
    net.offline = false;
    act(() => p.current.retrySaves());
    await settled();
    expect(db.get(id)?.shares).toBe(600);
    expect(p.current.conflicts).toEqual([
      { ticker: "MXRF11", fields: [{ label: "Cotas", typed: "510", saved: "600" }] },
    ]);
  });

  it("com a conta fechada ou gravações demais, a mudança espera; sem resposta da ação, também", async () => {
    const { net, p, settled, rows } = fakeServer();
    net.answer = { ok: false, conflict: "signed-out" };
    add(p, mxrf);
    await waitFor(() => expect(p.current.saveFailure).toBe("signed-out"));
    net.answer = { ok: false, conflict: "busy" };
    act(() => p.current.retrySaves());
    await waitFor(() => expect(p.current.saveFailure).toBe("busy"));
    net.answer = "<html>";
    act(() => p.current.retrySaves());
    await waitFor(() => expect(p.current.saveFailure).toBe("network"));
    expect(rows()).toEqual([]);
    net.answer = null;
    act(() => p.current.retrySaves());
    await settled();
    expect(rows()).toHaveLength(1);
  });

  /* ---------- Ticker já salvo em outra aba (PRJ-007-A004) ---------- */

  it("ticker já salvo em outra aba: a mensagem cita o ticker, e corrigir o ticker salva o fundo", async () => {
    const { db, p, settled } = fakeServer();
    db.set("other", { ...mxrf, id: "other" });
    add(p, mxrf);
    await settled();
    expect(p.current.refusals).toEqual([tickerTakenMessage("MXRF11")]);

    act(() => void p.current.updateAsset(p.current.assets[0], { ...mxrf, ticker: "KNCR11" }));
    await settled();
    expect(p.current.refusals).toEqual([]);
    expect([...db.values()].map((a) => a.ticker)).toEqual(["MXRF11", "KNCR11"]);

    act(() => void p.current.updateAsset(p.current.assets[0], mxrf));
    await settled();
    expect(p.current.refusals).toEqual([tickerTakenMessage("MXRF11")]);
  });

  /* ---------- Desfazer a exclusão (PRJ-007-A003) ---------- */

  const remove = (p: { current: ReturnType<typeof usePortfolio> }) => {
    let removed: Asset | null = null;
    act(() => {
      removed = p.current.removeAsset(p.current.assets[0].id);
    });
    return removed!;
  };

  it("desfazer numa aba antiga devolve o que estava salvo, e não o que ela mostrava", async () => {
    const old: Asset = { ...mxrf, id: "a", shares: 10 };
    const { db, p, settled } = fakeServer([old]);
    db.set("a", { ...old, shares: 60 });
    const removed = remove(p);
    await settled();
    act(() => void p.current.restoreAsset(removed));
    expect(p.current.assets[0].shares).toBe(60);
    await settled();
    expect(db.get("a")?.shares).toBe(60);
  });

  it("desfazer antes de a exclusão chegar ao banco também, e a edição por cima não apaga as 60 cotas", async () => {
    const old: Asset = { ...mxrf, id: "a", shares: 10 };
    const { db, p, settled } = fakeServer([old]);
    db.set("a", { ...old, shares: 60 });
    const removed = remove(p);
    act(() => void p.current.restoreAsset(removed));
    act(() => void p.current.updateAsset(p.current.assets[0], { ...mxrf, shares: 12 }));
    await settled();
    expect(db.get("a")?.shares).toBe(60);
    expect(p.current.assets.map((a) => a.shares)).toEqual([60]);
    expect(p.current.conflicts).toHaveLength(1);
  });

  it("desfazer uma edição recusada não passa por cima do que está salvo", async () => {
    const old: Asset = { ...mxrf, id: "a", shares: 10 };
    const { db, p, settled } = fakeServer([old]);
    db.set("a", { ...old, shares: 60 });
    let updated = old;
    act(() => {
      updated = p.current.updateAsset(old, { ...mxrf, shares: 20 });
    });
    await settled();
    act(() => void p.current.updateAsset(updated, old));
    await settled();
    expect(db.get("a")?.shares).toBe(60);
    expect(p.current.assets.map((a) => a.shares)).toEqual([60]);
  });

  it("começa com a carteira que veio do servidor", () => {
    const initial = { assets: [{ ...mxrf, id: "a" }] };
    const p = renderHook(() => usePortfolio(initial, fakePersistence().persistence)).result;
    expect(p.current.assets[0]).toMatchObject({ id: "a", ticker: "MXRF11" });
    expect(p.current.summary.totalInvested).toBe(1000);
  });
});
