import { expect, test } from "@playwright/test";

const isLocal = (url: URL) => ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname);

test("preferences persist across locales, filter real calls on demand and can be cleared", async ({ page, baseURL }) => {
  test.skip(process.env.PROFILE_E2E !== "1", "Creates a test account on local Supabase");
  test.skip(!baseURL || !isLocal(new URL(baseURL)), "Requires a local app");
  await page.context().route(/\/(auth|rest)\/v1\//u, route =>
    isLocal(new URL(route.request().url())) ? route.continue() : route.abort("blockedbyclient"));
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto("/profile");
  const main = page.getByRole("main");
  const button = (name: string) => main.getByRole("button", { name, exact: true });
  const email = `preferences-${crypto.randomUUID()}@example.com`;
  const password = `Test-${crypto.randomUUID()}`;
  await button("注册").click();
  await main.getByLabel("邮箱").fill(email);
  await main.getByLabel("密码", { exact: true }).fill(password);
  await button("创建账号").click();
  await main.getByRole("link", { name: "驻留偏好" }).click();
  const maximum = main.getByLabel("申请费上限");
  await maximum.fill("12.50");
  await main.getByRole("combobox", { name: "币种" }).selectOption("EUR");
  await main.getByLabel("无申请费").check();
  await expect(maximum).toBeDisabled();
  await main.getByLabel("无申请费").uncheck();
  await maximum.fill("0");
  await button("保存偏好").click();
  await expect(main.getByText("偏好已保存。")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

  await page.goto("/en/profile#preferences");
  await expect(main.getByLabel("Maximum application fee")).toHaveValue("0");
  await expect(main.getByRole("combobox", { name: "Currency" })).toHaveValue("EUR");
  await button("Apply to residencies").click();
  await expect(main.getByText("Preferences applied.")).toBeVisible();
  await expect(main.locator('[data-application-fee="free"]').first()).toBeVisible();
  await expect(main.locator('[data-application-fee]:not([data-application-fee="free"])')).toHaveCount(0);
  await button("Clear filters").click();
  await expect(main.locator('[data-application-fee="paid"]').first()).toBeVisible();
  await button("Apply my preferences").click();
  await expect(main.getByText("Preferences applied.")).toBeVisible();

  const profile = await page.context().newPage();
  await profile.goto("/profile");
  await profile.getByRole("button", { name: "退出登录" }).click();
  await expect(button("Apply my preferences")).toHaveCount(0);
  await expect(main.locator('[data-application-fee="paid"]').first()).toBeVisible();
  const search = main.getByRole("textbox");
  await search.fill("guest search");
  await profile.getByLabel("邮箱").fill(email);
  await profile.getByLabel("密码", { exact: true }).fill(password);
  await profile.getByRole("button", { name: "登录", exact: true }).click();
  await expect(button("Apply my preferences")).toBeVisible();
  await expect(search).toHaveValue("guest search");
  await profile.close();

  await page.goto("/profile#preferences");
  await button("清空偏好").click();
  await expect(main.getByText("偏好已清空。")).toBeVisible();
  await page.reload();
  await expect(maximum).toHaveValue("");
  await page.goto("/opportunities");
  await button("应用我的偏好").click();
  await expect(main.getByRole("link", { name: "先去设置驻留偏好" })).toBeVisible();
});
