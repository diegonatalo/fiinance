```text
├── app/          rotas do Next (App Router): landing (/), app (/app/...), /entrar, /cadastro, /recuperar-senha,
│                 /redefinir-senha, /confirmar-email, /api/auth, /privacidade, /termos, 404, robots, sitemap
│                 e manifest (instalar o app); o corpo de cada tela fica em components/ (portfolio-page.tsx…)
├── types/        tipos do domínio: Asset, AppData, segmentos e perfis de risco
├── lib/          lógica pura: resumo, metas pela nota, diversificação, donut, calculadoras;
│                 validation.ts (limites e regras de valor), schema.ts (zod: o que as Server Actions recebem),
│                 save-queue.ts (fila do que falta salvar), write-rate.ts e account-rate-limit.ts (gravações por minuto de cada conta);
│                 db/ (schema e conexão), data/ (leituras e Server Actions), auth (Better Auth),
│                 account-emails.ts, email.ts e email-templates.ts (confirmação de e-mail e troca de senha pelo Resend)
├── drizzle/      migrações do banco, geradas por pnpm db:generate
├── hooks/        use-portfolio (estado e salvamento), use-account, use-portfolio-context (a carteira compartilhada entre as telas), use-toast (avisos),
│                 use-theme (claro, escuro ou sistema), use-install-prompt (botão de instalar),
│                 use-search-params (o token dos links dos e-mails), use-return-to (a página para onde ir depois de entrar)
├── e2e/          testes de ponta a ponta (Playwright); a11y.spec.ts passa o axe nas telas
├── components/   interface (ui/: Button, Card, Modal, Field, Input), marca, providers, telas de conta
└── proxy.ts      manda para /entrar quem abre o app sem o cookie de sessão
```

> [!NOTE]
> A lógica de negócio fica em `lib/`, em funções sem dependência de React. Os componentes só chamam essas funções.
