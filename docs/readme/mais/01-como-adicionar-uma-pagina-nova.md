### 🧩 Como adicionar uma página nova

1. Crie `components/nome-page.tsx` exportando o componente da tela (com `"use client"` no topo).
2. Crie `app/app/nome/page.tsx`, importando e renderizando esse componente (com `export const instant = false`, como as outras telas logadas).
3. Inclua o item em `navItems`, no `components/app-shell.tsx`, para aparecer no menu.
4. Só páginas públicas entram no `sitemap.xml`: para isso, adicione o caminho em `ROUTES`, no `lib/site.ts`.
