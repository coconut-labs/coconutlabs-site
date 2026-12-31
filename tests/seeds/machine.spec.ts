import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { live, stage, stills, toStep } from "./helpers";

/* Seed 3's home page: a live 3D model, so it needs WebGL, which every browser
   here has. */
test.skip(process.env.SEED !== "3", "seed 3 only");
test.slow();

const STEPS = ["hero-title", "drum-title", "gate-title", "wheel-title", "count-title"];

test("the machine runs, and the page moves down it", async ({ page }) => {
  await live(page);
  for (const i of [1, 2, 3, 4, 2, 0]) {
    await toStep(page, i);
    await expect(stage(page)).toHaveAttribute("data-step", String(i));
    await expect(page.locator(`#${STEPS[i]}`)).toBeInViewport();
  }
});

test("the gate refuses marbles with the limit on, and stops when it is off", async ({ page }) => {
  await live(page);
  await toStep(page, 2);
  const refused = async () => Number(await stage(page).getAttribute("data-refused"));
  const at = await refused();
  await expect.poll(refused, { timeout: 40_000 }).toBeGreaterThan(at);
  await expect(page.getByText("61.5 ms")).toBeVisible();

  await page.getByText("No limit", { exact: true }).click();
  await expect(page.getByText("81.5 ms")).toBeVisible();
  await expect(page.getByText("61.5 ms")).toHaveCount(0);
  await page.waitForTimeout(400);
  const off = await refused();
  await page.waitForTimeout(4000);
  expect(await refused()).toBe(off);
});

test("it can be turned by hand, and turns back", async ({ page }) => {
  await live(page);
  const turned = async () => Math.abs(Number(await stage(page).getAttribute("data-turned")));
  const { width, height } = page.viewportSize()!;
  await page.mouse.move(width * 0.75, height * 0.5);
  await page.mouse.down();
  await page.mouse.move(width * 0.55, height * 0.5, { steps: 6 });
  await expect.poll(turned).toBeGreaterThan(0.5);
  await page.mouse.up();
  await expect.poll(turned, { timeout: 20_000 }).toBeLessThan(0.1);
});

test("a link straight to a step lands on it", async ({ page }) => {
  await live(page, "/#wheel");
  await expect(page.locator("#wheel-title")).toBeInViewport();
  await expect(stage(page)).toHaveAttribute("data-step", "3");
});

test("words can be read at every step, in both themes", async ({ page }) => {
  for (const scheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    await live(page);
    for (let i = 0; i < STEPS.length; i++) {
      await toStep(page, i);
      await expect(stage(page)).toHaveAttribute("data-step", String(i));
      await page.waitForTimeout(1000);
      const { violations } = await new AxeBuilder({ page }).include(`section[aria-labelledby="${STEPS[i]}"]`).analyze();
      expect(violations.map((v) => `${scheme} ${STEPS[i]}: ${v.id} ${v.nodes[0]?.failureSummary}`)).toEqual([]);
    }
  }
});

test("reduced motion gets stills and no 3D code, and the switch still swaps the number", async ({ page }) => {
  const sent: string[] = [];
  page.on("request", (r) => /machine\.glb|track\.json/.test(r.url()) && sent.push(r.url()));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await stills(page, STEPS, 5);
  await page.getByText("No limit", { exact: true }).click();
  await expect(page.getByText("81.5 ms")).toBeVisible();
  expect(sent).toEqual([]);
});

test("a browser without WebGL gets the stills", async ({ page }) => {
  await page.addInitScript(() => {
    const was = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) {
      return kind.startsWith("webgl") ? null : (was as (...a: unknown[]) => unknown).call(this, kind, ...rest);
    } as typeof was;
  });
  await page.goto("/");
  await page.waitForTimeout(2500);
  await stills(page, STEPS, 5);
});

test("so does one that would draw it without a graphics card", async ({ browserName, playwright, baseURL }) => {
  test.skip(browserName !== "chromium", "only Chromium can be started without one");
  const browser = await playwright.chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const page = await browser.newPage({ baseURL, storageState: { cookies: [{ name: "seed", value: "3", domain: new URL(baseURL!).hostname, path: "/", expires: -1, httpOnly: false, secure: false, sameSite: "Lax" }], origins: [] } });
  await page.goto("/");
  await page.waitForTimeout(2500);
  await stills(page, STEPS, 5);
  await browser.close();
});

test("and so does one that cannot load the model", async ({ page }) => {
  await page.route("**/machine.glb", (r) => r.abort());
  await page.goto("/");
  await page.waitForTimeout(2500);
  await stills(page, STEPS, 5);
});

test.describe("phone", () => {
  test.use({ viewport: { width: 390, height: 664 } });

  test("keeps the machine above the words, and nothing scrolls sideways", async ({ page }) => {
    await live(page);
    for (const i of [0, 2, 4]) {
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
