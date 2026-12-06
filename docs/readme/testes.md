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
