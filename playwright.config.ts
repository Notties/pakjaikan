import { defineConfig, devices } from "@playwright/test";

const baseURL = "http://127.0.0.1:4173";

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  reporter: "list",
  use: { baseURL },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "phone", use: { ...devices["Pixel 7"] } },
  ],
  // Tests run against the real build, so build first.
  webServer: {
    command: "bun run start --hostname 127.0.0.1 --port 4173",
    url: `${baseURL}/en`,
    reuseExistingServer: true,
  },
});
