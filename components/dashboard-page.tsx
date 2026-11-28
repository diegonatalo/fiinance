"use client";

import { FundsOverview, IncomeCard, WeightTargetCard } from "@/components/dashboard-cards";
import { DashboardStats } from "@/components/dashboard-stats";
import { DiversificationCards } from "@/components/diversification-card";
import { PageHeader } from "@/components/page-header";
import { usePortfolioContext } from "@/hooks/use-portfolio-context";
import { distributionByType } from "@/lib/distribution";
import { furthestBelowTarget, positionRows } from "@/lib/summary";

export const DashboardPage = () => {
  const { assets, summary } = usePortfolioContext();
  const all = positionRows(assets);
  const rows = all.filter((r) => r.asset.shares > 0).toSorted((a, b) => b.invested - a.invested);
  const paper = distributionByType(assets).find((s) => s.name === "Papel")?.amount ?? 0;
  const paperShare = summary.totalInvested > 0 ? (paper / summary.totalInvested) * 100 : 0;

  return (
    <>
      <PageHeader title="Painel" description="Sua carteira pelo preço médio e pelo último rendimento de cada fundo." />
      <DashboardStats summary={summary} paperShare={paperShare} behind={furthestBelowTarget(all)} />
      {rows.length > 0 && (
        <>
          <DiversificationCards assets={assets} />
          <div className="flex flex-wrap gap-4">
            <WeightTargetCard rows={rows} className="flex-[2_1_520px]" />
            <IncomeCard rows={rows} className="flex-[1_1_320px]" />
          </div>
          <FundsOverview rows={rows} className="max-md:hidden" />
        </>
      )}
    </>
  );
};
