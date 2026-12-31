import { expect, test } from "@playwright/test";
import { signIn } from "./sign-in";

const BROWSER = { "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/140.0 Safari/537.36" };

test("the studio is closed without the password", async ({ page }) => {
  for (const path of ["/studio", "/studio/links", "/studio/links/1", "/studio/infrastructure", "/studio/videos"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/studio\/login$/);
  }
  await page.getByLabel("Password").fill("not the password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.locator(".studio-error")).toHaveText("Wrong password.");
  await expect(page).toHaveURL(/\/studio\/login$/);
});

test("infrastructure links show only to the signed-in owner", async ({ page, request }) => {
  const tools = [
    ["Argo CD", "argocd.kadesingleton.com"],
    ["Grafana", "grafana.kadesingleton.com"],
    ["Vault", "vault.kadesingleton.com"],
  ];
  for (const path of ["/studio/infrastructure", "/studio/login"]) {
    const body = await (await request.get(path, { maxRedirects: 0 })).text();
    for (const [, host] of tools) expect(body).not.toContain(host);
  }

  await signIn(page);
  await page.getByRole("link", { name: "Infrastructure" }).click();
  await expect(page.getByRole("heading", { name: "Infrastructure", level: 1 })).toBeVisible();
  for (const [name, host] of tools) {
    const link = page.getByRole("link", { name, exact: true });
    await expect(link).toHaveAttribute("href", `https://${host}`);
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toHaveAttribute("rel", "noopener noreferrer");
  }
});

test("a link that was never made leads to no signal", async ({ page }) => {
  const response = await page.goto("/go/example.com/never-made");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "No signal" })).toBeVisible();
});

test("links in a project redirect, count people apart from bots, and turn off", async ({ page, request }) => {
  await signIn(page);
  await page.goto("/studio/links");
  const name = `Launch ${Date.now()}`;
  await page.getByLabel("Project name").fill(name);
  await page.getByRole("button", { name: "Create project" }).click();
  await expect(page.getByRole("heading", { name, level: 1 })).toBeVisible();

  const target = `https://example.com/${name.replace(" ", "-")}?ref=test`;
  const slug = `example.com/${name.replace(" ", "-")}`;
  for (const label of ["LinkedIn", "Resume"]) {
    await page.getByLabel("Where it goes").fill(target);
    await page.getByLabel("Label").fill(label);
    await expect(page.locator(".studio-form .meta")).toContainText(`/go/${slug}`);
    await page.getByRole("button", { name: "Create link" }).click();
    await expect(page.getByRole("row", { name: label })).toBeVisible();
    await expect(page.getByLabel("Where it goes")).toHaveValue("");
  }
  await expect(page.getByRole("row", { name: "Resume" })).toContainText(`/go/${slug}-2`);

  await page.getByLabel("Where it goes").fill("javascript:alert(1)");
  await page.getByRole("button", { name: "Create link" }).click();
  await expect(page.locator(".studio-error")).toHaveText("That isn't a web address I can send people to.");

  const visit = (path: string, ip: string, headers = BROWSER) =>
    request.get(path, { maxRedirects: 0, headers: { ...headers, "cf-connecting-ip": ip, "cf-ipcountry": "US" } });
  const first = await visit(`/go/${slug}`, "203.0.113.1");
  expect(first.status()).toBe(302);
  expect(first.headers().location).toBe(target);
  expect(first.headers()["cache-control"]).toContain("no-store");
  await visit(`/go/${slug.toUpperCase()}`, "203.0.113.1");
  await visit(`/go/${slug}`, "203.0.113.2");
  await visit(`/go/${slug}-2`, "203.0.113.3");
  await visit(`/go/${slug}`, "203.0.113.4", { "user-agent": "Slackbot-LinkExpanding 1.0" });

  const linkedIn = page.getByRole("row", { name: "LinkedIn" });
  await expect(async () => {
    await page.reload();
    await expect(linkedIn.getByRole("cell").nth(1)).toHaveText("3", { timeout: 500 });
  }).toPass();
  await expect(linkedIn.getByRole("cell").nth(2)).toHaveText("2");
  await expect(linkedIn.getByRole("cell").nth(3)).toHaveText("75%");
  await expect(page.locator(".stats")).toContainText("Bots ignored1");

  await page.getByRole("group", { name: /Clicks per day/ }).press("ArrowRight");
  await expect(page.locator(".chart-tooltip")).toContainText("3 LinkedIn");

  await page.setViewportSize({ width: 390, height: 800 });
  const overflow = await page.locator(".picture").evaluate((node) => node.scrollWidth - node.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  await page.setViewportSize({ width: 1280, height: 800 });

  await linkedIn.getByRole("button", { name: "Turn off" }).click();
  await expect(linkedIn).toContainText("(off)");
  expect((await visit(`/go/${slug}`, "203.0.113.1")).headers().location).toBe("/no-such-link");

  page.on("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Delete project" }).click();
  await expect(page).toHaveURL(/\/studio\/links$/);
  await expect(page.getByRole("link", { name })).toHaveCount(0);
  expect((await visit(`/go/${slug}-2`, "203.0.113.1")).headers().location).toBe("/no-such-link");

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/studio\/login$/);
  await page.goto("/studio/links");
  await expect(page).toHaveURL(/\/studio\/login$/);
});
