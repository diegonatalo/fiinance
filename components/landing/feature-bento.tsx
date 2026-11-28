import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { FEATURES, type FeatureIcon } from "@/lib/landing";

/** Barras de peso × meta do card grande (valores de exemplo). */
const BARS = [
  { ticker: "MXRF11", weight: 25.7, target: 12.5, paper: true },
  { ticker: "HGLG11", weight: 16.1, target: 18.8, paper: false },
  { ticker: "KNIP11", weight: 8.1, target: 10.4, paper: true },
  { ticker: "TRBL11", weight: 7.7, target: 12.5, paper: false },
];
const SCALE = 30;
const pct = (n: number) => `${n.toFixed(1).replace(".", ",")}%`;

const Donut = ({ arcs }: { arcs: [string, number, number][] }) => (
  <svg viewBox="0 0 42 42" className="size-[76px] -rotate-90">
    {arcs.map(([stroke, length, offset]) => (
      <circle
        key={stroke}
        cx="21"
        cy="21"
        r="15.915"
        fill="none"
        strokeWidth="7"
        stroke={stroke}
        strokeDasharray={`${length} ${100 - length}`}
        strokeDashoffset={-offset}
      />
    ))}
  </svg>
);

/** O que vai embaixo do texto de cada recurso. */
const VISUALS: Record<Exclude<FeatureIcon, "target">, ReactNode> = {
  coins: (
    <span className="text-[44px] font-semibold tracking-[-0.04em] text-paper-strong tabular-nums">
      R$ 243,61<span className="text-base font-medium text-fg-soft"> /mês</span>
    </span>
  ),
  chart: (
    <span className="flex gap-3.5">
      <Donut arcs={[["var(--c-paper)", 50.9, 0], ["var(--c-brick)", 47.5, 51.7]]} />
      <Donut
        arcs={[
          ["var(--c-series-1)", 32.6, 0],
          ["var(--c-series-2)", 26.9, 33.4],
          ["var(--c-series-3)", 22.2, 61.1],
          ["var(--c-series-4)", 15.1, 84.1],
        ]}
      />
      <Donut arcs={[["var(--c-series-2)", 49, 0], ["var(--c-series-1)", 33.8, 49.8], ["var(--c-series-4)", 14.8, 84.4]]} />
    </span>
  ),
  calculator: (
    <span className="flex items-baseline gap-2 tabular-nums">
      <span className="text-[44px] font-semibold tracking-[-0.04em] text-brick-strong">119</span>
      <span className="text-[15px] text-fg-soft">cotas de XPML11</span>
    </span>
  ),
  device: null,
};

const TINT: Record<Exclude<FeatureIcon, "target">, string> = {
  coins: "bg-paper/10",
  chart: "bg-surface",
  calculator: "bg-brick/10",
  device: "bg-surface",
};

/** Recursos em bento: o primeiro num card escuro grande, com as barras de peso × meta. */
export const FeatureBento = () => {
  const [main, ...rest] = FEATURES;
  return (
    <ul className="flex flex-wrap gap-5">
      <li className="flex min-w-0 flex-[2_1_600px] flex-wrap gap-7 rounded-[28px] border border-hero-line bg-hero p-8 text-on-hero">
        <div className="flex flex-[1_1_240px] flex-col gap-3">
          <h3 className="text-2xl font-semibold tracking-[-0.02em]">{main.title}</h3>
          <p className="text-[15px] leading-relaxed text-hero-muted">{main.text}</p>
        </div>
        <div aria-hidden="true" className="flex flex-[2_1_320px] flex-col gap-3.5 text-[13px] tabular-nums">
          {BARS.map((b) => (
            <div key={b.ticker} className="grid grid-cols-[64px_minmax(0,1fr)_96px] items-center gap-3">
              <span className="font-mono">{b.ticker}</span>
              <span className="relative h-2.5 rounded-full bg-white/8">
                <span
                  className={cn("absolute inset-y-0 left-0 rounded-full", b.paper ? "bg-hero-paper" : "bg-hero-brick")}
                  style={{ width: `${(b.weight / SCALE) * 100}%` }}
                />
                <span className="absolute -inset-y-1 w-0.5 bg-on-hero" style={{ left: `${(b.target / SCALE) * 100}%` }} />
              </span>
              <span className="text-right">
                {pct(b.weight)} · <span className="text-hero-muted">{pct(b.target)}</span>
              </span>
            </div>
          ))}
        </div>
      </li>
      {rest.map((f) => {
        const key = f.icon as Exclude<FeatureIcon, "target">;
        return (
          <li
            key={f.title}
            className={cn(
              "relative flex min-w-0 flex-[1_1_300px] flex-col gap-3.5 overflow-hidden rounded-[28px] border border-line p-8",
              TINT[key],
              key === "device" && "min-h-[220px]",
            )}
          >
            <h3 className="text-[22px] font-semibold tracking-[-0.02em]">{f.title}</h3>
            <p className={cn("text-[15px] leading-relaxed text-fg-soft", key === "device" && "pr-24")}>{f.text}</p>
            {VISUALS[key] && (
              <div aria-hidden="true" className="mt-auto pt-2">
                {VISUALS[key]}
              </div>
            )}
            {key === "device" && (
              <div
                aria-hidden="true"
                className="absolute -bottom-14 right-8 flex h-[170px] w-[92px] flex-col gap-1.5 rounded-[22px] border border-hero-line bg-hero p-2"
              >
                <span className="h-[34px] rounded-[10px] bg-white/8" />
                <span className="h-1.5 w-[70%] rounded-full bg-hero-paper" />
                <span className="h-1.5 w-1/2 rounded-full bg-hero-brick" />
                <span className="h-1.5 w-[60%] rounded-full bg-hero-paper" />
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
};
