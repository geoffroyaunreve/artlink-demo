import { expect, test } from "@playwright/test";

test.use({ deviceScaleFactor: 2 });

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
    const heroBox = await hero.boundingBox();
    const gridBox = await stats.locator(".home-globe-stats-grid").boundingBox();
    const controlsBox = await hero.locator(".home-globe-controls").boundingBox();
    expect(heroBox && gridBox && controlsBox).toBeTruthy();
    expect(gridBox!.y - controlsBox!.y - controlsBox!.height).toBeCloseTo(32, 0);
    expect((heroBox!.y + heroBox!.height - gridBox!.y) / gridBox!.height).toBeGreaterThan(0.65);
    await expect(stats.locator(".home-globe-stats-item").nth(3)).toContainText("New opportunities this month");
    await expect(stats).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await expect(stats).toHaveCSS("pointer-events", "none");
  }
});

test("desktop home places four live catalog stats below the globe", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/en");
  const intro = page.locator("#home-intro");
  const hero = page.locator(".home-globe-hero");
  const heroBox = await hero.boundingBox();
  const actions = intro.locator(".text-arrow-action");
  const lastActionBox = await actions.last().boundingBox();

  expect(heroBox && lastActionBox).toBeTruthy();
  expect(heroBox!.y).toBeGreaterThanOrEqual(lastActionBox!.y + lastActionBox!.height);
  const controlsBox = await hero.locator(".home-globe-controls").boundingBox();
  const overlap = await hero.evaluate((element) => -parseFloat(getComputedStyle(element).marginBottom));
  expect(controlsBox).toBeTruthy();
  expect(heroBox!.y + heroBox!.height - controlsBox!.y - controlsBox!.height).toBeCloseTo(overlap - 28, 0);
  expect(heroBox!.height).toBeCloseTo(585 + 120, 0);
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
  await expect(intro.getByRole("heading", { level: 1 })).toHaveText("Find artist residencies that genuinely fit.");
  await expect(actions).toHaveCount(2);
  await expect(actions.nth(0)).toHaveText("Start matching");
  await expect(actions.nth(1)).toHaveText("Prepare materials");
  await expect(page.locator("#community")).toHaveCount(0);
  const stats = intro.locator(".home-globe-stats-item");
  await expect(stats).toHaveCount(4);
  await expect(stats.nth(0)).toContainText("Verified open opportunities");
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
  expect(layout.canvas.height).toBeCloseTo(layout.stage.height, 0);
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
  const cue = page.locator(".home-scroll-cue");
  await expect(experience).toHaveAttribute("data-globe-entered", "false");
  await expect(cue).toHaveAttribute("data-cue-revealed", "true");
  await expect(cue).toHaveCSS("opacity", "1");
  expect(await experience.evaluate((element) => getComputedStyle(element).opacity)).toBe("0");

  await page.locator(".home-globe-hero").scrollIntoViewIfNeeded();
  await expect(experience).toHaveAttribute("data-globe-entered", "true");
  await expect(experience).toHaveAttribute("data-globe-reveal-complete", "true", { timeout: 10000 });
  await expect(cue).toHaveAttribute("data-cue-revealed", "true");
  await expect(cue).toHaveCSS("opacity", "1");
  await expect(page.locator('[data-globe-intro="complete"]')).toBeVisible();
  await expect.poll(() => experience.evaluate((element) => getComputedStyle(element).transform)).toBe("matrix(1, 0, 0, 1, 0, 0)");
  expect(await experience.evaluate((element) => getComputedStyle(element).opacity)).toBe("1");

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
  expect(await experience.evaluate((element) => getComputedStyle(element).opacity)).toBe("1");
  expect(await experience.evaluate((element) => getComputedStyle(element).transform)).toBe("none");
  await experience.scrollIntoViewIfNeeded();
  await expect(page.locator('[data-globe-intro="complete"]')).toBeVisible();
});

test("a real globe label opens its language-matched opportunity detail", async ({ page }) => {
  await page.goto("/en");
  const label = page.locator(".home-globe-label").first();
  await expect(label).toBeVisible();
  await expect(label.locator("small")).toContainText(" · ");
  await expect(label.locator(".home-globe-category-dot")).toHaveAttribute("title", /.+/);
  const href = await label.getAttribute("href");
  expect(href).toMatch(/^\/en\/opportunities\/[a-z0-9-]+$/u);
  await label.click();
  await expect(page).toHaveURL(new RegExp(`${href}$`, "u"));
});

test("labels stay attached to their surface points while only the card lifts on hover", async ({ page }) => {
  await page.goto("/en");
  await expect(page.locator(".home-globe-label").first()).toBeVisible();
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
        return style.left === "0px" && style.bottom === "34px"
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

  const marker = page.locator(".home-globe-marker").first();
  const label = marker.locator(".home-globe-label");
  await page.locator(".home-globe-hero").scrollIntoViewIfNeeded();
  await expect(page.locator(".home-globe-experience")).toHaveAttribute("data-globe-reveal-complete", "true");
  await expect(page.locator('[data-globe-intro="complete"]')).toBeVisible();
  await label.scrollIntoViewIfNeeded();
  const positions = () => marker.evaluate((element) => {
    const card = element.querySelector(".home-globe-card")!.getBoundingClientRect();
    const anchor = element.querySelector(".home-globe-anchor")!.getBoundingClientRect();
    return { lift: card.top - anchor.top, anchorX: anchor.x, anchorY: anchor.y + window.scrollY };
  });
  const before = await positions();
  await label.hover();
  await expect.poll(async () => (await positions()).lift).toBeLessThan(before.lift - 5);
  const after = await positions();
  expect(after.anchorX).toBeCloseTo(before.anchorX, 0);
  expect(after.anchorY).toBeCloseTo(before.anchorY, 0);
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
  await expect(page.locator(".home-globe-hint")).toHaveText("标记代表城市位置，并非场地精确地址");
  await expect(page.locator(".home-globe-credit")).toHaveText("Earth image: NASA");
  await expect(page.getByRole("link", { name: "浏览驻留机会" })).toHaveCount(0);
  await page.locator("#home-next-section").getByRole("link", { name: "查看更多" }).click();
  await expect(page).toHaveURL(/\/opportunities$/u);
});

test.describe("mobile home", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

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
    expect(mobileHeroBox!.y + mobileHeroBox!.height - controlsBox!.y - controlsBox!.height).toBeCloseTo(overlap - 28, 0);
    await expect(intro.locator(".home-globe-stats-item")).toHaveCount(4);
    expect(await intro.locator(".home-globe-stats-grid").evaluate((element) => getComputedStyle(element).gridTemplateColumns.split(" ").length)).toBe(2);
    expect(await page.locator("#home-next-section > .editorial-band-inner").evaluate((element) => parseFloat(getComputedStyle(element).paddingTop))).toBe(16);
    const nextHeadingBox = await page.locator("#home-next-section h2").first().boundingBox();
    expect(nextHeadingBox!.y).toBeGreaterThan(mobileHeroBox!.y + mobileHeroBox!.height);
    await expect(intro.getByRole("heading", { level: 1 })).toHaveText("为青年艺术家匹配可信驻留机会。");
    await expect(intro.locator(".text-arrow-action")).toHaveCount(2);
    await expect(page.locator(".home-globe-label").first()).toBeVisible();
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

    await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 205, y: 650, id: 0 }] });
    await touch.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 205, y: 450, id: 0 }] });
    await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(scrollBeforeDrag);
    await page.locator("#home-next-section").scrollIntoViewIfNeeded();
    await expect(cue).toHaveCount(0);
  });
});
