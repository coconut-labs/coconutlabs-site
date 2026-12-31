import { expect, test } from "@playwright/test";

test("home opens on the lab, then one scene per project", async ({ page }) => {
  await page.goto("/");
  const main = page.getByRole("main");

  await expect(page.getByRole("heading", { level: 1, name: "Software, cut open." })).toBeVisible();
  await expect(main.getByText(/Coconut Labs builds tools for old data/)).toBeVisible();
  await expect(main.getByText(/commits this week/i)).toBeVisible();
  await expect(main.getByRole("link", { name: "Read the latest result" })).toHaveAttribute("href", /^\/evidence\//);

  const scenes = page.locator(".scene");
  await expect(scenes).toHaveCount(5);
  for (const name of ["Ironwright", /^KVWarden/, /^mlxd/, "The smaller pieces run right here."]) {
    await expect(main.getByRole("heading", { level: 2, name })).toBeVisible();
  }
});

test("each measured scene carries its state and its regime", async ({ page }) => {
  await page.goto("/");
  const kv = page.locator(".scene", { hasText: "KVWarden limits" });
  await expect(kv.getByText("released, v0.1.6 on PyPI")).toBeVisible();
  await expect(kv.getByText("1× A100, Llama-3.1-8B, vLLM 0.19.1, 300 s, first 10 s left out")).toBeVisible();
  await expect(kv.getByText("one run per arm, n=310 to 311")).toBeVisible();

  const mlxd = page.locator(".scene", { hasText: "mlxd decides" });
  await expect(mlxd.getByText("v0.1 built, not released")).toBeVisible();
  await expect(mlxd.getByText("one 60 s run per arm, n=12")).toBeVisible();
  await expect(mlxd.getByText(/43\.3 seconds/)).toBeVisible();
});

test("the KVWarden switch changes the reading, the words and the colour", async ({ page }) => {
  await page.goto("/");
  const kv = page.locator(".scene", { hasText: "KVWarden limits" });
  const gauge = kv.locator(".ring-gauge");
  await expect(kv.getByRole("radio", { name: "Limit per user" })).toBeChecked();
  await expect(gauge.locator(".tick[data-on]")).toHaveCount(62);
  await expect(gauge).toHaveAttribute("data-live", "");

  await kv.getByText("No limit", { exact: true }).click();
  await expect(kv.getByRole("radio", { name: "No limit" })).toBeChecked();
  await expect(kv.locator(".gauge-value")).toHaveText("81.5");
  await expect(gauge.locator(".tick[data-on]")).toHaveCount(82);
  await expect(gauge).not.toHaveAttribute("data-live", "");
  await expect(kv.getByText(/81\.5 ms at p99/)).toBeVisible();

  // Arrow keys work, because it is a real radio group.
  await kv.getByRole("radio", { name: "No limit" }).press("ArrowRight");
  await expect(kv.locator(".gauge-value")).toHaveText("61.5");
});

test("the ring holds still while the scenes move over it", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const box = (i: number) =>
    page.locator(".scene-ring").nth(i).evaluate((el) => {
      const r = el.getBoundingClientRect();
      return [r.left, r.top, r.width].map(Math.round);
    });
  const at0 = await box(0);
  for (const y of [420, 1300, 2600]) {
    await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), y);
    for (const i of [0, 1, 2, 3, 4]) expect(await box(i), `ring ${i} at ${y}`).toEqual(at0);
  }
});

test("on a phone the ring sits in the flow and nothing is wider than the screen", async ({ page }) => {
  for (const width of [320, 375]) {
    await page.setViewportSize({ width, height: 740 });
    await page.goto("/");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    expect(await page.locator(".scene-ring").first().evaluate((el) => getComputedStyle(el).position)).toBe("relative");
    // Scenes clip themselves, so check the big word on its own.
    const right = await page.locator(".scene-word").evaluate((h) => {
      const range = document.createRange();
      range.selectNodeContents(h);
      return range.getBoundingClientRect().right;
    });
    expect(right).toBeLessThanOrEqual(width);
  }
});

test("the plain half: results, surfaces, the lab, a way to write", async ({ page }) => {
  await page.goto("/");
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { name: "Recent results" })).toBeVisible();
  await expect(main.getByRole("heading", { name: "One lab, several surfaces" })).toBeVisible();
  await expect(main.getByRole("link", { name: /waterline\.coconutlabs\.org/ })).toHaveCount(0);
  await expect(main.getByRole("link", { name: /coconutlabs\.org\/live/ })).toHaveAttribute("href", "/live");
  // One state per project, everywhere (lib/estate.ts).
  await expect(main.getByRole("link", { name: /coconutos\.org/ })).toContainText("paused");
  await expect(main.getByRole("heading", { name: "One engineer, close to the work." })).toBeVisible();
  await expect(main.getByRole("link", { name: /info@coconutlabs.org/i })).toHaveAttribute(
    "href",
    "mailto:info@coconutlabs.org",
  );
});
