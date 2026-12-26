import { expect, test } from "@playwright/test";

test("desktop navigation keeps Residencies and moves Applications to the middle slot", async ({ page }) => {
  await page.setViewportSize({ width: 1263, height: 853 });
  await page.goto("/opportunities");
  const navigation = page.getByRole("navigation", { name: "主导航" });
  await expect(navigation.getByRole("link", { name: "驻留机会" })).toBeVisible();
  const applications = navigation.getByRole("link", { name: "申请清单" });
  await expect(applications).toBeVisible();
  await expect(navigation.getByRole("link")).toHaveCount(2);
  const alignment = await applications.evaluate((link) => {
    const nav = link.closest("nav")!;
    const firstSlot = nav.firstElementChild!.getBoundingClientRect();
    return link.getBoundingClientRect().left - firstSlot.right;
  });
  expect(alignment).toBeCloseTo(40, 0);
  await page.getByRole("button", { name: "展开更多导航" }).click();

  const menu = page.locator("[data-menu-panel]");
  await expect(menu.getByRole("link", { name: "首页" })).toBeVisible();
  await expect(menu.getByRole("link", { name: "驻留机会" })).toBeHidden();
  await expect(menu.getByRole("link", { name: "我的匹配" })).toBeVisible();
  await expect(menu.getByRole("link", { name: "申请清单" })).toBeHidden();

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(navigation).toBeHidden();
  await expect(menu.getByRole("link", { name: "首页" })).toBeVisible();
  for (const name of ["驻留机会", "我的匹配", "申请清单"]) {
    await expect(menu.getByRole("link", { name })).toBeVisible();
  }
});

test("the menu closes in reverse order before the panel retracts", async ({ page }) => {
  for (const width of [1263, 800, 390]) {
    await page.setViewportSize({ width, height: 853 });
    await page.goto("/opportunities");
    const menu = page.locator("[data-menu-panel]");
    await page.getByRole("button", { name: "展开更多导航" }).click();
    const first = menu.getByRole("link", { name: "首页" });
    await expect(first).toHaveCSS("opacity", "1");
    const measure = () => menu.evaluate((element) => {
      const transitionDelay = (item: Element) => parseFloat(getComputedStyle(item).transitionDelay) * 1000;
      return {
        panel: transitionDelay(element),
        items: [...element.querySelectorAll("a")].filter((item) => getComputedStyle(item).display !== "none").map(transitionDelay),
      };
    });
    const opening = await measure();
    await page.getByRole("button", { name: "收起导航菜单" }).click();
    const closing = await measure();
    expect(closing.items).toEqual([...opening.items].reverse());
    expect(closing.panel).toBeCloseTo(closing.items[0] + 460, 0);
    await expect(menu).toHaveAttribute("inert", "");
    await expect(menu).toHaveCSS("max-height", "0px");
    await page.getByRole("button", { name: "展开更多导航" }).click();
    await expect(first).toHaveCSS("opacity", "1");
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
