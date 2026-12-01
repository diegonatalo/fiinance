"use client";

import { useState } from "react";
import { MagnifyingGlassIcon, PlusIcon } from "@phosphor-icons/react";
import { FiiForm } from "@/components/fii-form";
import { FiiTable, type TypeFilter } from "@/components/fii-table";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import type { NewAsset } from "@/hooks/use-portfolio";
import { usePortfolioContext } from "@/hooks/use-portfolio-context";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/cn";
import { formatBRL, formatNumber } from "@/lib/format";
import { LIMITS } from "@/lib/validation";
import type { Asset } from "@/types/fii";

const FILTERS: { value: TypeFilter; label: string }[] = [
  { value: "all", label: "Todos" },
  { value: "papel", label: "Papel" },
  { value: "tijolo", label: "Tijolo" },
];

export const PortfolioPage = () => {
  const { assets, summary, tickerInUse, addAsset, updateAsset, removeAsset, restoreAsset } =
    usePortfolioContext();
  const notify = useToast();
  const [filter, setFilter] = useState<TypeFilter>("all");
  const [query, setQuery] = useState("");
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Asset | null>(null);

  /** Abre o cadastro; com a carteira cheia, avisa em vez de abrir (o servidor recusaria). */
  function startAdding() {
    if (assets.length >= LIMITS.assetsPerUser) {
      notify(`A carteira chegou ao limite de ${LIMITS.assetsPerUser} fundos. Exclua um fundo para cadastrar outro.`);
      return;
    }
    setAdding(true);
  }

  function handleAdd(asset: NewAsset) {
    addAsset(asset);
    notify(`${asset.ticker} adicionado à carteira`);
    setAdding(false);
  }

  function handleUpdate(asset: NewAsset) {
    if (!editing) return;
    updateAsset(editing.id, asset);
    notify(`${asset.ticker} atualizado`);
    setEditing(null);
  }

  function handleDelete(asset: Asset) {
    const removed = removeAsset(asset.id);
    if (!removed) return;
    notify(`${asset.ticker} removido`, {
      label: "Desfazer",
      onClick: () => {
        if (!restoreAsset(removed)) notify(`${asset.ticker} já está na carteira de novo; não deu para desfazer`);
      },
    });
  }

  const count = (type: TypeFilter) => assets.filter((a) => type === "all" || a.type === type).length;
  const funds = `${formatNumber(assets.length)} ${assets.length === 1 ? "fundo" : "fundos"}`;

  return (
    <>
      <PageHeader
        title="Carteira"
        description={
          assets.length === 0 ? (
            "Cadastre seus fundos com as cotas, o preço médio e o último rendimento."
          ) : (
            <>
              {funds} · {formatNumber(summary.totalShares)} cotas ·{" "}
              <span className="text-fg">{formatBRL(summary.totalInvested)}</span> investidos ·{" "}
              <span className="text-fg">{formatBRL(summary.expectedIncome)}</span> por mês
            </>
          )
        }
        action={{ label: "Novo fundo", onClick: startAdding }}
      >
        {assets.length > 0 && (
          <div
            role="group"
            aria-label="Filtro por tipo"
            className="grid grid-cols-3 gap-1 rounded-xl border border-line bg-surface p-1 md:inline-grid"
          >
            {FILTERS.map((f) => (
              <button
                key={f.value}
                type="button"
                onClick={() => setFilter(f.value)}
                aria-pressed={filter === f.value}
                className={cn(
                  "h-9 rounded-[9px] px-3.5 text-sm font-medium transition-colors",
                  filter === f.value ? "bg-line text-fg" : "text-muted hover:text-fg",
                )}
              >
                {f.label} {count(f.value)}
              </button>
            ))}
          </div>
        )}
        {assets.length > 0 && (
          <label className="flex h-11 items-center gap-2 rounded-xl border border-line bg-surface px-3.5 text-muted focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-paper">
            <MagnifyingGlassIcon size={16} aria-hidden="true" />
            <span className="sr-only">Buscar fundo</span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por ticker"
              autoComplete="off"
              className="w-full min-w-0 bg-transparent text-[15px] text-fg outline-none placeholder:text-faint md:w-44"
            />
          </label>
        )}
      </PageHeader>

      {assets.length === 0 ? (
        <section className="flex flex-col items-center gap-4 rounded-[20px] border border-dashed border-line-strong px-6 py-16 text-center">
          <p className="text-lg font-semibold">Carteira vazia</p>
          <p className="max-w-sm text-[15px] text-muted">
            Cadastre o primeiro fundo. O peso, a meta e os proventos esperados de cada um aparecem aqui.
          </p>
          <Button onClick={() => setAdding(true)}>
            <PlusIcon size={16} weight="bold" aria-hidden="true" /> Novo fundo
          </Button>
        </section>
      ) : (
        <FiiTable
          assets={assets}
          filter={filter}
          query={query}
          onEdit={setEditing}
          onDelete={handleDelete}
        />
      )}

      {assets.length > 0 && (
        <p className="text-[13px] text-muted">
          A meta de cada fundo é a nota dele dividida pela soma das notas.
        </p>
      )}

      <Modal open={adding} title="Novo fundo" onClose={() => setAdding(false)}>
        <FiiForm onSubmit={handleAdd} tickerInUse={tickerInUse} onCancel={() => setAdding(false)} />
      </Modal>

      <Modal open={!!editing} title="Editar fundo" onClose={() => setEditing(null)}>
        <FiiForm
          key={editing?.id}
          initial={editing}
          tickerInUse={tickerInUse}
          onSubmit={handleUpdate}
          onCancel={() => setEditing(null)}
        />
      </Modal>
    </>
  );
};
