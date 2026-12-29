import { expect, test, type APIRequestContext } from "@playwright/test";

const app = process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:3000";
const supabase = "http://127.0.0.1:" + (process.env.PROFILE_API_PORT ?? "54321");
const mailpit = "http://127.0.0.1:" + (process.env.PROFILE_MAIL_PORT ?? "54324") + "/api/v1";

async function confirmationLink(request: APIRequestContext, email: string) {
  const inbox = await request.get(`${mailpit}/search`, { params: { query: `to:${email}` } });
  const { messages } = await inbox.json();
  const mail = messages.find((m: { To: { Address: string }[] }) => m.To[0].Address === email);
  const message = await request.get(`${mailpit}/message/${mail.ID}`);
  const { HTML } = await message.json();
  const link = new URL(HTML.match(/href="([^"]+)"/u)[1].replaceAll("&amp;", "&"));
  expect(link.origin).toBe(supabase);
  expect(link.searchParams.get("type")).toBe("email_change");
  expect(link.searchParams.get("redirect_to")).toBe(`${app}/en/profile`);
  return link.href;
}

test("change password and email, then permanently delete only the local test account", async ({ page, request, baseURL }) => {
  test.skip(process.env.PROFILE_E2E !== "1" || baseURL !== app || !/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(app), "Requires local Supabase with Mailpit");
  await page.route("**/*", route => [app, supabase].includes(new URL(route.request().url()).origin)
    ? route.continue() : route.abort("blockedbyclient"));
  const email = `settings-${crypto.randomUUID()}@example.com`;
  const newEmail = `updated-${crypto.randomUUID()}@example.com`;
  const password = `Test-${crypto.randomUUID()}`;
  const newPassword = `New-${crypto.randomUUID()}`;
  const main = page.getByRole("main");
  const button = (name: string) => main.getByRole("button", { name, exact: true });
  const field = (name: string) => main.getByLabel(name, { exact: true });
  const settings = main.getByRole("link", { name: "账号设置" });
  const login = async () => {
    await field("邮箱").fill(newEmail);
    await field("密码").fill(newPassword);
    await button("登录").click();
  };

  await page.goto("/profile");
  await button("注册").click();
  await field("邮箱").fill(email);
  await field("密码").fill(password);
  await button("创建账号").click();
  await settings.click();
  await page.setViewportSize({ width: 320, height: 844 });
  await button("修改密码").click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await field("当前密码").fill(password);
  await field("新密码").fill(newPassword);
  await field("确认新密码").fill(password);
  await button("保存新密码").click();
  await expect(main.getByRole("alert")).toContainText("不一致");
  await field("确认新密码").fill(newPassword);
  await button("保存新密码").click();
  await expect(main.getByText("密码已修改。")).toBeVisible();

  await page.goto("/en/profile#settings");
  await button("Change email").click();
  await field("Current password").fill(password);
  await field("New email").fill(newEmail);
  await button("Send confirmation").click();
  await expect(main.getByRole("alert")).toContainText("Incorrect current password");
  await field("Current password").fill(newPassword);
  await button("Send confirmation").click();
  await expect(main.getByText(/Check both inboxes/u)).toBeVisible();
  await page.goto(await confirmationLink(request, email));
  await page.goto(await confirmationLink(request, newEmail));
  await page.goto("/profile");
  await button("退出登录").click();
  await login();
  await settings.click();
  await button("注销账号").click();
  await field("当前密码").fill(newPassword);
  await button("永久注销账号").click();
  await expect(main.getByRole("checkbox")).toBeFocused();
  await button("取消").click();
  await button("注销账号").click();
  await expect(field("当前密码")).toHaveValue("");
  await field("当前密码").fill(password);
  await main.getByRole("checkbox").check();
  await button("永久注销账号").click();
  await expect(main.getByRole("alert")).toContainText("当前密码不正确");
  await field("当前密码").fill(newPassword);
  await button("永久注销账号").click();
  await expect(button("登录")).toBeVisible();
  await login();
  await expect(main.getByRole("alert")).toContainText("邮箱或密码不正确");
});
