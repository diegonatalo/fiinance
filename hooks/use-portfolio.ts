import { useEffect, useMemo, useRef, useState } from "react";
import { changedAsset, saveConflictMessage } from "@/lib/data/save-result";
import { editConflict, type EditConflict } from "@/lib/edit-conflict";
import { uid } from "@/lib/id";
import { calculateSummary } from "@/lib/summary";
import type { Asset, AppData } from "@/types/fii";

export type NewAsset = Omit<Asset, "id">;

/**
 * Onde cada mudança é gravada (as Server Actions, presas à conta da tela).
 * Todas devolvem um `SaveResult`: o servidor avisa quando não achou o fundo, quando o
 * ticker já voltou a ser usado, quando a carteira está cheia, quando a conta mandou
 * gravações demais em pouco tempo ou quando o fundo editado já não é o que a tela leu.
 */
export type Persistence = {
  addAsset: (asset: Asset) => Promise<unknown>;
  /** `seen` é o fundo que a tela tinha lido do banco antes da edição */
  updateAsset: (asset: Asset, seen: Asset) => Promise<unknown>;
  removeAsset: (id: string) => Promise<unknown>;
  restoreAsset: (asset: Asset) => Promise<unknown>;
};

export const SAVE_ERROR = "Não foi possível salvar a última mudança. Recarregue a página para ver o que ficou salvo.";

/**
 * A carteira na tela. Cada mudança aparece na hora e é gravada em segundo plano,
 * uma de cada vez e na ordem em que aconteceu.
 */
export function usePortfolio(initialData: AppData, persistence: Persistence) {
  const [data, setData] = useState<AppData>(initialData);
  const [pending, setPending] = useState(0);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [conflicts, setConflicts] = useState<EditConflict[]>([]);
  const queue = useRef<Promise<void>>(Promise.resolve());
  // O que está no banco, até onde esta tela sabe, de cada fundo já editado aqui.
  const stored = useRef(new Map<string, Asset>());
  // As edições que o servidor recusou: a que foi feita em cima de uma delas também não vale.
  const refused = useRef(new WeakSet<Asset>());
  // O "Desfazer" do toast é chamado bem depois do render em que foi criado: ele
  // confere a carteira de agora, não a daquele render.
  const latestAssets = useRef(data.assets);
  useEffect(() => {
    latestAssets.current = data.assets;
  }, [data.assets]);

  const assets = data.assets;
  const summary = useMemo(() => calculateSummary(assets), [assets]);

  type SaveHandlers = { onSaved?: () => void; onChanged?: (current: Asset) => void };

  function persist(run: () => Promise<unknown>, { onSaved, onChanged }: SaveHandlers = {}) {
    setPending((n) => n + 1);
    queue.current = queue.current
      .then(run)
      .then(
        (result) => {
          const current = changedAsset(result);
          const conflict = saveConflictMessage(result);
          if (current) onChanged?.(current);
          else if (conflict) setSaveError(conflict);
          else onSaved?.();
        },
        () => setSaveError(SAVE_ERROR),
      )
      .finally(() => setPending((n) => n - 1));
  }

  function tickerInUse(ticker: string, ignoreId?: string) {
    const t = ticker.trim().toUpperCase();
    return assets.find((a) => a.ticker === t && a.id !== ignoreId);
  }

  function addAsset(fresh: NewAsset) {
    const asset: Asset = { id: uid(), ...fresh };
    setData((prev) => ({ ...prev, assets: [...prev.assets, asset] }));
    persist(() => persistence.addAsset(asset));
    return asset;
  }

  /**
   * Muda o fundo `seen`, o que a pessoa estava vendo ao editar. O servidor só grava se o fundo
   * ainda é o que esta tela leu; se mudou em outro aparelho, a tela passa a mostrar o que está
   * salvo, e o que a pessoa digitou vai para `conflicts`.
   */
  function updateAsset(seen: Asset, patch: NewAsset) {
    const { id } = seen;
    const asset: Asset = { ...patch, id };
    if (!stored.current.has(id)) stored.current.set(id, seen);
    setData((prev) => ({ ...prev, assets: prev.assets.map((a) => (a.id === id ? asset : a)) }));
    persist(
      () => persistence.updateAsset(asset, refused.current.has(seen) ? seen : (stored.current.get(id) ?? seen)),
      {
        onSaved: () => stored.current.set(id, asset),
        onChanged: (current) => {
          refused.current.add(asset);
          stored.current.set(id, current);
          // com outra edição na fila, a tela muda quando a resposta dela chegar
          setData((prev) => ({ ...prev, assets: prev.assets.map((a) => (a === asset ? current : a)) }));
          const conflict = editConflict(seen, asset, current);
          if (conflict) setConflicts((prev) => [...prev, conflict]);
        },
      },
    );
  }

  /** Tira o fundo da carteira; devolve o fundo para o "desfazer". */
  function removeAsset(id: string): Asset | null {
    const asset = assets.find((a) => a.id === id);
    if (!asset) return null;
    setData((prev) => ({ ...prev, assets: prev.assets.filter((a) => a.id !== id) }));
    persist(() => persistence.removeAsset(id));
    return asset;
  }

  /**
   * Desfaz a exclusão. Devolve false (e não muda nada) quando o fundo já voltou ou
   * quando o ticker foi cadastrado de novo depois da exclusão: a tela teria dois
   * fundos com o mesmo ticker e o banco guardaria só um.
   */
  function restoreAsset(asset: Asset): boolean {
    const current = latestAssets.current;
    if (current.some((a) => a.id === asset.id || a.ticker === asset.ticker)) return false;
    latestAssets.current = [...current, asset];
    setData((prev) => ({ ...prev, assets: [...prev.assets, asset] }));
    persist(() => persistence.restoreAsset(asset), { onSaved: () => stored.current.set(asset.id, asset) });
    return true;
  }

  return {
    assets,
    summary,
    /** há mudanças ainda a caminho do banco */
    saving: pending > 0,
    /** a última gravação falhou */
    saveError,
    /** edições que não foram salvas porque o fundo mudou em outro aparelho ou aba */
    conflicts,
    dismissConflicts: () => setConflicts([]),
    tickerInUse,
    addAsset,
    updateAsset,
    removeAsset,
    restoreAsset,
  };
}

export type Portfolio = ReturnType<typeof usePortfolio>;
