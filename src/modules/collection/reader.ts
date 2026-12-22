import type { Browser } from "@playwright/test";
import type { CollectionSource } from "@/modules/collection/schemas";
import { assertSourcePage, collectionSources } from "@/modules/collection/sources";

// An operator-side reader, never imported by the application or deployed worker.
// Some sources need ordinary Chrome rendering. No saved
// profile, login, CAPTCHA handling, proxies or anti-bot evasion are used.
export function createSourceReader(source: CollectionSource) {
  let browser: Browser | undefined;
  let page: Awaited<ReturnType<Browser["newPage"]>> | undefined;
  let lastReadAt = 0;
  return {
    async read(url: string): Promise<string> {
      assertSourcePage(source, url);
      const pause = 750 - (Date.now() - lastReadAt);
      if (pause > 0) await new Promise((resolve) => setTimeout(resolve, pause));
      lastReadAt = Date.now();
      if (["transartists", "creative_west", "e_flux", "culture360", "banff_centre", "artistcalls"].includes(source)) {
        if (!page) {
          const { chromium } = await import("@playwright/test");
          browser = await chromium.launch({ channel: "chrome", headless: true });
          page = await browser.newPage();
          const origins = [new URL(collectionSources[source].url).origin];
          if (source === "creative_west") origins.push("https://opportunities-api.wearecreativewest.org", "https://clerk.opportunities.wearecreativewest.org");
          await page.route("**/*", async (route) => {
            const request = route.request();
            if (["image", "font", "media"].includes(request.resourceType())
              || !origins.includes(new URL(request.url()).origin)) return route.abort();
            return route.continue();
          });
        }
        const response = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 20000 });
        if (!response?.ok()) throw new Error(`${source} returned HTTP ${response?.status() ?? "unknown"}`);
        if (source === "creative_west") {
          await page.waitForSelector(new URL(url).pathname === "/search" ? 'main a[href^="/opportunity/"]' : "main h2", { state: "attached", timeout: 20000 });
        }
        // Banff's public numbered program link redirects to its named program page.
        const finalUrl = new URL(page.url());
        const banffAlias = source === "banff_centre" && /^\/node\/\d+$/u.test(new URL(url).pathname)
          && finalUrl.origin === new URL(url).origin && /^\/programs\/visual-arts\/[a-z0-9-]+$/u.test(finalUrl.pathname)
          && !finalUrl.search && !finalUrl.hash;
        if (!banffAlias) assertSourcePage(source, page.url());
        const html = await page.content();
        if (Buffer.byteLength(html) > 2_000_000) throw new Error("Source document exceeds 2 MB");
        return html;
      }
      const response = await fetch(url, {
        signal: AbortSignal.timeout(15000), redirect: "error",
        headers: { "User-Agent": "ResidencyLabCatalog/1.0", Accept: "text/html, application/rss+xml" },
      });
      if (!response.ok) throw new Error(`${source} returned HTTP ${response.status}; no access restrictions are bypassed`);
      if (!/text\/html|application\/(?:rss\+)?xml|text\/xml/iu.test(response.headers.get("content-type") ?? "")) {
        throw new Error("Unexpected source content type");
      }
      const reader = response.body?.getReader();
      if (!reader) throw new Error("Source returned an empty body");
      const chunks: Uint8Array[] = [];
      let bytes = 0;
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        bytes += value.byteLength;
        if (bytes > 2_000_000) { await reader.cancel(); throw new Error("Source document exceeds 2 MB"); }
        chunks.push(value);
      }
      return Buffer.concat(chunks).toString("utf8");
    },
    async close() { await browser?.close(); },
  };
}
