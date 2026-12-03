import { defineConfig } from "@playwright/test";

// Run `npm run build` first: the web server serves the static export in `out/`.
// Browsers live on E: — set PLAYWRIGHT_BROWSERS_PATH=E:/playwright-browsers.
export default defineConfig({
  testDir: "e2e",
  timeout: 120_000,
  fullyParallel: true,
  reporter: [["list"]],
  use: {
    baseURL: "http://localhost:4321",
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
    command: "npx -y serve out -l 4321",
    url: "http://localhost:4321",
    reuseExistingServer: true,
    timeout: 60_000,
  },
});
