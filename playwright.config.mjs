import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests/browser",
  workers: 2,
  timeout: 30000,
  use: { baseURL: "http://127.0.0.1:3017", browserName: "chromium", headless: true },
  webServer: { command: "node tests/serve.mjs 3017", url: "http://127.0.0.1:3017", reuseExistingServer: true },
  projects: [
    { name: "phone", use: { viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 } },
    { name: "laptop", use: { viewport: { width: 1440, height: 900 } } },
  ],
});
