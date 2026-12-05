import { expect, test } from "@playwright/test";

test("navigation keeps the main links visible without repeating them in the desktop menu", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/opportunities");
  await page.getByRole("button", { name: "展开更多导航" }).click();

  const menu = page.locator("[data-menu-panel]");
  await expect(menu.getByRole("link", { name: "首页" })).toBeHidden();
  await expect(menu.getByRole("link", { name: "我的匹配" })).toBeVisible();

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(menu.getByRole("link", { name: "首页" })).toBeVisible();
  await expect(menu.getByRole("link", { name: "我的匹配" })).toBeVisible();
});

test("secondary catalog filters stay accessible and show when one is active", async ({ page }) => {
  await page.goto("/en/opportunities");

  const moreFilters = page.locator("summary").filter({ hasText: "More filters" });
  await expect(page.getByRole("combobox", { name: "Country" })).toBeHidden();
  await moreFilters.click();
  await expect(page.getByRole("combobox", { name: "Country" })).toBeVisible();
  await page.getByRole("button", { name: "No application fee" }).click();
  await moreFilters.click();

  await expect(moreFilters).toContainText("More filters · 1");
  await expect(page.getByRole("combobox", { name: "Country" })).toBeHidden();
});
