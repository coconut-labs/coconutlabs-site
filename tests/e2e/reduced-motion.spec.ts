import { expect, test } from "@playwright/test";
import { SEED } from "../preview";

test("reduced motion route walk", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("button", { name: "Menu" }).click();
  await page
    .getByRole("navigation", { name: "Primary" })
    .getByRole("link", { name: "All evidence", exact: true })
    .click();
  await expect(page.getByRole("heading", { name: "Evidence" })).toBeVisible();
});

test("reduced motion: every scene is complete before it is scrolled to", async ({ page }) => {
  test.skip(SEED !== "1", "seed 1's scenes");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator(".scene")).toHaveCount(5);
  await expect(page.locator("[data-seen]")).toHaveCount(0);
  // The reading changes at once instead of counting.
  await page.getByText("No limit", { exact: true }).click();
  await expect(page.locator(".gauge-value")).toHaveText("81.5");
});
