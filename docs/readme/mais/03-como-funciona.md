### Como funciona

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
