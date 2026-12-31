import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { formatBRL, formatNumber, formatPct } from "@/lib/format";
import type { PositionRow, Summary } from "@/lib/summary";

type DashboardStatsProps = {
  /** quantos fundos há na carteira, com ou sem cotas */
  fundCount: number;
  summary: Summary;
  /** quanto do total está em papel, em % */
  paperShare: number;
  /** o fundo mais abaixo da meta, se houver */
  behind: PositionRow | null;
};

/**
 * Um valor longo diminui até caber no cartão, em vez de sair cortado: cada caractere ocupa cerca
 * de meia letra. O cartão precisa de `[container-type:inline-size]`.
 */
const fitTo = (value: string) => ({ "--fit": `${Math.floor(190 / value.length)}cqi` }) as CSSProperties;

const Tile = ({ label, value, note, accent }: { label: string; value: string; note: ReactNode; accent?: boolean }) => (
  <div className="flex min-w-0 flex-col gap-1.5 rounded-2xl border border-line bg-surface p-4 [container-type:inline-size] md:gap-2 md:p-5">
    <dt className="text-xs text-muted md:text-[13px]">{label}</dt>
    <dd
      className={cn(
        "text-[length:min(1.25rem,var(--fit))] leading-7 font-semibold tracking-[-0.03em] whitespace-nowrap tabular-nums md:text-[length:min(26px,var(--fit))]",
        accent && "text-paper-strong",
      )}
      style={fitTo(value)}
    >
      {value}
    </dd>
    <dd className="text-[11px] text-muted tabular-nums md:text-xs">{note}</dd>
  </div>
);

/** Indicadores do topo do painel: o total investido em destaque e os proventos esperados. */
export const DashboardStats = ({ fundCount, summary, paperShare, behind }: DashboardStatsProps) => {
  const funds = `${formatNumber(summary.activeAssets)} ${summary.activeAssets === 1 ? "fundo" : "fundos"}`;
  const total = formatBRL(summary.totalInvested);
  const noShares = summary.activeAssets === 0;
  return (
    <section aria-label="Resumo" className="flex flex-col gap-3">
      <dl className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4">
        <div className="col-span-2 flex min-w-0 flex-col justify-center gap-2 rounded-2xl border border-hero-line bg-hero p-5 text-on-hero [container-type:inline-size] md:col-span-1 md:row-span-2 md:gap-3 md:p-6">
          <dt className="text-[13px] text-hero-muted">Total investido</dt>
          <dd
            className="text-[length:min(30px,var(--fit))] font-semibold tracking-[-0.03em] whitespace-nowrap tabular-nums md:text-[length:min(34px,var(--fit))]"
            style={fitTo(total)}
          >
            {total}
          </dd>
          <dd className="flex h-1.5 gap-0.5 overflow-hidden rounded-full" aria-hidden="true">
            <span className="bg-hero-paper" style={{ width: `${paperShare}%` }} />
            <span className="flex-1 bg-hero-brick" />
          </dd>
          <dd className="text-xs text-hero-muted tabular-nums">
            Papel {formatPct(paperShare)} · Tijolo {formatPct(noShares ? 0 : 100 - paperShare)} · {funds}
          </dd>
        </div>
        <Tile label="Proventos esperados" value={formatBRL(summary.expectedIncome)} note="por mês, pelo último rendimento" accent />
        <Tile label="Em 12 meses" value={formatBRL(summary.expectedIncome * 12)} note="se o rendimento se mantiver" />
        <Tile label="Yield on cost" value={formatPct(summary.yieldOnCost, 2)} note="ao ano, sobre o preço médio" />
        <Tile
          label="Mais abaixo da meta"
          value={behind ? behind.asset.ticker : fundCount === 0 ? "—" : "Nenhum"}
          note={
            behind
              ? `${formatPct(behind.weight)} da carteira · meta ${formatPct(behind.target)}`
              : fundCount === 0
                ? "sem fundos na carteira"
                : "todos na meta ou acima"
          }
        />
      </dl>
      {noShares && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-[20px] border border-dashed border-line-strong p-6">
          <p className="text-[15px] text-fg-soft">
            {fundCount === 0
              ? "Sua carteira está vazia. Cadastre o primeiro fundo para ver o painel."
              : "Seus fundos ainda estão sem cotas. Informe as cotas e o preço médio para ver o painel."}
          </p>
          <Link href="/app/carteira" className={buttonClasses()}>
            {fundCount === 0 ? "Cadastrar fundo" : "Informar as cotas"}
          </Link>
        </div>
      )}
    </section>
  );
};
