import { expect, test as anonymous, type Locator, type Page } from "@playwright/test";
import { expectNoA11yViolations } from "./axe";
import { addFii, saved, test } from "./fixtures";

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
      await test.step("carteira com um fundo", async () => {
        await addFii(page, "HGLG11", "10", "150,50");
        await saved(page);
        await check(page, tab("Carteira")(page), colorScheme);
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
