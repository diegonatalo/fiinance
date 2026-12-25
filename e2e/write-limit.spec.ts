import { test as signedOut } from "@playwright/test";
import { WRITE_RATE, writeLimitKey } from "@/lib/write-rate";
import { PASSWORD, addFii, assetRow, expect, saved, signUpByApi, withDatabase } from "./fixtures";

// O limite de gravações por conta (FIN-05): montar 120 gravações pela tela levaria muito
// tempo, então o teste põe o contador da conta no teto direto no banco.

const counterOf = (email: string) =>
  withDatabase(async (db) => {
    const { rows } = await db.query<{ id: string }>(`select id from "user" where email = $1`, [email]);
    const key = writeLimitKey(rows[0].id);
    const counter = await db.query<{ count: number }>(`select count from rate_limit where key = $1`, [key]);
    return { key, count: counter.rows[0]?.count };
  });

signedOut("passando do limite de gravações, a tela avisa e guarda a mudança; excluir a conta apaga o contador", async ({ page, baseURL }) => {
  const email = await signUpByApi(page.request, baseURL!);
  await addFii(page, "HGLG11", "10", "150,00");
  await saved(page);
  const { key, count } = await counterOf(email);
  expect(count).toBe(1);

  await withDatabase((db) =>
    db.query(`update rate_limit set count = $2, last_request = $3 where key = $1`, [key, WRITE_RATE.max, Date.now()]),
  );
  await page.getByRole("table").getByRole("button", { name: "Editar HGLG11" }).click();
  const dialog = page.getByRole("dialog", { name: "Editar fundo" });
  await dialog.getByRole("textbox", { name: /^Cotas/ }).fill("20");
  await dialog.getByRole("button", { name: "Salvar alterações" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "muitas mudanças em pouco tempo" })).toBeVisible();
  const shares = () =>
    withDatabase(async (db) => (await db.query<{ shares: number }>(`select shares from assets join "user" on "user".id = user_id where email = $1`, [email])).rows[0].shares);
  expect(await shares()).toBe(10);
  // passada a janela, a mudança que esperava na tela é salva pelo botão
  await withDatabase((db) => db.query(`update rate_limit set last_request = 0 where key = $1`, [key]));
  await page.getByRole("button", { name: "Tentar de novo" }).click();
  await saved(page);
  await page.reload();
  await expect(assetRow(page, "HGLG11")).toContainText("R$ 3.000,00");

  await page.goto("/app/conta");
  await page.getByRole("main").getByRole("button", { name: "Excluir conta" }).click();
  const remove = page.getByRole("dialog", { name: "Excluir sua conta?" });
  await remove.getByLabel("Sua senha").fill(PASSWORD);
  await remove.getByRole("button", { name: "Excluir conta" }).click();
  await expect(page).toHaveURL("/");
  const left = await withDatabase((db) => db.query(`select 1 from rate_limit where key = $1`, [key]));
  expect(left.rowCount).toBe(0);
});
