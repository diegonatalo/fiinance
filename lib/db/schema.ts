import {
  bigint,
  boolean,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import type { BrickSegment, FiiType, RiskProfile } from "@/types/fii";

/* ---------- Better Auth ----------
 * Tables and columns follow the core schema Better Auth expects.
 */

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("session_user_id_idx").on(t.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    password: text("password"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("account_user_id_idx").on(t.userId)],
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("verification_identifier_idx").on(t.identifier)],
);

/**
 * Tentativas de login e cadastro por IP. No banco, e não na memória, para o
 * limite valer entre todas as instâncias do servidor na Vercel.
 */
export const rateLimit = pgTable("rate_limit", {
  id: text("id").primaryKey(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
});

/* ---------- FIInance ----------
 * Ids are generated in the browser (`uid`), so every key is (user_id, id):
 * one person can never write over a row of another, whatever id they send.
 * Money is stored in cents, or in hundredths of a cent for values per share.
 */

const owner = () =>
  text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" });

/**
 * Cada fundo com a posição que a pessoa digitou. Os padrões das colunas só
 * existem para a versão anterior do app continuar gravando durante o deploy.
 */
export const assets = pgTable(
  "assets",
  {
    userId: owner(),
    id: text("id").notNull(),
    ticker: text("ticker").notNull(),
    type: text("type").$type<FiiType>().notNull(),
    /** só tijolo */
    segment: text("segment").$type<BrickSegment>(),
    /** só papel */
    risk: text("risk").$type<RiskProfile>(),
    shares: integer("shares").notNull().default(0),
    /** preço médio arredondado; quem lê usa `averagePriceHundredthCents` quando os dois combinam (`lib/data/rows.ts`) */
    averagePriceCents: integer("average_price_cents").notNull().default(0),
    /**
     * preço médio em centésimos de centavo (R$ 9,3367 = 93367). `bigint` porque R$ 1 milhão não
     * cabe num `integer`; null num fundo gravado só em centavos, antes desta coluna existir
     */
    averagePriceHundredthCents: bigint("average_price_hundredth_cents", { mode: "number" }),
    /** último rendimento por cota em centésimos de centavo (R$ 0,0825 = 825), para fundos de cota barata */
    lastDividendHundredthCents: integer("last_dividend_hundredth_cents").notNull().default(0),
    rating: integer("rating").notNull().default(5),
    createdAt: createdAt(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.id] }),
    // um ticker por pessoa
    uniqueIndex("assets_user_ticker_idx").on(t.userId, t.ticker),
  ],
);
