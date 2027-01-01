### Deploy

O app é publicado na [Vercel](https://vercel.com). O banco é o Postgres do Neon, ligado pela integração da Vercel, que cria a `DATABASE_URL` e a `DATABASE_URL_UNPOOLED`. O `BETTER_AUTH_SECRET`, que assina os cookies de sessão, fica nas variáveis de ambiente de produção. O script `vercel-build` aplica as migrações (`drizzle-kit migrate`) antes do `next build`, só na `main`. A landing fica em `/` e o app, que pede login, em `/app` (o painel em `/app`, `/app/carteira`, `/app/calculadoras`, `/app/conta`); os endereços antigos sem `/app` redirecionam com 308, e `/proventos` e `/app/proventos` vão para o painel (`lib/redirects.ts`). Atualizar a página em `/app/carteira`
funciona, e um endereço inexistente devolve a 404 do próprio app, com status 404.

Ao mudar de domínio, defina `NEXT_PUBLIC_SITE_URL` no build (ou altere o valor padrão em `lib/site.ts`). É ela que gera o `sitemap.xml`,
o `robots.txt` e as URLs absolutas de `og:image` e `twitter:image` usadas nos previews de links.

O app pode ser instalado no computador e no celular pelo manifesto (`app/manifest.ts`), que abre direto em `/app`: no Chrome e no Edge, **Conta** mostra um botão de instalar, que em telas estreitas aparece também no cabeçalho; para o Safari do iPhone, **Conta** traz as instruções. Não há service worker, então o app instalado precisa de internet para abrir.
