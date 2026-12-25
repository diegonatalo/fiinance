-- Etapa 1 da remoção de "average_price_cents", o preço médio arredondado. Só com ele ficaram os
-- fundos gravados antes da 0004; onde os dois não combinam, uma versão que só conhecia os
-- centavos gravou por último. Nos dois casos o app já mostrava o valor em centavos, que passa
-- para a coluna precisa. A coluna antiga fica no banco, sem uso, até a etapa 2: a versão que
-- está no ar durante este deploy ainda a lê.
UPDATE "assets" SET "average_price_hundredth_cents" = "average_price_cents"::bigint * 100
WHERE "average_price_hundredth_cents" IS NULL
   OR round("average_price_hundredth_cents" / 100.0) <> "average_price_cents";--> statement-breakpoint
ALTER TABLE "assets" ALTER COLUMN "average_price_hundredth_cents" SET NOT NULL;
