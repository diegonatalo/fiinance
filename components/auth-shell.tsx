import Link from "next/link";
import type { ReactNode, Ref } from "react";
import { BrandLink } from "@/components/brand";
import { LandingThemeToggle } from "@/components/landing/landing-theme-toggle";
import { SiteFooter } from "@/components/site-footer";
import { useReturnTo } from "@/hooks/use-return-to";
import { signInPath } from "@/lib/paths";
import { SOURCE_URL } from "@/lib/site";

/** Botão principal das telas da conta (o mesmo do formulário de entrar). */
export const primaryButtonClass =
  "mt-2 h-13 rounded-[14px] bg-fg text-base font-semibold text-bg transition-opacity hover:opacity-90 disabled:opacity-60 aria-disabled:opacity-60";

/** Link de texto das telas da conta. */
export const textLinkClass = "font-semibold text-paper-strong underline underline-offset-4";

/** Os dois pilares do símbolo, grandes, ao lado do formulário (decorativo). */
const Pillars = () => (
  <svg viewBox="0 0 200 160" aria-hidden="true" className="w-full max-w-[280px]">
    <rect x="52" y="52" width="36" height="98" rx="9" className="fill-paper" />
    <rect x="112" y="18" width="36" height="132" rx="9" className="fill-brick" />
    <line x1="16" y1="152" x2="184" y2="152" className="stroke-line" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

/** Moldura de todas as telas da conta: marca, o painel dos pilares e o conteúdo. */
export const AuthFrame = ({ children }: { children: ReactNode }) => (
  <div className="flex min-h-full flex-col bg-bg text-fg">
    <header className="mx-auto flex w-full max-w-[1200px] items-center justify-between px-6 py-4">
      <BrandLink />
      <LandingThemeToggle />
    </header>

    <div className="mx-auto flex w-full max-w-[1000px] flex-1 flex-wrap items-center gap-x-16 gap-y-10 px-6 pt-8 pb-16 md:pt-14">
      <section
        aria-hidden="true"
        className="hidden flex-[1_1_320px] flex-col gap-8 rounded-[28px] border border-line bg-surface p-10 md:flex"
      >
        <Pillars />
        <p className="text-[34px] leading-[1.05] font-semibold tracking-[-0.04em]">
          Sua renda em <span className="text-paper">papel</span> e <span className="text-brick">tijolo</span>.
        </p>
      </section>

      <main id="conteudo" className="flex min-w-0 flex-[1_1_340px] flex-col">
        {children}
      </main>
    </div>

    <SiteFooter privacy terms sourceUrl={SOURCE_URL} authorUrl="https://diegonatalo.dev" />
  </div>
);

type AuthHeadingProps = {
  title: string;
  lead?: ReactNode;
  /** Para levar o foco ao título quando a tela troca sem navegação (ex.: "Confira seu e-mail"). */
  headingRef?: Ref<HTMLHeadingElement>;
};

export const AuthHeading = ({ title, lead, headingRef }: AuthHeadingProps) => (
  <>
    <h1
      ref={headingRef}
      tabIndex={headingRef ? -1 : undefined}
      className="text-[40px] leading-none font-semibold tracking-[-0.045em] focus:outline-none"
    >
      {title}
    </h1>
    {lead ? <p className="mt-3 mb-7 text-[15px] text-muted text-pretty">{lead}</p> : <div className="mb-7" />}
  </>
);

/**
 * Telas da conta fora do formulário de entrar: recuperar a senha, escolher uma
 * senha nova e confirmar o e-mail.
 */
export const AuthShell = ({ title, lead, children }: { title: string; lead?: ReactNode; children: ReactNode }) => (
  <AuthFrame>
    <AuthHeading title={title} lead={lead} />
    {children}
  </AuthFrame>
);

const noticeClass = "rounded-[14px] border border-line bg-surface px-4 py-3 text-sm font-medium";

/** Aviso de que deu certo (ou do que fazer agora), lido pelo leitor de tela. */
export const AuthNotice = ({ children }: { children: ReactNode }) => (
  <p role="status" className={noticeClass}>
    {children}
  </p>
);

/**
 * Região `role="status"` que já existe antes do aviso: o leitor de tela só lê o que muda
 * dentro de uma região que já estava na página. Vazia, não ocupa espaço.
 */
export const AuthStatus = ({
  children,
  noticeRef,
  className = "",
}: {
  children?: ReactNode;
  /** Para levar o foco ao aviso quando o botão que estava focado sai da tela. */
  noticeRef?: Ref<HTMLParagraphElement>;
  /** Classes do aviso (ex.: a margem), para a região vazia não ocupar espaço. */
  className?: string;
}) => (
  <div role="status">
    {children ? (
      <p ref={noticeRef} tabIndex={noticeRef ? -1 : undefined} className={`${noticeClass} focus:outline-none ${className}`}>
        {children}
      </p>
    ) : null}
  </div>
);

/** Erro de envio, no mesmo estilo do formulário de entrar. */
export const AuthError = ({ children, errorRef }: { children: ReactNode; errorRef?: Ref<HTMLParagraphElement> }) => (
  <p
    ref={errorRef}
    tabIndex={errorRef ? -1 : undefined}
    role="alert"
    className="rounded-[14px] border border-down/40 bg-surface px-4 py-3 text-sm font-medium text-down focus:outline-none"
  >
    {children}
  </p>
);

export const BackToSignIn = ({ label = "Voltar para entrar" }: { label?: string }) => {
  const from = useReturnTo();
  return (
    <p className="mt-6 text-sm text-muted">
      <Link href={signInPath(from)} className={textLinkClass}>
        {label}
      </Link>
    </p>
  );
};
