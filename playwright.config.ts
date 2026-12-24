import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  outputDir: ".test-results/output",
  use: {
    baseURL: "http://127.0.0.1:5173",
    launchOptions: {
      args: [
        "--use-fake-device-for-media-stream",
        "--use-fake-ui-for-media-stream",
      ],
    },
  },
  webServer: {
    command: "npm run dev -- --host 127.0.0.1 --strictPort",
    url: "http://127.0.0.1:5173",
    reuseExistingServer: true,
  },
});
