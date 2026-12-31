import { expect, test as anonymous, type Locator, type Page } from "@playwright/test";
import { expectNoA11yViolations, expectNoHorizontalScroll } from "./axe";
import { PASSWORD, addFii, saved, test, uniqueEmail } from "./fixtures";

type Scheme = "light" | "dark";
type Screen = { path: string; ready: (page: Page) => Locator };

const h1 = (name?: string | RegExp) => (page: Page) => page.getByRole("heading", { level: 1, name });
const tab = (name: string) => (page: Page) =>
  page.getByRole("navigation", { name: "Principal" }).getByRole("link", { name }).and(page.locator("[aria-current=page]"));

/** Espera a tela e confere o tema antes de rodar o axe. */
const check = async (page: Page, ready: Locator, colorScheme: Scheme) => {
  await expect(ready).toBeVisible();
  const html = expect(page.locator("html"));
  await (colorScheme === "dark" ? html.toHaveClass(/dark/) : html.not.toHaveClass(/dark/));
  await expectNoA11yViolations(page);
};

const PUBLIC: Screen[] = [
  { path: "/", ready: h1(/carteira de FIIs/) },
  { path: "/entrar", ready: h1() },
  { path: "/cadastro", ready: h1() },
  { path: "/privacidade", ready: h1("Privacidade") },
];

const APP: Screen[] = [
  { path: "/app", ready: tab("Painel") },
  { path: "/app/calculadoras", ready: tab("Calculadoras") },
  { path: "/app/conta", ready: h1("Conta") },
];

// Sem escolha salva, o tema segue o sistema: o colorScheme do navegador escolhe o tema.
for (const colorScheme of ["light", "dark"] as const) {
  const theme = colorScheme === "dark" ? "escuro" : "claro";

  anonymous.describe(`tema ${theme}, sem login`, () => {
    anonymous.use({ colorScheme });
    for (const { path, ready } of PUBLIC) {
      anonymous(`${path} sem violações de acessibilidade`, async ({ page }) => {
        await page.goto(path);
        await check(page, ready(page), colorScheme);
      });
    }
  });

  test.describe(`tema ${theme}, logado`, () => {
    test.use({ colorScheme });
    // Uma conta para todas as telas do app: cada cadastro custa tempo no CI.
    test("telas do app sem violações de acessibilidade", async ({ page }) => {
      await test.step("carteira com um fundo e outro sem cotas", async () => {
        await addFii(page, "HGLG11", "10", "150,50");
        await addFii(page, "VISC11", "0", "");
        await saved(page);
        await check(page, tab("Carteira")(page), colorScheme);
        const desktop = page.viewportSize()!;
        await page.setViewportSize({ width: 320, height: 640 });
        await expect(page.getByRole("main").getByRole("button", { name: /^VISC11/ })).toBeVisible();
        await expectNoA11yViolations(page);
        await page.setViewportSize(desktop);
      });
      for (const { path, ready } of APP) {
        await test.step(path, async () => {
          await page.goto(path);
          await check(page, ready(page), colorScheme);
        });
      }
    });
  });
}

/** O elemento com o foco aparece na tela, e não atrás da barra de baixo (WCAG 2.4.11). */
const expectFocusNotCovered = async (page: Page) => {
  const covered = await page.evaluate(() => {
    const el = document.activeElement as HTMLElement;
    const box = el.getBoundingClientRect();
    const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
    return !hit || !(el === hit || el.contains(hit) || hit.contains(el));
  });
  expect(covered, "o foco ficou coberto").toBe(false);
};

anonymous.describe("320 px, sem login", () => {
  anonymous.use({ viewport: { width: 320, height: 640 } });
  for (const { path, ready } of PUBLIC) {
    anonymous(`${path} não rola para o lado`, async ({ page }) => {
      await page.goto(path);
      await expect(ready(page)).toBeVisible();
      await expectNoHorizontalScroll(page);
    });
  }
});

test.describe("320 px, logado", () => {
  test.use({ viewport: { width: 320, height: 640 } });
  test("telas do app não rolam para o lado", async ({ page }) => {
    await addFii(page, "HGLG11", "10", "150,50");
    await saved(page);
    await expectNoHorizontalScroll(page);
    for (const { path, ready } of APP) {
      await page.goto(path);
      await expect(ready(page)).toBeVisible();
      await expectNoHorizontalScroll(page);
    }
  });

  test("valores longos aparecem inteiros nos cartões do painel", async ({ page }) => {
    await addFii(page, "HGLG11", "1000000", "1500,50");
    await saved(page);
    await page.goto("/app");
    await expect(tab("Painel")(page)).toBeVisible();
    const cut = await page
      .getByRole("region", { name: "Resumo" })
      .locator("dd")
      .evaluateAll((items) => items.filter((el) => el.scrollWidth > el.clientWidth).map((el) => el.textContent));
    expect(cut).toEqual([]);
  });
});

test("excluir leva o foco ao \"Desfazer\", que espera com o foco, e desfazer devolve o foco ao fundo", async ({ page }) => {
  await addFii(page, "HGLG11", "10", "150,50");
  await addFii(page, "MXRF11", "100", "10,00");
  await saved(page);
  await page.getByRole("table").getByRole("button", { name: "Excluir MXRF11" }).press("Enter");
  const undo = page.getByRole("button", { name: "Desfazer" });
  await expect(undo).toBeFocused();
  await expect(page.getByRole("status").filter({ hasText: "MXRF11 removido" })).toHaveCount(1);
  // com o foco nele, o aviso não some (antes sumia em 6 s)
  await page.waitForTimeout(7_000);
  await expect(undo).toBeVisible();
  await undo.press("Enter");
  await expect(page.getByRole("table").getByRole("button", { name: "Ver detalhes de MXRF11" })).toBeFocused();
});

test("painel de detalhes recebe o foco e o devolve ao fechar", async ({ page }) => {
  await addFii(page, "HGLG11", "10", "150,50");
  const details = page.getByRole("button", { name: "Ver detalhes de HGLG11" });
  await details.press("Enter");
  const panel = page.getByRole("complementary", { name: "HGLG11" });
  await expect(panel.getByRole("heading", { name: "HGLG11" })).toBeFocused();
  await panel.getByRole("button", { name: "Fechar detalhes" }).press("Enter");
  await expect(details).toBeFocused();
});

test.describe("celular", () => {
  test.use({ viewport: { width: 375, height: 812 } });
  test("excluir pela janela do fundo leva o foco ao \"Desfazer\"", async ({ page }) => {
    await addFii(page, "HGLG11", "10", "150,50");
    await saved(page);
    await page.getByRole("main").getByRole("button", { name: /HGLG11/ }).click();
    await page.getByRole("dialog", { name: "HGLG11" }).getByRole("button", { name: "Excluir" }).click();
    await expect(page.getByRole("button", { name: "Desfazer" })).toBeFocused();
  });
});

test.describe("zoom de 200%", () => {
  test.use({ viewport: { width: 640, height: 360 } });
  test("a barra de baixo não cobre os campos das calculadoras", async ({ page }) => {
    await addFii(page, "HGLG11", "10", "150,50");
    // Sem esperar a gravação, o goto cancela o POST do fundo e a calculadora abre em
    // "Outra posição", com "Cotas atuais" entre o "Fundo" e "Cotas compradas".
    await saved(page);
    await page.goto("/app/calculadoras");
    const fund = page.getByRole("combobox", { name: "Fundo" }).first();
    await expect(fund.locator("option:checked")).toHaveText(/^HGLG11/);
    await fund.focus();
    for (const name of ["Cotas compradas", "Preço por cota"]) {
      await page.keyboard.press("Tab");
      await expect(page.getByRole("textbox", { name })).toBeFocused();
      await expectFocusNotCovered(page);
    }
  });
});

anonymous("entrar com a senha errada deixa o foco no botão", async ({ page }) => {
  await page.goto("/entrar");
  await page.getByRole("textbox", { name: "E-mail" }).fill("ninguem@exemplo.com");
  await page.getByLabel("Senha", { exact: true }).fill("senha-errada-123");
  const submit = page.getByRole("button", { name: "Entrar" });
  await submit.press("Enter");
  await expect(page.getByRole("main").getByRole("alert")).toBeVisible();
  await expect(submit).toBeFocused();
});

anonymous("cadastro pela tela leva o foco a \"Confira seu e-mail\"", async ({ page }) => {
  await page.goto("/cadastro");
  await page.getByRole("textbox", { name: "Nome" }).fill("Ana");
  await page.getByRole("textbox", { name: "E-mail" }).fill(uniqueEmail());
  await page.getByLabel("Senha", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Criar conta" }).press("Enter");
  await expect(page.getByRole("heading", { level: 1, name: "Confira seu e-mail" })).toBeFocused();
  await expect(page).toHaveTitle(/Confira seu e-mail/);
});

for (const width of [768, 1024]) {
  test(`em ${width} px, editar e excluir aparecem sem rolar a tabela`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await addFii(page, "HGLG11", "10", "150,50");
    for (const name of ["Editar HGLG11", "Excluir HGLG11"]) {
      await expect(page.getByRole("table").getByRole("button", { name })).toBeInViewport({ ratio: 1 });
    }
  });
}

test("\"Pular para o conteúdo\" no app leva ao conteúdo", async ({ page }) => {
  await page.goto("/app");
  await expect(tab("Painel")(page)).toBeVisible();
  await saved(page);
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Pular para o conteúdo" });
  await expect(skip).toBeFocused();
  await skip.press("Enter");
  await expect(page.locator("main#conteudo")).toBeFocused();
});
