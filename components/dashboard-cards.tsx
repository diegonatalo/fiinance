import Link from "next/link";
import { Card, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import { formatBRL, formatPct } from "@/lib/format";
import type { PositionRow } from "@/lib/summary";
import type { Asset } from "@/types/fii";

const typeColor = (asset: Asset) => (asset.type === "papel" ? "bg-paper" : "bg-brick");

const pctOf = (value: number, max: number) => `${max > 0 ? (value / max) * 100 : 0}%`;

/** O peso de cada fundo na carteira, com um traço na meta que a nota define. */
export const WeightTargetCard = ({ rows, className }: { rows: PositionRow[]; className?: string }) => {
  const max = Math.max(...rows.map((r) => Math.max(r.weight, r.target)), 0);
  return (
    <Card className={cn("flex flex-col gap-5 sm:p-6", className)}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
        <CardTitle>Peso × meta</CardTitle>
        <span className="flex gap-4 text-xs text-muted" aria-hidden="true">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-3.5 rounded-sm bg-paper" /> peso
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-0.5 bg-fg" /> meta pela nota
          </span>
        </span>
      </div>
      {rows.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted">Nenhum fundo na carteira.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {rows.map((r) => (
            <li
              key={r.asset.id}
              className="grid grid-cols-[64px_minmax(0,1fr)_auto] items-center gap-3 text-[13px] tabular-nums md:grid-cols-[76px_minmax(0,1fr)_132px]"
            >
              <span className="font-mono font-medium">{r.asset.ticker}</span>
              <span className="relative h-2.5 rounded bg-sunken" aria-hidden="true">
                <span className={cn("absolute inset-y-0 left-0 rounded", typeColor(r.asset))} style={{ width: pctOf(r.weight, max) }} />
                <span
                  className="absolute -inset-y-1 w-0.5 -translate-x-1/2 rounded-sm bg-fg"
                  style={{ left: pctOf(r.target, max) }}
                />
              </span>
              <span className="text-right">
                <span className="font-semibold">{formatPct(r.weight)}</span>{" "}
                <span className="text-muted">meta {formatPct(r.target)}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <p className="text-xs text-muted">A meta de cada fundo é a nota dele dividida pela soma das notas.</p>
        <Link href="/app/carteira" className="flex min-h-11 items-center text-[13px] font-medium text-paper-strong hover:underline">
          Ver carteira →
        </Link>
      </div>
    </Card>
  );
};

/** Quanto cada fundo deve pagar por mês, do maior para o menor. */
export const IncomeCard = ({ rows, className }: { rows: PositionRow[]; className?: string }) => {
  const sorted = rows.filter((r) => r.income > 0).toSorted((a, b) => b.income - a.income);
  const max = sorted[0]?.income ?? 0;
  const total = sorted.reduce((acc, r) => acc + r.income, 0);
  return (
    <Card className={cn("flex flex-col gap-5 sm:p-6", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <CardTitle>Proventos por fundo</CardTitle>
        <span className="text-xs text-muted">por mês</span>
      </div>
      {sorted.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted">Nenhum fundo com rendimento cadastrado.</p>
      ) : (
        <>
          <ul className="flex flex-col gap-3">
            {sorted.map((r) => (
              <li key={r.asset.id} className="grid grid-cols-[64px_minmax(0,1fr)_84px] items-center gap-3 text-[13px] tabular-nums">
                <span className="font-mono font-medium">{r.asset.ticker}</span>
                <span className="h-2 rounded-sm bg-sunken" aria-hidden="true">
                  <span className={cn("block h-2 rounded-sm", typeColor(r.asset))} style={{ width: pctOf(r.income, max) }} />
                </span>
                <span className="text-right">{formatBRL(r.income)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-auto flex justify-between border-t border-hairline pt-3 text-[13px] tabular-nums">
            <span className="text-muted">Total</span>
            <span className="font-semibold">{formatBRL(total)}</span>
          </div>
        </>
      )}
    </Card>
  );
};
