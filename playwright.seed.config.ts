import { defineConfig, devices } from "@playwright/test";

/* The same tests against one brand seed, as it is uploaded: static files with
   Cloudflare's rules for them.

     node scripts/rebrand-deploy.mjs seed 2 --dry
     SEED=2 npx playwright test -c playwright.seed.config.ts

   BASE_URL=https://rebrand.coconutlabs.org runs them against the live one. */
process.env.STATIC_PREVIEW = "1"; // tests/preview.ts
const seed = process.env.SEED ?? "1";
const live = process.env.BASE_URL;
const port = 4300 + Number(seed);
const base = live ?? `http://127.0.0.1:${port}`;
const reduced = { contextOptions: { reducedMotion: "reduce" as const } };

export default defineConfig({
  testDir: "./tests",
  timeout: 40_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  workers: live ? 4 : undefined,
  reporter: "list",
  use: {
    baseURL: base,
    trace: "retain-on-failure",
    storageState: {
      cookies: [
        { name: "seed", value: seed, domain: new URL(base).hostname, path: "/", expires: -1, httpOnly: false, secure: false, sameSite: "Lax" },
      ],
      origins: [],
    },
  },
  projects: [
    // What only the coconutlabs.org build has: seed 1's home page, and headers
    // and redirects that the preview's router answers for.
    { name: "chromium", testDir: "./tests/e2e", testIgnore: seed === "1" ? [] : ["home.spec.ts", "brand.spec.ts"], use: { ...devices["Desktop Chrome"], ...reduced } },
    { name: "stage", testDir: "./tests/seeds", use: { ...devices["Desktop Chrome"] } },
    { name: "stage-firefox", testDir: "./tests/seeds", use: { ...devices["Desktop Firefox"] } },
    { name: "stage-webkit", testDir: "./tests/seeds", use: { ...devices["Desktop Safari"] } },
  ],
  webServer: live
    ? undefined
    : { command: `node scripts/serve-static.mjs out ${port} ${seed}`, url: base, reuseExistingServer: false, timeout: 20_000 },
});
