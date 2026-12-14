import { defineConfig } from "@playwright/test";
const pages = process.env.TEST_PAGES === "1";
const baseURL = pages
  ? "http://127.0.0.1:4173/dinosaur/"
  : "http://127.0.0.1:5173/";
export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.spec.ts",
  timeout: 60000,
  use: {
    baseURL,
    hasTouch: true,
    viewport: { width: 1024, height: 768 },
  },
  projects: [
    { name: "chromium", use: { browserName: "chromium" } },
    { name: "webkit", use: { browserName: "webkit" } },
  ],
  webServer: {
    command: pages
      ? "npm run preview -- --base /dinosaur/ --host 127.0.0.1 --strictPort"
      : "npm run dev -- --host 127.0.0.1 --strictPort",
    url: baseURL,
    reuseExistingServer: !pages,
  },
});
