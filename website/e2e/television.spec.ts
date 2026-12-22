import { devices, expect, test } from "@playwright/test";

const PAGES = [
  ["/", "Welcome to this f#ck a** website."],
  ["/about", "Get to know me."],
  ["/experience", "Experience"],
  ["/projects", "Projects"],
  ["/blog", "Blog"],
  ["/blog/finally-on-the-k8s", "Finally on the K8's"],
  ["/shell", "Shell"],
  ["/coop", "Coop cam"],
] as const;

const scrollTop = () => document.querySelector(".picture")!.scrollTop;

for (const [path, heading] of PAGES) {
  test(`${path} loads at the top, without errors or sideways scrolling`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
    expect(await page.evaluate(scrollTop)).toBe(0);
    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: 800 });
      const overflow = await page.evaluate(() => {
        const picture = document.querySelector(".picture")!;
        return Math.max(picture.scrollWidth - picture.clientWidth, document.body.scrollWidth - innerWidth);
      });
      expect(overflow).toBeLessThanOrEqual(0);
    }
    expect(errors).toEqual([]);
  });
}

test("channels change from the buttons and the number keys, back at the top", async ({ page }) => {
  await page.goto("/");
  const channels = page.getByRole("navigation", { name: "Channels" });
  await channels.getByRole("link", { name: "About" }).click();
  await expect(page).toHaveURL(/\/about$/);
  await expect(channels.getByRole("link", { name: "About" })).toHaveAttribute("aria-current", "page");
  await page.locator(".picture").evaluate((picture) => picture.scrollTo(0, 600));
  await page.keyboard.press("4");
  await expect(page).toHaveURL(/\/projects$/);
  await expect.poll(() => page.evaluate(scrollTop)).toBe(0);
});

test("the power button blanks the picture and tuning brings it back", async ({ page }) => {
  await page.goto("/");
  const power = page.getByRole("button", { name: "Power" });
  await power.click();
  await expect(power).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator(".raster")).toBeHidden();
  await page.keyboard.press("2");
  await expect(page.getByRole("heading", { name: "Get to know me." })).toBeVisible();
  await expect(power).toHaveAttribute("aria-pressed", "true");
});

test("the color choice survives a reload", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Color/ }).click();
  await expect(page.locator("html")).toHaveAttribute("data-phosphor", "amber");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-phosphor", "amber");
  await expect(page.getByRole("button", { name: /Color/ })).toContainText("amber");
});

test("the magnet stains the tube until it is degaussed", async ({ page }) => {
  await page.goto("/");
  const lamp = page.getByRole("button", { name: "Degauss" }).locator(".lamp");
  const magnet = (await page.getByRole("button", { name: /magnet/ }).boundingBox())!;
  await expect(lamp).not.toHaveAttribute("data-lit");
  await page.mouse.move(magnet.x + 24, magnet.y + 24);
  await page.mouse.down();
  await page.mouse.move(400, 300, { steps: 8 });
  await page.mouse.up();
  await expect(lamp).toHaveAttribute("data-lit");
  await page.getByRole("button", { name: "Degauss" }).click();
  await expect(lamp).not.toHaveAttribute("data-lit");
});

test("the shell takes typed commands, clicks and digits without changing channel", async ({ page }) => {
  await page.goto("/shell");
  const log = page.getByRole("log");
  const input = page.getByRole("textbox");
  await page.getByRole("button", { name: "blog/" }).click();
  await page.getByRole("button", { name: "finally-on-the-k8s.md" }).click();
  await expect(log).toContainText("2025-10-04");
  await input.fill("");
  await input.pressSequentially("echo 1234");
  await input.press("Enter");
  await expect(log.getByText("1234", { exact: true })).toBeVisible();
  await expect(page).toHaveURL(/\/shell$/);
  await input.press("ArrowUp");
  await expect(input).toHaveValue("echo 1234");
  await input.fill("open coop");
  await input.press("Enter");
  await expect(page).toHaveURL(/\/coop$/);
});

test("the dog's name shows from the keyboard", async ({ page }) => {
  await page.goto("/about");
  const dog = page.getByRole("button", { name: /dog/ });
  await dog.focus();
  expect(await dog.evaluate((node) => getComputedStyle(node, "::after").visibility)).toBe("visible");
});

test("an unknown address is a 404 with a way back", async ({ page }) => {
  const response = await page.goto("/nope");
  expect(response?.status()).toBe(404);
  await page.getByRole("link", { name: "Back to the channel guide" }).click();
  await expect(page).toHaveURL(/\/$/);
});

test.describe("on a phone", () => {
  const { viewport, userAgent, hasTouch, isMobile } = devices["iPhone 13"];
  test.use({ viewport, userAgent, hasTouch, isMobile });

  test("the rocker steps through channels and leads back to the guide", async ({ page }) => {
    await page.goto("/");
    const rocker = page.getByRole("navigation", { name: "Change channel" });
    await rocker.getByRole("link", { name: "Channel up: About" }).tap();
    await expect(page).toHaveURL(/\/about$/);
    await rocker.getByRole("link", { name: /Back to the guide/ }).tap();
    await expect(page).toHaveURL(/\/$/);
    await rocker.getByRole("link", { name: "Channel down: Coop cam" }).tap();
    await expect(page).toHaveURL(/\/coop$/);
  });
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("skips the warm-up and still changes channel", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).not.toHaveAttribute("data-boot");
    await page.keyboard.press("3");
    await expect(page.getByRole("heading", { name: "Experience" })).toBeVisible();
  });
});
