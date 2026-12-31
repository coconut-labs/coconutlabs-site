import { expect, type Page, test } from "@playwright/test";
import { live, stage, toStep } from "./helpers";

/* No picture is ever shown larger than it is, on a laptop with a fine screen or
   on a 4K monitor: at rest, and while it is held. `data-sharp` is what was drawn
   from over what was drawn, both in screen pixels. */
const seed = process.env.SEED ?? "1";

const SCREENS = [
  { name: "a 3456 px laptop", viewport: { width: 1728, height: 1000 }, deviceScaleFactor: 2 },
  { name: "a 4K monitor", viewport: { width: 3840, height: 2000 }, deviceScaleFactor: 1 },
];
const HOLDERS = ".specimen-tile, .room-ring, .scene-ring";

const enough = (s: string | null) => {
  const [from, to] = (s ?? "0/1").split("/").map(Number);
  return from! / to!;
};

/** Every loaded picture in the window that is on show, as rendered over shown. */
const pictures = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLImageElement>("main img")]
      .filter((i) => {
        const b = i.getBoundingClientRect();
        const css = getComputedStyle(i);
        return b.width > 0 && b.bottom > 0 && b.top < window.innerHeight && css.visibility === "visible" && /\/(still|brand)\//.test(i.currentSrc);
      })
      .map((i) => ({ src: i.currentSrc.split("/").pop()!, part: Number(/-(\d+)\.\w+$/.exec(i.currentSrc)?.[1]) / (Math.min(i.clientWidth, i.clientHeight) * window.devicePixelRatio) })),
  );

for (const { name, ...screen } of SCREENS) {
  test.describe(name, () => {
    test.skip(({ browserName }) => browserName !== "chromium", "the sizes are the same everywhere");
    test.use(screen);

    for (const path of ["/projects", "/projects/ironwright", "/projects/mlxd", "/there-is-no-such-page"]) {
      test(`${path} is sharp at rest and in the hand`, async ({ page }) => {
        test.slow();
        await page.goto(path);
        const holder = page.locator(HOLDERS).first();
        await holder.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
        const thing = holder.locator("[data-turns]").first();
        await expect(thing).toHaveCount(1, { timeout: 25_000 });
        for (const p of await pictures(page)) expect(p.part, p.src).toBeGreaterThanOrEqual(1);
        // A drawing has no pixels.
        if ((await thing.getAttribute("class"))?.includes("turned")) return;
        const box = (await holder.boundingBox())!;
        const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
        await page.mouse.move(x, y);
        await page.mouse.down();
        for (const by of [0.15, 0.4, -0.3]) {
          await page.mouse.move(x + box.width * by, y, { steps: 6 });
          await expect.poll(async () => enough(await thing.getAttribute("data-sharp")), { message: `held at ${by}` }).toBeGreaterThanOrEqual(1);
        }
        await page.mouse.up();
      });
    }

    test("so is the home page, at every step", async ({ page }) => {
      test.slow();
      if (seed === "1") {
        await page.goto("/");
        for (let i = 0; i < 5; i++) {
          const ring = page.locator(".scene-ring").nth(i);
          await ring.evaluate((el) => window.scrollTo({ top: el.closest<HTMLElement>(".scene")!.offsetTop, behavior: "instant" }));
          const thing = ring.locator(".turntable");
          if (!(await thing.count())) continue;
          await page.mouse.move(400 + i * 20, 400);
          await expect.poll(async () => enough(await thing.getAttribute("data-sharp")), { message: `ring ${i}`, timeout: 25_000 }).toBeGreaterThanOrEqual(1);
          for (const p of await pictures(page)) expect(p.part, p.src).toBeGreaterThanOrEqual(1);
        }
        return;
      }
      await live(page);
      const { width, height } = page.viewportSize()!;
      const [x, y] = [width * 0.72, height * 0.5];
      for (let i = 0; i < (await page.locator(".stage-steps > *").count()); i++) {
        await toStep(page, i);
        await expect(stage(page)).toHaveAttribute("data-step", String(i));
        await page.mouse.move(x, y);
        const sharp = async () => enough(await stage(page).getAttribute("data-sharp"));
        await expect.poll(sharp, { message: `step ${i}`, timeout: 25_000 }).toBeGreaterThanOrEqual(1);
        await page.mouse.down();
        await page.mouse.move(x - width * 0.12, y, { steps: 10 });
        await page.waitForTimeout(500);
        await expect.poll(sharp, { message: `step ${i}, held`, timeout: 25_000 }).toBeGreaterThanOrEqual(1);
        await page.mouse.up();
        await page.waitForTimeout(700);
      }
    });
  });
}
