import { expect, type Locator, type Page, test } from "@playwright/test";
import sharp from "sharp";
import { live, stage, toStep } from "./helpers";

/* Every object on every page answers a hand, in every seed. What is compared is
   the picture on the screen: a data attribute can change over a dead canvas. */
const seed = process.env.SEED ?? "1";

const PAGES: [path: string, objects: number][] = [
  ["/projects", 5],
  ["/projects/ironwright", 1],
  ["/projects/kvwarden", 1],
  ["/projects/mlxd", 1],
  ["/projects/coconut-os", 1],
  ["/there-is-no-such-page", 1],
];
const HOLDERS = ".specimen-tile, .room-ring, .scene-ring";

/** The share of an area that is not the same colour in two pictures of it. */
async function changed(a: Buffer, b: Buffer): Promise<number> {
  const [x, y] = await Promise.all([a, b].map((i) => sharp(i).removeAlpha().resize(160, 160, { fit: "fill" }).raw().toBuffer()));
  let n = 0;
  for (let i = 0; i < x!.length; i += 3) {
    if (Math.abs(x![i]! - y![i]!) + Math.abs(x![i + 1]! - y![i + 1]!) + Math.abs(x![i + 2]! - y![i + 2]!) > 24) n++;
  }
  return n / (x!.length / 3);
}

async function drag(page: Page, area: { x: number; y: number; width: number; height: number }, by: number) {
  const y = area.y + area.height / 2;
  const x = area.x + area.width / 2;
  await page.mouse.move(x, y);
  await page.waitForTimeout(700);
  await page.mouse.down();
  await page.mouse.move(x + by, y, { steps: 8 });
}

const turnOf = (l: Locator) => async () => Number(await l.getAttribute("data-turn"));

for (const [path, objects] of PAGES) {
  test(`${path}: everything on it turns in the hand, and turns back`, async ({ page }) => {
    test.slow();
    await page.goto(path);
    const holders = page.locator(HOLDERS);
    await expect(holders).toHaveCount(objects);
    for (let i = 0; i < objects; i++) {
      const holder = holders.nth(i);
      await holder.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
      const thing = holder.locator("[data-turns]").first();
      await expect(thing).toHaveCount(1, { timeout: 25_000 });
      const box = (await holder.boundingBox())!;
      const shot = () => page.screenshot({ clip: box });

      await drag(page, box, 0);
      const front = await turnOf(thing)();
      const before = await shot();
      await page.mouse.up();
      await drag(page, box, box.width * 0.5);
      await expect.poll(turnOf(thing)).toBeGreaterThan(front + 0.4);
      const after = await shot();
      const share = await changed(before, after);
      expect(share, `${path} object ${i}`).toBeGreaterThan(0.03);
      await page.mouse.up();
      // It leans to the pointer, so that has to be back where it was too.
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await expect.poll(async () => Math.abs((await turnOf(thing)()) - front)).toBeLessThan(0.05);
    }
  });
}

test("the tile's name is still a link", async ({ page }) => {
  await page.goto("/projects");
  await page.getByRole("heading", { name: "KVWarden" }).getByRole("link").click();
  await expect(page).toHaveURL(/\/projects\/kvwarden$/);
});

test("things lean to the pointer without being touched", async ({ page }) => {
  await page.goto("/projects/mlxd");
  const thing = page.locator("[data-turns]").first();
  await expect(thing).toHaveCount(1, { timeout: 25_000 });
  const { width } = page.viewportSize()!;
  await page.mouse.move(width * 0.95, 300);
  await expect.poll(turnOf(thing)).toBeGreaterThan(0.3);
  await page.mouse.move(width * 0.05, 300);
  await expect.poll(turnOf(thing)).toBeLessThan(-0.3);
});

test("reduced motion: nothing turns, and none of it is sent", async ({ page }) => {
  const sent: string[] = [];
  page.on("request", (r) => /\/turn\/|machine\.glb/.test(r.url()) && sent.push(r.url()));
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const path of ["/projects", "/projects/ironwright"]) {
    await page.goto(path);
    await page.mouse.move(1000, 300);
    await page.waitForTimeout(1200);
    await expect(page.locator("[data-turns]")).toHaveCount(0);
  }
  expect(sent).toEqual([]);
});

test.describe("seed 1 at home", () => {
  test.skip(seed !== "1", "seed 1 only");

  test("one ring in five materials: they turn as one, so the cut between two still lines up", async ({ page }) => {
    test.slow();
    await page.goto("/");
    await expect(page.locator(".scene-ring")).toHaveCount(5);
    const { width, height } = page.viewportSize()!;
    for (let i = 0; i < 5; i++) {
      const at = i + (i < 4 ? 0.4 : 0);
      await page.evaluate((n) => {
        const s = document.querySelectorAll<HTMLElement>(".scene")[Math.floor(n)]!;
        window.scrollTo({ top: s.offsetTop + s.offsetHeight * (n % 1), behavior: "instant" });
      }, at);
      const ring = page.locator(".scene-ring").nth(i);
      await expect(ring.locator("[data-turns]").first()).toHaveCount(1, { timeout: 25_000 });
      const clip = { x: width * 0.45, y: 80, width: width * 0.45, height: height - 160 };
      await drag(page, clip, 0);
      const before = await page.screenshot({ clip });
      await page.mouse.up();
      await drag(page, clip, 220);
      await page.waitForTimeout(400);
      expect(await changed(before, await page.screenshot({ clip }))).toBeGreaterThan(0.03);
      const turns = await page.locator(".scene [data-turns]").evaluateAll((all) =>
        (all as HTMLElement[])
          .filter((el) => {
            const b = el.closest(".scene")!.getBoundingClientRect();
            return b.bottom > 90 && b.top < window.innerHeight - 90;
          })
          .map((el) => el.dataset.turn),
      );
      expect(new Set(turns).size, turns.join()).toBe(1);
      await page.mouse.up();
    }
  });
});

test.describe("a staged home page", () => {
  test.skip(seed === "1", "seeds 2 and up");

  test("the picture can be pulled at every step, and comes back", async ({ page }) => {
    test.slow();
    await live(page);
    const { width, height } = page.viewportSize()!;
    const clip = { x: width * 0.5, y: 80, width: width * 0.48, height: height - 160 };
    const steps = await page.locator(".stage-steps > *").count();
    for (let i = 0; i < steps; i++) {
      await toStep(page, i);
      await expect(stage(page)).toHaveAttribute("data-step", String(i));
      await page.waitForTimeout(900);
      await drag(page, clip, 0);
      const before = await page.screenshot({ clip });
      await page.mouse.up();
      await drag(page, clip, -260);
      await page.waitForTimeout(700);
      expect(await changed(before, await page.screenshot({ clip })), `step ${i}`).toBeGreaterThan(0.08);
      await page.mouse.up();
      await page.waitForTimeout(500);
    }
  });
});

test.describe("a finger", () => {
  test.use({ viewport: { width: 390, height: 664 }, hasTouch: true });

  test("turns it by going sideways, and scrolls the page by going up", async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "only Chromium can be sent real touches");
    await page.goto(seed === "1" ? "/" : "/projects/ironwright");
    // The first one on the page, not the first one ready.
    const thing = page.locator(HOLDERS).first().locator("[data-turns]").first();
    await expect(thing).toHaveCount(1, { timeout: 25_000 });
    const box = (await thing.boundingBox())!;
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    const cdp = await page.context().newCDPSession(page);
    const swipe = async (dx: number, dy: number) => {
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
      for (let i = 1; i <= 10; i++) {
        await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x + (dx * i) / 10, y: y + (dy * i) / 10 }] });
        await page.waitForTimeout(20);
      }
      await page.waitForTimeout(200);
      const turn = await turnOf(thing)();
      const top = await page.evaluate(() => window.scrollY);
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      return { turn, top };
    };
    const across = await swipe(120, 4);
    expect(across.turn).toBeGreaterThan(0.4);
    expect(across.top).toBe(0);
    await expect.poll(async () => Math.abs(await turnOf(thing)())).toBeLessThan(0.05);
    const up = await swipe(4, -140);
    expect(up.top).toBeGreaterThan(80);
  });
});
