"use client";

import { useEffect, useRef, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandLink } from "@/components/brand";
import { EditConflicts } from "@/components/edit-conflicts";
import { InstallButton } from "@/components/install-app";
import { CalculatorsIcon, DashboardIcon, PortfolioIcon } from "@/components/nav-icons";
import { buttonClasses } from "@/components/ui/button";
import { useAccount } from "@/hooks/use-account";
import { usePortfolioContext } from "@/hooks/use-portfolio-context";
import { useTheme } from "@/hooks/use-theme";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";
import { paths } from "@/lib/paths";
import { THEME_COLORS } from "@/lib/site";
import { THEME_KEY } from "@/lib/storage-keys";

const navItems = [
  { to: "/app", label: "Painel", end: true, icon: DashboardIcon },
  { to: "/app/carteira", label: "Carteira", end: false, icon: PortfolioIcon },
  { to: "/app/calculadoras", label: "Calculadoras", end: false, icon: CalculatorsIcon },
];

const initial = (name: string) => name.trim().charAt(0).toUpperCase() || "?";

/** Quantos fundos há na carteira, e de cada tipo. */
const SidebarSummary = () => {
  const { assets } = usePortfolioContext();
  if (assets.length === 0) return null;
  const rows = [
    { label: "Fundos", value: assets.length },
    { label: "Papel", value: assets.filter((a) => a.type === "papel").length },
    { label: "Tijolo", value: assets.filter((a) => a.type === "tijolo").length },
  ];
  return (
    <div className="flex flex-col gap-2.5 rounded-2xl bg-sunken p-4 text-[13px] tabular-nums">
      <span className="text-xs font-semibold tracking-[0.06em] text-muted uppercase">Carteira</span>
      {/* o título fica fora do <dl>: a lista só pode ter pares dt/dd */}
      <dl className="flex flex-col gap-2.5">
        {rows.map((r) => (
          <div key={r.label} className="flex justify-between">
            <dt className="text-muted">{r.label}</dt>
            <dd className="font-semibold">{formatNumber(r.value)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
};

export const AppShell = ({ children }: { children: ReactNode }) => {
  // aplica o tema salvo e acompanha o sistema; a escolha fica na página da conta
  useTheme(THEME_KEY, THEME_COLORS);
  const pathname = usePathname() ?? "";
  const isActive = (item: (typeof navItems)[number]) =>
    item.end ? pathname === item.to : pathname.startsWith(item.to);
  const onAccount = pathname === paths.account;
  const account = useAccount();
  const { saving, saveError, conflicts, dismissConflicts } = usePortfolioContext();
  const mainRef = useRef<HTMLElement>(null);

  // enquanto alguma mudança não chegou ao banco, o navegador avisa antes de fechar a aba
  useEffect(() => {
    if (!saving) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [saving]);

  return (
    <div className="min-h-full bg-bg text-fg md:flex" data-saving={saving || undefined}>
      {/* Computador: barra lateral fixa. */}
      <aside className="hidden w-56 shrink-0 border-r border-line bg-surface md:block">
        <div className="sticky top-0 flex h-dvh flex-col gap-7 overflow-y-auto px-4 py-6">
        <div className="px-2">
          <BrandLink />
        </div>
        <nav aria-label="Principal">
          <ul className="flex flex-col gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item);
              return (
                <li key={item.to}>
                  <Link
                    href={item.to}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex min-h-11 items-center gap-3 rounded-[10px] px-3 text-sm font-medium transition-colors",
                      active ? "bg-fg text-bg" : "text-fg-soft hover:bg-raised hover:text-fg",
                    )}
                  >
                    <Icon />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <SidebarSummary />
        <Link
          href={paths.account}
          aria-current={onAccount ? "page" : undefined}
          className={cn(
            "mt-auto flex min-h-11 items-center gap-3 rounded-[10px] px-3 py-1.5 text-sm transition-colors",
            onAccount ? "bg-raised" : "hover:bg-raised",
          )}
        >
          <span
            aria-hidden="true"
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-raised text-[13px] font-semibold text-fg-soft"
          >
            {initial(account.name)}
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="truncate font-medium">{account.name}</span>
            <span className="text-xs text-muted">Conta, tema e app</span>
          </span>
        </Link>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Celular: marca, instalar e conta no topo; as seções ficam na barra de baixo. */}
        <header className="border-b border-line bg-surface md:hidden">
          <div className="flex items-center justify-between gap-3 py-2.5 pr-3 pl-5">
            <BrandLink />
            <div className="flex items-center gap-1">
              <InstallButton />
              <Link
                href={paths.account}
                aria-label={`Sua conta: ${account.name}`}
                aria-current={onAccount ? "page" : undefined}
                className="inline-flex size-11 items-center justify-center"
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "inline-flex size-8 items-center justify-center rounded-full bg-raised text-[13px] font-semibold text-fg-soft",
                    onAccount && "ring-2 ring-paper",
                  )}
                >
                  {initial(account.name)}
                </span>
              </Link>
            </div>
          </div>
        </header>

        {saveError && (
          <div role="alert" className="border-b border-down/30 bg-down/10">
            <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-3 px-5 py-3 text-sm text-fg sm:px-8">
              <span>{saveError}</span>
              <button type="button" onClick={() => window.location.reload()} className={buttonClasses("outline", "h-10")}>
                Recarregar
              </button>
            </div>
          </div>
        )}

        <EditConflicts
          conflicts={conflicts}
          onDismiss={() => {
            dismissConflicts();
            // o botão some junto com o aviso: o foco vai para a tela, e não para o <body>
            mainRef.current?.focus({ preventScroll: true });
          }}
        />

        <main id="conteudo" ref={mainRef} tabIndex={-1} className="mx-auto flex w-full max-w-[1360px] flex-col gap-6 px-4 pt-5 pb-[calc(6.5rem+env(safe-area-inset-bottom))] *:min-w-0 sm:px-8 md:px-6 md:pt-8 md:pb-12 lg:px-8">
          {children}
        </main>
      </div>

      <nav
        aria-label="Principal"
        data-bottom-nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 px-2 pt-1.5 pb-[calc(0.5rem+env(safe-area-inset-bottom))] backdrop-blur md:hidden"
      >
        <ul className="grid grid-cols-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item);
            return (
              <li key={item.to}>
                <Link
                  href={item.to}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-13 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors",
                    active ? "font-semibold text-paper-strong" : "text-muted hover:text-fg",
                  )}
                >
                  <span
                    className={cn("flex h-[30px] w-14 items-center justify-center rounded-full", active && "bg-selected")}
                  >
                    <Icon />
                  </span>
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
};
