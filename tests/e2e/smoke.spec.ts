import { expect, test } from "@playwright/test";

test("public auth screens render with Archex branding", async ({ page }) => {
  await page.goto("/login");

  await expect(page.getByText("ARCHEX").first()).toBeVisible();
  await expect(page.getByRole("heading", { name: /Вход/ })).toBeVisible();
  await expect(page.getByLabel("Email")).toBeVisible();
  await expect(page.getByLabel("Пароль")).toBeVisible();
});
