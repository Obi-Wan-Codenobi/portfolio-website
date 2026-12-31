import { expect, test } from "@playwright/test";
import { signIn } from "./sign-in";

const TITLES = ["The Dancing Plague (1518)", "Dyatlov Pass (1959)", "Lake Nyos (1986)"];

test("finished videos play only for the signed-in owner", async ({ page, request }) => {
  expect((await request.get("/studio/videos/lake-nyos.mp4")).status()).toBe(401);
  expect((await request.get("/studio/videos/lake-nyos.jpg")).status()).toBe(401);

  await signIn(page);
  await page.getByRole("link", { name: "Videos" }).click();
  await expect(page.getByRole("heading", { name: "Videos", level: 1 })).toBeVisible();
  for (const title of TITLES) await expect(page.getByText(title)).toBeVisible();

  const video = page.locator('video[src="/studio/videos/lake-nyos.mp4"]');
  await expect(video).toHaveAttribute("poster", "/studio/videos/lake-nyos.jpg");
  await expect(video).toHaveAttribute("playsinline", "");
  await expect(video).toHaveAttribute("preload", "metadata");
  await expect.poll(() => video.evaluate((node: HTMLVideoElement) => node.duration)).toBeCloseTo(28.8, 0);

  const range = await page.request.get("/studio/videos/lake-nyos.mp4", { headers: { range: "bytes=0-99" } });
  expect(range.status()).toBe(206);
  expect(range.headers()["content-range"]).toMatch(/^bytes 0-99\/\d+$/);
  expect((await range.body()).length).toBe(100);
  expect((await page.request.get("/studio/videos/secret.mp4")).status()).toBe(404);

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/studio\/login$/);
  expect((await page.request.get("/studio/videos/lake-nyos.mp4")).status()).toBe(401);
});
