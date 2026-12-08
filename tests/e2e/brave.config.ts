import path from "node:path";
import { defineConfig, devices } from "@playwright/test";

const ROOT_DIR = path.resolve(__dirname, "../..");

export default defineConfig({
  testDir: ".",
  testMatch: "panels-rbac.spec.ts",
  fullyParallel: false,
  workers: 1,
  timeout: 60_000,
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:4415",
    launchOptions: {
      executablePath:
        "C:\\Program Files\\BraveSoftware\\Brave-Browser\\Application\\brave.exe",
    },
  },
  projects: [
    {
      name: "brave",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: "node node_modules/next/dist/bin/next start -H 127.0.0.1 -p 4415",
    cwd: ROOT_DIR,
    url: "http://127.0.0.1:4415/robots.txt",
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
    env: {
      NO_PROXY: "127.0.0.1,localhost",
      no_proxy: "127.0.0.1,localhost",
    },
  },
});
