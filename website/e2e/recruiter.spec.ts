import { expect, test } from "@playwright/test";

test("/recruiter is a plain resume with a way back to the creative site", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
  await page.goto("/recruiter");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Kade Singleton");
  for (const section of ["Summary", "Experience", "Selected projects", "Skills", "Education"]) {
    await expect(page.getByRole("heading", { level: 2, name: section })).toBeVisible();
  }
  await expect(page.locator(".set")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "View the full creative site →" })).toHaveAttribute(
    "href",
    "https://kadesingleton.com/",
  );
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /^https:\/\/recruit\.kadesingleton\.com\/?$/);
  await page.keyboard.press("2");
  await expect(page).toHaveURL(/\/recruiter$/);
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 800 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  }
  expect(errors).toEqual([]);
});

test("the resume downloads as a PDF", async ({ page }) => {
  await page.goto("/recruiter");
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: "Download resume" }).click(),
  ]);
  expect(download.suggestedFilename()).toBe("Kade-Singleton-Resume.pdf");
  const response = await page.request.get("/recruiter/resume.pdf");
  expect(response.headers()["content-type"]).toBe("application/pdf");
  expect((await response.body()).subarray(0, 5).toString()).toBe("%PDF-");
});

test("the recruiter subdomain serves the resume at its root and the rest of the site as usual", async ({ request }) => {
  const host = { host: "recruit.kadesingleton.com" };
  const root = await request.get("/", { headers: host, maxRedirects: 0 });
  expect(root.status()).toBe(200);
  expect(await root.text()).toContain("View the full creative site");
  const about = await request.get("/about", { headers: host, maxRedirects: 0 });
  expect(await about.text()).toContain("Get to know me.");
  expect(await (await request.get("/")).text()).not.toContain("View the full creative site");
});
