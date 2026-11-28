import Link from "next/link";
import { Card, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import { formatBRL, formatKind, formatNumber, formatPct } from "@/lib/format";
import { yieldOnCost, type PositionRow } from "@/lib/summary";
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
      <p className="text-xs text-muted">A meta de cada fundo é a nota dele dividida pela soma das notas.</p>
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

/** No computador: todos os fundos numa tabela compacta, com link para a carteira. */
export const FundsOverview = ({ rows, className }: { rows: PositionRow[]; className?: string }) => {
  if (rows.length === 0) return null;
  const invested = rows.reduce((acc, r) => acc + r.invested, 0);
  const income = rows.reduce((acc, r) => acc + r.income, 0);
  // fundos sem cotas ficam de fora, mas a meta deles conta: a soma pode não dar 100%
  const targets = rows.reduce((acc, r) => acc + r.target, 0);
  return (
    <section aria-labelledby="fundos-titulo" className={cn("overflow-hidden rounded-[20px] border border-line bg-surface", className)}>
      <div className="flex items-center justify-between gap-3 border-b border-hairline px-6 py-3">
        <h2 id="fundos-titulo" className="text-[17px] font-semibold tracking-tight">
          Fundos
        </h2>
        <Link href="/app/carteira" className="flex min-h-11 items-center text-[13px] font-medium text-paper-strong hover:underline">
          Abrir a carteira →
        </Link>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[860px] border-collapse text-[13px] tabular-nums">
          <caption className="sr-only">Resumo dos fundos</caption>
          <thead>
            <tr className="text-left text-xs text-muted">
              <th scope="col" className="px-6 py-2.5 font-medium">Fundo</th>
              <th scope="col" className="px-3 py-2.5 font-medium">Tipo</th>
              <th scope="col" className="px-3 py-2.5 text-right font-medium">Cotas</th>
              <th scope="col" className="px-3 py-2.5 text-right font-medium">Preço médio</th>
              <th scope="col" className="px-3 py-2.5 text-right font-medium">Investido</th>
              <th scope="col" className="px-3 py-2.5 text-right font-medium">Peso</th>
              <th scope="col" className="px-3 py-2.5 text-right font-medium">Meta</th>
              <th scope="col" className="px-3 py-2.5 text-right font-medium">Rendimento</th>
              <th scope="col" className="px-6 py-2.5 text-right font-medium">Yield on cost</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.asset.id} className="border-t border-hairline">
                <th scope="row" className="px-6 py-3 text-left font-normal">
                  <span className="flex items-center gap-2.5">
                    <span className={cn("size-2 rounded-full", typeColor(r.asset))} aria-hidden="true" />
                    <span className="font-mono font-medium">{r.asset.ticker}</span>
                    <span className="text-muted">nota {r.asset.rating}</span>
                  </span>
                </th>
                <td className="px-3 py-3 text-fg-soft">{formatKind(r.asset)}</td>
                <td className="px-3 py-3 text-right">{formatNumber(r.asset.shares)}</td>
                <td className="px-3 py-3 text-right">{formatBRL(r.asset.averagePrice)}</td>
                <td className="px-3 py-3 text-right font-semibold">{formatBRL(r.invested)}</td>
                <td className="px-3 py-3 text-right">{formatPct(r.weight)}</td>
                <td className="px-3 py-3 text-right text-muted">{formatPct(r.target)}</td>
                <td className="px-3 py-3 text-right">{formatBRL(r.income)}</td>
                <td className="px-6 py-3 text-right">{formatPct(r.yieldOnCost, 2)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t border-line bg-sunken font-semibold">
              <th scope="row" colSpan={4} className="px-6 py-3 text-left">
                Total
              </th>
              <td className="px-3 py-3 text-right">{formatBRL(invested)}</td>
              <td className="px-3 py-3 text-right">{formatPct(100)}</td>
              <td className="px-3 py-3 text-right">{formatPct(targets)}</td>
              <td className="px-3 py-3 text-right">{formatBRL(income)}</td>
              <td className="px-6 py-3 text-right">{formatPct(yieldOnCost(invested, income), 2)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
};
