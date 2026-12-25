import { useEffect, useId, useRef, useState } from "react";
import { ArrowsDownUpIcon, CaretRightIcon, PencilSimpleIcon, TrashSimpleIcon, XIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { cn } from "@/lib/cn";
import { formatBRL, formatKind, formatNumber, formatPct, formatPerShare } from "@/lib/format";
import { positionRows, yieldOnCost, type PositionRow } from "@/lib/summary";
import type { Asset, FiiType } from "@/types/fii";

export type TypeFilter = "all" | FiiType;

/** Atributo do botão de cada fundo (linha da tabela e cartão), para devolver o foco a ele. */
export const ASSET_FOCUS_ATTR = "data-asset-focus";

type FiiTableProps = {
  assets: Asset[];
  filter: TypeFilter;
  /** busca por ticker; vazio mostra todos */
  query?: string;
  onEdit: (asset: Asset) => void;
  onDelete: (asset: Asset) => void;
};

type SortField = "ticker" | "invested" | "gap" | "yield";

const typeBar = (asset: Asset) => (asset.type === "papel" ? "bg-paper" : "bg-brick");

/** "+2,5 p.p." acima da meta, "−2,5 p.p." abaixo. */
const formatGap = (gap: number) => `${gap >= 0 ? "+" : "−"}${formatPct(Math.abs(gap)).replace("%", "")} p.p.`;

const Gap = ({ gap }: { gap: number }) => (
  <span className={cn("text-xs", Math.abs(gap) < 0.05 ? "text-muted" : gap < 0 ? "text-down" : "text-up")}>
    {formatGap(gap)}
  </span>
);

type SortHeaderProps = {
  field: SortField;
  sort: SortField;
  asc: boolean;
  onSort: (f: SortField) => void;
  children: string;
  className?: string;
};

const SortHeader = ({ field, sort, asc, onSort, children, className }: SortHeaderProps) => (
  <th
    scope="col"
    className={cn("px-2 py-[18px] font-medium", className)}
    aria-sort={sort === field ? (asc ? "ascending" : "descending") : "none"}
  >
    <button
      type="button"
      onClick={() => onSort(field)}
      className={cn("inline-flex items-center gap-1 uppercase hover:text-fg", sort === field && "text-fg")}
    >
      {children}
      <ArrowsDownUpIcon size={11} aria-hidden="true" />
    </button>
  </th>
);

const typeChip = (asset: Asset) =>
  asset.type === "papel" ? "bg-paper/12 text-paper-strong" : "bg-brick/12 text-brick-strong";

type FundDetailsProps = {
  row: PositionRow;
  onEdit: () => void;
  onDelete: () => void;
};

/** Os números de um fundo e as ações dele: no painel ao lado da tabela (computador) ou na janela (celular). */
const FundDetails = ({ row, onEdit, onDelete }: FundDetailsProps) => {
  const { asset } = row;
  const max = Math.max(row.weight, row.target);
  const tiles = [
    ["Investido", formatBRL(row.invested)],
    ["Rendimento", formatBRL(row.income)],
    ["Yield on cost", formatPct(row.yieldOnCost, 2)],
    ["Nota", `${asset.rating} de 10`],
  ];
  return (
    <div className="flex flex-col gap-5 tabular-nums">
      <span className={cn("self-start rounded-full px-2.5 py-1 text-xs font-semibold", typeChip(asset))}>
        {formatKind(asset)}
      </span>
      <dl className="grid grid-cols-2 gap-2.5">
        {tiles.map(([label, value]) => (
          <div key={label} className="flex flex-col gap-1 rounded-xl bg-sunken p-3">
            <dt className="text-xs text-muted">{label}</dt>
            <dd className="text-base font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-col gap-2.5">
        <div className="flex justify-between text-[13px]">
          <span className="font-semibold">Peso × meta</span>
          <span className="text-muted">
            {formatPct(row.weight)} de {formatPct(row.target)}
          </span>
        </div>
        <span className="relative h-2.5 rounded bg-sunken" aria-hidden="true">
          <span
            className={cn("absolute inset-y-0 left-0 rounded", typeBar(asset))}
            style={{ width: `${max > 0 ? (row.weight / max) * 100 : 0}%` }}
          />
          <span
            className="absolute -inset-y-1 w-0.5 -translate-x-1/2 rounded-sm bg-fg"
            style={{ left: `${max > 0 ? (row.target / max) * 100 : 0}%` }}
          />
        </span>
        <Gap gap={row.gap} />
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2.5 text-sm">
        <dt className="text-muted">Cotas</dt>
        <dd className="text-right">{formatNumber(asset.shares)}</dd>
        <dt className="text-muted">Preço médio</dt>
        <dd className="text-right">{formatPerShare(asset.averagePrice)}</dd>
        <dt className="text-muted">Último rendimento</dt>
        <dd className="text-right">{formatPerShare(asset.lastDividend)} por cota</dd>
        <dt className="text-muted">Nota e meta</dt>
        <dd className="text-right">
          {asset.rating} · {formatPct(row.target)}
        </dd>
        <dt className="text-muted">Em 12 meses</dt>
        <dd className="text-right">{formatBRL(row.income * 12)}</dd>
      </dl>
      <div className="grid grid-cols-2 gap-2">
        <Button onClick={onEdit}>Editar</Button>
        <Button variant="outline" className="text-down" onClick={onDelete}>
          Excluir
        </Button>
      </div>
    </div>
  );
};

export const FiiTable = ({ assets, filter, query = "", onEdit, onDelete }: FiiTableProps) => {
  const [sort, setSort] = useState<SortField>("invested");
  const [asc, setAsc] = useState(false);
  const detailTitleId = useId();
  const detailId = useId();
  const detailHeading = useRef<HTMLHeadingElement>(null);
  const tableRef = useRef<HTMLTableElement>(null);
  // celular: o fundo aberto na janela; computador: o fundo no painel ao lado da tabela
  const [openId, setOpenId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const all = positionRows(assets);
  const search = query.trim().toUpperCase();
  const open = all.find((r) => r.asset.id === openId) ?? null;
  const selected = all.find((r) => r.asset.id === selectedId) ?? null;
  const rows = all
    .filter((r) => filter === "all" || r.asset.type === filter)
    .filter((r) => r.asset.ticker.includes(search))
    .toSorted((x, y) => {
      const direction = asc ? 1 : -1;
      if (sort === "ticker") return x.asset.ticker.localeCompare(y.asset.ticker) * direction;
      if (sort === "gap") return (x.gap - y.gap) * direction;
      if (sort === "yield") return (x.yieldOnCost - y.yieldOnCost) * direction;
      return (x.invested - y.invested) * direction;
    });

  const totalShares = all.reduce((acc, r) => acc + r.asset.shares, 0);
  const invested = all.reduce((acc, r) => acc + r.invested, 0);
  const income = all.reduce((acc, r) => acc + r.income, 0);
  const maxWeight = Math.max(...rows.map((r) => Math.max(r.weight, r.target)), 0);

  // o painel abre depois da tabela inteira: o foco vai ao título dele (e não fica no botão da linha)
  useEffect(() => {
    if (selectedId) detailHeading.current?.focus();
  }, [selectedId]);

  /** Fecha o painel e devolve o foco ao botão do fundo na tabela. */
  function closeDetails() {
    const id = selectedId;
    setSelectedId(null);
    tableRef.current?.querySelector<HTMLElement>(`[${ASSET_FOCUS_ATTR}="${id}"]`)?.focus();
  }

  const searchStatus =
    rows.length === 0
      ? "Nenhum fundo encontrado"
      : !search
        ? ""
        : `${formatNumber(rows.length)} ${rows.length === 1 ? "fundo encontrado" : "fundos encontrados"}`;

  function onSort(field: SortField) {
    if (field === sort) setAsc(!asc);
    else {
      setSort(field);
      // ticker de A a Z; abaixo da meta primeiro; maior investido e maior yield primeiro
      setAsc(field === "ticker" || field === "gap");
    }
  }

  const actions = (a: Asset) => (
    <div className="flex justify-end gap-1">
      <Button variant="ghost" size="icon" onClick={() => onEdit(a)} aria-label={`Editar ${a.ticker}`}>
        <PencilSimpleIcon size={18} />
      </Button>
      <Button variant="danger" size="icon" onClick={() => onDelete(a)} aria-label={`Excluir ${a.ticker}`}>
        <TrashSimpleIcon size={18} />
      </Button>
    </div>
  );

  return (
    <>
      {/* sempre montada, para o leitor de tela ler o resultado da busca enquanto se digita */}
      <p role="status" className="sr-only">
        {searchStatus}
      </p>
      {rows.length === 0 && (
        <p className="rounded-[20px] border border-dashed border-line-strong px-4 py-10 text-center text-sm text-muted">
          {search ? `Nenhum fundo com “${query.trim()}” no ticker.` : `Nenhum fundo de ${filter} na carteira.`}
        </p>
      )}

      {/* Celular: um card por fundo; tocar abre os detalhes e as ações. */}
      <ul className="flex flex-col gap-2.5 md:hidden">
        {rows.map((r) => (
          <li key={r.asset.id}>
            <button
              type="button"
              onClick={() => setOpenId(r.asset.id)}
              {...{ [ASSET_FOCUS_ATTR]: r.asset.id }}
              className="flex w-full flex-col gap-3 rounded-2xl border border-line bg-surface p-4 text-left tabular-nums"
            >
              <span className="flex w-full items-start justify-between gap-3">
                <span className="flex min-w-0 flex-col gap-1.5">
                  <span className="flex items-center gap-2">
                    <span className="font-mono text-[15px] font-semibold">{r.asset.ticker}</span>
                    <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", typeChip(r.asset))}>
                      {r.asset.type === "papel" ? "Papel" : "Tijolo"}
                    </span>
                  </span>
                  <span className="text-xs text-muted">
                    nota {r.asset.rating} · {formatNumber(r.asset.shares)} cotas · PM {formatPerShare(r.asset.averagePrice)}
                  </span>
                </span>
                <span className="flex items-center gap-1">
                  <span className="text-[15px] font-semibold">{formatBRL(r.invested)}</span>
                  <CaretRightIcon size={14} className="shrink-0 text-faint" aria-hidden="true" />
                </span>
              </span>
              <span className="relative h-2 w-full rounded bg-sunken" aria-hidden="true">
                <span
                  className={cn("absolute inset-y-0 left-0 rounded", typeBar(r.asset))}
                  style={{ width: `${maxWeight > 0 ? (r.weight / maxWeight) * 100 : 0}%` }}
                />
                <span
                  className="absolute -inset-y-[3px] w-0.5 -translate-x-1/2 rounded-sm bg-fg"
                  style={{ left: `${maxWeight > 0 ? (r.target / maxWeight) * 100 : 0}%` }}
                />
              </span>
              <span className="flex w-full flex-wrap justify-between gap-x-3 gap-y-1 text-xs">
                <span>
                  <span className="font-semibold">{formatPct(r.weight)}</span>{" "}
                  <span className="text-muted">/ meta {formatPct(r.target)}</span>
                </span>
                <span className="text-fg-soft">
                  {formatBRL(r.income)}/mês · YoC {formatPct(r.yieldOnCost, 2)}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>

      {/* Computador: tabela. */}
      <div className="hidden flex-wrap items-start gap-4 md:flex">
      <div className={cn("min-w-0 flex-[999_1_640px] scroll-pr-30 overflow-x-auto rounded-[20px] border border-line bg-surface", rows.length === 0 && "hidden")}>
        <table ref={tableRef} className="w-full border-separate border-spacing-0 whitespace-nowrap tabular-nums">
          <caption className="sr-only">Fundos da carteira</caption>
          <thead>
            <tr className="bg-sunken text-left font-mono text-[11px] tracking-[0.06em] text-subtle uppercase">
              <SortHeader field="ticker" sort={sort} asc={asc} onSort={onSort} className="pl-5 text-left">
                Fundo
              </SortHeader>
              <th scope="col" className="px-2 py-[18px] text-right font-medium">
                Cotas
              </th>
              <th scope="col" className="px-2 py-[18px] text-right font-medium">
                Preço médio
              </th>
              <SortHeader field="invested" sort={sort} asc={asc} onSort={onSort} className="text-right">
                Investido
              </SortHeader>
              <SortHeader field="gap" sort={sort} asc={asc} onSort={onSort} className="pl-4 text-left">
                Peso / meta
              </SortHeader>
              <th scope="col" className="px-2 py-[18px] text-right font-medium">
                Rendimento
              </th>
              <SortHeader field="yield" sort={sort} asc={asc} onSort={onSort} className="text-right">
                Yield on cost
              </SortHeader>
              {/* a coluna das ações fica presa à direita: com a tabela mais larga que a tela, elas não somem */}
              <th scope="col" className="sticky right-0 bg-sunken px-4 shadow-[inset_1px_0_0_var(--c-line)] py-[18px] text-right font-medium">
                Ações
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr
                key={r.asset.id}
                className={cn(
                  // a linha fica nas células: na linha da tabela, a coluna presa a cobriria
                  "*:border-t *:border-hairline",
                  selected?.asset.id === r.asset.id && "bg-selected shadow-[inset_3px_0_0_var(--c-paper)]",
                )}
              >
                <th scope="row" className="py-4 pr-3 pl-5 text-left font-normal">
                  <div className="flex items-center gap-3.5">
                    <span className={cn("h-9 w-1 rounded", typeBar(r.asset))} aria-hidden="true" />
                    <div className="flex flex-col gap-1">
                      <span className="font-mono text-[15px] font-medium">
                        <button
                          type="button"
                          onClick={() => setSelectedId(selected?.asset.id === r.asset.id ? null : r.asset.id)}
                          aria-label={`Ver detalhes de ${r.asset.ticker}`}
                          aria-expanded={selected?.asset.id === r.asset.id}
                          aria-controls={selected?.asset.id === r.asset.id ? detailId : undefined}
                          {...{ [ASSET_FOCUS_ATTR]: r.asset.id }}
                          className="rounded-sm hover:underline"
                        >
                          {r.asset.ticker}
                        </button>
                        {r.asset.shares === 0 && <span className="ml-2 font-sans text-xs text-muted">sem cotas</span>}
                      </span>
                      <span className="text-xs text-muted">
                        {formatKind(r.asset)} · nota {r.asset.rating}
                      </span>
                    </div>
                  </div>
                </th>
                <td className="px-2 py-4 text-right text-sm">{formatNumber(r.asset.shares)}</td>
                <td className="px-2 py-4 text-right text-sm text-muted">{formatPerShare(r.asset.averagePrice)}</td>
                <td className="px-2 py-4 text-right text-sm font-semibold">{formatBRL(r.invested)}</td>
                <td className="py-4 pr-2 pl-4">
                  <div className="flex items-center gap-2.5">
                    <span className="relative h-1.5 w-14 rounded-full bg-hairline" aria-hidden="true">
                      <span
                        className={cn("block h-1.5 rounded-full", typeBar(r.asset))}
                        style={{ width: `${maxWeight > 0 ? (r.weight / maxWeight) * 100 : 0}%` }}
                      />
                      <span
                        className="absolute -top-1 h-3.5 w-0.5 -translate-x-1/2 rounded-sm bg-fg"
                        style={{ left: `${maxWeight > 0 ? (r.target / maxWeight) * 100 : 0}%` }}
                      />
                    </span>
                    <span className="flex flex-col">
                      <span className="text-[13px]">
                        {formatPct(r.weight)} <span className="text-faint">/ {formatPct(r.target)}</span>
                      </span>
                      <Gap gap={r.gap} />
                    </span>
                  </div>
                </td>
                <td className="px-2 py-4 text-right">
                  <span className="flex flex-col items-end">
                    <span className="text-sm">{formatBRL(r.income)}</span>
                    <span className="text-xs text-muted">{formatPerShare(r.asset.lastDividend)} por cota</span>
                  </span>
                </td>
                <td className="px-2 py-4 text-right">
                  <span className="flex flex-col items-end">
                    <span className="text-sm">{formatPct(r.yieldOnCost, 2)}</span>
                    <span className="text-xs text-muted">ao ano</span>
                  </span>
                </td>
                <td className={cn("sticky right-0 px-4 py-4 shadow-[inset_1px_0_0_var(--c-hairline)]", selected?.asset.id === r.asset.id ? "bg-selected" : "bg-surface")}>
                  {actions(r.asset)}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="bg-sunken *:border-t *:border-line">
              <th scope="row" className="px-4 py-5 text-left text-sm font-medium text-muted">
                {/* a soma é sempre da carteira inteira, também com só parte dela na tela */}
                {filter === "all" && !search ? "Total" : "Total da carteira"}
              </th>
              <td className="px-2 py-5 text-right text-sm">{formatNumber(totalShares)}</td>
              <td className="px-2 py-5" />
              <td className="px-2 py-5 text-right text-base font-semibold">{formatBRL(invested)}</td>
              <td className="py-5 pr-2 pl-4 text-[13px] text-muted">100%</td>
              <td className="px-2 py-5 text-right text-sm font-semibold">{formatBRL(income)}</td>
              <td className="px-2 py-5 text-right text-sm font-semibold">
                {formatPct(yieldOnCost(invested, income), 2)}
              </td>
              <td className="sticky right-0 bg-sunken px-4 shadow-[inset_1px_0_0_var(--c-line)] py-5" />
            </tr>
          </tfoot>
        </table>
      </div>

        {selected && (
          <aside
            id={detailId}
            aria-labelledby={detailTitleId}
            className="flex min-w-0 flex-[1_1_300px] flex-col gap-4 rounded-[20px] border border-line bg-surface p-5"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 id={detailTitleId} ref={detailHeading} tabIndex={-1} className="font-mono text-xl font-semibold focus:outline-none">
                {selected.asset.ticker}
              </h2>
              <Button variant="ghost" size="icon" onClick={closeDetails} aria-label="Fechar detalhes">
                <XIcon size={18} />
              </Button>
            </div>
            <FundDetails row={selected} onEdit={() => onEdit(selected.asset)} onDelete={() => onDelete(selected.asset)} />
          </aside>
        )}
      </div>

      <Modal open={!!open} title={open?.asset.ticker ?? ""} onClose={() => setOpenId(null)}>
        {open && (
          <FundDetails
            row={open}
            onEdit={() => {
              setOpenId(null);
              onEdit(open.asset);
            }}
            onDelete={() => {
              setOpenId(null);
              onDelete(open.asset);
            }}
          />
        )}
      </Modal>
    </>
  );
};
