import { readFile } from "node:fs/promises";
import { addFii, expect, saved, test } from "./fixtures";

/* Os direitos da pessoa em Conta (LGPD, art. 18): corrigir o nome e levar os dados. */

test("corrige o nome da conta, e o nome novo continua depois de recarregar", async ({ page }) => {
  await page.goto("/app/conta");
  const name = page.getByRole("textbox", { name: "Seu nome" });
  await expect(name).toHaveValue("Pessoa de Teste");

  await name.fill("   ");
  await page.getByRole("button", { name: "Salvar nome" }).click();
  await expect(page.getByText("Informe seu nome.")).toBeVisible();

  await name.fill("  Ana Souza  ");
  await page.getByRole("button", { name: "Salvar nome" }).click();
  await expect(page.getByText("Nome salvo")).toBeVisible();
  // o menu lateral já mostra o nome novo, sem recarregar
  await expect(page.getByRole("link", { name: /Ana Souza/ })).toBeVisible();

  await page.reload();
  await expect(page.getByRole("textbox", { name: "Seu nome" })).toHaveValue("Ana Souza");
});

test("baixa um JSON com a conta e a carteira", async ({ page }) => {
  await addFii(page, "HGLG11", "10", "150,00");
  await saved(page);

  await page.goto("/app/conta");
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Baixar meus dados" }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/^fiinance-meus-dados-\d{4}-\d{2}-\d{2}\.json$/);
  const file = JSON.parse(await readFile(await download.path(), "utf8"));
  expect(file).toMatchObject({ app: "fiinance", version: 1, account: { name: "Pessoa de Teste" } });
  expect(file.account.email).toMatch(/@exemplo\.test$/);
  expect(file.assets).toEqual([expect.objectContaining({ ticker: "HGLG11", shares: 10, averagePrice: 150 })]);
  await expect(page.getByText("Seus dados foram baixados")).toBeVisible();
});
