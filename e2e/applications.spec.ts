import { expect, test, type Locator, type Page } from "@playwright/test";

const local = (url: string) => ["127.0.0.1", "localhost", "[::1]"].includes(new URL(url).hostname);
const name = "通用作品集.pdf";
const content = Buffer.from("private-test-document-" + crypto.randomUUID());

async function localOnly(page: Page) {
  const violations: string[] = [];
  await page.route("**/*", route => {
    const request = route.request();
    const body = request.postDataBuffer();
    if (body?.includes(content) || body?.includes(content.toString("base64"))
      || (request.method() !== "GET" && request.url().includes("/storage/v1/"))) {
      violations.push(new URL(request.url()).pathname);
      return route.abort();
    }
    return local(request.url()) ? route.continue() : route.abort();
  });
  return violations;
}

async function signIn(page: Page, credentials?: { email: string; password: string }) {
  const email = credentials?.email ?? `applications-${crypto.randomUUID()}@example.com`;
  const password = credentials?.password ?? `Test-${crypto.randomUUID()}`;
  await page.goto("/profile");
  const main = page.getByRole("main");
  if (!credentials) await main.getByRole("button", { name: "注册", exact: true }).click();
  await main.getByLabel("邮箱").fill(email);
  await main.getByLabel("密码", { exact: true }).fill(password);
  await main.getByRole("button", { name: credentials ? "登录" : "创建账号", exact: true }).click();
  await expect(main.getByRole("button", { name: "退出登录" })).toBeVisible();
  return { email, password };
}

async function start(page: Page, project: 0 | 1) {
  const slugs = [
    ["air-insilo-residency-2027", "aca-art-academy-cincinnatis-artist-residence-summer-residency-program-open-call"],
    ["aca-open-call-ark-artist-residency-two-permanent-sculptures-santa-teresa-costa", "airj-orga-house-artist-in-residence-2027-sunamakura"],
  ];
  const [preferred, later] = slugs[project];
  await page.goto(`/opportunities/${preferred}`);
  const add = page.getByRole("button", { name: "加入申请清单", exact: true });
  const expired = page.getByText("已截止", { exact: true }).first();
  await expect(add.or(expired).first()).toBeVisible();
  const closed = await expired.isVisible();
  if (closed) await page.goto(`/opportunities/${later}`);
  const slug = closed ? later : preferred;
  await add.click();
  await expect(page).toHaveURL(`/applications#${slug}`);
  const article = page.locator(`article#${slug}`);
  await expect(article.getByRole("progressbar", { name: "作品集" })).toBeVisible();
  return article;
}

async function addItem(project: Locator, kind: "file" | "check", label: string) {
  await project.getByRole("button", { name: "添加条目", exact: true }).click();
  await project.getByLabel("条目类型").selectOption(kind);
  await project.getByLabel("所属类别").selectOption("portfolio");
  await project.getByLabel("条目名称").fill(label);
  await project.getByRole("button", { name: "确认添加" }).click();
  const item = project.getByRole("checkbox", { name: label, exact: true });
  await expect(item).toBeVisible();
  return item;
}

test.beforeEach(({ baseURL }) => {
  test.skip(process.env.PROFILE_E2E !== "1" || !baseURL || !local(baseURL), "Requires local Supabase with open calls");
});

test("manual checks and exclusions recalculate equal category weights and sync privately", async ({ page, browser, baseURL }) => {
  await localOnly(page);
  const credentials = await signIn(page);
  const article = await start(page, 0);
  const total = article.getByRole("progressbar", { name: "准备进度" });
  const category = article.getByRole("progressbar", { name: "作品集" });
  const groups = await article.locator('[role="progressbar"][aria-valuemax]').count();
  await expect(total).toHaveAttribute("aria-valuenow", "0");
  await article.getByRole("button", { name: "作品集", exact: true }).click();
  const portfolio = article.getByRole("checkbox", { name: "作品集或作品样本", exact: true });
  const steps = "**/rest/v1/application_steps*";
  await page.route(steps, route => route.request().method() === "POST"
    ? route.fulfill({ status: 400, json: { message: "Write rejected" } })
    : route.fallback());
  await portfolio.click();
  const problem = page.getByRole("main").getByRole("alert");
  await expect(problem).toContainText("同步失败");
  await expect(portfolio).not.toBeChecked();
  await expect(total).toHaveAttribute("aria-valuenow", "0");
  await page.unroute(steps);
  await portfolio.check();
  await expect(problem).toHaveCount(0);
  await expect(category).toHaveAttribute("aria-valuenow", "1");
  await expect(total).toHaveAttribute("aria-valuenow", String(Math.round(50 / groups)));
  await article.getByRole("button", { name: /^不适用 核对作品数量/ }).click();
  await expect(category).toHaveAttribute("aria-valuemax", "1");
  await expect(total).toHaveAttribute("aria-valuenow", String(Math.round(100 / groups)));
  await article.getByRole("button", { name: /^恢复 核对作品数量/ }).click();
  await expect(category).toHaveAttribute("aria-valuemax", "2");

  const other = await browser.newPage({ baseURL, viewport: { width: 320, height: 844 } });
  try {
    await localOnly(other);
    await signIn(other, credentials);
    await other.goto("/en/applications");
    await expect(other.getByRole("progressbar", { name: "Portfolio" })).toHaveAttribute("aria-valuenow", "1");
    expect(await other.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await other.goto("/profile");
    await other.getByRole("button", { name: "退出登录" }).click();
    await expect(other.getByRole("button", { name: "注册", exact: true })).toBeVisible();
    await signIn(other);
    const unrelated = await start(other, 0);
    await expect(unrelated.getByRole("progressbar", { name: "准备进度" })).toHaveAttribute("aria-valuenow", "0");
  } finally {
    await other.close();
  }
});

test("only file metadata syncs, reuse follows project and library choices", async ({ page }) => {
  const violations = await localOnly(page);
  await signIn(page);
  const first = await start(page, 0);
  await first.getByRole("button", { name: "作品集", exact: true }).click();
  const metadata = page.waitForRequest(request => request.method() === "POST"
    && new URL(request.url()).pathname.endsWith("/material_library"));
  await first.getByLabel("登记 作品集或作品样本").setInputFiles({ name, mimeType: "application/pdf", buffer: content });
  expect((await metadata).postDataJSON()).toEqual({
    user_id: expect.any(String), name, size: content.length, category: "portfolio", reusable: true,
  });
  await expect(first.getByText(name, { exact: true })).toBeVisible();
  await expect(first.getByRole("checkbox", { name: /^核对作品数量/ })).not.toBeChecked();
  const second = await start(page, 1);
  const progress = second.getByRole("progressbar", { name: "作品集" });
  await expect(progress).toHaveAttribute("aria-valuenow", "1");
  await expect(second.getByText("已自动复用 1 项")).toBeVisible();

  await page.goto("/materials");
  const record = page.getByRole("article").filter({ hasText: name });
  const projects = record.getByRole("link");
  await expect(projects).toHaveCount(2);
  await expect(record.getByLabel("材料类型")).toHaveValue("portfolio");
  await record.getByLabel("自动复用").click();
  await expect(projects).toHaveCount(1);
  await record.getByLabel("自动复用").click();
  await expect(projects).toHaveCount(2);

  await page.goto("/applications");
  await second.getByRole("button", { name: "作品集", exact: true }).click();
  await second.getByRole("button", { name: `移除关联 ${name}` }).click();
  await expect(progress).toHaveAttribute("aria-valuenow", "0");
  await page.reload();
  await expect(progress).toHaveAttribute("aria-valuenow", "0");
  await expect(first.getByRole("progressbar", { name: "作品集" })).toHaveAttribute("aria-valuenow", "1");
  page.once("dialog", dialog => dialog.accept());
  await first.getByRole("button", { name: "移出清单" }).click();
  await expect(first).toHaveCount(0);
  await page.goto("/materials");
  await expect(record.getByText("暂未关联项目")).toBeVisible();
  await page.goto("/applications");
  await second.getByRole("button", { name: "作品集", exact: true }).click();
  await second.getByLabel("选择已有材料 作品集或作品样本").selectOption({ label: name });
  await expect(progress).toHaveAttribute("aria-valuenow", "1");
  await page.goto("/materials");
  await record.getByRole("button", { name: "删除记录" }).click();
  await expect(page.getByRole("dialog").getByRole("listitem")).toHaveCount(1);
  await page.getByRole("dialog").getByRole("button", { name: "确认删除" }).click();
  await expect(page.getByText("还没有登记材料")).toBeVisible();
  await page.goto("/applications");
  await expect(progress).toHaveAttribute("aria-valuenow", "0");
  expect(violations).toEqual([]);
});

test("personal materials and checks count only in their own application and keep the library intact", async ({ page }) => {
  const violations = await localOnly(page);
  await signIn(page);
  const project = await start(page, 0);
  const total = project.getByRole("progressbar", { name: "准备进度" });
  const category = project.getByRole("progressbar", { name: "作品集" });
  const groups = await project.locator('[role="progressbar"][aria-valuemax]').count();
  const file = await addItem(project, "file", "折页样稿");
  await expect(category).toHaveAttribute("aria-valuemax", "3");
  await project.getByLabel("登记 折页样稿").setInputFiles({ name: "样稿.pdf", mimeType: "application/pdf", buffer: content });
  await expect(file).toBeChecked();
  await expect(total).toHaveAttribute("aria-valuenow", String(Math.round(100 / 3 / groups)));
  const check = await addItem(project, "check", "核对跨页尺寸");
  await expect(project.getByLabel("登记 核对跨页尺寸")).toHaveCount(0);
  await expect(category).toHaveAttribute("aria-valuemax", "4");
  await check.check();
  await expect(check).toBeEnabled();
  await expect(total).toHaveAttribute("aria-valuenow", String(Math.round(50 / groups)));

  const second = await start(page, 1);
  await second.getByRole("button", { name: "作品集", exact: true }).click();
  await expect(second.getByRole("checkbox", { name: /折页样稿|核对跨页尺寸/ })).toHaveCount(0);
  await project.getByRole("button", { name: "作品集", exact: true }).click();
  await expect(file).toBeChecked();
  await expect(check).toBeChecked();
  page.once("dialog", dialog => dialog.accept());
  await project.getByRole("button", { name: "删除条目 折页样稿" }).click();
  await expect(file).toHaveCount(0);
  await expect(category).toHaveAttribute("aria-valuemax", "3");
  await expect(total).toHaveAttribute("aria-valuenow", String(Math.round(100 / 3 / groups)));
  await page.goto("/materials");
  await expect(page.getByRole("article").filter({ hasText: "样稿.pdf" })).toContainText("暂未关联项目");
  expect(violations).toEqual([]);
});

test("guests can try two annotated examples without saving anything", async ({ page }) => {
  await localOnly(page);
  const writes: string[] = [];
  page.on("request", request => {
    if (request.url().includes("/rest/v1/") && !["GET", "HEAD", "OPTIONS"].includes(request.method())) writes.push(request.url());
  });
  await page.goto("/applications");
  const book = page.locator("#example-tide-book");
  const radio = page.locator("#example-night-radio");
  const openBook = book.getByRole("button", { name: /示例项目/ });
  await openBook.click();
  const total = book.getByRole("progressbar", { name: "准备进度" });
  await expect(total).toHaveAttribute("aria-valuenow", "28");
  await expect(book.getByText(/至少一件展示书籍装帧/)).toBeVisible();
  await expect(book.getByText(/核对作品年份/)).toBeVisible();
  await expect(book.locator('input[type="file"]')).toHaveCount(0);
  await book.getByRole("checkbox", { name: "核对图注" }).check();
  await expect(total).toHaveAttribute("aria-valuenow", "44");
  await addItem(book, "file", "折页样稿");
  await expect(total).toHaveAttribute("aria-valuenow", "33");
  await radio.getByRole("button", { name: /示例项目/ }).click();
  await expect(radio.getByText(/先从文件名中删去证件号码/)).toBeVisible();
  await expect(radio.getByRole("progressbar", { name: "准备进度" })).toHaveAttribute("aria-valuenow", "61");
  await page.reload();
  await openBook.click();
  await expect(total).toHaveAttribute("aria-valuenow", "28");
  await expect(book.getByRole("checkbox", { name: "折页样稿" })).toHaveCount(0);
  expect(writes).toEqual([]);
});
