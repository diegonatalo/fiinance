import { expect, test } from "@playwright/test";
import { expectNoA11yViolations } from "./axe";
import { PASSWORD, addFii, assetRow, saved, signUpByApi, uniqueEmail, withDatabase } from "./fixtures";
import { SUBJECTS, emailTo } from "./outbox";

const signIn = async (page: import("@playwright/test").Page, email: string, password = PASSWORD) => {
  await page.getByRole("textbox", { name: "E-mail" }).fill(email);
  await page.getByLabel("Senha", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Entrar" }).click();
};

test("sem login, o app manda para entrar e volta para a página pedida depois", async ({ page, baseURL }) => {
  const email = await signUpByApi(page.request, baseURL!);
  await page.context().clearCookies();

  await page.goto("/app/calculadoras");
  await expect(page).toHaveURL("/entrar?de=%2Fapp%2Fcalculadoras");

  await signIn(page, email);
  await expect(page).toHaveURL("/app/calculadoras");
  await expect(page.getByRole("heading", { level: 1, name: "Calculadoras" })).toBeVisible();
});

test("cria a conta pela tela, confirma pelo e-mail, e a carteira fica na conta", async ({ page }) => {
  const email = uniqueEmail();
  await page.goto("/cadastro");
  await page.getByRole("textbox", { name: "Nome" }).fill("Ana");
  await page.getByRole("textbox", { name: "E-mail" }).fill(email);
  await page.getByLabel("Senha", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Criar conta" }).click();

  // sem confirmar, não entra: a tela pede para abrir o e-mail
  await expect(page.getByRole("heading", { level: 1, name: "Confira seu e-mail" })).toBeVisible();
  await expect(page.getByRole("main")).toContainText(email);
  await expectNoA11yViolations(page);
  await page.goto("/app");
  await expect(page).toHaveURL("/entrar");

  const { link } = await emailTo(email, SUBJECTS.confirm);
  await page.goto(link);
  await expect(page).toHaveURL("/confirmar-email");
  await expect(page.getByRole("heading", { level: 1, name: "E-mail confirmado" })).toBeVisible();
  await page.getByRole("link", { name: "Abrir o app" }).click();
  await expect(page).toHaveURL("/app");

  await addFii(page, "HGLG11", "10", "150,00");
  await saved(page);

  await page.goto("/app/conta");
  await expect(page.getByRole("main").getByText(email)).toBeVisible();
  await page.getByRole("button", { name: "Sair", exact: true }).click();
  await expect(page).toHaveURL("/");
  await page.goto("/app");
  await expect(page).toHaveURL("/entrar");

  await signIn(page, email);
  await expect(page).toHaveURL("/app");
  await page.goto("/app/carteira");
  await expect(assetRow(page, "HGLG11")).toContainText("R$ 1.500,00");
});

test("quem cria a conta a partir de uma página do app chega a ela depois de confirmar o e-mail", async ({ page }) => {
  const email = uniqueEmail();
  await page.goto("/app/calculadoras");
  await expect(page).toHaveURL("/entrar?de=%2Fapp%2Fcalculadoras");
  await page.getByRole("link", { name: "Criar conta" }).click();
  await expect(page).toHaveURL("/cadastro?de=%2Fapp%2Fcalculadoras");
  await page.getByRole("textbox", { name: "Nome" }).fill("Ana");
  await page.getByRole("textbox", { name: "E-mail" }).fill(email);
  // pelo papel: a tela de entrar continua montada e escondida, e o `getByLabel` acharia as duas
  await page.getByRole("textbox", { name: "Senha", exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Criar conta" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Confira seu e-mail" })).toBeVisible();

  await page.goto((await emailTo(email, SUBJECTS.confirm)).link);
  await expect(page.getByRole("heading", { level: 1, name: "E-mail confirmado" })).toBeVisible();
  await page.getByRole("link", { name: "Abrir o app" }).click();
  await expect(page).toHaveURL("/app/calculadoras");
});

test("com a sessão vencida, o login guarda a página pedida", async ({ page, baseURL }) => {
  // o cookie ainda está no navegador, mas a sessão já não existe no banco
  await page.context().addCookies([{ name: "better-auth.session_token", value: "vencida", url: baseURL! }]);
  await page.goto("/app/carteira");
  await expect(page).toHaveURL("/entrar?de=%2Fapp%2Fcarteira");
});

test("senha errada mostra o erro e não entra", async ({ page, baseURL }) => {
  const email = await signUpByApi(page.request, baseURL!);
  await page.context().clearCookies();
  await page.goto("/entrar");
  await signIn(page, email, "senha-errada-000");
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("E-mail ou senha incorretos.");
  await expect(page).toHaveURL("/entrar");
});

test("não cria duas contas com o mesmo e-mail e avisa a dona da conta por e-mail", async ({ page, baseURL }) => {
  const email = await signUpByApi(page.request, baseURL!);
  await page.context().clearCookies();
  await page.goto("/cadastro");
  await page.getByRole("textbox", { name: "Nome" }).fill("Outra pessoa");
  await page.getByRole("textbox", { name: "E-mail" }).fill(email);
  await page.getByLabel("Senha", { exact: true }).fill("outra-senha-123");
  await page.getByRole("button", { name: "Criar conta" }).click();
  // a tela responde igual a um cadastro novo, para não revelar quem tem conta
  await expect(page.getByRole("heading", { level: 1, name: "Confira seu e-mail" })).toBeVisible();
  const { link } = await emailTo(email, SUBJECTS.existing);
  expect(new URL(link).pathname).toBe("/recuperar-senha");

  // a senha da conta continua a de antes
  await page.goto("/entrar");
  await signIn(page, email, "outra-senha-123");
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("E-mail ou senha incorretos.");
});

test("uma conta não vê a carteira de outra", async ({ browser, baseURL }) => {
  const ana = await browser.newContext({ baseURL });
  const anaPage = await ana.newPage();
  await signUpByApi(anaPage.request, baseURL!);
  await addFii(anaPage, "KNRI11", "5", "140,00");
  await saved(anaPage);

  const bia = await browser.newContext({ baseURL });
  const biaPage = await bia.newPage();
  await signUpByApi(biaPage.request, baseURL!);
  await biaPage.goto("/app/carteira");
  await expect(biaPage.getByText("Carteira vazia")).toBeVisible();
  await expect(biaPage.getByText("KNRI11")).toHaveCount(0);

  await ana.close();
  await bia.close();
});

test("excluir a conta apaga tudo e não deixa entrar de novo", async ({ page, baseURL }) => {
  const email = await signUpByApi(page.request, baseURL!);
  await page.goto("/app/conta");
  await page.getByRole("main").getByRole("button", { name: "Excluir conta" }).click();
  const dialog = page.getByRole("dialog", { name: "Excluir sua conta?" });
  await dialog.getByLabel("Sua senha").fill(PASSWORD);
  await dialog.getByRole("button", { name: "Excluir conta" }).click();
  await expect(page).toHaveURL("/");

  await page.goto("/entrar");
  await signIn(page, email);
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("E-mail ou senha incorretos.");
});

test("excluir a conta com a senha errada não apaga nada", async ({ page, baseURL }) => {
  await signUpByApi(page.request, baseURL!);
  await page.goto("/app/conta");
  await page.getByRole("main").getByRole("button", { name: "Excluir conta" }).click();
  const dialog = page.getByRole("dialog", { name: "Excluir sua conta?" });
  await dialog.getByLabel("Sua senha").fill("senha-errada-123");
  await dialog.getByRole("button", { name: "Excluir conta" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("Senha incorreta. A conta não foi excluída.");

  await page.reload();
  await expect(page.getByRole("main").getByRole("button", { name: "Excluir conta" })).toBeVisible();
});

test("sair de todos os aparelhos encerra as sessões de outros navegadores", async ({ page, browser, baseURL }) => {
  const email = await signUpByApi(page.request, baseURL!);
  // outro aparelho, com a mesma conta
  const other = await browser.newContext({ baseURL });
  const otherPage = await other.newPage();
  await otherPage.goto("/entrar");
  await signIn(otherPage, email);
  await expect(otherPage).toHaveURL("/app");
  const sessions = () =>
    withDatabase(async (db) => {
      const { rows } = await db.query<{ n: number }>(
        `select count(*)::int as n from session where user_id = (select id from "user" where email = $1)`,
        [email],
      );
      return rows[0].n;
    });
  expect(await sessions()).toBe(2);

  await page.goto("/app/conta");
  await page.getByRole("button", { name: "Sair de todos os aparelhos" }).click();
  await expect(page).toHaveURL("/");
  expect(await sessions()).toBe(0);
  // o cookie do outro aparelho continua lá, mas a sessão não vale mais
  await otherPage.goto("/app/conta");
  await expect(otherPage).toHaveURL(/\/entrar/);
  await other.close();
});

test("o que a pessoa digita antes de a página carregar não se perde", async ({ page }) => {
  // Internet lenta: o HTML chega antes do JavaScript.
  let release = () => {};
  const loaded = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(/\.js(\?|$)/, async (route) => {
    await loaded;
    await route.continue();
  });

  await page.goto("/cadastro", { waitUntil: "commit" });
  const name = page.getByRole("textbox", { name: "Nome", exact: true });
  const email = page.getByRole("textbox", { name: "E-mail" });
  await name.fill("Ana");
  await email.fill("ana@exemplo.com");
  release();
  // o botão só liga depois que a página carrega
  await expect(page.getByRole("button", { name: "Criar conta" })).toBeEnabled();
  await page.getByLabel("Senha", { exact: true }).fill("senha-forte-1");
  await expect(name).toHaveValue("Ana");
  await expect(email).toHaveValue("ana@exemplo.com");
});
