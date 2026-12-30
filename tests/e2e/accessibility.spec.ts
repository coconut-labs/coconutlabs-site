import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const routes = [
  "/",
  "/evidence",
  "/evidence/benchmarks",
  "/evidence/tenant-fairness-on-shared-inference",
  "/evidence/one-noisy-tenant-on-a-mac",
  "/work",
  "/papers",
  "/podcasts",
  "/evidence/2026-in-review",
  "/projects/kvwarden",
  "/projects/mlxd",
  "/projects/coconut-os",
  "/projects/silent-data-regression-guardrail",
  "/projects/risk-hotpath",
  "/projects/point-in-time-correctness",
  "/projects/silent-cache-miss",
  "/projects/columnar-scan-bytes-guardrail",
  "/projects/ingestion-data-contract",
  "/projects/latent-diffusion",
  "/projects/carescribe",
  "/projects/ironwright",
  "/projects/ironwright/demo",
  "/projects/gallery",
  "/projects/agentic-mlops",
  "/about",
  "/contact",
  "/colophon",
  "/drawings",
];

for (const route of routes) {
  test(`axe scan ${route}`, async ({ page }) => {
    await page.goto(route);
    const results = await new AxeBuilder({ page }).disableRules(["color-contrast"]).analyze();
    expect(results.violations).toEqual([]);
  });
}
