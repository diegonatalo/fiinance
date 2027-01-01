<!-- Arquivo gerado pelo readme-kit. Não edite aqui: altere docs/readme/ e rode "readme-kit build". -->
<div align="center">

<img src="docs/assets/banner.svg" alt="FIInance: Sua carteira de FIIs em papel e tijolo. Stack: Next.js 16, React 19, TypeScript 6, Tailwind CSS 4" width="100%" />

<a href="https://fiinance1.vercel.app"><img src="docs/assets/btn-demo.svg" alt="Abrir o app ↗" height="46" /></a>

[![CI](https://github.com/diegonatalo/fiinance/actions/workflows/ci.yml/badge.svg)](https://github.com/diegonatalo/fiinance/actions/workflows/ci.yml)
![Next.js](https://img.shields.io/badge/Next.js_16-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React_19-20232a?style=flat-square&logo=react&logoColor=61dafb)
![TypeScript](https://img.shields.io/badge/TypeScript_6-3178c6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_4-06b6d4?style=flat-square&logo=tailwindcss&logoColor=white)
![Privacidade](https://img.shields.io/badge/dados-na_sua_conta-7aa7ff?style=flat-square)
![Licença](https://img.shields.io/badge/licen%C3%A7a-MIT-16a34a?style=flat-square)

<a href="#demonstração">Demonstração</a> · <a href="#como-funciona">Como funciona</a> · <a href="#rodando-localmente">Rodando localmente</a> · <a href="#próximos-passos">Próximos passos</a>

<br />

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/assets/shot-01.svg" /><img src="docs/assets/shot-01-light.svg" alt="Painel com o total investido, os proventos esperados, o yield on cost, a diversificação em donuts, o peso de cada fundo contra a meta e os proventos por fundo" width="100%" /></picture>

</div>

## Sobre

Cadastre seus FIIs com cotas, preço médio, último rendimento e uma nota de 1 a 10, e veja os proventos esperados, a diversificação e quais fundos estão acima ou abaixo da meta que a nota define.

**Stack:** Next.js 16 · React 19 · TypeScript 6 · Tailwind CSS 4 · drizzle-orm · better-auth · Resend · Phosphor Icons

## Destaques

- **Cada conta só vê a própria carteira.** Cada tabela tem a chave `(user_id, id)`, e cada Server Action confere a sessão e grava só nas linhas da própria pessoa. Excluir a conta apaga tudo em cascata.
- **Limites contados no banco.** Tentativas de login por IP e gravações por conta (120 por minuto) são contadas no Postgres, para valer em todas as instâncias da Vercel.
- **Cálculos testados.** Investido, peso, meta pela nota, proventos, yield on cost, preço médio e número mágico têm testes com Vitest, e o dinheiro fica em números inteiros no banco.
- **E2E com acessibilidade.** O Playwright percorre os fluxos inteiros com uma conta nova por teste e passa o axe (WCAG 2.1, níveis A e AA) nas telas principais, nos temas claro e escuro.

## Funcionalidades

- **Cadastro.** Ticker, cotas, preço médio, último rendimento e tipo: tijolo com segmento ou papel com perfil de risco.
- **Proventos esperados.** Último rendimento × cotas de cada fundo, somados, e o yield on cost de cada um e da carteira.
- **Meta pela nota.** Dê uma nota de 1 a 10 a cada fundo; ela define a meta, e a carteira mostra quem está acima ou abaixo dela.
- **Gráficos.** Fatia de papel e tijolo, donuts de tijolo por segmento e papel por risco, e o peso de cada fundo.
- **Calculadoras.** Número mágico e preço médio, já ligados à sua carteira, com opção de aplicar a compra simulada ao fundo.
- **Conta.** E-mail e senha, com confirmação e troca de senha por link. A carteira fica no banco, igual em qualquer aparelho, e sai inteira num JSON.
- **App instalável.** Instalável pelo manifesto, sem modo offline. Barra lateral no computador, abas no celular. Tema claro, escuro ou do sistema.

## Demonstração

<div align="center">

<sub>Capturas com dados fictícios, só para demonstração.</sub>

<img src="docs/assets/shot-02.svg" alt="Tabela de fundos com cotas, preço médio, valor investido, peso, meta e rendimento" width="100%" />
<br />
<sub><b>Carteira</b>: posição, peso, meta pela nota e proventos esperados de cada fundo.</sub>

<br />

<img src="docs/assets/shot-03.svg" alt="Calculadoras de preço médio e número mágico lado a lado com seus resultados" width="100%" />
<br />
<sub><b>Calculadoras</b>: novo preço médio e número mágico.</sub>

<br />

<img src="docs/assets/shot-04.svg" alt="Painel no celular, com o total investido e os indicadores, e carteira no celular, com um card por fundo e a barra de peso contra a meta" width="100%" />
<br />
<sub><b>No celular</b>: o layout se adapta à tela.</sub>

</div>

## Como funciona

Cada fundo guarda a posição que você informa: cotas, preço médio e último rendimento, além do tipo (tijolo com segmento, papel com perfil de risco) e de uma nota de 1 a 10.

| Conceito | Regra |
|---|---|
| **Investido** | `cotas × preço médio` de cada fundo; o total é a soma. O preço médio tem até 4 casas. |
| **Peso** | Fatia de cada fundo no total investido. O app não busca cotações. |
| **Meta** | `nota do fundo ÷ soma das notas`. Notas 8, 6 e 6 dão 40%, 30% e 30%. |
| **Proventos esperados** | `último rendimento × cotas`, somado entre os fundos: o que a carteira deve pagar no mês. |
| **Yield on cost** | Último rendimento × 12 ÷ preço médio, em cada fundo; na carteira, proventos esperados × 12 ÷ total investido. |
| **Diversificação** | Pelo valor investido: a fatia de papel e de tijolo no painel e os donuts de tijolo por segmento e de papel por perfil de risco. |
| **Número mágico** | `⌈preço da cota ÷ último rendimento⌉`: cotas para o provento do mês comprar uma nova. |

> Os valores servem para acompanhamento e não substituem a nota de corretagem nem o informe de
> rendimentos. O app não calcula imposto de renda.

## Rodando localmente

Requer [Node.js](https://nodejs.org) 24 ou mais novo, [pnpm](https://pnpm.io) e um banco Postgres (o projeto usa o [Neon](https://neon.tech)).

```bash
git clone https://github.com/diegonatalo/fiinance.git
cd fiinance
pnpm install
cp .env.example .env.local   # preencha o banco de desenvolvimento e o segredo
pnpm db:migrate              # cria as tabelas
pnpm dev                     # http://localhost:3000
```

| Comando | O que faz |
|---|---|
| `pnpm dev` | Servidor de desenvolvimento, também acessível pela rede local |
| `pnpm build` | Checa os tipos e gera o build de produção em `.next/` |
| `pnpm start` | Serve o build de produção |
| `pnpm lint` | Roda o ESLint |
| `pnpm test` | Roda os testes (Vitest) |
| `pnpm test:watch` | Roda os testes e reexecuta ao salvar |
| `pnpm test:coverage` | Roda os testes com relatório de cobertura |
| `pnpm test:e2e` | Roda os testes de ponta a ponta (Playwright) |
| `pnpm db:generate` | Gera a migração em `drizzle/` depois de mudar `lib/db/schema.ts` |
| `pnpm db:migrate` | Aplica as migrações no banco do `.env.local` |
| `pnpm vercel-build` | Migrações e build, usado pela Vercel |

### Variáveis de ambiente

O modelo está em [`.env.example`](.env.example). Em desenvolvimento, o banco precisa ser de uma branch `dev` do Neon, com o nome terminando em `_dev`: com qualquer outro, o `pnpm dev`, as migrações e o E2E param (`lib/dev-database.ts`).

<details>
<summary>Ver as 6 variáveis</summary>

| Variável | Descrição | Se não for definida |
|---|---|---|
| `DATABASE_URL` | URL do Postgres (no Neon, a com pooler). | O app não abre. |
| `DATABASE_URL_UNPOOLED` | URL sem pooler, usada pelas migrações. | As migrações usam a `DATABASE_URL`. |
| `BETTER_AUTH_SECRET` | Segredo que assina os cookies de sessão; um diferente em cada ambiente. | O login não funciona. |
| `BETTER_AUTH_URL` | Endereço local, sem barra final (só em desenvolvimento e nos testes). | Na Vercel, vale o `SITE_URL`. |
| `RESEND_API_KEY` | Chave do [Resend](https://resend.com) (permissão "Sending access"), para os e-mails de confirmação e de troca de senha, enviados por `nao-responda@mail.diegonatalo.dev`. | Em desenvolvimento, o e-mail (com o link) aparece no terminal do `pnpm dev`; na Vercel, o cadastro e o "esqueci minha senha" dão erro |
| `NEXT_PUBLIC_SITE_URL` | URL pública do site, sem barra final. | Usa `https://fiinance1.vercel.app` (valor padrão em `lib/site.ts`). |

</details>

### Testes

```bash
pnpm test
```

Usa [Vitest](https://vitest.dev). Os testes cobrem os cálculos da carteira (total investido, peso, meta pela nota, proventos esperados, yield on cost, preço médio, número mágico), a diversificação e a geometria do donut, a validação do que chega às Server Actions e dos formulários de login, os e-mails da conta, a conversão para as linhas do banco (centavos e centésimos de centavo), a migração do banco (contra um Postgres de verdade, quando há `DATABASE_URL`), as regras da conta (Better Auth com o adaptador em memória) e a formatação de números.

Para reexecutar ao salvar: `pnpm test:watch`.

Os testes de ponta a ponta (Playwright, em `e2e/`) abrem o app no Chromium com um banco de verdade. Cada teste cria a própria conta e percorre os fluxos inteiros:

- criar conta, confirmar pelo link do e-mail e chegar à página pedida, entrar sem confirmar, esqueci minha senha, entrar, sair, sair de todos os aparelhos, senha errada, e-mail repetido, uma conta sem ver a outra, corrigir o nome, baixar os dados, excluir a conta;
- cadastrar fundos de tijolo e de papel e recarregar, editar, excluir e desfazer, editar um fundo que mudou em outra aba, editar com a sessão encerrada em outro aparelho, cadastrar sem conexão e salvar quando ela volta, aplicar uma compra simulada e o limite de gravações por minuto;
- abrir todas as páginas sem erros e passar o [axe](https://github.com/dequelabs/axe-core) (WCAG 2.1, níveis A e AA) nas telas principais, nos temas claro e escuro.

Eles usam o banco do `.env.local` (a branch `dev` do Neon); no CI, um Postgres descartável. Nenhum e-mail de verdade sai dos testes: o servidor grava cada um num arquivo em `.e2e-outbox/`, de onde o teste tira o link.

```bash
pnpm exec playwright install chromium   # só na primeira vez
pnpm test:e2e                           # gera o build e testa contra ele
```

Os prints da landing (`public/landing/`) e do README (`docs/screenshots/`) também saem do Playwright, com uma carteira de exemplo:

```bash
SCREENSHOTS=1 pnpm test:e2e e2e/screenshots.spec.ts
```

## Estrutura

<details>
<summary>Ver a árvore de pastas</summary>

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

</details>

## Como adicionar uma página nova

1. Crie `components/nome-page.tsx` exportando o componente da tela (com `"use client"` no topo).
2. Crie `app/app/nome/page.tsx`, importando e renderizando esse componente (com `export const instant = false`, como as outras telas logadas).
3. Inclua o item em `navItems`, no `components/app-shell.tsx`, para aparecer no menu.
4. Só páginas públicas entram no `sitemap.xml`: para isso, adicione o caminho em `ROUTES`, no `lib/site.ts`.

## Seus dados

O app pede uma conta (e-mail e senha, com o [Better Auth](https://www.better-auth.com)). A carteira fica no Postgres, ligada à conta, e aparece igual em qualquer aparelho.

Cada tabela do app tem a chave `(user_id, id)`, e cada Server Action confere a sessão e grava só nas linhas da própria pessoa. Dinheiro fica em números inteiros, nunca em ponto flutuante: o preço médio e o último rendimento, por cota, em centésimos de centavo (4 casas, como as corretoras mostram), para o total investido não mudar no arredondamento. Em **Conta**, a pessoa corrige o nome, baixa um JSON com a conta e a carteira (`exportMyData`, depois de salvar o que falta ou avisar que vai sem isso) e exclui a conta, que apaga tudo em cascata.

Uma tela aberta há tempo não grava por cima do que mudou em outro aparelho ou aba: a edição leva junto o fundo como a tela o leu, e o servidor só grava se ele ainda é esse. Se mudou, a carteira passa a mostrar o que está salvo, e um aviso guarda o que a pessoa tinha digitado (`updateAsset` e `lib/edit-conflict.ts`). Ao excluir, o servidor devolve o fundo como estava no banco, e é ele que o "Desfazer" traz de volta.

Cada mudança aparece na hora e é gravada em segundo plano, uma de cada vez (`lib/save-queue.ts`). Se a gravação falha (sem conexão, sessão encerrada), ela continua na tela e na fila: o app tenta de novo quando a conexão volta, na próxima mudança ou no botão "Tentar de novo", e pede confirmação antes de fechar a aba. Enviar a mesma mudança duas vezes não duplica nada. Uma sessão vencida ou encerrada em outro aparelho não apaga o cookie durante a gravação (`lib/keep-session-cookie.ts`): isso faria o Next redesenhar a tela e mandar a pessoa para o login, com a mudança perdida. A fila fica só na memória da aba: recarregar a página descarta o que não foi salvo.

O que vence sai do banco sozinho (`lib/auth-cleanup.ts`): depois de um login, no máximo uma vez por hora, o app apaga sessões e links vencidos, contagens de tentativas paradas há 1 dia (inclusive a de e-mails por destinatário, guardada só com o hash do endereço) e cadastros que não confirmaram o e-mail em 7 dias. Sem nenhum login, o que venceu espera pelo próximo. Excluir a conta apaga na hora a contagem de gravações e a de e-mails dela. Os e-mails da conta saem depois da resposta, para "esqueci minha senha" responder no mesmo tempo com ou sem conta.

Login e cadastro têm limite de tentativas por IP, e cada conta tem limite de gravações (120 por minuto, `WRITE_RATE`), os dois contados no banco (`rate_limit`) para valer em todas as instâncias da Vercel. Passando do limite de gravações, a mudança espera na tela e o app pede um minuto antes de tentar de novo. A carteira aceita até 200 fundos (`LIMITS.assetsPerUser`).

O app não busca cotações: os valores são sempre o que você investiu, pelas cotas e pelo preço médio que você informa.

## Deploy

O app é publicado na [Vercel](https://vercel.com). O banco é o Postgres do Neon, ligado pela integração da Vercel, que cria a `DATABASE_URL` e a `DATABASE_URL_UNPOOLED`. O `BETTER_AUTH_SECRET`, que assina os cookies de sessão, fica nas variáveis de ambiente de produção. O script `vercel-build` aplica as migrações (`drizzle-kit migrate`) antes do `next build`, só na `main`. A landing fica em `/` e o app, que pede login, em `/app` (o painel em `/app`, `/app/carteira`, `/app/calculadoras`, `/app/conta`); os endereços antigos sem `/app` redirecionam com 308, e `/proventos` e `/app/proventos` vão para o painel (`lib/redirects.ts`). Atualizar a página em `/app/carteira`
funciona, e um endereço inexistente devolve a 404 do próprio app, com status 404.

Ao mudar de domínio, defina `NEXT_PUBLIC_SITE_URL` no build (ou altere o valor padrão em `lib/site.ts`). É ela que gera o `sitemap.xml`,
o `robots.txt` e as URLs absolutas de `og:image` e `twitter:image` usadas nos previews de links.

O app pode ser instalado no computador e no celular pelo manifesto (`app/manifest.ts`), que abre direto em `/app`: no Chrome e no Edge, **Conta** mostra um botão de instalar, que em telas estreitas aparece também no cabeçalho; para o Safari do iPhone, **Conta** traz as instruções. Não há service worker, então o app instalado precisa de internet para abrir.

## Próximos passos

- [ ] Cotação atual de cada fundo, para mostrar o valor de mercado ao lado do investido.

## Créditos e licença

- Ícones do [Phosphor Icons](https://phosphoricons.com) e fontes [Geist](https://vercel.com/font).
- Distribuído sob a licença **MIT**. Veja o arquivo [LICENSE](LICENSE).

<br />

<div align="center">
<sub>Feito com 🧱 para quem investe em FIIs.<br />
© 2026 Diego Natalo · <a href="https://diegonatalo.dev">Portfólio</a> · <a href="https://www.linkedin.com/in/diegonatalo/">LinkedIn</a> · <a href="https://github.com/diegonatalo">GitHub</a></sub>
</div>
