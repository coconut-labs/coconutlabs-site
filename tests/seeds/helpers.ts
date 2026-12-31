import { expect, type Page } from "@playwright/test";

export const stage = (page: Page) => page.locator(".stage");

export async function live(page: Page, path = "/") {
  await page.goto(path);
  await expect(stage(page)).toHaveAttribute("data-live", "yes", { timeout: 25_000 });
}

export const toStep = (page: Page, i: number) =>
  page.evaluate((n) => {
    const step = document.querySelectorAll(".stage-steps > *")[n]!;
    const header = document.querySelector("header")!.getBoundingClientRect().height;
    window.scrollTo({ top: step.getBoundingClientRect().top + window.scrollY - header, behavior: "instant" });
  }, i);

/** No film, no model: the words and their stills are all there. */
export async function stills(page: Page, steps: string[], least: number) {
  for (const id of steps) {
    await page.locator(`#${id}`).scrollIntoViewIfNeeded();
    await expect(page.locator(`#${id}`)).toBeVisible();
  }
  // They load as they come into view, so give the last one time to arrive.
  const shown = () =>
    page.locator(".step-still").evaluateAll(
      (all) =>
        (all as HTMLImageElement[]).filter((i) => {
          const css = getComputedStyle(i);
          return css.visibility === "visible" && css.display !== "none" && i.naturalWidth > 0;
        }).length,
    );
  await expect.poll(shown).toBeGreaterThanOrEqual(least);
  await expect(stage(page)).not.toHaveAttribute("data-live");
}
