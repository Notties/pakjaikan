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
    // The two above have no graphics card, so they see the still page. This one
    // asks for the real card, for the tests that need the fog to flow.
    {
      name: "fog",
      grep: /@fog/,
      use: {
        ...devices["Desktop Chrome"],
        launchOptions: { args: ["--enable-gpu", "--ignore-gpu-blocklist"] },
      },
    },
  ],
  // Tests run against the real static export, so build first.
  webServer: {
    command: "bun run preview",
    url: `${baseURL}/en/`,
    reuseExistingServer: true,
  },
});
