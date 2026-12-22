import { expect, test } from "@playwright/test";

test("navigation keeps the main links visible without repeating them in the desktop menu", async ({ page }) => {
  await page.setViewportSize({ width: 1263, height: 853 });
  await page.goto("/opportunities");
  const navigation = page.getByRole("navigation", { name: "主导航" });
  const shortcuts = ["驻留机会", "我的匹配", "申请清单"];
  for (const name of shortcuts) {
    await expect(navigation.getByRole("link", { name })).toBeVisible();
  }
  await page.getByRole("button", { name: "展开更多导航" }).click();

  const menu = page.locator("[data-menu-panel]");
  await expect(menu.getByRole("link", { name: "首页" })).toBeVisible();
  for (const name of shortcuts) {
    await expect(menu.getByRole("link", { name })).toBeHidden();
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(navigation).toBeHidden();
  await expect(menu.getByRole("link", { name: "首页" })).toBeVisible();
  for (const name of shortcuts) {
    await expect(menu.getByRole("link", { name })).toBeVisible();
  }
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
