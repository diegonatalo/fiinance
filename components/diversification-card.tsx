import { DonutChart } from "@/components/donut-chart";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import { distributionByRisk, distributionBySegment } from "@/lib/distribution";
import { BRICK_SEGMENTS, RISK_PROFILES, type Asset } from "@/types/fii";

const NEUTRAL = "var(--c-track)";

/**
 * Cada nome da lista leva sempre a mesma cor; o que não está nela fica neutro:
 * "outro" e "sem segmento" (a convenção para "outros" é o cinza).
 */
const slotColor = (names: readonly string[]) => (name: string) => {
  const i = names.indexOf(name);
  return i < 0 ? NEUTRAL : `var(--c-series-${i + 1})`;
};

const segmentColor = slotColor(BRICK_SEGMENTS.filter((s) => s !== "outro"));
const riskColor = slotColor(RISK_PROFILES);

/**
 * Diversificação pelo valor investido: tijolo por segmento e papel por risco.
 * A divisão papel × tijolo já aparece no card do total investido.
 */
export const DiversificationCards = ({ assets, className }: { assets: Asset[]; className?: string }) => (
  <section aria-label="Diversificação pelo valor investido" className={cn("grid gap-4 lg:grid-cols-2", className)}>
    <Card className="sm:p-6">
      <DonutChart
        title="Tijolo por segmento"
        slices={distributionBySegment(assets)}
        color={segmentColor}
        empty="Nenhum fundo de tijolo na carteira."
      />
    </Card>
    <Card className="sm:p-6">
      <DonutChart
        title="Papel por risco"
        slices={distributionByRisk(assets)}
        color={riskColor}
        empty="Nenhum fundo de papel na carteira."
      />
    </Card>
  </section>
);
