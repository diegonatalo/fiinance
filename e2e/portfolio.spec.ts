import type { Page } from "@playwright/test";
import { PASSWORD, addFii, assetRow, expect, saved, signInByForm, test, withDatabase } from "./fixtures";

test("cadastra fundos de tijolo e de papel e eles continuam lá depois de recarregar", async ({ page }) => {
  await addFii(page, "HGLG11", "10", "150,50", { kind: "Logístico", dividend: "1,10", rating: "8" });
  await expect(page.getByText("HGLG11 adicionado à carteira")).toBeVisible();
  await addFii(page, "MXRF11", "100", "9,87", { type: "papel", kind: "High Yield", dividend: "0,0825" });
  await expect(assetRow(page, "HGLG11")).toContainText("R$ 1.505,00");

  await saved(page);
  await page.reload();
  const hglg = assetRow(page, "HGLG11");
  await expect(hglg).toContainText("Tijolo · Logístico · nota 8");
  await expect(hglg).toContainText("R$ 150,50");
  // 10 × R$ 1,10
  await expect(hglg).toContainText("R$ 11,00");
  const mxrf = assetRow(page, "MXRF11");
  await expect(mxrf).toContainText("Papel · High Yield · nota 5");
  await expect(mxrf).toContainText("R$ 0,0825 por cota");
});

test("não adiciona com o formulário vazio nem com ticker repetido", async ({ page }) => {
  await page.goto("/app/carteira");
  await expect(page.getByText("Carteira vazia")).toBeVisible();
  await page.getByRole("main").getByRole("button", { name: "Novo fundo" }).first().click();
  const dialog = page.getByRole("dialog", { name: "Novo fundo" });
  await dialog.getByRole("button", { name: "Adicionar fundo" }).click();
  await expect(dialog.getByText("Informe o ticker")).toBeVisible();
  await dialog.getByRole("button", { name: "Cancelar" }).click();

  await addFii(page, "KNRI11", "5", "150,00");
  await page.getByRole("main").getByRole("button", { name: "Novo fundo" }).first().click();
  await dialog.getByRole("textbox", { name: /^Ticker/ }).fill("knri11");
  await dialog.getByRole("textbox", { name: /^Cotas/ }).fill("1");
  await dialog.getByRole("textbox", { name: /^Preço médio/ }).fill("10");
  await dialog.getByRole("button", { name: "Adicionar fundo" }).click();
  await expect(dialog.getByText("Ticker já cadastrado")).toBeVisible();
});

test("editar muda a posição e excluir pode ser desfeito", async ({ page }) => {
  await addFii(page, "XPML11", "10", "100,00");
  await page.getByRole("table").getByRole("button", { name: "Editar XPML11" }).click();
  const dialog = page.getByRole("dialog", { name: "Editar fundo" });
  await dialog.getByRole("textbox", { name: /^Cotas/ }).fill("20");
  await dialog.getByRole("textbox", { name: /^Preço médio/ }).fill("110,00");
  await dialog.getByRole("button", { name: "Salvar alterações" }).click();
  await saved(page);
  await page.reload();
  await expect(assetRow(page, "XPML11")).toContainText("R$ 2.200,00");

  await page.getByRole("table").getByRole("button", { name: "Excluir XPML11" }).click();
  await page.getByRole("button", { name: "Desfazer" }).click();
  await saved(page);
  await page.reload();
  await expect(assetRow(page, "XPML11")).toContainText("R$ 2.200,00");

  await page.getByRole("table").getByRole("button", { name: "Excluir XPML11" }).click();
  await saved(page);
  await page.reload();
  await expect(page.getByText("Carteira vazia")).toBeVisible();
});

test("o painel mostra o total, os proventos esperados e a diversificação", async ({ page }) => {
  await addFii(page, "HGLG11", "10", "100,00", { kind: "Logístico", dividend: "1,00", rating: "8" });
  await addFii(page, "KNRI11", "5", "100,00", { kind: "Híbrido", dividend: "0,80", rating: "6" });
  await addFii(page, "MXRF11", "50", "10,00", { type: "papel", kind: "High Grade", dividend: "0,10", rating: "6" });
  await saved(page);
  await page.getByRole("navigation", { name: "Principal" }).getByRole("link", { name: "Painel" }).click();

  const main = page.getByRole("main");
  await expect(main).toContainText("R$ 2.000,00");
  // 10 + 4 + 5
  await expect(main).toContainText("R$ 19,00");

  // papel × tijolo fica no card do total investido
  await expect(main.getByRole("region", { name: "Resumo" })).toContainText("Papel 25,0% · Tijolo 75,0%");
  await expect(main.getByRole("figure", { name: "Tijolo por segmento" })).toContainText("Híbrido33,3%");
  await expect(main.getByRole("figure", { name: "Papel por risco" })).toContainText("High Grade100,0%");
});

test("aplicar a compra simulada atualiza a posição do fundo", async ({ page }) => {
  await addFii(page, "HGLG11", "10", "10,00");
  await saved(page);
  await page.goto("/app/calculadoras");
  const main = page.getByRole("main");
  await main.getByRole("textbox", { name: /^Cotas compradas/ }).first().fill("10");
  await main.getByRole("textbox", { name: /^Preço por cota/ }).first().fill("12");
  await main.getByRole("button", { name: "Aplicar esta compra ao fundo" }).click();
  await expect(page.getByText("HGLG11: 20 cotas a R$ 11,00")).toBeVisible();
  await expect(main.getByRole("textbox", { name: /^Cotas compradas/ }).first()).toHaveValue("");
  await saved(page);
  await page.goto("/app/carteira");
  await expect(assetRow(page, "HGLG11")).toContainText("R$ 220,00");
});

test("editar um fundo excluído em outra aba avisa que não salvou", async ({ page }) => {
  await addFii(page, "HGLG11", "10", "150,00");
  await saved(page);
  // a mesma conta numa segunda aba (mesmo contexto, mesmo cookie), que exclui o fundo
  const other = await page.context().newPage();
  await other.goto("/app/carteira");
  await other.getByRole("table").getByRole("button", { name: "Excluir HGLG11" }).click();
  await saved(other);

  // a primeira aba ainda mostra o fundo e tenta editar
  await page.getByRole("table").getByRole("button", { name: "Editar HGLG11" }).click();
  const dialog = page.getByRole("dialog", { name: "Editar fundo" });
  await dialog.getByRole("textbox", { name: /^Cotas/ }).fill("20");
  await dialog.getByRole("button", { name: "Salvar alterações" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "excluído em outro aparelho ou aba" })).toBeVisible();
});

test("editar um fundo que mudou em outra aba não grava por cima e mostra o valor salvo", async ({ page }) => {
  await addFii(page, "HGLG11", "10", "150,00");
  await saved(page);
  const edit = async (tab: Page, shares: string) => {
    await tab.getByRole("table").getByRole("button", { name: "Editar HGLG11" }).click();
    const dialog = tab.getByRole("dialog", { name: "Editar fundo" });
    await dialog.getByRole("textbox", { name: /^Cotas/ }).fill(shares);
    await dialog.getByRole("button", { name: "Salvar alterações" }).click();
    await saved(tab);
  };
  const other = await page.context().newPage();
  await other.goto("/app/carteira");
  await edit(other, "60");

  // a primeira aba ainda mostra 10 cotas
  await edit(page, "12");
  const alert = page.getByRole("alert").filter({ hasText: "HGLG11 mudou em outro aparelho ou aba" });
  await expect(alert).toContainText("Cotas: você informou 12; está salvo 60.");
  await expect(assetRow(page, "HGLG11")).toContainText("R$ 9.000,00");
  await alert.getByRole("button", { name: "Entendi" }).click();
  await expect(page.getByText("mudou em outro aparelho ou aba")).toHaveCount(0);

  await edit(page, "62");
  await page.reload();
  await expect(assetRow(page, "HGLG11")).toContainText("R$ 9.300,00");
});

test("o preço médio de uma compra aplicada guarda 4 casas, e o total quase não muda", async ({ page }) => {
  await addFii(page, "MXRF11", "10000", "9,30", { type: "papel", kind: "High Grade" });
  await saved(page);
  await page.goto("/app/calculadoras");
  const main = page.getByRole("main");
  await main.getByRole("textbox", { name: /^Cotas compradas/ }).first().fill("5000");
  await main.getByRole("textbox", { name: /^Preço por cota/ }).first().fill("9,41");
  await main.getByRole("button", { name: "Aplicar esta compra ao fundo" }).click();
  await saved(page);
  await page.goto("/app/carteira");
  await expect(assetRow(page, "MXRF11")).toContainText("R$ 9,3367");
  await expect(assetRow(page, "MXRF11")).toContainText("R$ 140.050,50");
});

test("desfazer depois de o ticker voltar em outra aba avisa que não deu", async ({ page }) => {
  await addFii(page, "HGLG11", "10", "150,00");
  await saved(page);
  const other = await page.context().newPage();

  await page.getByRole("table").getByRole("button", { name: "Excluir HGLG11" }).click();
  await saved(page);
  // outra aba cadastra o mesmo ticker de novo enquanto o "Desfazer" ainda está na tela
  await addFii(other, "HGLG11", "5", "160,00");
  await saved(other);

  await page.getByRole("button", { name: "Desfazer" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Não deu para desfazer" })).toBeVisible();
  await page.reload();
  await expect(assetRow(page, "HGLG11")).toContainText("R$ 800,00");
});

test("o que não foi salvo sem conexão fica na tela e é salvo quando ela volta, ou pelo botão", async ({ page }) => {
  await addFii(page, "HGLG11", "10", "150,00");
  await saved(page);
  const alert = page.getByRole("alert").filter({ hasText: "Não foi possível salvar as últimas mudanças" });

  await page.context().setOffline(true);
  await addFii(page, "KNRI11", "5", "100,00");
  await expect(alert).toBeVisible();
  await page.context().setOffline(false);
  await saved(page);
  await expect(alert).toHaveCount(0);

  // o servidor grava, mas a resposta não chega: tentar de novo não duplica nem dá erro
  await page.route("**/app/carteira", async (route) => {
    if (route.request().method() !== "POST") return route.fallback();
    await route.fetch();
    await route.abort();
  });
  await addFii(page, "XPML11", "20", "100,00");
  await expect(alert).toBeVisible();
  await page.unroute("**/app/carteira");
  await alert.getByRole("button", { name: "Tentar de novo" }).click();
  await saved(page);
  await expect(alert).toHaveCount(0);
  await expect(page.locator("main#conteudo")).toBeFocused();

  await page.reload();
  await expect(assetRow(page, "KNRI11")).toContainText("R$ 500,00");
  await expect(assetRow(page, "XPML11")).toHaveCount(1);
});

test("excluir numa aba antiga e desfazer devolve o que a outra aba salvou", async ({ page }) => {
  await addFii(page, "HGLG11", "10", "150,00");
  await saved(page);
  const other = await page.context().newPage();
  await other.goto("/app/carteira");
  await other.getByRole("table").getByRole("button", { name: "Editar HGLG11" }).click();
  const dialog = other.getByRole("dialog", { name: "Editar fundo" });
  await dialog.getByRole("textbox", { name: /^Cotas/ }).fill("60");
  await dialog.getByRole("button", { name: "Salvar alterações" }).click();
  await saved(other);

  await page.getByRole("table").getByRole("button", { name: "Excluir HGLG11" }).click();
  await page.getByRole("button", { name: "Desfazer" }).click();
  await saved(page);
  await expect(assetRow(page, "HGLG11")).toContainText("R$ 9.000,00");
  await page.reload();
  await expect(assetRow(page, "HGLG11")).toContainText("R$ 9.000,00");
});

test("cadastrar um ticker já salvo em outra aba avisa e cita o ticker", async ({ page }) => {
  await page.goto("/app/carteira");
  const other = await page.context().newPage();
  await addFii(other, "KNRI11", "5", "100,00");
  await saved(other);
  await addFii(page, "KNRI11", "7", "100,00");
  await expect(page.getByRole("alert").filter({ hasText: "KNRI11 já está na sua carteira" })).toBeVisible();
});

test("com a sessão encerrada em outro aparelho, a edição fica na tela e é salva depois de entrar de novo", async ({ page }) => {
  await addFii(page, "HGLG11", "10", "150,00");
  await saved(page);
  const session = await (await page.request.get("/api/auth/get-session")).json();
  // o cookie continua no navegador, mas a sessão já não existe no banco
  await withDatabase((db) => db.query(`delete from session where user_id = $1`, [session.user.id]));

  await page.getByRole("table").getByRole("button", { name: "Editar HGLG11" }).click();
  const dialog = page.getByRole("dialog", { name: "Editar fundo" });
  await dialog.getByRole("textbox", { name: /^Cotas/ }).fill("77");
  await dialog.getByRole("button", { name: "Salvar alterações" }).click();
  const alert = page.getByRole("alert").filter({ hasText: "Sua conta não está mais aberta neste navegador" });
  await expect(alert).toBeVisible();
  await expect(page).toHaveURL("/app/carteira");
  await expect(assetRow(page, "HGLG11")).toContainText("R$ 11.550,00");

  // entra de novo em outra aba, como o aviso pede
  const other = await page.context().newPage();
  await signInByForm(other, session.user.email, PASSWORD);
  await expect(other).toHaveURL("/app");
  await alert.getByRole("button", { name: "Tentar de novo" }).click();
  await saved(page);
  await page.reload();
  await expect(assetRow(page, "HGLG11")).toContainText("R$ 11.550,00");
});
