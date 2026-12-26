import { expect, test } from "@playwright/test";

test("the navigation bar sweeps while a destination is loading", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  let finishLoading!: () => void;
  const loading = new Promise<void>((resolve) => { finishLoading = resolve; });
  await page.route((url) => url.pathname === "/opportunities", async (route) => {
    await loading;
    await route.continue();
  });

  try {
    await page.goto("/about");
    await page.getByRole("button", { name: "展开更多导航" }).click();
    await page.getByRole("link", { name: "驻留机会", exact: true }).click();

    const header = page.locator("header");
    const sweep = header.locator(".navigation-loading");
    const sweepAnimation = () => sweep.evaluate((element) => getComputedStyle(element).animationName);
    await expect(header.getByRole("status")).toHaveText("页面加载中");
    await expect.poll(sweepAnimation).toBe("navigation-loading-sweep");

    finishLoading();
    await expect(page).toHaveURL(/\/opportunities$/u);
    await expect(page.locator(".opportunity-catalog-grid")).toBeVisible();
    await expect(header.getByRole("status")).toBeHidden();
    await expect.poll(sweepAnimation).toBe("none");
  } finally {
    finishLoading();
  }
});
