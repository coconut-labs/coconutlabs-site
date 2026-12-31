import { expect, test } from "@playwright/test";

/* Ironwright ships films, not an in-browser demo, so the page's contract is
   honesty about that (the replay lives on /demo, with its own spec): five lazy videos (intro + four packs), the fifth pack
   named as having no film, the two spec-only films named as ideation, and the
   team version named as not deployed and not ready. */

test("the page carries the intro and exactly four pack films, all lazy", async ({ page }) => {
  await page.goto("/projects/ironwright");
  await expect(page.getByRole("heading", { name: "Ironwright", exact: true })).toBeVisible();
  const videos = page.locator("video");
  await expect(videos).toHaveCount(5);
  for (const v of await videos.all()) {
    await expect(v).toHaveAttribute("preload", "none");
    await expect(v).toHaveAttribute("controls", "");
  }
  await expect(page.locator('video[src="/ironwright/intro.mp4"]')).toHaveCount(1);
  await expect(page.locator('video[src^="/ironwright/films/"]')).toHaveCount(4);
});

test("one command to run it sits above the films, and copies whole", async ({ page }) => {
  // Clipboard permissions differ per browser, so the test stands in for it.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: async (t: string) => void ((window as unknown as { copied: string }).copied = t) },
    });
  });
  await page.goto("/projects/ironwright");
  const bar = page.getByRole("region", { name: "Commands to run Ironwright" });
  await expect(bar).toHaveText("uvx --from git+https://github.com/ShreyPatel4/ironwright ironwright demo");
  const top = (await bar.boundingBox())!.y;
  expect(top).toBeLessThan((await page.locator("video").first().boundingBox())!.y);
  await page.getByRole("button", { name: "copy", exact: true }).click();
  await expect(page.getByRole("button", { name: "✓ copied" })).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { copied: string }).copied)).toBe(
    "uvx --from git+https://github.com/ShreyPatel4/ironwright ironwright demo",
  );
});

test("the page says the demo prints its next commands, so an install is optional", async ({ page }) => {
  await page.goto("/projects/ironwright");
  await expect(page.getByText("It ends with the full commands to paste next", { exact: false })).toBeVisible();
  await expect(page.getByText("It does not install the", { exact: false })).toHaveCount(0);
});

test("on a phone the command scrolls inside its bar and the page fits", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/projects/ironwright");
  // The page shell clips what sticks out, so the document width alone proves nothing.
  const bar = page.getByRole("region", { name: "Commands to run Ironwright" });
  const scrolled = await bar.evaluate((el) => {
    el.scrollLeft = 9999;
    return { left: el.scrollLeft, hidden: el.scrollWidth - el.clientWidth };
  });
  expect(scrolled.hidden).toBeGreaterThan(0);
  expect(scrolled.left).toBeGreaterThanOrEqual(scrolled.hidden - 1);
  const install = page.getByText("uv tool install git+https://github.com/ShreyPatel4/ironwright", { exact: true });
  const box = (await install.boundingBox())!;
  expect(box.x + box.width).toBeLessThanOrEqual(375);
});

test("the honesty notes are present: film-only verticals and the source link", async ({ page }) => {
  await page.goto("/projects/ironwright");
  await page.getByText("Two more films, and why they do not count").click();
  await expect(page.getByText("ideation, not evidence", { exact: false })).toBeVisible();
  // The repo went public 2026-10-13; the page links it from the source
  // disclosure. The disclosure is open by default on desktop.
  await expect(page.locator('a[href="https://github.com/ShreyPatel4/ironwright"]')).toHaveCount(1);
});

test("the gallery card exists and routes here", async ({ page }) => {
  await page.goto("/projects/gallery");
  await expect(page.getByRole("heading", { name: "Ironwright" })).toBeVisible();
  await page
    .locator("article", { hasText: "Ironwright" })
    .getByRole("link", { name: "Run the demo" })
    .click();
  await expect(page).toHaveURL(/\/projects\/ironwright$/);
});

/* Functional literals below were derived by executing the same verification
   in Node (node:crypto sha256) over the committed chain.json: intact gives
   59 rows and 0 breaks; rewriting seq 23's status and recomputing its hash
   gives first break at seq 24, exactly 1 failing row. */
test("the chain verifies in the browser: 59 rows, 0 breaks", async ({ page }) => {
  await page.goto("/projects/ironwright");
  await page.getByRole("button", { name: "Verify the chain as shipped" }).click();
  await expect(page.getByTestId("demo-outcome")).toContainText("59 of 59 rows verified, 0 breaks");
});

test("a careful rewrite is caught one link later, at seq 24", async ({ page }) => {
  await page.goto("/projects/ironwright");
  await page.getByRole("button", { name: /Rewrite seq 23/ }).click();
  await expect(page.getByTestId("demo-outcome")).toContainText("Chain breaks at seq 24");
});

test("the pack films are the four real packs, named", async ({ page }) => {
  await page.goto("/projects/ironwright");
  for (const name of ["Brightline Retail", "Corvane Distribution", "Harborview Bank", "Granite Mutual"]) {
    await expect(page.getByText(name)).toBeVisible();
  }
});

test("the fifth pack is named as having no film yet", async ({ page }) => {
  await page.goto("/projects/ironwright");
  await expect(page.getByText("The fifth pack, Quillback Casualty", { exact: false })).toContainText("has no film yet");
});

test("the page says the team version is not deployed and not ready", async ({ page }) => {
  await page.goto("/projects/ironwright");
  const row = page.locator("details", { hasText: "What changed since the films" });
  // Closed on phones, opened after hydration on desktop.
  await row.evaluate((el) => el.setAttribute("open", ""));
  await expect(row.getByText("It is not deployed anywhere", { exact: false })).toBeVisible();
  await expect(row.getByText("not ready to launch", { exact: false })).toBeVisible();
  await expect(row.getByText("five are fixed on main", { exact: false })).toBeVisible();
  await expect(row.locator('a[href$="docs/review/2026-11-production-qa.md"]')).toHaveCount(1);
});

/* The mount in middleware.ts is off until IRONWRIGHT_SITE_KEY is set, and the
   test server never has it. Nothing is hosted yet, so the path must not lead
   anywhere. */
test("the hosted console path is a 404 while no key is set", async ({ request }) => {
  for (const path of ["/projects/ironwright/app", "/projects/ironwright/app/auth/login"]) {
    const res = await request.get(path);
    expect(res.status(), path).toBe(404);
    // A Worker that is not there may answer 404 too. This one is the site's own.
    expect(res.headers()["x-middleware-rewrite"], path).toBeUndefined();
  }
});
