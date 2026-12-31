import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

/* Seed 2's home page with motion on, which the rest of the suite never has. */
test.skip(process.env.SEED !== "2", "seed 2 only");

const STEPS = ["hero-title", "layers-title", "husk-title", "shell-title", "flesh-title", "water-title"];

const stage = (page: Page) => page.locator(".stage");
const live = async (page: Page, path = "/") => {
  await page.goto(path);
  await expect(stage(page)).toHaveAttribute("data-live", "yes", { timeout: 20_000 });
};
const toStep = (page: Page, i: number) =>
  page.evaluate((n) => {
    const step = document.querySelectorAll(".stage-steps > *")[n]!;
    const header = document.querySelector("header")!.getBoundingClientRect().height;
    window.scrollTo({ top: step.getBoundingClientRect().top + window.scrollY - header, behavior: "instant" });
  }, i);

test("the film follows the page down and back up", async ({ page }) => {
  await live(page);
  const frame = async () => Number(await stage(page).getAttribute("data-film"));
  const rest = [0, 42, 58, 72, 84, 95];
  for (const i of [1, 2, 3, 4, 5, 3, 1]) {
    await toStep(page, i);
    await expect.poll(frame, { timeout: 15_000 }).toBe(rest[i]!);
    await expect(page.locator(`#${STEPS[i]}`)).toBeInViewport();
  }
});

test("a link straight to a step lands on it", async ({ page }) => {
  await live(page, "/#water");
  await expect(page.locator("#water-title")).toBeInViewport();
  await expect.poll(() => page.locator(".stage").getAttribute("data-step"), { timeout: 15_000 }).toBe("5");
});

test("the four names go to their layers", async ({ page }) => {
  await live(page);
  await toStep(page, 1);
  await page.getByRole("link", { name: "Flesh mlxd" }).click();
  await expect(page.locator("#flesh-title")).toBeInViewport();
});

test("the theme button changes the ground under the film", async ({ page }) => {
  await live(page);
  await toStep(page, 2);
  await expect(stage(page)).toHaveAttribute("data-step", "2");
  const ground = () => stage(page).evaluate((el) => getComputedStyle(el).backgroundColor);
  await page.waitForTimeout(900);
  const before = await ground();
  await page.getByTestId("theme-toggle").click();
  await expect.poll(ground).not.toBe(before);
});

test("words can be read at every step, in both themes", async ({ page }) => {
  test.slow();
  for (const scheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    await live(page);
    for (let i = 0; i < STEPS.length; i++) {
      await toStep(page, i);
      await expect(stage(page)).toHaveAttribute("data-step", String(i));
      await page.waitForTimeout(1300);
      const { violations } = await new AxeBuilder({ page }).include(`section[aria-labelledby="${STEPS[i]}"]`).analyze();
      expect(violations.map((v) => `${scheme} ${STEPS[i]}: ${v.id} ${v.nodes[0]?.failureSummary}`)).toEqual([]);
    }
  }
});

test.describe("no film", () => {
  const stills = async (page: Page) => {
    for (let i = 0; i < STEPS.length; i++) {
      await page.locator(`#${STEPS[i]}`).scrollIntoViewIfNeeded();
      await expect(page.locator(`#${STEPS[i]}`)).toBeVisible();
    }
    const shown = await page.locator(".step-still").evaluateAll((all) =>
      all.filter((i) => getComputedStyle(i).visibility === "visible" && getComputedStyle(i).display !== "none").length,
    );
    expect(shown).toBeGreaterThanOrEqual(5);
    await expect(stage(page)).not.toHaveAttribute("data-live");
  };

  test("reduced motion gets stills, and none of the film's bytes", async ({ page }) => {
    const film: string[] = [];
    page.on("request", (r) => r.url().includes("/film/") && film.push(r.url()));
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await stills(page);
    expect(film).toEqual([]);
  });

  test("so does a reader who asked to save data", async ({ page }) => {
    const film: string[] = [];
    page.on("request", (r) => r.url().includes("/film/") && film.push(r.url()));
    await page.addInitScript(() => Object.defineProperty(navigator, "connection", { value: { saveData: true }, configurable: true }));
    await page.goto("/");
    await stills(page);
    expect(film).toEqual([]);
  });

  test("and one whose film never arrives, or cannot be decoded", async ({ page }) => {
    await page.route("**/film/**", (r) => r.fulfill({ status: 200, contentType: "image/avif", body: "not a picture" }));
    await page.goto("/");
    await page.waitForTimeout(1500);
    await stills(page);
  });
});

test("a visitor who does not scroll is not sent the whole film", async ({ page }) => {
  let n = 0;
  page.on("request", (r) => r.url().includes("/film/") && n++);
  await live(page);
  await page.waitForTimeout(2500);
  expect(n).toBeGreaterThan(10);
  expect(n).toBeLessThan(45);
});

test.describe("phone", () => {
  test.use({ viewport: { width: 390, height: 664 } });

  test("keeps the picture above the words, and nothing scrolls sideways", async ({ page }) => {
    await live(page);
    for (const i of [0, 2, 3, 5]) {
      await toStep(page, i);
      await expect(stage(page)).toHaveAttribute("data-step", String(i));
      const film = (await page.locator(".stage-film").boundingBox())!;
      const title = (await page.locator(`#${STEPS[i]}`).boundingBox())!;
      expect(title.y).toBeGreaterThanOrEqual(film.y + film.height - 1);
      expect(title.y).toBeLessThan(664 - 40);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  });
});
