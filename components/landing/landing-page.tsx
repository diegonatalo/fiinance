import Image from "next/image";
import Link from "next/link";
import { FeatureBento } from "@/components/landing/feature-bento";
import { HeroVisual } from "@/components/landing/hero-visual";
import { LandingHeader } from "@/components/landing/landing-header";
import { Screenshot } from "@/components/landing/screenshot";
import { SiteFooter } from "@/components/site-footer";
import { InPageLink, SkipLink } from "@/components/skip-link";
import { cn } from "@/lib/cn";
import { FAQ, FUND_TYPES, HERO, PHOTO_CREDITS, PHOTOS, SEGMENTS, STEPS } from "@/lib/landing";
import { SOURCE_URL } from "@/lib/site";

const WRAP = "mx-auto w-full max-w-[1200px] px-6";
const H2 = "text-[clamp(34px,4vw,52px)] leading-[1.02] font-semibold tracking-[-0.045em] text-balance";
const KICKER = "font-mono text-xs tracking-[0.08em] uppercase";
const PILL = "inline-flex items-center justify-center gap-2.5 rounded-full font-semibold transition-opacity hover:opacity-90";

const ArrowIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

const CheckIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="text-up">
    <path d="m5 12 5 5 9-10" />
  </svg>
);

/** Ícone de cada passo, na cor do passo. */
const STEP_ICONS = [
  { path: "M12 5v14M5 12h14", tint: "bg-paper/12 text-paper-strong" },
  { path: "m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9Z", tint: "bg-brick/12 text-brick-strong" },
  { path: "M4 19V5M4 19h16M8 15l4-4 3 3 5-6", tint: "bg-raised text-fg" },
];

/** Página inicial: apresenta o FIInance e leva ao app (`/app`). */
export const LandingPage = () => (
  <div className="flex min-h-full flex-col overflow-x-clip bg-bg text-fg">
    <SkipLink className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-4 focus:py-2" />
    <LandingHeader />
    <main id="conteudo" className="flex flex-1 flex-col">
      {/* hero */}
      <section className={cn(WRAP, "flex flex-wrap items-center gap-14 pt-12 pb-20 md:pt-16 md:pb-24")} aria-label="Sua carteira de FIIs em papel e tijolo">
        <div className="flex min-w-0 flex-[1_1_440px] flex-col gap-7">
          <p className="self-start rounded-full border border-line bg-surface px-3.5 py-1.5 text-[13px] text-fg-soft">
            {HERO.kicker}
          </p>
          <h1 className="text-[clamp(44px,6.4vw,84px)] leading-[0.98] font-semibold tracking-[-0.055em] text-balance">
            Sua carteira de FIIs em <span className="text-paper">papel</span> e <span className="text-brick">tijolo</span>.
          </h1>
          <p className="max-w-[520px] text-lg leading-relaxed text-fg-soft">{HERO.subtitle}</p>
          <div className="flex flex-wrap gap-3">
            <Link href="/app" className={cn(PILL, "h-13 bg-fg px-6 text-base text-bg")}>
              Abrir o app <ArrowIcon />
            </Link>
            <InPageLink href="#como-funciona" className={cn(PILL, "h-13 border border-line bg-surface px-6 text-base font-medium text-fg")}>
              Ver como funciona
            </InPageLink>
          </div>
          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-muted">
            {HERO.perks.map((perk) => (
              <li key={perk} className="flex items-center gap-1.5">
                <CheckIcon /> {perk}
              </li>
            ))}
          </ul>
        </div>
        <HeroVisual />
      </section>

      {/* segmentos */}
      <section aria-label="Tipos e segmentos" className="border-y border-line bg-surface">
        <div className={cn(WRAP, "flex flex-wrap items-center gap-x-5 gap-y-3 py-5")}>
          <span className={cn(KICKER, "text-muted")}>Classifica cada fundo</span>
          <ul className="flex flex-wrap gap-x-3 gap-y-2.5">
            {SEGMENTS.map((s) => (
              <li
                key={s.label}
                className={cn(
                  "rounded-full px-3 py-1.5 text-[13px] font-medium",
                  s.type === "papel" ? "bg-paper/12 text-paper-strong" : "bg-brick/12 text-brick-strong",
                )}
              >
                {s.label}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* papel e tijolo */}
      <section className={cn(WRAP, "flex flex-col gap-10 pt-28")} aria-label="Cada um com a sua régua">
        <div className="flex max-w-[680px] flex-col gap-3.5">
          <p className={cn(KICKER, "text-muted")}>Dois tipos de fundo</p>
          <h2 className={H2}>
            Cada um com a sua régua.
          </h2>
        </div>
        <ul className="flex flex-wrap gap-5">
          {FUND_TYPES.map((t) => (
            <li
              key={t.type}
              className="relative flex min-h-[460px] min-w-0 flex-[1_1_380px] flex-col justify-end overflow-hidden rounded-[32px] text-white"
            >
              <Image src={t.photo.src} alt={t.photo.alt} fill sizes="(min-width: 1200px) 580px, 100vw" className="object-cover" />
              <div className="absolute inset-0 bg-linear-to-b from-[#0b0d10]/0 from-30% to-[#0b0d10]/85" aria-hidden="true" />
              <div className="relative flex flex-col gap-3 p-8">
                <span
                  className={cn(
                    "self-start rounded-full px-3 py-1 text-[13px] font-semibold text-[#0b0d10]",
                    t.type === "papel" ? "bg-hero-paper" : "bg-hero-brick",
                  )}
                >
                  {t.label}
                </span>
                <h3 className="text-[28px] font-semibold tracking-[-0.03em]">{t.title}</h3>
                <p className="max-w-[420px] text-[15px] leading-relaxed text-[#e4e7ec]">{t.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* como funciona */}
      <section id="como-funciona" className={cn(WRAP, "flex scroll-mt-6 flex-col gap-12 py-28")} aria-label="Três passos, nenhuma planilha">
        <div className="flex max-w-[640px] flex-col gap-3.5">
          <p className={cn(KICKER, "text-brick-strong")}>Como funciona</p>
          <h2 className={H2}>
            Três passos, nenhuma planilha.
          </h2>
        </div>
        <ol className="grid grid-cols-[repeat(auto-fit,minmax(min(300px,100%),1fr))] gap-5">
          {STEPS.map((step, index) => (
            <li key={step.title} className="relative flex flex-col gap-3.5 overflow-hidden rounded-[28px] border border-line bg-surface p-7">
              <span aria-hidden="true" className="absolute -top-7 -right-1.5 text-[140px] leading-none font-bold tracking-[-0.06em] text-hairline">
                {index + 1}
              </span>
              <span className={cn("relative flex size-12 items-center justify-center rounded-[14px]", STEP_ICONS[index].tint)}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d={STEP_ICONS[index].path} />
                </svg>
              </span>
              <h3 className="relative text-[21px] font-semibold tracking-[-0.02em]">{step.title}</h3>
              <p className="relative text-[15px] leading-relaxed text-fg-soft">{step.text}</p>
              {index === 1 && (
                <span className="relative flex gap-1 pt-1" aria-hidden="true">
                  {Array.from({ length: 10 }, (_, i) => (
                    <span key={i} className={cn("h-2 flex-1 rounded-full", i < 8 ? "bg-brick" : "bg-hairline")} />
                  ))}
                </span>
              )}
            </li>
          ))}
        </ol>
      </section>

      {/* recursos */}
      <section id="recursos" className={cn(WRAP, "flex scroll-mt-6 flex-col gap-12 pb-28")} aria-label="Tudo o que a carteira precisa, num painel só">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div className="flex max-w-[640px] flex-col gap-3.5">
            <p className={cn(KICKER, "text-paper-strong")}>Recursos</p>
            <h2 className={H2}>
              Tudo o que a carteira precisa, num painel só.
            </h2>
          </div>
          <p className="max-w-[360px] text-[15px] leading-relaxed text-muted">
            Os números saem do que você cadastra: preço médio, cotas e o último rendimento de cada fundo.
          </p>
        </div>
        <FeatureBento />
      </section>

      {/* o painel */}
      <section className="border-y border-hairline bg-sunken" aria-label="Feito para a tela grande e para o bolso">
        <div className={cn(WRAP, "flex flex-col items-center gap-10 py-24")}>
          <h2 className={cn(H2, "max-w-[720px] text-center text-[clamp(30px,3.6vw,46px)]")}>
            Feito para a tela grande e para o bolso.
          </h2>
          <figure className="w-full max-w-[1040px] overflow-hidden rounded-[20px] border border-line bg-surface shadow-[0_40px_80px_-40px_rgba(11,13,16,0.35)]">
            <div className="flex items-center gap-2 border-b border-hairline px-4 py-3" aria-hidden="true">
              <span className="size-2.5 rounded-full bg-line" />
              <span className="size-2.5 rounded-full bg-line" />
              <span className="size-2.5 rounded-full bg-line" />
              <span className="mx-auto rounded-lg bg-sunken px-4 py-1 text-xs text-muted">FIInance · Painel</span>
            </div>
            <Screenshot className="max-h-[min(640px,62vw)] rounded-none border-0" />
            <figcaption className="sr-only">Print gerado com dados de exemplo.</figcaption>
          </figure>
          <p className="flex flex-wrap items-center justify-center gap-2.5 text-center text-sm text-fg-soft">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="5" y="11" width="14" height="10" rx="2" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" />
            </svg>
            Sua carteira fica só na sua conta, sem propaganda e sem cookie de rastreamento.
            <Link href="/privacidade" className="font-medium text-paper-strong underline underline-offset-4">
              Ler a política
            </Link>
          </p>
        </div>
      </section>

      {/* perguntas */}
      <section id="perguntas" className={cn(WRAP, "flex scroll-mt-6 flex-wrap gap-12 py-28")} aria-label="Antes de começar">
        <div className="flex flex-[1_1_300px] flex-col gap-3.5">
          <p className={cn(KICKER, "text-muted")}>Perguntas</p>
          <h2 className={H2}>
            Antes de começar.
          </h2>
        </div>
        <div className="flex min-w-0 flex-[2_1_520px] flex-col border-t border-line">
          {FAQ.map((item, index) => (
            <details key={item.question} open={index === 0} className="border-b border-line px-1 py-[22px]">
              <summary className="cursor-pointer text-lg font-semibold tracking-[-0.01em]">{item.question}</summary>
              <p className="mt-3 text-[15px] leading-relaxed text-fg-soft">{item.answer}</p>
            </details>
          ))}
        </div>
      </section>

      {/* chamada final */}
      <section className={cn(WRAP, "pb-24")} aria-label="Sua carteira inteira, num painel só">
        <div className="relative flex flex-wrap items-center justify-between gap-8 overflow-hidden rounded-[36px] px-[clamp(24px,5vw,56px)] py-[clamp(32px,6vw,64px)] text-white">
          <Image src={PHOTOS.skyline.src} alt="" fill sizes="(min-width: 1200px) 1152px, 100vw" className="object-cover object-[50%_45%]" />
          <div className="absolute inset-0 bg-[#0b0d10]/72" aria-hidden="true" />
          <div className="relative flex max-w-[560px] flex-col gap-3.5">
            <h2 className="text-[clamp(32px,4vw,50px)] leading-[1.02] font-semibold tracking-[-0.045em] text-balance">
              Sua carteira inteira, num painel só.
            </h2>
            <p className="text-[17px] leading-relaxed text-[#c9ced6]">Cadastre os fundos que você já tem e veja o painel na hora.</p>
          </div>
          <Link href="/cadastro" className={cn(PILL, "relative h-14 bg-[#eef0f3] px-7 text-base text-[#0b0d10]")}>
            Criar conta grátis <ArrowIcon />
          </Link>
        </div>
        <p className="pt-4 text-center text-xs text-subtle">{PHOTO_CREDITS}</p>
      </section>
    </main>
    <SiteFooter privacy terms sourceUrl={SOURCE_URL} authorUrl="https://diegonatalo.dev" />
  </div>
);
