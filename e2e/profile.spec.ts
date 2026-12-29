import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";

test("both mobile profile routes offer sign-in without sample data", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  for (const [path, name] of [["/profile", "登录"], ["/en/profile", "Sign in"]]) {
    await page.goto(path);
    const main = page.getByRole("main");
    await expect(main.getByRole("button", { name, exact: true })).toBeVisible();
    await expect(main).not.toContainText(/示例|演示|开发中|Aria|Sample profile|In development/iu);
    await expect(page.locator('meta[name="description"]')).not.toHaveAttribute("content", /sample|示例/iu);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

const isLocal = (url: URL) => ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname);

async function guardSupabase(page: Page) {
  await page.route(/\/(auth|rest)\/v1\//u, (route) =>
    isLocal(new URL(route.request().url())) ? route.continue() : route.abort("blockedbyclient"));
}

test("profile edits and saved residencies persist across local Supabase sessions", async ({ page, browser, baseURL }) => {
  test.skip(process.env.PROFILE_E2E !== "1", "Creates a test account on local Supabase");
  test.skip(!baseURL || !isLocal(new URL(baseURL)), "Requires a local app");
  await guardSupabase(page);
  await page.goto("/profile");
  const main = page.getByRole("main");
  const email = `profile-${crypto.randomUUID()}@example.com`;
  const password = `Test-${crypto.randomUUID()}`;
  await main.getByRole("button", { name: "注册", exact: true }).click();
  await main.getByLabel("邮箱").fill(email);
  await main.getByLabel("密码", { exact: true }).fill(password);
  await main.getByRole("button", { name: "创建账号" }).click();

  const edit = main.getByRole("button", { name: "编辑资料" });
  await edit.click();
  await main.getByLabel("昵称").fill("   ");
  await main.getByRole("button", { name: "保存资料" }).click();
  await expect(main.getByRole("alert")).toContainText("请输入昵称");
  await main.getByLabel("昵称").fill("林青");
  await expect(main.getByLabel(/所在城市|创作方向|申请语言|个人简介/)).toHaveCount(0);
  const upload = main.locator('input[type="file"]');
  await upload.setInputFiles({ name: "invalid.png", mimeType: "image/png", buffer: Buffer.from("invalid") });
  await expect(main.getByRole("alert")).toContainText("有效的");
  const avatar = main.getByRole("img", { name: "个人头像" });
  const original = await main.locator("h1").screenshot();
  await upload.setInputFiles({ name: "avatar.png", mimeType: "image/png", buffer: original });
  await expect(avatar).toBeVisible();
  const firstPhoto = await avatar.getAttribute("src");
  await upload.setInputFiles({ name: "replacement.png", mimeType: "image/png", buffer: await main.getByLabel("昵称").screenshot() });
  await expect(avatar).not.toHaveAttribute("src", firstPhoto!);
  const photo = await avatar.getAttribute("src");
  await main.getByRole("button", { name: "保存资料" }).click();
  const heading = main.getByRole("heading", { name: "林青" });
  await expect(heading).toBeVisible();
  await edit.click();
  await main.getByLabel("昵称").fill("未保存");
  await main.getByRole("button", { name: "删除头像" }).click();
  await expect(avatar).toHaveCount(0);
  await main.getByRole("button", { name: "取消" }).click();
  await expect(heading).toBeVisible();

  await expect(avatar).toHaveAttribute("src", photo!);
  await page.goto("/opportunities");
  const card = main.locator("article").first();
  const detail = card.locator("a.font-semibold");
  await expect(detail).toBeVisible();
  const href = (await detail.getAttribute("href"))!;
  const save = card.locator("button[aria-pressed]");
  await save.click();
  await expect(save).toHaveAttribute("aria-pressed", "true");
  await detail.click();
  await expect(page).toHaveURL(href);
  await expect(main.locator("button[aria-pressed]")).toHaveAttribute("aria-pressed", "true");
  await page.goto("/profile");
  await expect(main.locator(`article a[href="${href}"]`).first()).toBeVisible();

  const other = await browser.newPage({ baseURL });
  try {
    await guardSupabase(other);
    await other.goto("/en/profile");
    const profile = other.getByRole("main");
    await profile.getByLabel("Email").fill(email);
    await profile.getByLabel("Password", { exact: true }).fill(password);
    await profile.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(profile.getByRole("heading", { name: "林青" })).toBeVisible();
    await expect(profile.locator(`article a[href="/en${href}"]`).first()).toBeVisible();
    await other.reload();
    await expect(profile.getByRole("img", { name: "Profile photo" })).toHaveAttribute("src", photo!);
    await profile.getByRole("button", { name: "Edit profile" }).click();
    await profile.getByRole("button", { name: "Remove photo" }).click();
    await profile.getByRole("button", { name: "Save profile" }).click();
    await expect(profile.getByText("Profile saved")).toBeVisible();
    await profile.locator("article button[aria-pressed]").click();
    await expect(profile.getByText("No saved residencies yet")).toBeVisible();
  } finally {
    await other.close();
  }

  await page.reload();
  await expect(main.getByText("还没有收藏项目")).toBeVisible();
  await expect(edit).toBeVisible();
  await expect(avatar).toHaveCount(0);
  await main.getByRole("button", { name: "退出登录" }).click();
  await expect(main.getByRole("button", { name: "登录", exact: true })).toBeVisible();
  await expect(heading).toHaveCount(0);

  await page.goto(href);
  const guestStar = main.locator("button[aria-pressed]");
  await expect(guestStar).toHaveAttribute("aria-pressed", "false");
  await guestStar.click();
  const dialog = page.getByRole("dialog", { name: "登录后收藏" });
  await dialog.getByLabel("邮箱").fill(email);
  await dialog.getByLabel("密码", { exact: true }).fill(password);
  await dialog.getByRole("button", { name: "登录", exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(guestStar).toHaveAttribute("aria-pressed", "true");
  await expect(page).toHaveURL(href);
});

test("groups, private notes and deadline reminders survive reload and group removal", async ({ page, baseURL }) => {
  test.skip(process.env.PROFILE_E2E !== "1" || !baseURL || !isLocal(new URL(baseURL)), "Requires local Supabase and a dated open opportunity");
  await guardSupabase(page);
  await page.goto("/profile");
  const main = page.getByRole("main");
  const button = (name: string) => main.getByRole("button", { name, exact: true });
  await button("注册").click();
  await main.getByLabel("邮箱").fill(`saved-${crypto.randomUUID()}@example.com`);
  await main.getByLabel("密码", { exact: true }).fill(`Test-${crypto.randomUUID()}`);
  await button("创建账号").click();
  await button("新建分组").click();
  await main.getByLabel("分组名称").fill("  法国  ");
  await button("创建分组").click();
  const view = main.getByLabel("查看分组");
  await expect(view).toContainText("法国");
  await button("新建分组").click();
  await main.getByLabel("分组名称").fill("法国");
  await button("创建分组").click();
  await expect(main.getByRole("alert")).toContainText("已有同名分组");
  await button("取消").click();
  await page.goto("/opportunities");
  const star = main.locator("article button[aria-pressed]").first();
  await star.click();
  await expect(star).toHaveAttribute("aria-pressed", "true");
  await page.goto("/profile");
  const move = main.getByLabel("移动到分组");
  await expect(move).toHaveValue("");
  await move.selectOption({ label: "法国" });
  await expect(move).not.toHaveValue("");
  await view.selectOption({ label: "法国" });
  await button("重命名").click();
  await main.getByLabel("分组名称").fill("春季申请");
  await button("保存名称").click();
  await expect(move).toContainText("春季申请");
  await button("添加备注").click();
  const note = "联系主办方，确认工作室面积。";
  await main.getByLabel("项目备注").fill(note);
  await button("保存备注").click();
  await expect(main.getByText(note)).toBeVisible();
  await button("设置提醒").click();
  const dialog = page.getByRole("dialog", { name: "截止提醒" });
  await dialog.getByRole("combobox").selectOption("14");
  await button("保存提醒").click();
  await expect(dialog.getByRole("status")).toContainText("提醒已保存");
  const download = page.waitForEvent("download");
  await dialog.getByRole("link", { name: /添加到日历/ }).click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/\.ics$/);
  const calendar = await readFile(await file.path(), "utf8");
  expect(calendar).toContain("BEGIN:VALARM\r\nTRIGGER:PT0S");
  expect(calendar).not.toContain(note);
  await button("完成").click();
  await page.setViewportSize({ width: 360, height: 810 });
  await page.reload();
  await view.selectOption({ label: "春季申请" });
  await expect(main.getByText(note)).toBeVisible();
  await expect(button("提前 14 天提醒")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await button("删除分组").click();
  await button("确认删除").click();
  await expect(view).toHaveValue("default");
  await expect(move).toHaveValue("");
  await expect(main.getByText(note)).toBeVisible();
  await main.getByRole("link", { name: "截止提醒", exact: true }).click();
  await expect(main.getByRole("link", { name: /添加到日历/ })).toBeVisible();
  await button("提前 14 天提醒").click();
  await dialog.getByRole("combobox").selectOption("0");
  await button("保存提醒").click();
  await expect(main.getByText(/还没有提醒/)).toBeVisible();
  await page.goto("/profile");
  page.once("dialog", d => d.dismiss());
  await main.locator("article button[aria-pressed]").click();
  await expect(main.getByText(note)).toBeVisible();
  await button("编辑备注").click();
  await button("清除备注").click();
  await button("保存备注").click();
  await expect(button("添加备注")).toBeVisible();
});
