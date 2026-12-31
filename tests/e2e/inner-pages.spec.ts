import { expect, test } from "@playwright/test";

const routes = [
  ["/projects", "Projects"],
  ["/projects/kvwarden", "KVWarden"],
  ["/projects/mlxd", "mlxd"],
  ["/projects/coconut-os", "Coconut OS"],
  ["/evidence", "Evidence"],
  ["/about", "A small lab that shows its work."],
  ["/contact", "Write the lab."],
  ["/colophon", "How this page is made."],
] as const;

for (const [route, heading] of routes) {
  test(`${route} renders`, async ({ page }) => {
    await page.goto(route, { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: heading })).toBeVisible();
  });
}

// Founder names hidden for now (see content/about/manifesto.mdx + app/about/page.tsx).
// When re-enabling: replace this with a /about-renders-both-founders assertion.
test("/about manifesto reads name-free", async ({ page }) => {
  await page.goto("/about", { waitUntil: "domcontentloaded" });
  await expect(page.getByText(/Coconut Labs is a small inference research lab/i)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Shrey Patel" })).not.toBeVisible();
  await expect(page.getByRole("heading", { name: "Jay Patel" })).not.toBeVisible();
});

test("/contact uses single info@coconutlabs.org inbox with Copy button", async ({ page }) => {
  await page.goto("/contact", { waitUntil: "domcontentloaded" });
  const main = page.getByRole("main");

  await expect(main.getByRole("link", { name: /info@coconutlabs.org/i })).toHaveAttribute(
    "href",
    "mailto:info@coconutlabs.org",
  );
  await expect(main.getByRole("button", { name: "Copy info@coconutlabs.org" })).toBeVisible();

  // Per-person addresses must NOT appear while names are hidden.
  await expect(main.getByText(/shreypatel@coconutlabs.org/i)).not.toBeVisible();
  await expect(main.getByText(/jaypatel@coconutlabs.org/i)).not.toBeVisible();
});

test("/contact has response-time + not-for-this-inbox blocks", async ({ page }) => {
  await page.goto("/contact", { waitUntil: "domcontentloaded" });
  await expect(page.getByText(/response time/i).first()).toBeVisible();
  await expect(page.getByText(/I don't always reply quickly/i)).toBeVisible();
  await expect(page.getByText(/not for this inbox/i).first()).toBeVisible();
  await expect(page.getByText(/Sales outreach/i)).toBeVisible();
});


test("/projects shows KVWarden + mlxd + Coconut OS + tools section", async ({ page }) => {
  await page.goto("/projects", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("heading", { name: "KVWarden" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "mlxd" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Coconut OS" })).toBeVisible();
  await expect(page.getByText(/tools and experiments/i)).toBeVisible();
  await expect(page.getByText(/Quiet-tenant p99 in a flood: 1\.17× of solo, 1\.56× on FIFO/i)).toBeVisible();
  await expect(page.getByText(/paused · specs and kernel prototypes/i)).toBeVisible();
});

test("/projects renders project copy, not raw markdown", async ({ page }) => {
  await page.goto("/projects", { waitUntil: "domcontentloaded" });
  const main = page.getByRole("main");
  const text = await main.innerText();
  for (const raw of ["](", "## ", "`", "**"]) {
    expect(text).not.toContain(raw);
  }
  await expect(main.getByRole("link", { name: "coconutos.org" }).first()).toHaveAttribute("href", "https://coconutos.org");
});

test("/projects/mlxd links its evidence note", async ({ page }) => {
  await page.goto("/projects/mlxd", { waitUntil: "domcontentloaded" });
  await page.getByRole("link", { name: "The full note" }).click();
  await expect(page.getByRole("heading", { name: "One noisy tenant on a Mac" })).toBeVisible();
});

// The filter row is gone: five tabs over three empty arrays, two of them the
// destination of a cached permanent redirect. /evidence carries one kind of
// thing and lists it plainly.
test("/evidence carries no filter nav", async ({ page }) => {
  await page.goto("/evidence", { waitUntil: "domcontentloaded" });

  for (const label of ["all", "notes", "papers", "podcasts", "talks"]) {
    await expect(page.getByRole("link", { name: label, exact: true })).toHaveCount(0);
  }
  await expect(page.getByRole("link", { name: "benchmarks page" })).toHaveAttribute(
    "href",
    "/evidence/benchmarks",
  );
});

test("project titles stay inside a phone screen", async ({ page }) => {
  for (const width of [320, 375, 390]) {
    await page.setViewportSize({ width, height: 812 });
    for (const slug of ["kvwarden", "mlxd", "coconut-os"]) {
      await page.goto(`/projects/${slug}`);
      await page.evaluate(() => document.fonts.ready);
      const right = await page.locator("h1").evaluate((h) => {
        const text = document.createRange();
        text.selectNodeContents(h);
        return text.getBoundingClientRect().right;
      });
      expect(right, `${slug} at ${width}px`).toBeLessThanOrEqual(width - 20);
    }
  }
});
