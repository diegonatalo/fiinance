import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SAVE_ERROR, usePortfolio, type NewAsset, type Persistence } from "@/hooks/use-portfolio";
import { sameAsset } from "@/lib/data/rows";
import { SAVE_CONFLICT_MESSAGES } from "@/lib/data/save-result";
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
    act(() => p.current.updateAsset(p.current.assets[0], { ...mxrf, shares: 150, averagePrice: 9.8 }));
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
    act(() => p.current.updateAsset(p.current.assets[0], { ...mxrf, shares: 120 }));
    await waitFor(() => expect(p.current.saving).toBe(false));
    expect(server.asset.shares).toBe(150);
    expect(p.current.assets).toEqual([{ ...first, shares: 150 }]);
    expect(p.current.conflicts).toEqual([
      { ticker: "MXRF11", fields: [{ label: "Cotas", typed: "120", saved: "150" }] },
    ]);
    expect(p.current.saveError).toBeNull();

    // editar de novo, agora vendo o valor salvo, funciona
    act(() => p.current.updateAsset(p.current.assets[0], { ...mxrf, shares: 170 }));
    await waitFor(() => expect(p.current.saving).toBe(false));
    expect(server.asset.shares).toBe(170);
    act(() => p.current.dismissConflicts());
    expect(p.current.conflicts).toEqual([]);
  });

  it("uma edição feita em cima da recusada também não passa por cima do valor salvo", async () => {
    const { server, p } = serverWith(first);
    server.asset = { ...first, shares: 150 };
    act(() => p.current.updateAsset(p.current.assets[0], { ...mxrf, shares: 120 }));
    act(() => p.current.updateAsset(p.current.assets[0], { ...mxrf, shares: 120, rating: 9 }));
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
    act(() => p.current.updateAsset(p.current.assets[0], { ...mxrf, shares: 120 }));
    act(() => p.current.updateAsset(p.current.assets[0], { ...mxrf, shares: 120, rating: 9 }));
    await waitFor(() => expect(p.current.saving).toBe(false));
    expect(server.asset).toEqual({ ...first, shares: 120, rating: 9 });
    expect(updateAsset.mock.calls.map(([, seen]) => seen.shares)).toEqual([100, 120]);
    expect(p.current.conflicts).toEqual([]);
  });

  it("depois de uma gravação que falhou, a próxima parte do que está no banco, e não do que a tela mostra", async () => {
    const { server, updateAsset, p } = serverWith(first);
    updateAsset.mockRejectedValueOnce(new Error("sem rede"));
    act(() => p.current.updateAsset(p.current.assets[0], { ...mxrf, shares: 120 }));
    await waitFor(() => expect(p.current.saveError).toBe(SAVE_ERROR));
    act(() => p.current.updateAsset(p.current.assets[0], { ...mxrf, shares: 120, rating: 9 }));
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
    act(() => p.current.updateAsset(p.current.assets[0], { ...mxrf, rating: 9 }));
    await waitFor(() => expect(p.current.saveError).toBe(SAVE_CONFLICT_MESSAGES["not-found"]));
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
    await waitFor(() => expect(p.current.saveError).toBe(SAVE_CONFLICT_MESSAGES["ticker-taken"]));
  });

  it("não mostra erro quando o servidor confirma a gravação", async () => {
    const { persistence } = fakePersistence();
    const updateAsset = vi.fn().mockResolvedValue({ ok: true });
    const p = setup({ ...persistence, updateAsset });
    act(() => {
      p.current.addAsset(mxrf);
    });
    act(() => p.current.updateAsset(p.current.assets[0], { ...mxrf, rating: 9 }));
    await waitFor(() => expect(p.current.saving).toBe(false));
    expect(updateAsset).toHaveBeenCalledOnce();
    expect(p.current.saveError).toBeNull();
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
    act(() => p.current.updateAsset(p.current.assets[0], { ...mxrf, rating: 9 }));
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
    expect(p.current.saveError).toBeNull();
  });

  it("mostra o erro quando o banco recusa e continua com as próximas mudanças", async () => {
    const { persistence } = fakePersistence();
    const updateAsset = vi.fn().mockRejectedValue(new Error("falhou"));
    const p = setup({ ...persistence, updateAsset });
    act(() => {
      p.current.addAsset(mxrf);
    });
    act(() => p.current.updateAsset(p.current.assets[0], { ...mxrf, risk: "High Grade" }));
    await waitFor(() => expect(p.current.saveError).toBe(SAVE_ERROR));
    // a tela mantém o que a pessoa fez
    expect(p.current.assets[0].risk).toBe("High Grade");
    await waitFor(() => expect(p.current.saving).toBe(false));
  });

  it("começa com a carteira que veio do servidor", () => {
    const initial = { assets: [{ ...mxrf, id: "a" }] };
    const p = renderHook(() => usePortfolio(initial, fakePersistence().persistence)).result;
    expect(p.current.assets[0]).toMatchObject({ id: "a", ticker: "MXRF11" });
    expect(p.current.summary.totalInvested).toBe(1000);
  });
});
