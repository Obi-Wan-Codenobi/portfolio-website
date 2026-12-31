import { expect, test, type Locator, type Page } from "@playwright/test";
import postgres from "postgres";
import { DATABASE_URL, STUDIO_API_TOKEN } from "../playwright.config";
import { hashShareToken, newShareToken } from "../src/server/tokens";
import { signIn } from "./sign-in";

const PHONE = { width: 390, height: 844 };
const API = "/api/studio/feedback";
const bearer = { authorization: `Bearer ${STUDIO_API_TOKEN}` };

const action = (page: Page) =>
  page.waitForResponse((response) => response.request().method() === "POST" && "next-action" in response.request().headers());

const count = async (button: Locator) => Number(await button.locator(".rail-count").textContent());

async function toggleLike(reel: Locator) {
  const like = reel.getByRole("button", { name: "Like" });
  const [wasLiked, before] = [(await like.getAttribute("aria-pressed")) === "true", await count(like)];
  await Promise.all([action(reel.page()), like.click()]);
  await expect(like).toHaveAttribute("aria-pressed", String(!wasLiked));
  await expect(like.locator(".rail-count")).toHaveText(String(before + (wasLiked ? -1 : 1)));
  return { like, wasLiked, before };
}

async function openComments(page: Page, reel: Locator) {
  await reel.getByRole("button", { name: "Comments" }).click();
  const sheet = page.getByRole("dialog", { name: /^(\d+ )?comments?$/i });
  await expect(sheet.getByText("Loading…")).toHaveCount(0);
  return sheet;
}

async function postComment(sheet: Locator, body: string) {
  await sheet.getByLabel("Add a comment").fill(body);
  await sheet.getByRole("button", { name: "Post" }).click();
  const item = sheet.getByRole("listitem").filter({ hasText: body });
  await expect(item).toBeVisible();
  return item;
}

test.use({ viewport: PHONE });

test("the owner likes, comments on, downloads and shares videos in a feed, and guests answer on the link", async ({
  page,
  browser,
  request,
}) => {
  page.on("dialog", (dialog) => dialog.accept());
  await signIn(page);
  await page.goto("/studio/videos");
  await expect(page.locator(".set")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Back to studio" })).toHaveAttribute("href", "/studio");
  await expect(page.getByRole("article")).toHaveCount(3);

  const reel = page.getByRole("article", { name: "The Dancing Plague (1518)" });
  const video = reel.locator("video");
  await expect.poll(() => video.evaluate((node: HTMLVideoElement) => !node.paused && node.muted)).toBe(true);
  await reel.getByRole("button", { name: "Tap for sound" }).click();
  await expect.poll(() => video.evaluate((node: HTMLVideoElement) => node.muted)).toBe(false);

  const { like, wasLiked, before } = await toggleLike(reel);
  await page.reload();
  await expect(like).toHaveAttribute("aria-pressed", String(!wasLiked));
  await toggleLike(reel);
  await expect(like.locator(".rail-count")).toHaveText(String(before));

  const comments = reel.getByRole("button", { name: "Comments" });
  const commentsBefore = await count(comments);
  let sheet = await openComments(page, reel);
  const note = `Owner note ${Date.now()} <b>not bold</b>`;
  const mine = await postComment(sheet, note);
  await expect(mine).toContainText("Creator");
  await expect(mine.locator("b")).toHaveCount(0);
  await expect(comments.locator(".rail-count")).toHaveText(String(commentsBefore + 1));
  await mine.getByRole("button", { name: /^Jump to \d:\d\d$/ }).click();
  await mine.getByRole("button", { name: "Delete" }).click();
  await expect(mine).toHaveCount(0);
  await expect(comments.locator(".rail-count")).toHaveText(String(commentsBefore));
  await sheet.getByRole("button", { name: "Close" }).click();

  await page.keyboard.press("ArrowDown");
  const next = page.getByRole("article", { name: "Dyatlov Pass (1959)" }).locator("video");
  await expect.poll(() => next.evaluate((node: HTMLVideoElement) => !node.paused)).toBe(true);
  await expect.poll(() => video.evaluate((node: HTMLVideoElement) => node.paused)).toBe(true);
  await page.keyboard.press("ArrowUp");
  await expect.poll(() => video.evaluate((node: HTMLVideoElement) => !node.paused)).toBe(true);

  await expect(reel.getByRole("link", { name: "Download" })).toHaveAttribute(
    "href",
    "/studio/videos/dancing-plague.mp4?download=1",
  );
  const download = await page.request.get("/studio/videos/dancing-plague.mp4?download=1");
  expect(download.headers()["content-disposition"]).toBe('attachment; filename="dancing-plague.mp4"');
  expect((await request.get("/studio/videos/dancing-plague.mp4?download=1")).status()).toBe(401);

  await reel.getByRole("button", { name: "Share" }).click();
  const share = page.getByRole("dialog", { name: "Share" });
  await share.getByRole("button", { name: "1 hour" }).click();
  await expect(share.getByRole("button", { name: "1 hour" })).toHaveAttribute("aria-pressed", "true");
  await share.getByRole("button", { name: "Create link" }).click();
  const url = await share.getByLabel("Share link").inputValue();
  expect(url).toMatch(/\/v\/[A-Za-z0-9_-]{43}$/);
  const path = new URL(url).pathname;
  await expect(share.getByRole("list", { name: "Active links" })).toContainText("Expires in 1h");

  const guestContext = await browser.newContext({ viewport: PHONE });
  const guest = await guestContext.newPage();
  const response = await guest.goto(path);
  expect(response?.headers()["x-robots-tag"]).toContain("noindex");
  await expect(guest.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  const guestReel = guest.getByRole("article", { name: "The Dancing Plague (1518)" });
  await expect(guest.getByRole("article")).toHaveCount(1);
  for (const name of ["Share", "Back to studio"]) await expect(guest.getByRole("button", { name })).toHaveCount(0);
  for (const name of ["Download", "Back to studio"]) await expect(guest.getByRole("link", { name })).toHaveCount(0);
  await expect(guestReel.locator("video")).toHaveAttribute("src", `${path}/dancing-plague.mp4`);

  const media = await guest.request.get(`${path}/dancing-plague.mp4`, { headers: { range: "bytes=0-99" } });
  expect(media.status()).toBe(206);
  expect(media.headers()["cache-control"]).toBe("private, no-store");
  expect((await guest.request.get(`${path}/lake-nyos.mp4`)).status()).toBe(404);
  expect((await guest.request.get("/studio/videos/dancing-plague.mp4")).status()).toBe(401);

  const guestLike = await toggleLike(guestReel);
  expect(guestLike.wasLiked).toBe(false);
  const guestSheet = await openComments(guest, guestReel);
  await guestSheet.getByLabel("Your name").fill("Test Guest");
  const question = `Guest question ${Date.now()}`;
  const theirs = await postComment(guestSheet, question);
  await expect(theirs).toContainText("Test Guest");
  await expect(theirs).not.toContainText("Creator");
  await expect(theirs.getByRole("button", { name: "Delete" })).toHaveCount(0);

  expect((await request.get(API)).status()).toBe(401);
  const feedback = await (await request.get(`${API}?video=dancing-plague`, { headers: bearer })).json();
  expect(feedback.videos).toHaveLength(1);
  expect(feedback.videos[0]).toMatchObject({ slug: "dancing-plague", title: "The Dancing Plague (1518)" });
  expect(feedback.videos[0].likes.guests).toBeGreaterThanOrEqual(1);
  expect(feedback.videos[0].comments[0]).toMatchObject({
    author: "Test Guest",
    by_owner: false,
    body: question,
    via: "share",
  });
  expect(typeof feedback.videos[0].comments[0].at_seconds).toBe("number");
  const later = new Date(Date.now() + 60_000).toISOString();
  const none = await (await request.get(`${API}?video=dancing-plague&since=${later}`, { headers: bearer })).json();
  expect(none.videos[0].comments).toEqual([]);

  await guestSheet.getByRole("button", { name: "Close" }).click();
  await toggleLike(guestReel);

  const links = share.getByRole("list", { name: "Active links" }).getByRole("button", { name: "Revoke" });
  while ((await links.count()) > 0) {
    const left = await links.count();
    await links.first().click();
    await expect(links).toHaveCount(left - 1);
  }
  await guest.reload();
  await expect(guest.getByRole("heading", { name: "This link has expired" })).toBeVisible();
  expect((await guest.request.get(`${path}/dancing-plague.mp4`)).status()).toBe(404);
  await guestContext.close();

  await share.getByRole("button", { name: "Close" }).click();
  sheet = await openComments(page, reel);
  await sheet.getByRole("listitem").filter({ hasText: question }).getByRole("button", { name: "Delete" }).click();
  await expect(sheet.getByText(question)).toHaveCount(0);
});

test("an expired or unknown share link shows that it has expired", async ({ page }) => {
  const token = newShareToken();
  const sql = postgres(DATABASE_URL, { max: 1, onnotice: () => {} });
  for (const path of ["/v/never-made", `/v/${token}`]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { name: "This link has expired" })).toBeVisible();
  }
  try {
    await sql`
      insert into video_shares (video, token_hash, expires_at)
      values ('lake-nyos', ${hashShareToken(token)}, now() - interval '1 minute')`;
    await page.goto(`/v/${token}`);
    await expect(page.getByRole("heading", { name: "This link has expired" })).toBeVisible();
    await expect(page.locator("video")).toHaveCount(0);
    expect((await page.request.get(`/v/${token}/lake-nyos.mp4`)).status()).toBe(404);
  } finally {
    await sql`delete from video_shares where token_hash = ${hashShareToken(token)}`;
    await sql.end();
  }
});

test("the feedback API answers only with the token", async ({ request }) => {
  expect((await request.get(API)).status()).toBe(401);
  expect((await request.get(API, { headers: { authorization: "Bearer not-the-token" } })).status()).toBe(401);
  const response = await request.get(API, { headers: bearer });
  expect(response.status()).toBe(200);
  expect(response.headers()["cache-control"]).toBe("private, no-store");
  const { videos } = await response.json();
  expect(videos.map(({ slug }: { slug: string }) => slug)).toEqual(["dancing-plague", "dyatlov-pass", "lake-nyos"]);
  for (const video of videos) {
    expect(video).toEqual({
      slug: expect.any(String),
      title: expect.any(String),
      likes: { owner: expect.any(Boolean), guests: expect.any(Number) },
      comments: expect.any(Array),
    });
  }
  expect((await request.get(`${API}?since=yesterday`, { headers: bearer })).status()).toBe(400);
});
