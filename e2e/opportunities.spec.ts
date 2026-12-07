import { expect, test } from "@playwright/test";

test("a verified opportunity can be opened from the public catalog", async ({ page }) => {
  await page.goto("/en/opportunities");
  const title = page.locator("main article a.font-semibold").first();
  await expect(title).toBeVisible();
  const opportunityTitle = await title.textContent();
  const href = await title.getAttribute("href");
  await title.click();

  expect(href).toMatch(/^\/en\/opportunities\/[a-z0-9-]+$/u);
  await expect(page).toHaveURL(new RegExp(`${href}$`, "u"));
  await expect(page.getByRole("heading", { name: opportunityTitle ?? "" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Open official application/u })).toHaveAttribute("href", /^https:\/\//u);
});

test("the current catalog can be searched without a fixed opportunity count", async ({ page }) => {
  await page.goto("/en/opportunities");
  const cards = page.locator("main article");
  const initialCount = await cards.count();
  expect(initialCount).toBeGreaterThan(0);
  await expect(page.getByText(`${initialCount} open residencies`)).toBeVisible();

  const title = await cards.first().locator("a.font-semibold").textContent();
  await page.getByLabel("Search title, host, place or discipline").fill(title ?? "");
  await expect(cards.first().locator("a.font-semibold")).toHaveText(title ?? "");
  expect(await cards.count()).toBeLessThanOrEqual(initialCount);
});

test("source listings show their tier, source and English content on both language routes", async ({ page }) => {
  for (const prefix of ["", "/en"]) {
    const english = prefix === "/en";
    await page.goto(`${prefix}/opportunities`);
    await page.getByText(english ? "More filters" : "更多筛选", { exact: true }).click();
    await page.getByLabel(english ? "Verification" : "核实等级", { exact: true }).selectOption("source_listed");
    const cards = page.locator("main article");
    await expect(cards.first()).toBeVisible();
    await expect(cards.first().getByText(english ? "Source listed" : "来源收录", { exact: true })).toBeVisible();
    await cards.first().locator("a.font-semibold").click();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("link", { name: english ? "View call and application" : "查看征集与申请", exact: true })).toHaveAttribute("href", /^https:\/\//u);
    await expect(page.getByText(english ? "Source listed" : "来源收录", { exact: true })).toBeVisible();
  }
});

test("mobile visitors can filter source listings and open their details", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/opportunities");
  await page.getByText("更多筛选", { exact: true }).click();
  await page.getByLabel("核实等级", { exact: true }).selectOption("source_listed");
  const card = page.locator("main article").first();
  await card.scrollIntoViewIfNeeded();
  await expect(card.getByText("来源收录", { exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  const detailLink = card.locator("a.font-semibold");
  const href = await detailLink.getAttribute("href");
  await detailLink.click();
  await expect(page).toHaveURL(new RegExp(`${href}$`, "u"));
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByText("来源收录", { exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
