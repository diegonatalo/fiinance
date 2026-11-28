"use client";

import { FundsCard, TopHoldings } from "@/components/composition-cards";
import { DashboardHero } from "@/components/dashboard-hero";
import { DiversificationCard } from "@/components/diversification-card";
import { usePortfolioContext } from "@/hooks/use-portfolio-context";
import { positionRows } from "@/lib/summary";

export const DashboardPage = () => {
  const { assets, summary } = usePortfolioContext();
  const rows = positionRows(assets)
    .filter((r) => r.asset.shares > 0)
    .toSorted((a, b) => b.invested - a.invested);

  return (
    <>
      <DashboardHero summary={summary} />
      <div className="flex flex-wrap gap-6">
        <TopHoldings rows={rows} className="w-full md:hidden" />
        <DiversificationCard assets={assets} className="w-full" />
        <FundsCard rows={rows} className="w-full max-md:hidden" />
      </div>
    </>
  );
};
