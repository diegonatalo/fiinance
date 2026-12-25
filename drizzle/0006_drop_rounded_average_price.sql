-- Etapa 2 da remoção de "average_price_cents". A etapa 1 (migração 0005) levou para
-- "average_price_hundredth_cents" o que só existia nela e tirou todo uso dela do app.
ALTER TABLE "assets" DROP COLUMN "average_price_cents";
