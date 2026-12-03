-- Etapa 2 da remoção das tabelas da versão anterior (FIN-08). A etapa 1 (PR #37) tirou
-- todo uso delas do app; a migração 0001 já copiou o que importava para "assets".
-- Sem CASCADE: se algo ainda dependesse delas, a migração falharia em vez de apagar junto.
DROP TABLE "payouts";--> statement-breakpoint
DROP TABLE "transactions";--> statement-breakpoint
DROP TABLE "user_settings";
