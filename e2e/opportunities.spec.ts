import { expect, test } from "@playwright/test";

test("creative disciplines filter independently of programme types on both language routes", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  for (const prefix of ["", "/en"]) {
    const english = prefix === "/en";
    await page.goto(`${prefix}/opportunities`);
    await page.getByLabel(english ? "Creative discipline" : "创作门类", { exact: true }).selectOption("painting");
    const cards = page.locator("main article");
    await expect(cards.first()).toBeVisible();
    const count = await cards.count();
    await page.getByLabel(english ? "Programme type" : "项目类别", { exact: true }).selectOption("research");
    expect(await cards.count()).toBeLessThanOrEqual(count);
    await page.getByLabel(english ? "Programme type" : "项目类别", { exact: true }).selectOption("all");
    await cards.first().locator("a.font-semibold").click();
    await expect(page.locator("p").filter({ hasText: english ? "Creative discipline:" : "创作门类:" })).toContainText(english ? "Painting" : "绘画");
  }
  expect(errors).toEqual([]);
});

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

test("dated calls avoid conflicting deadline badges and focused disciplines stay visible", async ({ page }) => {
  for (const prefix of ["", "/en"]) {
    const english = prefix === "/en";
    await page.goto(`${prefix}/opportunities`);
    await expect(page.locator("main article").first()).toBeVisible();
    await expect(page.locator("main article").getByText(english ? "Deadline time not stated" : "截止时间未说明", { exact: true })).toHaveCount(0);
    const tag = page.locator('[data-focused-discipline="photography"]').first();
    await expect(tag).toHaveText(english ? "Photography" : "摄影");
    await expect(tag).toBeVisible();
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(tag).toBeVisible();
    await expect(page.locator('[data-focused-discipline="interdisciplinary"]')).toHaveCount(0);
    await page.setViewportSize({ width: 1280, height: 844 });
  }
});

test("catalog displays source-backed lodging and programme languages separately from submission languages", async ({ page }) => {
  const slug = "aca-special-air-program-book-project-trevelin-chubut-argentina";
  for (const prefix of ["", "/en"]) {
    const english = prefix === "/en";
    await page.goto(`${prefix}/opportunities`);
    await expect(page.locator("main article").first()).toBeVisible();
    await expect(page.locator("main article").getByText(english ? /^(?:Application fee not checked|Application fee not stated)$/u : /^(?:申请费待核实|申请费未说明)$/u)).toHaveCount(0);
    const card = page.locator("main article").filter({ has: page.locator(`a[href="${prefix}/opportunities/${slug}"]`) });
    await expect(card.getByText(english ? "Accommodation provided" : "提供住宿", { exact: true })).toBeVisible();
    await expect(card.getByText(english ? /^Working · English/u : /^驻留 · 英文/u)).toBeVisible();
    await expect(page.locator(".opportunity-catalog-grid")).toHaveAttribute("data-masonry", "true");
    await card.locator("a.font-semibold").click();
    await expect(page.getByText(english ? "Programme languages" : "驻留语言", { exact: true })).toBeVisible();
    await expect(page.getByText(english ? "Accommodation provided" : "提供住宿", { exact: true })).toBeVisible();
  }
});

test("application fees appear in quick facts and only free applications receive a blue badge", async ({ page }) => {
  for (const prefix of ["", "/en"]) {
    const english = prefix === "/en";
    await page.goto(`${prefix}/opportunities`);
    const free = page.locator('main article').filter({ has: page.locator('[data-application-fee="free"]') }).first();
    await expect(free.locator('[data-application-fee]')).toHaveText(english ? "Free" : "免费");
    await expect(free.locator('[data-free-application-badge]')).toBeVisible();
    const paid = page.locator('main article').filter({ has: page.locator('[data-application-fee="paid"]') }).first();
    await expect(paid.locator('[data-application-fee]')).toHaveText(english ? /^(?:Fee applies|[\d,.]+ [A-Z]{3})$/u : /^(?:收费|[\d,.]+ [A-Z]{3})$/u);
    await expect(paid.locator('[data-free-application-badge]')).toHaveCount(0);
    const unknown = page.locator('main article').filter({ has: page.locator('[data-application-fee="unknown"]') }).first();
    await expect(unknown.locator('[data-application-fee]')).toHaveText(english ? "Not stated" : "未说明");
    await expect(unknown.locator('[data-free-application-badge]')).toHaveCount(0);
  }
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
    await expect(cards.getByText(english ? /^(?:Collected|Source checked):/u : /^(?:采集于|来源核实于):/u)).toHaveCount(0);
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

test("catalog uses responsive masonry columns with content-sized cards and fixed gaps in both languages", async ({ page }) => {
  for (const prefix of ["", "/en"]) {
    await page.goto(`${prefix}/opportunities`);
    const cards = page.locator("main article");
    await expect(cards.first()).toBeVisible();
    for (const [width, columns] of [[320, 2], [384, 2], [899, 2], [900, 3], [1159, 3], [1160, 4], [1280, 4]]) {
      await page.setViewportSize({ width, height: 844 });
      await expect.poll(() => cards.first().evaluate((card) => {
        const grid = card.parentElement!;
        const rects = Array.from(grid.children, (child) => child.getBoundingClientRect());
        const byColumn = new Map<number, DOMRect[]>();
        for (const rect of rects) {
          const key = Math.round(rect.x);
          byColumn.set(key, [...(byColumn.get(key) ?? []), rect]);
        }
        const gap = Number.parseFloat(getComputedStyle(grid).getPropertyValue("--catalog-row-gap"));
        return {
          columns: byColumn.size,
          overflow: document.documentElement.scrollWidth > innerWidth,
          variableHeight: new Set(rects.map((rect) => Math.round(rect.height))).size > 1,
          fixedGaps: [...byColumn.values()].every((column) => column.sort((a, b) => a.y - b.y)
            .every((rect, index) => index === 0 || Math.abs(rect.top - column[index - 1].bottom - gap) < 1)),
          allItemsFit: rects.every((rect) => rect.bottom <= grid.getBoundingClientRect().bottom + 1),
        };
      })).toEqual({ columns, overflow: false, variableHeight: true, fixedGaps: true, allItemsFit: true });
      if (width < 640) {
        await expect(cards.first().locator('a[target="_blank"]')).toBeHidden();
        await expect(cards.first().locator('span[title]').first()).toBeVisible();
        await expect(cards.first().locator('span[title]').first().locator('..').locator('span').first()).toBeHidden();
      } else {
        await expect(cards.first().locator('a[target="_blank"]')).toBeVisible();
      }
    }
  }
});

test("expired historical details cannot offer an application action", async ({ page }) => {
  await page.goto("/en/opportunities/atelier-josepha-artist-residency-2027");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("link", { name: /Open official application|View call and application/u })).toHaveCount(0);
  await expect(page.getByText("Closed", { exact: true }).first()).toBeVisible();
});

test("source detail fields reach both language routes", async ({ page }) => {
  for (const prefix of ["", "/en"]) {
    await page.goto(`${prefix}/opportunities/resartis-zk-u-berlin-residency-open-call-deadline-dec-18-2026`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByText(/Duration of residency:/u)).toBeVisible();
    await expect(page.getByText(/Fees and support:/u)).toBeVisible();
  }
});

test("long source contact addresses wrap within mobile detail facts", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const prefix of ["", "/en"]) {
    await page.goto(`${prefix}/opportunities/resartis-nature-art-residency-thassos-island-greece-4`);
    await expect(page.getByText(/Duration of residency:.*art@waterandrocknature\.org/u)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

test("source detail text expands without truncation in both languages", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const prefix of ["", "/en"]) {
    await page.goto(`${prefix}/opportunities/aca-expanded-photography-research-residency-japan-2027-2028`);
    const english = prefix === "/en";
    const section = page.getByRole("heading", { name: english ? "Cost details" : "费用说明", exact: true }).locator("..");
    const paragraph = section.locator("p");
    const initial = await paragraph.textContent();
    const toggle = section.getByRole("button");
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(paragraph).toContainText("Airfare");
    expect((await paragraph.textContent())!.length).toBeGreaterThan(initial!.length);
    await toggle.click();
    await expect(paragraph).toHaveText(initial!);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

test("verification and deadline notes disclose on demand in both languages", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const prefix of ["", "/en"]) {
    const english = prefix === "/en";
    await page.goto(`${prefix}/opportunities/aca-expanded-photography-research-residency-japan-2027-2028`);
    for (const label of english ? ["About source listings", "About the deadline"] : ["来源收录说明", "截止日期说明"]) {
      const button = page.getByRole("button", { name: label, exact: true });
      await expect(button).toHaveAttribute("aria-expanded", "false");
      const id = await button.getAttribute("aria-controls");
      const note = page.locator(`[id="${id}"]`);
      await expect(note).toBeHidden();
      await button.click();
      await expect(button).toHaveAttribute("aria-expanded", "true");
      await expect(note).toBeVisible();
      await button.focus();
      await page.keyboard.press("Enter");
      await expect(note).toBeHidden();
    }
    await expect(page.getByText("December 30, 2026", { exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});
