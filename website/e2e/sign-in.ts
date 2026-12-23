import { expect, type Page } from "@playwright/test";
import { STUDIO_PASSWORD } from "../playwright.config";

export async function signIn(page: Page) {
  await page.goto("/studio");
  await expect(page).toHaveURL(/\/studio\/login$/);
  await page.getByLabel("Password").fill(STUDIO_PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL(/\/studio(?!\/login)/);
}
