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
