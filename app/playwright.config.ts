import { defineConfig } from "@playwright/test";

// The web server builds the e2e variant (NEXT_PUBLIC_E2E=1: adds the test-only /e2e-harness route)
// into out-e2e/ and serves it; the shipped out/ is left untouched.
// Browsers live on E: — set PLAYWRIGHT_BROWSERS_PATH=E:/playwright-browsers.
export default defineConfig({
  testDir: "e2e",
  timeout: 120_000,
  fullyParallel: true,
  reporter: [["list"]],
  use: {
    baseURL: "http://localhost:4322",
    browserName: "chromium",
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 2,
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "phone-360", use: { viewport: { width: 360, height: 800 } } },
    { name: "phone-412", use: { viewport: { width: 412, height: 915 } } },
  ],
  webServer: {
    command: "npx next build && npx -y serve out-e2e -l 4322",
    env: { NEXT_PUBLIC_E2E: "1" },
    url: "http://localhost:4322",
    reuseExistingServer: false,
    timeout: 300_000,
  },
});
