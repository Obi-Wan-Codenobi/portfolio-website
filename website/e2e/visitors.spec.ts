import { randomInt } from "node:crypto";
import { expect, test, type Browser, type BrowserContextOptions } from "@playwright/test";
import { signIn } from "./sign-in";

const newVisitor = async (browser: Browser, options: BrowserContextOptions & { automated?: boolean } = {}) => {
  const { automated = false, ...rest } = options;
  const ip = `10.${randomInt(256)}.${randomInt(256)}.${randomInt(256)}`;
  const context = await browser.newContext({
    ...rest,
    userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/140.0.0.0 Safari/537.36",
    extraHTTPHeaders: { "cf-connecting-ip": ip, "cf-ipcountry": "US", ...rest.extraHTTPHeaders },
  });
  if (!automated) {
    await context.addInitScript(() => Object.defineProperty(Navigator.prototype, "webdriver", { get: () => false }));
  }
  return context;
};

const isSignal = (response: { url(): string }) => response.url().endsWith("/api/signal");

test("visits are timed, followed from page to page, and split into people and bots", async ({ page, browser }) => {
  const run = `${Date.now()}.example.com`;

  const person = await newVisitor(browser);
  const tab = await person.newPage();
  const arrived = tab.waitForResponse(isSignal);
  await tab.goto("/about", { referer: `https://person-${run}/` });
  expect((await arrived).status()).toBe(204);
  await tab.mouse.move(300, 300);
  await tab.mouse.move(340, 320);
  await tab.waitForTimeout(2500);
  const moved = tab.waitForResponse(isSignal);
  await tab.getByRole("link", { name: "Here is what it keeps" }).click();
  await expect(tab.getByRole("heading", { name: "What this site keeps" })).toBeVisible();
  await moved;
  await person.close();

  const still = await newVisitor(browser);
  const stillTab = await still.newPage();
  const stillSeen = stillTab.waitForResponse(isSignal);
  await stillTab.goto("/about", { referer: `https://still-${run}/` });
  await stillSeen;
  await still.close();

  const robot = await newVisitor(browser, { automated: true });
  const robotTab = await robot.newPage();
  const robotSeen = robotTab.waitForResponse(isSignal);
  await robotTab.goto("/about", { referer: `https://robot-${run}/` });
  await robotSeen;
  await robot.close();

  await signIn(page);
  await expect(page.getByRole("heading", { name: "Visitors", level: 1 })).toBeVisible();
  const visit = (who: string) => page.getByRole("row", { name: `${who}-${run}` });
  await expect(async () => {
    await page.reload();
    await expect(visit("person")).toContainText(/\/about [2-9]s → \/privacy \ds/, { timeout: 500 });
  }).toPass();
  await expect(visit("person")).toContainText("Person");
  await expect(visit("person")).toContainText("US");
  await expect(visit("still")).toContainText("Unproven");
  await expect(visit("robot")).toContainText("Bot");
  await expect(visit("robot")).toContainText("remote controlled");
  await expect(page.locator(".bars").getByText("/about → /privacy")).toBeVisible();
  await expect(page.locator(".bars").getByText(`robot-${run}`)).toHaveCount(0);

  await page.setViewportSize({ width: 390, height: 800 });
  const overflow = await page.locator(".picture").evaluate((node) => node.scrollWidth - node.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test("opting out sends nothing", async ({ browser }) => {
  const context = await newVisitor(browser);
  await context.addInitScript(() =>
    Object.defineProperty(Navigator.prototype, "globalPrivacyControl", { get: () => true }),
  );
  const tab = await context.newPage();
  let signals = 0;
  tab.on("request", (request) => {
    if (isSignal(request)) signals++;
  });
  await tab.goto("/about");
  await tab.waitForTimeout(1500);
  await tab.getByRole("link", { name: "Here is what it keeps" }).click();
  await expect(tab.getByRole("heading", { name: "What this site keeps" })).toBeVisible();
  expect(signals).toBe(0);
  await context.close();
});

test("my own visits are left out", async ({ browser }) => {
  const context = await newVisitor(browser);
  const page = await context.newPage();
  await signIn(page);
  const own = `owner-${Date.now()}.example.com`;
  const seen = page.waitForResponse(isSignal);
  await page.goto("/about", { referer: `https://${own}/` });
  expect((await seen).status()).toBe(204);
  await page.goto("/studio");
  await expect(page.getByRole("heading", { name: "Recent visits" })).toBeVisible();
  await expect(page.getByText(own)).toHaveCount(0);
  await context.close();
});

test("the signal endpoint refuses other sites and junk", async ({ request, baseURL }) => {
  const send = (origin: string, data: unknown) => request.post("/api/signal", { headers: { origin }, data });
  expect((await send("https://elsewhere.example", {})).status()).toBe(403);
  expect((await send(baseURL!, { view: "nope" })).status()).toBe(400);
  expect((await send(baseURL!, { padding: "x".repeat(5000) })).status()).toBe(413);
});
