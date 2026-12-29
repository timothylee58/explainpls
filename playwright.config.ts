import { defineConfig } from "@playwright/test";
// Keep browser tests isolated from the developer's configured Convex deployment.
const baseURL = "http://127.0.0.1:5174";
export default defineConfig({
  testDir: "tests",
  outputDir: ".test-results/output",
  use: {
    baseURL,
    launchOptions: {
      args: [
        "--use-fake-device-for-media-stream",
        "--use-fake-ui-for-media-stream",
      ],
    },
  },
  webServer: {
    command: "npm run dev -- --host 127.0.0.1 --port 5174 --strictPort",
    url: baseURL,
    env: { VITE_CONVEX_URL: baseURL },
  },
});
