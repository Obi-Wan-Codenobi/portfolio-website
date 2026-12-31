import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;
export const STUDIO_PASSWORD = "e2e-only-password";
export const STUDIO_API_TOKEN = "e2e-only-api-token-that-is-long-enough";
export const STUDIO_SECRET = "e2e-only-secret-that-is-long-enough";
export const DATABASE_URL = process.env.TEST_DATABASE_URL ?? "postgres://postgres:postgres@localhost:5433/postgres";

export default defineConfig({
  testDir: "e2e",
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 1 : undefined,
  use: { ...devices["Desktop Chrome"], baseURL: `http://localhost:${PORT}`, screenshot: "only-on-failure" },
  webServer: {
    command: `npm run build && npm start -- --port ${PORT}`,
    url: `http://localhost:${PORT}`,
    timeout: 180_000,
    env: {
      DATABASE_URL,
      STUDIO_PASSWORD,
      STUDIO_API_TOKEN,
      STUDIO_SECRET,
    },
  },
});
