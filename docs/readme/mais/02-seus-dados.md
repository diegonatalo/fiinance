### Seus dados

O app pede uma conta (e-mail e senha, com o [Better Auth](https://www.better-auth.com)). A carteira fica no Postgres, ligada à conta, e aparece igual em qualquer aparelho.

Cada tabela do app tem a chave `(user_id, id)`, e cada Server Action confere a sessão e grava só nas linhas da própria pessoa. Dinheiro fica em números inteiros, nunca em ponto flutuante: o preço médio e o último rendimento, por cota, em centésimos de centavo (4 casas, como as corretoras mostram), para o total investido não mudar no arredondamento. Em **Conta**, a pessoa corrige o nome, baixa um JSON com a conta e a carteira (`exportMyData`, depois de salvar o que falta ou avisar que vai sem isso) e exclui a conta, que apaga tudo em cascata.

Uma tela aberta há tempo não grava por cima do que mudou em outro aparelho ou aba: a edição leva junto o fundo como a tela o leu, e o servidor só grava se ele ainda é esse. Se mudou, a carteira passa a mostrar o que está salvo, e um aviso guarda o que a pessoa tinha digitado (`updateAsset` e `lib/edit-conflict.ts`). Ao excluir, o servidor devolve o fundo como estava no banco, e é ele que o "Desfazer" traz de volta.

Cada mudança aparece na hora e é gravada em segundo plano, uma de cada vez (`lib/save-queue.ts`). Se a gravação falha (sem conexão, sessão encerrada), ela continua na tela e na fila: o app tenta de novo quando a conexão volta, na próxima mudança ou no botão "Tentar de novo", e pede confirmação antes de fechar a aba. Enviar a mesma mudança duas vezes não duplica nada. Uma sessão vencida ou encerrada em outro aparelho não apaga o cookie durante a gravação (`lib/keep-session-cookie.ts`): isso faria o Next redesenhar a tela e mandar a pessoa para o login, com a mudança perdida. A fila fica só na memória da aba: recarregar a página descarta o que não foi salvo.

O que vence sai do banco sozinho (`lib/auth-cleanup.ts`): depois de um login, no máximo uma vez por hora, o app apaga sessões e links vencidos, contagens de tentativas paradas há 1 dia (inclusive a de e-mails por destinatário, guardada só com o hash do endereço) e cadastros que não confirmaram o e-mail em 7 dias. Sem nenhum login, o que venceu espera pelo próximo. Excluir a conta apaga na hora a contagem de gravações e a de e-mails dela. Os e-mails da conta saem depois da resposta, para "esqueci minha senha" responder no mesmo tempo com ou sem conta.

Login e cadastro têm limite de tentativas por IP, e cada conta tem limite de gravações (120 por minuto, `WRITE_RATE`), os dois contados no banco (`rate_limit`) para valer em todas as instâncias da Vercel. Passando do limite de gravações, a mudança espera na tela e o app pede um minuto antes de tentar de novo. A carteira aceita até 200 fundos (`LIMITS.assetsPerUser`).

O app não busca cotações: os valores são sempre o que você investiu, pelas cotas e pelo preço médio que você informa.
