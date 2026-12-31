import { randomInt } from "node:crypto";
import { devices, expect, test, type Locator, type Page } from "@playwright/test";
import { signIn } from "./sign-in";

const { userAgent, hasTouch, isMobile } = devices["iPhone 13"];
// Sign-ins are rate limited per address, so these must not use up the other specs' share.
const ip = `10.${randomInt(256)}.${randomInt(256)}.${randomInt(256)}`;
test.use({ userAgent, hasTouch, isMobile, extraHTTPHeaders: { "cf-connecting-ip": ip } });

const PORTRAIT = [
  { width: 320, height: 568 },
  { width: 390, height: 664 },
  { width: 390, height: 780 },
  { width: 390, height: 844 },
];
const LANDSCAPE = { width: 750, height: 342 };
const CAPTIONS = { top: 0.61, bottom: 0.75 };
const MIN_TARGET = 44;

const box = async (locator: Locator) => (await locator.boundingBox())!;

async function wholeFrame(video: Locator) {
  await expect(video).toHaveCSS("object-fit", "contain");
  const { x, y, width, height } = await box(video);
  const shown = Math.min(height, (width * 16) / 9);
  return { x, y: y + (height - shown) / 2, width, height: shown };
}

async function expectInside(inner: Locator, outer: Locator) {
  const [a, b] = [await box(inner), await box(outer)];
  expect(a.x).toBeGreaterThanOrEqual(b.x);
  expect(a.y).toBeGreaterThanOrEqual(b.y);
  expect(a.x + a.width).toBeLessThanOrEqual(b.x + b.width);
  expect(a.y + a.height).toBeLessThanOrEqual(b.y + b.height);
}

async function expectTappable(targets: Locator) {
  await expect(targets.first()).toBeVisible();
  for (const target of await targets.all()) {
    expect((await box(target)).height, await target.innerText()).toBeGreaterThanOrEqual(MIN_TARGET);
  }
}

async function openSheet(page: Page, button: string) {
  await page.getByRole("article").first().getByRole("button", { name: button }).click();
  const sheet = page.getByRole("dialog");
  await expect(sheet).toBeVisible();
  await sheet.evaluate((node) => Promise.all(node.getAnimations().map(({ finished }) => finished)));
  return sheet;
}

test("a 9:16 short shows whole, with the buttons clear of its captions and the header", async ({ page }) => {
  await signIn(page);
  for (const viewport of PORTRAIT) {
    await page.setViewportSize(viewport);
    await page.goto("/studio/videos");
    const rail = await box(page.locator(".reel-rail").first());
    const header = await box(page.locator(".reels-top"));
    const title = await box(page.locator(".reel-handle").first());
    const video = await wholeFrame(page.locator("video").first());
    expect(rail.y).toBeGreaterThanOrEqual(header.y + header.height);
    expect(rail.y + rail.height).toBeLessThanOrEqual(video.y + video.height * CAPTIONS.top);
    expect(title.y).toBeGreaterThanOrEqual(video.y + video.height * CAPTIONS.bottom);
  }
});

test("a sideways phone puts the buttons and title beside the video", async ({ page }) => {
  await page.setViewportSize(LANDSCAPE);
  await signIn(page);
  await page.goto("/studio/videos");
  const reel = page.getByRole("article").first();
  const stage = await box(reel.locator(".reel-stage"));
  const title = await box(reel.locator(".reel-caption"));
  expect(title.x).toBeGreaterThanOrEqual(0);
  expect(title.x + title.width).toBeLessThanOrEqual(stage.x);
  for (const name of ["Like", "Comments", "Share"]) {
    const button = reel.getByRole("button", { name });
    expect((await box(button)).x).toBeGreaterThanOrEqual(stage.x + stage.width);
    await expectInside(button, reel);
  }
});

test("comment and share panels fit the screen and do not trigger zoom", async ({ page }) => {
  await signIn(page);
  for (const viewport of [...PORTRAIT, LANDSCAPE]) {
    await page.setViewportSize(viewport);
    await page.goto("/studio/videos");

    const comments = await openSheet(page, "Comments");
    const field = comments.getByLabel("Add a comment");
    await expectInside(comments.getByRole("button", { name: "Post" }), comments);
    expect(await field.evaluate((node) => parseFloat(getComputedStyle(node).fontSize))).toBeGreaterThanOrEqual(16);
    await comments.getByRole("button", { name: "Close" }).click();

    const share = await openSheet(page, "Share");
    await expectInside(share.getByRole("button", { name: "Forever" }), share);
    await expectTappable(share.getByRole("button"));
  }
});

test("link actions are on screen without scrolling sideways", async ({ page }) => {
  await signIn(page);
  await page.goto("/studio/links");
  await page.getByLabel("Project name").fill(`Phone ${Date.now()}`);
  await page.getByRole("button", { name: "Create project" }).click();
  await page.getByLabel("Where it goes").fill(`https://example.com/a-fairly-long-path/for-a-phone-${Date.now()}`);
  await page.getByLabel("Label").fill("LinkedIn");
  await page.getByRole("button", { name: "Create link" }).click();
  const row = page.getByRole("row", { name: "LinkedIn" });
  await expect(row).toBeVisible();

  for (const viewport of [...PORTRAIT, LANDSCAPE]) {
    await page.setViewportSize(viewport);
    const table = page.locator(".studio-scroll", { has: page.locator(".link-table") });
    expect(await table.evaluate((node) => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(0);
    for (const name of ["Copy", "Turn off", "Delete"]) {
      await expectInside(row.getByRole("button", { name }), table);
    }
    await expectTappable(row.getByRole("button"));
  }

  page.on("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Delete project" }).click();
  await expect(page).toHaveURL(/\/studio\/links$/);
});

test("studio pages have thumb-sized links, paired stats and room to read", async ({ page }) => {
  await page.setViewportSize(PORTRAIT[1]);
  await signIn(page);
  await expectTappable(page.getByRole("navigation", { name: "Studio" }).getByRole("link"));
  await expectTappable(page.getByRole("navigation", { name: "Date range" }).getByRole("link"));
  const stats = page.locator(".stats > div");
  expect((await box(stats.nth(1))).x).toBeGreaterThan((await box(stats.nth(0))).x);

  await page.setViewportSize(LANDSCAPE);
  expect((await box(page.locator(".tube"))).height).toBeGreaterThan(LANDSCAPE.height * 0.65);

  await page.setViewportSize(PORTRAIT[1]);
  await page.goto("/studio/infrastructure");
  await expectTappable(page.getByRole("table").getByRole("link"));
});
