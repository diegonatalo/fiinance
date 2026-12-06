<!-- Arquivo gerado pelo readme-kit. Não edite aqui: altere docs/readme/ e rode "readme-kit build". -->
<div align="center">

<img src="docs/assets/banner.svg" alt="FIInance: Sua carteira de FIIs em papel e tijolo. github.com/diegonatalo/fiinance. Stack: Next.js 16, React 19, TypeScript 6, Tailwind CSS 4" width="100%" />

<br />

<a href="https://fiinance1.vercel.app"><img src="docs/assets/btn-demo.svg" alt="Abrir o app ↗" height="46" /></a>
<a href="https://github.com/diegonatalo/fiinance"><img src="docs/assets/btn-code.svg" alt="Código ↗" height="46" /></a>

<br />

![Next.js](https://img.shields.io/badge/Next.js_16-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React_19-20232a?style=flat-square&logo=react&logoColor=61dafb)
![TypeScript](https://img.shields.io/badge/TypeScript_6-3178c6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_4-06b6d4?style=flat-square&logo=tailwindcss&logoColor=white)
![Privacidade](https://img.shields.io/badge/dados-na_sua_conta-7aa7ff?style=flat-square)
![Licença](https://img.shields.io/badge/licen%C3%A7a-MIT-16a34a?style=flat-square)

</div>

<br />

<div align="center">

<img src="docs/assets/h-sobre.svg" alt="01 · SOBRE: Sobre o projeto" width="100%" />

</div>

**Sua carteira de FIIs em papel e tijolo.**<br />
Cadastre seus FIIs com cotas, preço médio, último rendimento e uma nota de 1 a 10, e veja os proventos esperados, a diversificação e onde aportar para chegar na meta.

<br />

<div align="center">

<img src="docs/assets/h-demo.svg" alt="02 · DEMO: Demonstração" width="100%" />

</div>

<div align="center">

<sub>Capturas com dados fictícios, só para demonstração.</sub>

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/assets/shot-01.svg" /><img src="docs/assets/shot-01-light.svg" alt="Painel com o total investido, os proventos esperados, o yield on cost, a diversificação em donuts, o peso de cada fundo contra a meta e os proventos por fundo" width="100%" /></picture>

<br />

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

<br />

<div align="center">

<img src="docs/assets/h-func.svg" alt="03 · FUNCIONALIDADES: O que dá para fazer" width="100%" />

</div>

<div align="center">

<img src="docs/assets/f-01.svg" alt="Cadastro: Ticker, cotas, preço médio, último rendimento e tipo: tijolo com segmento ou papel com perfil de risco." width="49%" />
<img src="docs/assets/f-02.svg" alt="Proventos esperados: Último rendimento × cotas de cada fundo, somados, e o yield on cost de cada um e da carteira." width="49%" />
<br />
<img src="docs/assets/f-03.svg" alt="Meta pela nota: Dê uma nota de 1 a 10 a cada fundo; ela define a meta, e a carteira mostra quem está acima ou abaixo dela." width="49%" />
<img src="docs/assets/f-04.svg" alt="Gráficos: Fatia de papel e tijolo, donuts de tijolo por segmento e papel por risco, e o peso de cada fundo." width="49%" />
<br />
<img src="docs/assets/f-05.svg" alt="Calculadoras: Número mágico e preço médio, já ligados à sua carteira, com opção de aplicar a compra simulada ao fundo." width="49%" />
<img src="docs/assets/f-06.svg" alt="Conta: E-mail e senha: a carteira fica salva no banco e aparece igual no celular e no computador." width="49%" />
<br />
<img src="docs/assets/f-07.svg" alt="App instalável: Instale no computador ou no celular (PWA). No computador, barra lateral e painel de indicadores; no celular, barra de abas e um card por fundo. Tema claro, escuro ou o do sistema." width="49%" />

</div>

<br />

<div align="center">

<img src="docs/assets/h-stack.svg" alt="04 · STACK: Stack" width="100%" />

</div>

<div align="center">

<img src="docs/assets/stack.svg" alt="Stack: Next.js 16, React 19, TypeScript 6, Tailwind CSS 4, drizzle-orm, better-auth, Phosphor Icons" width="100%" />

</div>

<br />

<div align="center">

<img src="docs/assets/h-run.svg" alt="05 · COMO RODAR: Rodando localmente" width="100%" />

</div>

Requer [Node.js](https://nodejs.org), [pnpm](https://pnpm.io) e um banco Postgres (o projeto usa o [Neon](https://neon.tech)).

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

### 🔑 Variáveis de ambiente

O modelo está em [`.env.example`](.env.example). Em desenvolvimento, o banco precisa ser de uma branch `dev` do Neon, com o nome terminando em `_dev`: com qualquer outro, o `pnpm dev`, as migrações e o E2E param (`lib/dev-database.ts`).

| Variável | Descrição | Se não for definida |
|---|---|---|
| `DATABASE_URL` | URL do Postgres (no Neon, a com pooler). | O app não abre. |
| `DATABASE_URL_UNPOOLED` | URL sem pooler, usada pelas migrações. | As migrações usam a `DATABASE_URL`. |
| `BETTER_AUTH_SECRET` | Segredo que assina os cookies de sessão; um diferente em cada ambiente. | O login não funciona. |
| `BETTER_AUTH_URL` | Endereço local, sem barra final (só em desenvolvimento e nos testes). | Na Vercel, vale o `SITE_URL`. |
| `NEXT_PUBLIC_SITE_URL` | URL pública do site, sem barra final. | Usa `https://fiinance1.vercel.app` (valor padrão em `lib/site.ts`). |

### 🧪 Testes

```bash
pnpm test
```

Usa [Vitest](https://vitest.dev). Os testes cobrem os cálculos da carteira (total investido, peso, meta pela nota, proventos esperados, yield on cost, preço médio, número mágico), a diversificação e a geometria do donut, a validação do que chega às Server Actions, a conversão para as linhas do banco (centavos), a migração do banco (contra um Postgres de verdade, quando há `DATABASE_URL`), as regras da conta (Better Auth com o adaptador em memória) e a formatação de números.

Para reexecutar ao salvar: `pnpm test:watch`.

Os testes de ponta a ponta (Playwright, em `e2e/`) abrem o app no Chromium, cada um com uma conta nova, e percorrem os fluxos inteiros: cadastro, entrar, sair, senha errada, e-mail repetido, uma conta sem ver a outra, excluir a conta, cadastrar fundos de tijolo e de papel e recarregar, editar, excluir e desfazer, aplicar uma compra simulada, o limite de gravações por minuto, abrir todas as páginas sem erros e passar o [axe](https://github.com/dequelabs/axe-core) (WCAG 2.1, níveis A e AA) nas telas principais, nos temas claro e escuro. Eles usam o banco do `.env.local` (a branch `dev` do Neon); no CI, um Postgres descartável.

```bash
pnpm exec playwright install chromium   # só na primeira vez
pnpm test:e2e                           # gera o build e testa contra ele
```

Os prints da landing (`public/landing/`) e do README (`docs/screenshots/`) também saem do Playwright, com uma carteira de exemplo:

```bash
SCREENSHOTS=1 pnpm test:e2e e2e/screenshots.spec.ts
```

<br />

<div align="center">

<img src="docs/assets/h-estrutura.svg" alt="06 · ESTRUTURA: Estrutura" width="100%" />

</div>

```text
├── app/          rotas do Next (App Router): landing (/), app (/app/...), /entrar, /cadastro, /api/auth,
│                 /privacidade, /termos, 404, robots e sitemap;
│                 o corpo de cada tela fica em components/ (portfolio-page.tsx…)
├── types/        tipos do domínio: Asset, AppData, segmentos e perfis de risco
├── lib/          lógica pura: resumo, metas pela nota, diversificação, donut, calculadoras;
│                 validation.ts (limites e regras de valor), schema.ts (zod: o que as Server Actions recebem),
│                 write-rate.ts e account-rate-limit.ts (gravações por minuto de cada conta);
│                 db/ (schema e conexão), data/ (leituras e Server Actions), auth (Better Auth)
├── drizzle/      migrações do banco, geradas por pnpm db:generate
├── hooks/        use-portfolio (estado e salvamento), use-account, use-theme (claro, escuro ou sistema), use-install-prompt
├── e2e/          testes de ponta a ponta (Playwright); a11y.spec.ts passa o axe nas telas
├── components/   interface (ui/: Button, Card, Modal, Field, Input), marca, providers, telas de conta
└── proxy.ts      manda para /entrar quem abre o app sem o cookie de sessão
```

> [!NOTE]
> A lógica de negócio fica em `lib/`, em funções sem dependência de React. Os componentes só chamam essas funções.

<br />

<div align="center">

<img src="docs/assets/h-mais.svg" alt="07 · MAIS: Mais informações" width="100%" />

</div>

### 🧩 Como adicionar uma página nova

1. Crie `components/nome-page.tsx` exportando o componente da tela (com `"use client"` no topo).
2. Crie `app/app/nome/page.tsx`, importando e renderizando esse componente (com `export const instant = false`, como as outras telas logadas).
3. Inclua o item em `navItems`, no `components/app-shell.tsx`, para aparecer no menu.
4. Só páginas públicas entram no `sitemap.xml`: para isso, adicione o caminho em `ROUTES`, no `lib/site.ts`.

### 🔒 Seus dados

O app pede uma conta (e-mail e senha, com o [Better Auth](https://www.better-auth.com)). A carteira fica no Postgres, ligada à conta, e aparece igual em qualquer aparelho.

Cada tabela do app tem a chave `(user_id, id)`, e cada Server Action confere a sessão e grava só nas linhas da própria pessoa. Dinheiro fica em centavos. Excluir a conta, em **Conta**, apaga tudo em cascata.

Login e cadastro têm limite de tentativas por IP, e cada conta tem limite de gravações (120 por minuto, `WRITE_RATE`), os dois contados no banco (`rate_limit`) para valer em todas as instâncias da Vercel. Passando do limite de gravações, a mudança não é salva e a tela pede para esperar um minuto. A carteira aceita até 200 fundos (`LIMITS.assetsPerUser`).

O app não busca cotações: os valores são sempre o que você investiu, pelas cotas e pelo preço médio que você informa.

### 🧠 Como funciona

Cada fundo guarda a posição que você informa: cotas, preço médio e último rendimento, além do tipo (tijolo com segmento, papel com perfil de risco) e de uma nota de 1 a 10.

| Conceito | Regra |
|---|---|
| **Investido** | `cotas × preço médio` de cada fundo; o total é a soma. |
| **Peso** | Fatia de cada fundo no total investido. O app não busca cotações. |
| **Meta** | `nota do fundo ÷ soma das notas`. Notas 8, 6 e 6 dão 40%, 30% e 30%. |
| **Proventos esperados** | `último rendimento × cotas`, somado entre os fundos: o que a carteira deve pagar no mês. |
| **Yield on cost** | Último rendimento × 12 ÷ preço médio, em cada fundo; na carteira, proventos esperados × 12 ÷ total investido. |
| **Diversificação** | Pelo valor investido: a fatia de papel e de tijolo no painel e os donuts de tijolo por segmento e de papel por perfil de risco. |
| **Número mágico** | `⌈preço da cota ÷ último rendimento⌉`: cotas para o provento do mês comprar uma nova. |

> Os valores servem para acompanhamento e não substituem a nota de corretagem nem o informe de
> rendimentos. O app não calcula imposto de renda.

### 🌐 Deploy

O app é publicado na [Vercel](https://vercel.com). O banco é o Postgres do Neon, ligado pela integração da Vercel, que cria a `DATABASE_URL` e a `DATABASE_URL_UNPOOLED`. Falta só o `BETTER_AUTH_SECRET` de produção. O script `vercel-build` aplica as migrações (`drizzle-kit migrate`) antes do `next build`, só na `main`. A landing fica em `/` e o app, que pede login, em `/app` (o painel em `/app`, `/app/carteira`, `/app/calculadoras`, `/app/conta`); os endereços antigos sem `/app` redirecionam com 308, e `/proventos` e `/app/proventos` vão para o painel (`lib/redirects.ts`). Atualizar a página em `/app/carteira`
funciona, e um endereço inexistente devolve a 404 do próprio app, com status 404.

Ao mudar de domínio, defina `NEXT_PUBLIC_SITE_URL` no build (ou altere o valor padrão em `lib/site.ts`). É ela que gera o `sitemap.xml`,
o `robots.txt` e as URLs absolutas de `og:image` e `twitter:image` usadas nos previews de links.

### 🧭 Próximos passos

- [ ] Cotação atual de cada fundo, para mostrar o valor de mercado ao lado do investido.
- [ ] Recuperação de senha e confirmação de e-mail, com um serviço de e-mail.

### 📄 Créditos e licença

- Ícones do [Phosphor Icons](https://phosphoricons.com) e fontes [Geist](https://vercel.com/font).
- Distribuído sob a licença **MIT**. Veja o arquivo [LICENSE](LICENSE).

<br />

<div align="center">

<img src="docs/assets/h-autor.svg" alt="08 · AUTOR: Autor" width="100%" />

</div>

<div align="center">

<a href="https://diegonatalo.dev"><img src="docs/assets/btn-portfolio.svg" alt="Portfólio ↗" height="46" /></a>
<a href="https://www.linkedin.com/in/diegonatalo/"><img src="docs/assets/btn-linkedin.svg" alt="LinkedIn ↗" height="46" /></a>
<a href="https://github.com/diegonatalo"><img src="docs/assets/btn-github.svg" alt="GitHub ↗" height="46" /></a>

</div>

<br />

<div align="center">

<img src="docs/assets/footer.svg" alt="© 2026 Diego Natalo. Feito com 🧱 para quem investe em FIIs." width="100%" />

</div>
