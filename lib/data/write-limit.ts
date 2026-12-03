import "server-only";
import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/db/schema";
import { WRITE_RATE, writeLimitKey } from "@/lib/write-rate";

/**
 * Conta uma gravação da conta e diz se ela ainda cabe em `WRITE_RATE`.
 *
 * Janela fixa: `last_request` guarda o início da janela, e `count` as gravações nela.
 * Uma consulta só (insert ... on conflict), atômica: duas gravações ao mesmo tempo
 * nunca leem a mesma contagem. Gravações recusadas também contam, então um script
 * que continua mandando continua recusado. A linha sai junto com a conta (`lib/auth.ts`).
 *
 * O `id` é aleatório, e só a `key` decide o conflito: com `id = key`, duas primeiras
 * gravações ao mesmo tempo batiam também na chave primária, que o `on conflict (key)`
 * não cobre, e uma delas falhava com "duplicate key".
 */
export async function countWrite(userId: string, now = Date.now()): Promise<boolean> {
  const key = writeLimitKey(userId);
  const expired = sql`${rateLimit.lastRequest} <= ${now - WRITE_RATE.windowMs}`;
  const [row] = await db
    .insert(rateLimit)
    .values({ id: randomUUID(), key, count: 1, lastRequest: now })
    .onConflictDoUpdate({
      target: rateLimit.key,
      set: {
        count: sql`case when ${expired} then 1 else ${rateLimit.count} + 1 end`,
        lastRequest: sql`case when ${expired} then ${now} else ${rateLimit.lastRequest} end`,
      },
    })
    .returning({ count: rateLimit.count });
  return (row?.count ?? 1) <= WRITE_RATE.max;
}
