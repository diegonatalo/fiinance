import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parseEnv } from "node:util";
import { expect, test as base, type APIRequestContext, type Page } from "@playwright/test";
import { Client } from "pg";
import { assertDevDatabase } from "@/lib/dev-database";
import { paths } from "@/lib/paths";
import { SUBJECTS, emailTo } from "./outbox";

export const PASSWORD = "senha-de-teste-123";

/** E-mail único por teste: cada um começa com uma conta nova e vazia. */
export const uniqueEmail = () =>
  `e2e-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}@exemplo.test`;

/** A tela inicial de quem entrou (e2e/account-email.spec.ts). */
export const HOME = paths.home;

/** Cria uma conta pela API do Better Auth, sem confirmar o e-mail (e sem sessão). */
export const signUpUnconfirmed = async (request: APIRequestContext, baseURL: string, email = uniqueEmail()) => {
  const response = await request.post("/api/auth/sign-up/email", {
    data: { name: "Pessoa de Teste", email, password: PASSWORD, callbackURL: "/confirmar-email" },
    headers: { origin: baseURL },
  });
  expect(response.ok(), await response.text()).toBe(true);
  return email;
};

/**
 * Cria uma conta pela API e abre o link de confirmação do e-mail, que já entra
 * na conta: o cookie de sessão fica no contexto do navegador do teste.
 */
export const signUpByApi = async (request: APIRequestContext, baseURL: string, email = uniqueEmail()) => {
  await signUpUnconfirmed(request, baseURL, email);
  const { link } = await emailTo(email, SUBJECTS.confirm);
  const confirmed = await request.get(link);
  expect(confirmed.url()).toContain("/confirmar-email");
  expect(confirmed.url()).not.toContain("error=");
  return email;
};

/** Entra pela tela de entrar, sem esperar o resultado (e2e/account-email.spec.ts). */
export const signInByForm = async (page: Page, email: string, password: string) => {
  await page.goto(paths.signIn);
  await page.getByRole("textbox", { name: "E-mail" }).fill(email);
  await page.getByLabel("Senha", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Entrar" }).click();
};

/**
 * Testes do app: cada um roda com uma conta nova, já logada. Para testar sem
 * login, use o `test` do próprio Playwright.
 */
export const test = base.extend({
  page: async ({ page, baseURL }, provide) => {
    await signUpByApi(page.request, baseURL!);
    await provide(page);
  },
});

export { expect };

const readLocalEnv = (): Record<string, string | undefined> => {
  const file = join(process.cwd(), ".env.local");
  return existsSync(file) ? parseEnv(readFileSync(file, "utf8")) : {};
};

/**
 * Acesso direto ao banco do servidor de teste, para montar situações que pela tela
 * levariam muito tempo. O mesmo banco do `next start`: DATABASE_URL (CI) ou o .env.local.
 */
export const withDatabase = async <T>(run: (db: Client) => Promise<T>) => {
  const env = { ...readLocalEnv(), ...process.env };
  assertDevDatabase(env, ["DATABASE_URL"]);
  const db = new Client({ connectionString: env.DATABASE_URL });
  await db.connect();
  try {
    return await run(db);
  } finally {
    await db.end();
  }
};

/** Espera as mudanças chegarem ao banco (o app marca com `data-saving` o que ainda está salvando). */
export const saved = (page: Page) => expect(page.locator("[data-saving]")).toHaveCount(0);

export type FiiFields = {
  type?: "tijolo" | "papel";
  /** segmento (tijolo) ou perfil de risco (papel), como aparece na lista */
  kind?: string;
  dividend?: string;
  rating?: string;
};

/** Cadastra um FII pelo "Novo fundo" da carteira. Valores no formato brasileiro (ex.: "150,50"). */
export const addFii = async (page: Page, ticker: string, shares: string, price: string, fields: FiiFields = {}) => {
  if (!page.url().endsWith("/app/carteira")) await page.goto("/app/carteira");
  const dialog = page.getByRole("dialog", { name: "Novo fundo" });
  // repete o clique se a janela anterior ainda estava fechando
  await expect(async () => {
    await page.getByRole("main").getByRole("button", { name: "Novo fundo" }).first().click({ timeout: 2_000 });
    await expect(dialog).toBeVisible({ timeout: 2_000 });
  }).toPass();
  await dialog.getByRole("textbox", { name: /^Ticker/ }).fill(ticker);
  if (fields.type) await dialog.getByRole("button", { name: fields.type, exact: true }).click();
  if (fields.kind) await dialog.getByRole("combobox", { name: fields.type === "papel" ? "Perfil de risco" : "Segmento" }).selectOption({ label: fields.kind });
  if (fields.rating) await dialog.getByRole("combobox", { name: /^Nota/ }).selectOption(fields.rating);
  await dialog.getByRole("textbox", { name: /^Cotas/ }).fill(shares);
  await dialog.getByRole("textbox", { name: /^Preço médio/ }).fill(price);
  if (fields.dividend) await dialog.getByRole("textbox", { name: /^Último rendimento/ }).fill(fields.dividend);
  await dialog.getByRole("button", { name: "Adicionar fundo" }).click();
  await expect(dialog).toHaveCount(0);
};

/** Linha do fundo na tabela da carteira. */
export const assetRow = (page: Page, ticker: string) => page.getByRole("row").filter({ hasText: ticker });
