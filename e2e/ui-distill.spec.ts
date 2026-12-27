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

test("the menu closes in reverse order while the opaque panel retracts", async ({ page }) => {
  for (const width of [1263, 800, 390]) {
    await page.setViewportSize({ width, height: 853 });
    await page.goto("/opportunities");
    const menu = page.locator("[data-menu-panel]");
    await page.getByRole("button", { name: "展开更多导航" }).click();
    const first = menu.getByRole("link", { name: "首页" });
    await expect(first).toHaveCSS("opacity", "1");
    const panelHeight = await menu.evaluate((element) => element.getBoundingClientRect().height);
    const measure = () => menu.evaluate((element) => {
      const toMilliseconds = (value: string) => parseFloat(value) * 1000;
      const panelStyle = getComputedStyle(element);
      return {
        panelDelays: panelStyle.transitionDelay.split(",").map(toMilliseconds),
        panelDurations: panelStyle.transitionDuration.split(",").map(toMilliseconds),
        items: [...element.querySelectorAll("a")]
          .filter((item) => getComputedStyle(item).display !== "none")
          .map((item) => toMilliseconds(getComputedStyle(item).transitionDelay)),
      };
    });
    const opening = await measure();
    await page.getByRole("button", { name: "收起导航菜单" }).click();
    const closing = await measure();
    expect(closing.items).toEqual([...opening.items].reverse());
    expect(closing.panelDelays[0]).toBeCloseTo(closing.items[0], 0);
    expect(closing.panelDurations[1]).toBe(0);
    expect(closing.panelDelays[1]).toBeCloseTo(closing.panelDelays[0] + closing.panelDurations[0], 0);
    await expect(menu).toHaveAttribute("inert", "");
    await expect.poll(() => menu.evaluate((element, expandedHeight) => {
      const height = element.getBoundingClientRect().height;
      const firstItemOpacity = Number(getComputedStyle(element.querySelector(".menu-panel-item")!).opacity);
      return height < expandedHeight && height > 1 && firstItemOpacity > 0 && getComputedStyle(element).opacity === "1";
    }, panelHeight), { intervals: [30], timeout: 1500 }).toBe(true);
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
