import { expect, test } from "@playwright/test";

test("a verified opportunity can be opened from the public catalog", async ({ page }) => {
  await page.goto("/en");

  const title = page.getByRole("link", {
    name: "La Manchoza Open Call 2027: Living with the Land",
    exact: true,
  });
  await expect(title).toBeVisible();
  await title.click();

  await expect(page).toHaveURL(/\/en\/opportunities\/la-manchoza-open-call-2027$/u);
  await expect(page.getByRole("heading", {
    name: "La Manchoza Open Call 2027: Living with the Land",
  })).toBeVisible();
  await expect(page.getByText("September 30, 2026 (11:59 PM Central Mexico Time)")).toBeVisible();
  await expect(page.getByRole("link", { name: /Open official application/u })).toHaveAttribute(
    "href",
    "https://manchoza.com/open-call?lang=en",
  );

  await page.goto("/en/opportunities");
  await expect(page.getByRole("link", {
    name: "La Manchoza Open Call 2027: Living with the Land",
    exact: true,
  })).toBeVisible();
});

test("the launch catalog can be searched and filtered using verified fields", async ({ page }) => {
  await page.goto("/en/opportunities");

  await expect(page.getByText("10 verified open residencies")).toBeVisible();

  await page.getByLabel("Region").selectOption("asia");
  await page.getByLabel("Funding").selectOption("fully_funded");
  await expect(page.getByText("2 verified open residencies")).toBeVisible();

  await page.getByLabel("Search title, host, place or discipline").fill("Singapore Art Museum");
  await expect(page.getByText("1 verified open residencies")).toBeVisible();
  await expect(page.getByRole("link", {
    name: "SAM Residencies Cycle 4 (2027–2028) Open Call",
    exact: true,
  })).toBeVisible();
  await expect(page.getByRole("link", {
    name: "Hayama Artist Residency 2027 Open Application",
    exact: true,
  })).not.toBeVisible();
});
