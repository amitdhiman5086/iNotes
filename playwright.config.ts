import { defineConfig, devices } from "@playwright/test";
import {
  E2E_LOCAL_PORT,
  VERCEL_BYPASS_COOKIE_HEADER,
  VERCEL_BYPASS_HEADER,
  getE2EEnv,
  isLocalBaseURL,
} from "./tests/e2e/support/env";
import { ROUTES } from "./src/config/constants";

const { baseURL, bypassSecret } = getE2EEnv();

export default defineConfig({
  testDir: "tests/e2e",
  retries: 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL,
    extraHTTPHeaders: bypassSecret
      ? {
          [VERCEL_BYPASS_HEADER]: bypassSecret,
          [VERCEL_BYPASS_COOKIE_HEADER]: "true",
        }
      : undefined,
  },
  projects: [
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } },
    },
    {
      name: "mobile",
      use: { ...devices["Pixel 7"], viewport: { width: 390, height: 844 } },
    },
  ],
  webServer: isLocalBaseURL(baseURL)
    ? {
        command: `npx next dev -p ${E2E_LOCAL_PORT}`,
        url: `${baseURL}${ROUTES.apiHealth}`,
        reuseExistingServer: true,
        timeout: 120_000,
      }
    : undefined,
});
