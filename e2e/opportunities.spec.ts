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
  await expect(page.getByText(`${initialCount} verified open residencies`)).toBeVisible();

  const title = await cards.first().locator("a.font-semibold").textContent();
  await page.getByLabel("Search title, host, place or discipline").fill(title ?? "");
  await expect(cards.first().locator("a.font-semibold")).toHaveText(title ?? "");
  expect(await cards.count()).toBeLessThanOrEqual(initialCount);
});
