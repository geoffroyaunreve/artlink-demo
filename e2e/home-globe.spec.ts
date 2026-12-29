import { expect, test, type Page } from "@playwright/test";

test.use({ deviceScaleFactor: 2 });

// Overlap is intentional; exercise a label a pointer can actually reach.
async function frontGlobeTag(page: Page, full = false) {
  await page.locator(".home-globe-experience").scrollIntoViewIfNeeded();
  await expect(page.locator(".home-globe-experience")).toHaveAttribute("data-globe-reveal-complete", "true");
  await expect(page.locator('[data-globe-intro="complete"]')).toBeVisible();
  await page.mouse.move(5, 5);
  const attribute = full ? "data-globe-label" : "data-globe-tag";
  const slug = await page.locator(`[${attribute}]`).evaluateAll((labels, attribute) => {
    const headerBottom = document.querySelector("header")!.getBoundingClientRect().bottom;
    const label = labels.find((element) => {
      const box = element.getBoundingClientRect();
      const x = box.x + box.width / 2;
      const y = box.y + box.height / 2;
      return x > 0 && x < innerWidth && y > headerBottom + 8 && y < innerHeight
        && Number(getComputedStyle(element.closest(".home-globe-marker")!).opacity) > 0.3
        && element.contains(document.elementFromPoint(x, y));
    });
    return label?.getAttribute(attribute);
  }, attribute);
  expect(slug).toBeTruthy();
  return page.locator(`[${attribute}="${slug}"]`);
}

test("the centered arrow scrolls to the next section and then disappears", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/en");
  const cue = page.locator(".home-scroll-cue");
  await expect(cue).toBeVisible();
  await expect(cue).toHaveAttribute("data-cue-revealed", "true");
  await expect(cue).toHaveCSS("opacity", "1");
  await page.evaluate(() => {
    const hero = document.querySelector<HTMLElement>(".home-globe-hero")!;
    window.scrollTo(0, hero.offsetTop - window.innerHeight / 2);
  });
  await expect(page.locator(".home-globe-experience")).toHaveAttribute("data-globe-reveal-complete", "true", { timeout: 10000 });
  await expect(cue).toHaveAttribute("data-cue-revealed", "true");
  await expect(cue).toHaveCSS("opacity", "1");
  const first = await cue.boundingBox();
  expect(first).toBeTruthy();
  expect(first!.x + first!.width / 2).toBeCloseTo(720, 0);
  expect(900 - first!.y - first!.height).toBeCloseTo(12, 0);
  await expect(cue).toHaveAttribute("aria-label", "Scroll to curated residencies");
  await expect(cue).toHaveText("");
  await expect(cue.locator("svg")).toHaveCount(1);
  await expect(cue.locator("path")).toHaveAttribute("d", "M32 32v33M9 42l23 23 23-23");
  await expect(cue.locator("path")).toHaveAttribute("stroke-width", "3.5");
  await expect(cue.locator("path")).toHaveAttribute("stroke-linecap", "square");
  await expect(cue.locator("path")).toHaveAttribute("stroke-linejoin", "miter");
  await expect(cue).toHaveAttribute("data-intro-complete", "true");

  await page.evaluate(() => {
    const nextSection = document.getElementById("home-next-section")!;
    window.scrollTo(0, nextSection.offsetTop - window.innerHeight - 40);
  });
  await expect(cue).toHaveCSS("opacity", "1");
  const contentBeforeClick = await page.locator("#home-next-section").evaluate((element) =>
    element.getBoundingClientRect().top + parseFloat(getComputedStyle(element).paddingTop),
  );
  expect(contentBeforeClick).toBeGreaterThan(900);

  await page.evaluate(() => window.scrollBy(0, -40));
  await expect(cue).toBeVisible();
  const scrolled = await cue.boundingBox();
  expect(scrolled!.y).toBeCloseTo(first!.y, 0);

  const targetTop = await page.locator("header").evaluate((element) => element.getBoundingClientRect().height + 24);
  await cue.click();
  await expect.poll(() => page.locator("#home-next-section").evaluate((element) =>
    element.getBoundingClientRect().top + parseFloat(getComputedStyle(element).paddingTop),
  )).toBeCloseTo(targetTop, 0);
  const headingBox = await page.locator("#home-next-section h2").first().boundingBox();
  expect(headingBox!.y).toBeGreaterThan(80);
  await expect(cue).toHaveCount(0);
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(cue).toBeVisible();
  await expect(cue).toHaveAttribute("data-intro-complete", "true");
  expect(await cue.locator("svg").evaluate((element) => getComputedStyle(element).animationName)).toBe("none");
});

test("the stats overlap the globe fade without covering globe interactions", async ({ page }) => {
  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    await page.goto("/en");
    const hero = page.locator(".home-globe-hero");
    const stats = page.locator(".home-globe-stats");
    const controls = hero.locator(".home-globe-controls");
    await expect(stats.locator(".home-globe-stats-item").nth(3)).toContainText("New opportunities this month");
    await expect(controls).toBeVisible();
    const heroBox = await hero.boundingBox();
    const gridBox = await stats.locator(".home-globe-stats-grid").boundingBox();
    const controlsBox = await controls.boundingBox();
    expect(heroBox && gridBox && controlsBox).toBeTruthy();
    expect(gridBox!.y - controlsBox!.y - controlsBox!.height).toBeCloseTo(4, 0);
    expect((heroBox!.y + heroBox!.height - gridBox!.y) / gridBox!.height).toBeGreaterThan(0.65);
    await expect(stats).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await expect(stats).toHaveCSS("pointer-events", "none");
  }
});

test("desktop home places four live catalog stats below the globe", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/en");
  const intro = page.locator("#home-intro");
  const hero = page.locator(".home-globe-hero");
  const heading = intro.getByRole("heading", { level: 1 });
  const prepare = intro.getByRole("link", { name: "Prepare materials" });
  await expect(prepare).toBeVisible();
  const heroBox = await hero.boundingBox();
  const prepareBox = await prepare.boundingBox();

  expect(heroBox && prepareBox).toBeTruthy();
  expect(heroBox!.y).toBeGreaterThanOrEqual(prepareBox!.y + prepareBox!.height);
  const controlsBox = await hero.locator(".home-globe-controls").boundingBox();
  const overlap = await hero.evaluate((element) => -parseFloat(getComputedStyle(element).marginBottom));
  expect(controlsBox).toBeTruthy();
  expect(heroBox!.y + heroBox!.height - controlsBox!.y - controlsBox!.height).toBeCloseTo(overlap - 56, 0);
  expect(heroBox!.height).toBeCloseTo((585 + 120) * 0.9, 0);
  const statsBox = await intro.locator(".home-globe-stats").boundingBox();
  const statsGridBox = await intro.locator(".home-globe-stats-grid").boundingBox();
  expect(statsBox).toBeTruthy();
  expect(statsGridBox).toBeTruthy();
  expect(statsBox!.y).toBeCloseTo(heroBox!.y + heroBox!.height - overlap, 0);
  expect(statsGridBox!.y).toBeCloseTo(heroBox!.y + heroBox!.height - overlap + 60, 0);
  expect(await intro.locator(".home-globe-stats").evaluate((element) => parseFloat(getComputedStyle(element).paddingTop))).toBeCloseTo(60, 0);
  await expect(intro.locator(".home-globe-stats")).toHaveCSS("pointer-events", "none");
  const nextTop = await page.locator("#home-next-section").evaluate((element) => (element as HTMLElement).offsetTop);
  expect(nextTop).toBeCloseTo(statsBox!.y + statsBox!.height, 0);
  expect(overlap).toBeGreaterThanOrEqual(220);
  const nextPadding = await page.locator("#home-next-section").evaluate((element) => parseFloat(getComputedStyle(element).paddingTop));
  expect(nextPadding).toBe(0);
  expect(await page.locator("#home-next-section > .editorial-band-inner").evaluate((element) => parseFloat(getComputedStyle(element).paddingTop))).toBe(32);
  const nextHeadingBox = await page.locator("#home-next-section h2").first().boundingBox();
  expect(nextHeadingBox!.y).toBeGreaterThan(statsGridBox!.y + statsGridBox!.height);
  expect(await hero.locator(".home-globe-visual").evaluate((element) => getComputedStyle(element).maskImage)).not.toBe("none");
  await expect(hero.locator(".home-globe-visual canvas")).toHaveCount(1);
  await expect(hero.locator(".home-globe-experience > .home-globe-scene .home-globe-markers")).toHaveCount(1);
  await expect(heading).toHaveText("Find artist residencies that genuinely fit.");
  await expect(intro.getByRole("link", { name: "Browse all opportunities" })).toHaveAttribute("href", "/en/opportunities");
  await expect(prepare).toHaveAttribute("href", "/en/applications");
  await expect(page.locator("#community")).toHaveCount(0);
  const stats = intro.locator(".home-globe-stats-item");
  await expect(stats).toHaveCount(4);
  await expect(stats.nth(0)).toContainText("Open opportunities");
  await expect(stats.nth(1)).toContainText("Organizations with open opportunities");
  await expect(stats.nth(2)).toContainText("Countries and regions covered");
  await expect(stats.nth(3)).toContainText("New opportunities this month");
  for (const stat of await stats.all()) await expect(stat.locator("strong")).toHaveText(/^\d+$/u);
  expect(await intro.locator(".home-intro-copy").evaluate((element) => getComputedStyle(element).backgroundColor)).toBe("rgb(2, 6, 13)");

  await hero.scrollIntoViewIfNeeded();
  await expect(page.locator('[data-globe-ready="true"]')).toBeVisible();
  await expect(page.locator('[data-globe-intro="complete"]')).toBeVisible();
  const canvas = page.locator(".home-globe-interaction canvas");
  const layout = await page.locator(".home-globe-experience").evaluate((element) => {
    const stage = element.getBoundingClientRect();
    const canvas = element.querySelector("canvas")!.getBoundingClientRect();
    const globe = element.querySelector(".home-globe-fallback")!.getBoundingClientRect();
    return { stage, canvas, globe };
  });
  expect(layout.canvas.width).toBeCloseTo(layout.stage.width, 0);
  expect(Math.abs(layout.canvas.height - layout.stage.height)).toBeLessThanOrEqual(1);
  expect(layout.globe.left + layout.globe.width / 2).toBeCloseTo(layout.stage.left + layout.stage.width / 2, 0);
  const labelSize = await page.locator(".home-globe-label").first().evaluate((element) => ({
    width: parseFloat(getComputedStyle(element).width),
    titleFont: parseFloat(getComputedStyle(element.querySelector(".home-globe-title")!).fontSize),
  }));
  expect(labelSize.width).toBe(280);
  expect(labelSize.titleFont).toBeGreaterThanOrEqual(16);
  const beforeImage = await canvas.screenshot();
  const beforeBox = await canvas.boundingBox();
  expect(beforeBox).toBeTruthy();
  await page.mouse.move(beforeBox!.x + beforeBox!.width * 0.8, beforeBox!.y + beforeBox!.height * 0.5);
  await page.mouse.down();
  await page.mouse.move(beforeBox!.x + beforeBox!.width * 0.6, beforeBox!.y + beforeBox!.height * 0.45, { steps: 6 });
  await page.mouse.up();
  const afterBox = await canvas.boundingBox();
  const afterImage = await canvas.screenshot();
  expect(afterBox?.x).toBe(beforeBox?.x);
  expect(afterBox?.width).toBe(beforeBox?.width);
  expect(afterBox?.height).toBe(beforeBox?.height);
  expect(Math.abs((afterBox?.y ?? 0) - (beforeBox?.y ?? 0))).toBeLessThanOrEqual(2);
  expect(afterImage.equals(beforeImage)).toBe(false);
});

test("the globe rises and makes one short turn on its first reveal", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 600 });
  await page.goto("/en");
  const experience = page.locator(".home-globe-experience");
  const globeMap = experience.locator(".home-globe-map");
  const cue = page.locator(".home-scroll-cue");
  await expect(experience).toHaveAttribute("data-globe-entered", "false");
  await expect(cue).toHaveAttribute("data-cue-revealed", "true");
  await expect(cue).toHaveCSS("opacity", "1");
  await expect(globeMap).toHaveCSS("opacity", "0");

  await page.locator(".home-globe-hero").scrollIntoViewIfNeeded();
  await expect(experience).toHaveAttribute("data-globe-entered", "true");
  await expect(experience).toHaveAttribute("data-globe-reveal-complete", "true", { timeout: 10000 });
  await expect(cue).toHaveAttribute("data-cue-revealed", "true");
  await expect(cue).toHaveCSS("opacity", "1");
  await expect(page.locator('[data-globe-intro="complete"]')).toBeVisible();
  await expect(globeMap).toHaveCSS("transform", "matrix(1, 0, 0, 1, 0, 0)");
  await expect(globeMap).toHaveCSS("opacity", "1");

  await page.evaluate(() => window.scrollTo(0, 0));
  await page.locator(".home-globe-hero").scrollIntoViewIfNeeded();
  await expect(experience).toHaveAttribute("data-globe-entered", "true");
  await expect(page.locator('[data-globe-intro="complete"]')).toBeVisible();
});

test("the wordless drag hint appears after the globe settles, then plays only once", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/en");
  const experience = page.locator(".home-globe-experience");
  const hint = page.locator(".home-globe-drag-hint");
  await expect(hint).toHaveCount(0);
  await page.locator(".home-globe-hero").scrollIntoViewIfNeeded();
  await expect(experience).toHaveAttribute("data-globe-reveal-complete", "true", { timeout: 10000 });
  await expect(page.locator('[data-globe-intro="complete"]')).toBeVisible();
  await expect(hint).toBeVisible();
  await expect(hint).toHaveAttribute("aria-hidden", "true");
  await expect(hint).toHaveText("");
  await expect(hint).toHaveCSS("pointer-events", "none");
  await expect(hint.locator(".home-globe-drag-hint-arc")).toHaveAttribute("d", "M18 58 Q92 -2 166 58");
  const handStyle = await hint.locator(".home-globe-drag-hint-hand").evaluate((element) => ({
    background: getComputedStyle(element).backgroundColor,
    border: getComputedStyle(element).borderTopWidth,
  }));
  expect(handStyle).toEqual({ background: "rgba(0, 0, 0, 0)", border: "0px" });
  await expect(hint).toHaveCount(0, { timeout: 6000 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.locator(".home-globe-hero").scrollIntoViewIfNeeded();
  await expect(hint).toHaveCount(0);
});

test("reduced motion shows the globe without an entrance animation", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1440, height: 600 });
  await page.goto("/en");
  const experience = page.locator(".home-globe-experience");
  await expect(page.locator(".home-scroll-cue")).toHaveAttribute("data-cue-revealed", "true");
  expect(await page.locator(".home-scroll-cue svg").evaluate((element) => getComputedStyle(element).animationName)).toBe("none");
  const globeMap = experience.locator(".home-globe-map");
  await expect(globeMap).toHaveCSS("opacity", "1");
  await expect(globeMap).toHaveCSS("transform", "none");
  await experience.scrollIntoViewIfNeeded();
  await expect(page.locator('[data-globe-intro="complete"]')).toBeVisible();
});

test("wide views show full labels by default and resize to compact labels", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/en");
  const scene = page.locator(".home-globe-scene");
  await expect(scene).toHaveAttribute("data-label-mode", "full");
  await expect(page.locator(".home-globe-tag")).toHaveCount(0);
  await expect(page.locator(".home-globe-label:visible").first()).toBeVisible();
  expect(await page.locator(".home-globe-label:visible").count()).toBeGreaterThan(1);
  await page.setViewportSize({ width: 1100, height: 900 });
  await expect(scene).toHaveAttribute("data-label-mode", "compact");
  await expect(page.locator(".home-globe-tag:visible").first()).toBeVisible();
  await expect(page.locator(".home-globe-label:visible")).toHaveCount(0);
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(scene).toHaveAttribute("data-label-mode", "full");
  const label = await frontGlobeTag(page, true);
  await expect(label).toBeVisible();
  await expect(label.locator("small")).toContainText(" · ");
  await expect(label).not.toContainText("View opportunity");
  await expect(label.locator(".home-globe-card")).toHaveCSS("min-height", "72px");
  await expect(label.locator(".home-globe-category-dot")).toHaveAttribute("title", /.+/);
  const href = await label.getAttribute("href");
  expect(href).toMatch(/^\/en\/opportunities\/[a-z0-9-]+$/u);
  await label.click();
  await expect(page).toHaveURL(new RegExp(`${href}$`, "u"));
});

test("a source-listed opportunity with a reviewed city is rendered on the globe", async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 900 });
  await page.goto("/en/opportunities");
  await page.getByText("More filters", { exact: true }).click();
  await page.getByLabel("Verification", { exact: true }).selectOption("source_listed");
  const sourceSlugs = await page.locator("main article a.font-semibold").evaluateAll((links) =>
    links.map((link) => link.getAttribute("href")!.split("/").at(-1)));

  await page.goto("/en");
  await page.locator(".home-globe-experience").scrollIntoViewIfNeeded();
  await expect(page.locator('[data-globe-intro="complete"]')).toBeVisible();
  const slug = await page.locator("[data-globe-tag]").evaluateAll((tags, candidates) =>
    tags.find((tag) => candidates.includes(tag.getAttribute("data-globe-tag") ?? undefined)
      && Number(getComputedStyle(tag.closest(".home-globe-marker")!).opacity) > 0.3)?.getAttribute("data-globe-tag"), sourceSlugs);
  expect(slug).toBeTruthy();
  const label = page.locator(`[data-globe-label="${slug}"]`);
  await expect(label).toBeAttached();
  await expect(label.locator("small")).toHaveText(/\S.+ · .+\S/u);
  const href = await label.getAttribute("href");
  await page.keyboard.press("Tab");
  await page.locator(`[data-globe-tag="${slug}"]`).focus();
  await expect(label).toBeVisible();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(new RegExp(`${href}$`, "u"));
  await expect(page.getByText("Source listed", { exact: true })).toBeVisible();
});

test("compact labels have larger category dots and expand without moving their surface points", async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 900 });
  await page.goto("/en");
  await expect(page.locator(".home-globe-tag").first()).toBeVisible();
  const layout = await page.locator(".home-globe-experience").evaluate((element) => {
    const anchors = [...element.querySelectorAll(".home-globe-anchor")];
    const cards = [...element.querySelectorAll(".home-globe-label")];
    return {
      anchorCount: anchors.length,
      cardCount: cards.length,
      fixedPlacement: cards.every((card) => {
        const style = getComputedStyle(card);
        const cardStyle = getComputedStyle(card.querySelector(".home-globe-card")!);
        const pointer = getComputedStyle(card.querySelector(".home-globe-card")!, "::after");
        const scale = Number(style.getPropertyValue("--marker-scale"));
        return style.left === "0px" && Math.abs(parseFloat(style.bottom) - 34 * scale) < 0.1
          && cardStyle.borderTopWidth === "0px" && cardStyle.borderTopLeftRadius === "0px"
          && pointer.backgroundColor === cardStyle.backgroundColor
          && pointer.left === "0px" && pointer.width === "34px" && pointer.height === "28px"
          && pointer.clipPath === "polygon(0px 0px, 100% 0px, 0px 100%)";
      }),
    };
  });
  expect(layout.anchorCount).toBeGreaterThan(0);
  expect(layout.cardCount).toBe(layout.anchorCount);
  expect(layout.fixedPlacement).toBe(true);
  const cards = await page.locator(".home-globe-card").evaluateAll((elements) => elements.map((card) => ({
    card: getComputedStyle(card).backgroundColor,
    pointer: getComputedStyle(card, "::after").backgroundColor,
    dot: getComputedStyle(card.querySelector(".home-globe-category-dot")!).backgroundColor,
  })));
  expect(cards.every(({ card, pointer }) => card === "rgb(244, 240, 231)" && pointer === card)).toBe(true);
  expect(new Set(cards.map(({ dot }) => dot)).size).toBeGreaterThan(1);
  await expect(page.locator(".home-globe-connector")).toHaveCount(0);

  const tag = await frontGlobeTag(page);
  await expect(tag).toHaveCSS("height", "31px");
  await expect(tag.locator(".home-globe-category-dot")).toHaveCSS("width", "18px");
  await expect(tag.locator(".home-globe-category-dot")).toHaveCSS("height", "18px");
  const slug = await tag.getAttribute("data-globe-tag");
  const label = page.locator(`[data-globe-label="${slug}"]`);
  const marker = tag.locator("xpath=ancestor::div[@class='home-globe-marker']");
  await expect(label).toBeHidden();
  const positions = () => marker.evaluate((element) => {
    const anchor = element.querySelector(".home-globe-anchor")!.getBoundingClientRect();
    const globe = element.closest(".home-globe-scene")!.getBoundingClientRect();
    return { anchorX: anchor.x - globe.x, anchorY: anchor.y - globe.y };
  });
  const before = await positions();
  await tag.hover();
  await expect(label).toBeVisible();
  await expect(page.locator(".home-globe-label:visible")).toHaveCount(1);
  const after = await positions();
  expect(after.anchorX).toBeCloseTo(before.anchorX, 0);
  expect(after.anchorY).toBeCloseTo(before.anchorY, 0);
  await page.keyboard.press("Escape");
  await expect(label).toBeHidden();
  await page.mouse.move(5, 5);
  await tag.hover();
  await expect(label).toBeVisible();
});

test("the catalog entry stays usable without WebGL or the duplicate list button", async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type, ...args) {
      if (type === "webgl" || type === "webgl2" || type === "experimental-webgl") return null;
      return original.call(this, type, ...args);
    } as typeof HTMLCanvasElement.prototype.getContext;
  });
  await page.goto("/");
  await expect(page.locator('[data-webgl="unsupported"]')).toBeVisible();
  await expect(page.locator(".home-globe-fallback")).toBeVisible();
  await expect(page.locator(".home-globe-list")).toHaveCount(0);
  await expect(page.locator(".home-globe-drag-hint")).toHaveCount(0);
  await expect(page.locator(".home-globe-hint")).toBeHidden();
  await page.getByLabel("地图说明与来源", { exact: true }).click();
  await expect(page.locator(".home-globe-hint")).toBeVisible();
  await expect(page.locator(".home-globe-hint")).toHaveText("标记代表城市位置，并非场地精确地址");
  await expect(page.locator(".home-globe-credit")).toHaveText("Earth image: NASA · GeoNames (CC BY 4.0)");
  await expect(page.getByRole("link", { name: "浏览驻留机会" })).toHaveCount(0);
  await page.locator("#home-next-section").getByRole("link", { name: "查看更多" }).click();
  await expect(page).toHaveURL(/\/opportunities$/u);
});

test.describe("mobile home", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test("a tap previews an opportunity without navigating, and the full card opens its detail", async ({ page }) => {
    await page.goto("/");
    const tag = await frontGlobeTag(page);
    const slug = await tag.getAttribute("data-globe-tag");
    const href = await page.locator(`[data-globe-label="${slug}"]`).getAttribute("href");
    await expect(tag).toHaveCSS("height", "31px");
    await expect(tag.locator(".home-globe-category-dot")).toHaveCSS("width", "18px");
    await tag.tap();
    await expect(page).toHaveURL(/\/$/u);
    const card = page.locator(".home-globe-selection");
    await expect(card).toBeVisible();
    await expect(card.locator("small")).toContainText(" · ");
    const bounds = await card.boundingBox();
    expect(bounds!.x).toBeGreaterThanOrEqual(16);
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(390 - 16);
    expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(844 - 16);
    await card.getByRole("button", { name: "收起预览" }).tap();
    await expect(card).toHaveCount(0);
    await tag.tap();
    await card.getByRole("link").tap();
    await expect(page).toHaveURL(new RegExp(`${href}$`, "u"));
  });

  test("the original intro remains above the globe and normal page scrolling remains possible", async ({ page }) => {
    await page.goto("/");
    const intro = page.locator("#home-intro");
    const cue = page.locator(".home-scroll-cue");
    await expect(cue).toBeVisible();
    const cueBox = await cue.boundingBox();
    expect(cueBox!.x + cueBox!.width / 2).toBeCloseTo(195, 0);
    expect(844 - cueBox!.y - cueBox!.height).toBeCloseTo(12, 0);
    const mobileHero = page.locator(".home-globe-hero");
    const mobileHeroBox = await mobileHero.boundingBox();
    const controlsBox = await mobileHero.locator(".home-globe-controls").boundingBox();
    const overlap = await mobileHero.evaluate((element) => -parseFloat(getComputedStyle(element).marginBottom));
    expect(mobileHeroBox && controlsBox).toBeTruthy();
    expect(mobileHeroBox!.y + mobileHeroBox!.height - controlsBox!.y - controlsBox!.height).toBeCloseTo(overlap - 56, 0);
    await expect(intro.locator(".home-globe-stats-item")).toHaveCount(4);
    expect(await intro.locator(".home-globe-stats-grid").evaluate((element) => getComputedStyle(element).gridTemplateColumns.split(" ").length)).toBe(2);
    expect(await page.locator("#home-next-section > .editorial-band-inner").evaluate((element) => parseFloat(getComputedStyle(element).paddingTop))).toBe(16);
    const nextHeadingBox = await page.locator("#home-next-section h2").first().boundingBox();
    expect(nextHeadingBox!.y).toBeGreaterThan(mobileHeroBox!.y + mobileHeroBox!.height);
    await expect(intro.getByRole("heading", { level: 1 })).toHaveText("为青年艺术家匹配可信驻留机会。");
    const browse = intro.getByRole("link", { name: "浏览全部项目" });
    const prepare = intro.getByRole("link", { name: "准备申请材料" });
    await expect(browse).toHaveAttribute("href", "/opportunities");
    await expect(prepare).toHaveAttribute("href", "/applications");
    const browseBox = (await browse.boundingBox())!;
    const prepareBox = (await prepare.boundingBox())!;
    expect(prepareBox.x).toBeCloseTo(browseBox.x, 0);
    expect(prepareBox.y).toBeGreaterThan(browseBox.y);
    await expect(page.locator(".home-globe-tag").first()).toBeVisible();
    const mobileLabelSize = await page.locator(".home-globe-label").first().evaluate((element) => ({
      width: parseFloat(getComputedStyle(element).width),
      titleFont: parseFloat(getComputedStyle(element.querySelector(".home-globe-title")!).fontSize),
    }));
    expect(mobileLabelSize.width).toBe(220);
    expect(mobileLabelSize.titleFont).toBeGreaterThanOrEqual(15);

    const touch = await page.context().newCDPSession(page);
    const canvas = page.locator(".home-globe-interaction canvas");
    await expect(canvas).toBeVisible();
    const centers = await page.locator(".home-globe-experience").evaluate((element) => {
      const stage = element.getBoundingClientRect();
      const globe = element.querySelector(".home-globe-fallback")!.getBoundingClientRect();
      const canvas = element.querySelector("canvas")!.getBoundingClientRect();
      return {
        stageCenter: stage.left + stage.width / 2,
        globeCenter: globe.left + globe.width / 2,
        stageWidth: stage.width,
        canvasWidth: canvas.width,
      };
    });
    expect(centers.globeCenter).toBeCloseTo(centers.stageCenter, 0);
    expect(centers.canvasWidth).toBeCloseTo(centers.stageWidth, 0);
    await canvas.scrollIntoViewIfNeeded();
    await expect(page.locator('[data-globe-intro="complete"]')).toBeVisible();
    const beforeDrag = await canvas.screenshot();
    const scrollBeforeDrag = await page.evaluate(() => window.scrollY);
    await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 85, y: 600, id: 0 }] });
    await touch.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 260, y: 600, id: 0 }] });
    await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    expect((await canvas.screenshot()).equals(beforeDrag)).toBe(false);
    expect(Math.abs((await page.evaluate(() => window.scrollY)) - scrollBeforeDrag)).toBeLessThanOrEqual(2);

    const beforeVerticalDrag = await canvas.screenshot();
    await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 205, y: 650, id: 0 }] });
    await touch.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 205, y: 450, id: 0 }] });
    await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    expect((await canvas.screenshot()).equals(beforeVerticalDrag)).toBe(false);
    expect(Math.abs((await page.evaluate(() => window.scrollY)) - scrollBeforeDrag)).toBeLessThanOrEqual(2);

    await page.evaluate(() => window.scrollTo(0, 0));
    await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 205, y: 335, id: 0 }] });
    await touch.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 205, y: 160, id: 0 }] });
    await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
    await page.locator("#home-next-section").scrollIntoViewIfNeeded();
    await expect(cue).toHaveCount(0);
  });
});
