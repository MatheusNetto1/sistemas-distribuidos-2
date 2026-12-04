import { expect, test } from "@playwright/test";

// Nomes únicos: o teste não depende de registros preexistentes no banco.
const uniqueName = (prefix) => `${prefix} ${Date.now()}-${Math.random()}`;

test("carrega a interface", async ({ page }) => {
  await page.goto("/");

  await expect(
    page.getByRole("heading", { name: "Gerenciador de Itens" }),
  ).toBeVisible();
  await expect(page.getByText("Carregando itens...")).toBeHidden();
});

test("não cadastra item sem nome", async ({ page }) => {
  await page.goto("/");

  await page.getByRole("button", { name: "Adicionar" }).click();

  await expect(page.getByRole("alert")).toHaveText("O nome é obrigatório.");
});

test("cadastra um item e ele persiste após recarregar a página", async ({
  page,
}) => {
  const name = uniqueName("Notebook");
  await page.goto("/");

  await page.getByLabel("Nome").fill(name);
  await page.getByLabel("Descrição").fill("14 polegadas");
  await page.getByRole("button", { name: "Adicionar" }).click();

  const item = page.getByRole("listitem").filter({ hasText: name });
  await expect(item).toBeVisible();
  await expect(item).toContainText("14 polegadas");

  await page.reload();

  await expect(item).toBeVisible();
  await expect(item).toContainText("14 polegadas");
});

test("mostra o erro do backend ao cadastrar nome duplicado", async ({
  page,
}) => {
  const name = uniqueName("Mouse");
  await page.goto("/");

  await page.getByLabel("Nome").fill(name);
  await page.getByRole("button", { name: "Adicionar" }).click();
  await expect(
    page.getByRole("listitem").filter({ hasText: name }),
  ).toBeVisible();

  await page.getByLabel("Nome").fill(name);
  await page.getByRole("button", { name: "Adicionar" }).click();

  await expect(page.getByRole("alert")).toHaveText(
    "Já existe um item com esse nome",
  );
});
