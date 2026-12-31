import { useEffect, useMemo, useRef, useState } from "react";
import { SAVE_CONFLICT_MESSAGES, tickerTakenMessage, type FinalResult } from "@/lib/data/save-result";
import { editConflict, type EditConflict } from "@/lib/edit-conflict";
import { uid } from "@/lib/id";
import { createSaveQueue, type SaveQueueState } from "@/lib/save-queue";
import { calculateSummary } from "@/lib/summary";
import type { Asset, AppData } from "@/types/fii";

export type NewAsset = Omit<Asset, "id">;

/**
 * Onde cada mudança é gravada (as Server Actions, presas à conta da tela).
 * Todas devolvem um `SaveResult`: o servidor avisa quando não achou o fundo, quando o
 * ticker já é de outro, quando a carteira está cheia, quando a conta mandou gravações
 * demais em pouco tempo ou quando o fundo editado já não é o que a tela leu.
 */
export type Persistence = {
  addAsset: (asset: Asset) => Promise<unknown>;
  /** `seen` é o fundo que a tela tinha lido do banco antes da edição */
  updateAsset: (asset: Asset, seen: Asset) => Promise<unknown>;
  removeAsset: (id: string) => Promise<unknown>;
  restoreAsset: (asset: Asset) => Promise<unknown>;
};

/**
 * A fila de gravação ligada ao navegador: enquanto houver algo nela, a volta da conexão tenta
 * de novo e fechar a aba pede confirmação. Fica fora dos efeitos do React porque a tela pode
 * ser escondida (voltar à página inicial) com mudanças ainda por salvar.
 */
const createBrowserQueue = (onChange: (state: SaveQueueState) => void) => {
  const warn = (event: BeforeUnloadEvent) => event.preventDefault();
  const queue = createSaveQueue((state) => {
    if (state.pending > 0) {
      window.addEventListener("beforeunload", warn);
      window.addEventListener("online", queue.retry);
    } else {
      window.removeEventListener("beforeunload", warn);
      window.removeEventListener("online", queue.retry);
    }
    onChange(state);
  });
  return queue;
};

const IDLE: SaveQueueState = { pending: 0, failure: null, sending: false };

/**
 * A carteira na tela. Cada mudança aparece na hora e é gravada em segundo plano,
 * uma de cada vez e na ordem em que aconteceu (`lib/save-queue.ts`).
 */
export function usePortfolio(initialData: AppData, persistence: Persistence) {
  const [data, setData] = useState<AppData>(initialData);
  const [queueState, setQueueState] = useState<SaveQueueState>(IDLE);
  const [queue] = useState(() => createBrowserQueue(setQueueState));
  // o que o servidor recusou de vez, por fundo: some quando uma gravação do mesmo fundo dá certo
  const [refusals, setRefusals] = useState<Record<string, string>>({});
  const [conflicts, setConflicts] = useState<EditConflict[]>([]);
  // O que está no banco, até onde esta tela sabe, de cada fundo já editado aqui.
  const stored = useRef(new Map<string, Asset>());
  // As versões da tela que o servidor recusou ou trocou: a edição feita em cima de uma delas também não vale.
  const refused = useRef(new WeakSet<Asset>());
  // Os fundos da tela que ainda não estão no banco (cadastro ou "Desfazer"): editar um deles é cadastrar.
  const unsaved = useRef(new Set<string>());
  // Cada fundo excluído como estava no banco, para o "Desfazer" devolver o que foi apagado de fato.
  const deleted = useRef(new Map<string, Asset>());
  // O "Desfazer" do toast é chamado bem depois do render em que foi criado: ele
  // confere a carteira de agora, não a daquele render.
  const latestAssets = useRef(data.assets);
  useEffect(() => {
    latestAssets.current = data.assets;
  }, [data.assets]);

  const assets = data.assets;
  const summary = useMemo(() => calculateSummary(assets), [assets]);

  type SaveHandlers = {
    onSaved?: (result: Extract<FinalResult, { ok: true }>) => void;
    onChanged?: (current: Asset) => void;
    /** o que dizer quando o ticker já é de outro fundo */
    tickerTaken?: string;
  };

  function persist(id: string, run: () => Promise<unknown>, { onSaved, onChanged, tickerTaken }: SaveHandlers = {}) {
    queue.enqueue(run, (result) => {
      if (!result.ok && result.conflict !== "changed") {
        const message = (result.conflict === "ticker-taken" && tickerTaken) || SAVE_CONFLICT_MESSAGES[result.conflict];
        setRefusals((prev) => ({ ...prev, [id]: message }));
        return;
      }
      if (result.ok) onSaved?.(result);
      else onChanged?.(result.current);
      setRefusals((prev) => Object.fromEntries(Object.entries(prev).filter(([key]) => key !== id)));
    });
  }

  /** O banco tem `current`, e não `shown`: a tela passa a mostrar o que está salvo. */
  function adopt(shown: Asset, current: Asset) {
    unsaved.current.delete(shown.id);
    refused.current.add(shown);
    stored.current.set(shown.id, current);
    // com outra edição na fila, a tela muda quando a resposta dela chegar
    setData((prev) => ({ ...prev, assets: prev.assets.map((a) => (a === shown ? current : a)) }));
  }

  /** O banco tem `asset`, como esta tela mandou. */
  function confirmSaved(asset: Asset) {
    unsaved.current.delete(asset.id);
    stored.current.set(asset.id, asset);
  }

  function tickerInUse(ticker: string, ignoreId?: string) {
    const t = ticker.trim().toUpperCase();
    return assets.find((a) => a.ticker === t && a.id !== ignoreId);
  }

  function addAsset(fresh: NewAsset) {
    const asset: Asset = { id: uid(), ...fresh };
    setData((prev) => ({ ...prev, assets: [...prev.assets, asset] }));
    unsaved.current.add(asset.id);
    persist(asset.id, () => persistence.addAsset(asset), {
      onSaved: () => confirmSaved(asset),
      onChanged: (current) => adopt(asset, current),
      tickerTaken: tickerTakenMessage(asset.ticker),
    });
    return asset;
  }

  /**
   * Muda o fundo `seen`, o que a pessoa estava vendo ao editar. O servidor só grava se o fundo
   * ainda é o que esta tela leu; se mudou em outro aparelho, a tela passa a mostrar o que está
   * salvo, e o que a pessoa digitou vai para `conflicts`. Devolve o fundo novo, para quem
   * quiser desfazer a mudança: é ele que se passa como `seen`.
   */
  function updateAsset(seen: Asset, patch: NewAsset): Asset {
    const { id } = seen;
    const asset: Asset = { ...patch, id };
    if (!stored.current.has(id)) stored.current.set(id, seen);
    setData((prev) => ({ ...prev, assets: prev.assets.map((a) => (a.id === id ? asset : a)) }));
    persist(
      id,
      () =>
        unsaved.current.has(id)
          ? persistence.addAsset(asset)
          : persistence.updateAsset(asset, refused.current.has(seen) ? seen : (stored.current.get(id) ?? seen)),
      {
        onSaved: () => confirmSaved(asset),
        onChanged: (current) => {
          adopt(asset, current);
          const conflict = editConflict(seen, asset, current);
          if (conflict) setConflicts((prev) => [...prev, conflict]);
        },
        tickerTaken: tickerTakenMessage(asset.ticker),
      },
    );
    return asset;
  }

  /** Tira o fundo da carteira; devolve o fundo para o "desfazer". */
  function removeAsset(id: string): Asset | null {
    const asset = assets.find((a) => a.id === id);
    if (!asset) return null;
    setData((prev) => ({ ...prev, assets: prev.assets.filter((a) => a.id !== id) }));
    deleted.current.delete(id);
    persist(id, () => persistence.removeAsset(id), {
      onSaved: ({ removed }) => {
        if (removed) deleted.current.set(id, removed);
      },
    });
    return asset;
  }

  /**
   * Desfaz a exclusão, com o fundo como estava no banco (outro aparelho pode ter mudado as
   * cotas depois que esta tela o leu). Devolve false (e não muda nada) quando o fundo já voltou ou
   * quando o ticker foi cadastrado de novo depois da exclusão: a tela teria dois
   * fundos com o mesmo ticker e o banco guardaria só um.
   */
  function restoreAsset(asset: Asset): boolean {
    const { id } = asset;
    const known = deleted.current.get(id) ?? asset;
    const current = latestAssets.current;
    if (current.some((a) => a.id === id || a.ticker === known.ticker)) return false;
    latestAssets.current = [...current, known];
    setData((prev) => ({ ...prev, assets: [...prev.assets, known] }));
    let sent = known;
    const run = () => {
      // a exclusão podia ainda estar na fila: só agora se sabe o que ela apagou
      sent = deleted.current.get(id) ?? known;
      unsaved.current.add(id);
      return persistence.restoreAsset(sent);
    };
    persist(id, run, {
      onSaved: () => (sent === known ? confirmSaved(known) : adopt(known, sent)),
      onChanged: (saved) => adopt(known, saved),
    });
    return true;
  }

  return {
    assets,
    summary,
    /** há mudanças ainda a caminho do banco */
    saving: queueState.pending > 0,
    /** por que elas estão paradas, à espera de tentar de novo; null quando nada falhou */
    saveFailure: queueState.failure,
    /** há um envio em andamento */
    sending: queueState.sending,
    retrySaves: queue.retry,
    /** tenta salvar o que falta; devolve se nada ficou por salvar */
    flushSaves: queue.flush,
    discardSaves: queue.discard,
    /** o que o servidor recusou de vez: a tela mostra algo que não está salvo */
    refusals: [...new Set(Object.values(refusals))],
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
