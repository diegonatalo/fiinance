import Image from "next/image";
import { PHOTOS } from "@/lib/landing";

/**
 * Foto do centro de São Paulo com três cards do app por cima (valores de
 * exemplo, os mesmos dos prints). Os cards são decorativos.
 */
export const HeroVisual = () => (
  <div className="relative h-[460px] min-w-0 flex-[1_1_440px] sm:h-[540px]">
    <Image
      src={PHOTOS.skyline.src}
      alt={PHOTOS.skyline.alt}
      fill
      priority
      sizes="(min-width: 1200px) 560px, (min-width: 768px) 50vw, 100vw"
      className="rounded-[36px] object-cover object-[50%_60%]"
    />

    <div aria-hidden="true">
      <div className="absolute top-7 left-5 flex w-[236px] flex-col gap-2 rounded-[20px] border border-hero-line bg-hero p-[18px] text-on-hero shadow-[0_24px_48px_-20px_rgba(11,13,16,0.45)] sm:left-7">
        <span className="text-xs text-hero-muted">Total investido</span>
        <span className="text-[26px] font-semibold tracking-[-0.03em] tabular-nums">R$ 28.619,40</span>
        <span className="flex h-1.5 gap-0.5 overflow-hidden rounded-full">
          <span className="w-[51.7%] bg-hero-paper" />
          <span className="flex-1 bg-hero-brick" />
        </span>
        <span className="text-[11px] text-hero-muted tabular-nums">Papel 51,7% · Tijolo 48,3%</span>
      </div>

      <div className="absolute top-[216px] right-4 flex items-center gap-3 rounded-[18px] border border-line bg-surface py-3 pr-4 pl-3 shadow-[0_18px_40px_-18px_rgba(11,13,16,0.28)]">
        <span className="flex size-10 items-center justify-center rounded-xl bg-paper/12 text-paper-strong">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="9" cy="9" r="6" />
            <path d="M15.5 9.5a6 6 0 1 1-6 6" />
          </svg>
        </span>
        <span className="flex flex-col gap-0.5">
          <span className="text-xs text-muted">Proventos por mês</span>
          <span className="text-lg font-semibold text-paper-strong tabular-nums">R$ 243,61</span>
        </span>
      </div>

      <div className="absolute bottom-7 left-1/2 flex w-[300px] max-w-[calc(100%-32px)] -translate-x-1/2 items-center gap-4 rounded-[20px] border border-line bg-surface p-4 shadow-[0_24px_48px_-20px_rgba(11,13,16,0.3)]">
        {/* tijolo por segmento: 33,4 / 27,7 / 23,0 / 15,9 num círculo de comprimento 100 */}
        <svg viewBox="0 0 42 42" className="size-[72px] shrink-0 -rotate-90">
          {[
            ["var(--c-series-1)", "32.6 67.4", "0"],
            ["var(--c-series-2)", "26.9 73.1", "-33.4"],
            ["var(--c-series-3)", "22.2 77.8", "-61.1"],
            ["var(--c-series-4)", "15.1 84.9", "-84.1"],
          ].map(([stroke, dash, offset]) => (
            <circle key={stroke} cx="21" cy="21" r="15.915" fill="none" strokeWidth="6" stroke={stroke} strokeDasharray={dash} strokeDashoffset={offset} />
          ))}
        </svg>
        <span className="flex flex-1 flex-col gap-1.5 text-xs tabular-nums">
          <span className="text-[13px] font-semibold">Tijolo por segmento</span>
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-[2px] bg-[var(--c-series-1)]" />
            <span className="flex-1 text-fg-soft">Logístico</span>33,4%
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-[2px] bg-[var(--c-series-2)]" />
            <span className="flex-1 text-fg-soft">Shoppings</span>27,7%
          </span>
        </span>
      </div>
    </div>
  </div>
);
