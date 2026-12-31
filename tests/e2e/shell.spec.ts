import { expect, test } from "@playwright/test";
import { PREVIEW } from "../preview";

test("header renders the mark, the name and the menu button", async ({ page }) => {
  await page.goto("/");
  const header = page.getByRole("banner");
  await expect(header).toBeVisible();
  await expect(header.getByRole("link", { name: "Coconut Labs" })).toBeVisible();

  const toggle = header.getByRole("button", { name: "Menu" });
  await expect(toggle).toBeVisible();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(toggle).toHaveAttribute("aria-controls", "site-menu");
});

test("Menu opens the panel with the four column labels and toggles to Close", async ({ page }) => {
  await page.goto("/");
  const header = page.getByRole("banner");
  const panel = page.locator("#site-menu");
  await expect(panel).toBeHidden();

  await header.getByRole("button", { name: "Menu" }).click();
  const closeButton = header.getByRole("button", { name: "Close" });
  await expect(closeButton).toHaveAttribute("aria-expanded", "true");
  await expect(panel).toBeVisible();

  for (const label of ["Work", "Evidence", "Learn", "Lab", "Write to us"]) {
    await expect(panel.getByText(label, { exact: true })).toBeVisible();
  }
  await expect(panel.getByRole("link", { name: "KVWarden" })).toBeVisible();
  await expect(panel.getByRole("link", { name: "Masterclass" })).toHaveAttribute(
    "href",
    "https://masterclass.coconutlabs.org",
  );
  // The panel's last column is an address, not a status readout. The live
  // dot and the "masterclass · live" line were theatre and came out.
  await expect(panel.getByRole("link", { name: "info@coconutlabs.org" })).toBeVisible();
  await expect(panel.getByText("● LIVE")).toHaveCount(0);

  // Toggle back closed from the same button.
  await closeButton.click();
  await expect(panel).toBeHidden();
});

test("Escape closes the panel and returns focus to the toggle", async ({ page }) => {
  await page.goto("/");
  const header = page.getByRole("banner");
  await header.getByRole("button", { name: "Menu" }).click();
  await expect(page.locator("#site-menu")).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(page.locator("#site-menu")).toBeHidden();
  await expect(header.getByRole("button", { name: "Menu" })).toBeFocused();
});

test("menu closes on navigation", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Menu" }).click();
  await page.locator("#site-menu").getByRole("link", { name: "All evidence", exact: true }).click();
  await expect(page).toHaveURL(/\/evidence$/);
  await expect(page.locator("#site-menu")).toBeHidden();
});

test("footer carries the Steady Cadence row and the baseline row", async ({ page }) => {
  test.skip(PREVIEW, "no signup on the preview");
  await page.goto("/");
  const footer = page.getByRole("contentinfo");
  await expect(footer).toBeVisible();
  await expect(footer).toHaveAttribute("id", "cadence");

  // Row 1: the letter pitch plus the live signup form.
  await expect(
    footer.getByText("One measured letter: what I shipped and what I got wrong."),
  ).toBeVisible();
  await expect(footer.getByLabel("Email address")).toBeVisible();
  await expect(footer.getByRole("button", { name: "Subscribe" })).toBeVisible();

  // Row 2: the sitemap. The SAME four columns the header menu renders, from
  // the same lib/nav.ts export; one representative link per kind is asserted.
  const sitemap = footer.getByRole("navigation", { name: "Site map" });
  await expect(sitemap).toBeVisible();
  for (const col of ["Work", "Evidence", "Learn", "Lab"]) {
    await expect(sitemap.getByText(col, { exact: true })).toBeVisible();
  }
  await expect(sitemap.getByRole("link", { name: "Working drawings" })).toHaveAttribute(
    "href",
    "/drawings",
  );
  await expect(sitemap.getByRole("link", { name: "Hall of demos" })).toHaveAttribute(
    "href",
    "/projects/gallery",
  );
  await expect(sitemap.getByRole("link", { name: /Masterclass/ })).toHaveAttribute(
    "href",
    "https://masterclass.coconutlabs.org",
  );

  // Row 3: the hostname rail, every host in the estate on one mono line.
  // waterline/library left the rail when their tunnel origin was retired.
  await expect(footer.getByRole("link", { name: "masterclass.coconutlabs.org" })).toHaveAttribute(
    "href",
    "https://masterclass.coconutlabs.org",
  );
  await expect(footer.getByRole("link", { name: "waterline.coconutlabs.org" })).toHaveCount(0);
  await expect(footer.getByRole("link", { name: "library.coconutlabs.org" })).toHaveCount(0);

  // Row 4: identity plus the surfaces that actually exist. A surface we do
  // not have yet gets no row, so there is nothing here promising one.
  await expect(footer.getByText("Coconut Labs · Shrey Patel · systems engineering and applied AI")).toBeVisible();
  await expect(footer.getByRole("link", { name: "GitHub" })).toHaveAttribute(
    "href",
    "https://github.com/coconut-labs",
  );
  await expect(footer.getByRole("link", { name: "RSS" })).toHaveAttribute("href", "/rss.xml");
  await expect(footer.getByRole("link", { name: "info@coconutlabs.org" })).toHaveAttribute(
    "href",
    "mailto:info@coconutlabs.org",
  );
  await expect(footer.getByText(/outposts/i)).toHaveCount(0);
});

test("cadence signup maps the worker's three response shapes", async ({ page }) => {
  test.skip(PREVIEW, "no signup on the preview");
  // Hermetic: the live worker is never hit. Response shapes mirror the probed
  // contract: 201 {ok} new, 200 {ok, already} duplicate, 422 {ok:false} error.
  let call = 0;
  await page.route("https://steady-cadence.shrey77-wrk.workers.dev/subscribe", async (route) => {
    call += 1;
    expect(route.request().method()).toBe("POST");
    expect(route.request().postDataJSON()).toMatchObject({ source: "footer" });
    if (call === 1) {
      await route.fulfill({ status: 201, contentType: "application/json", body: '{"ok":true}' });
    } else if (call === 2) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: '{"ok":true,"already":true}',
      });
    } else {
      await route.fulfill({
        status: 422,
        contentType: "application/json",
        body: '{"ok":false,"error":"invalid email"}',
      });
    }
  });

  await page.goto("/");
  const footer = page.getByRole("contentinfo");
  const input = footer.getByLabel("Email address");
  const submit = footer.getByRole("button", { name: "Subscribe" });
  const status = footer.getByTestId("cadence-status");

  await expect(status).toHaveAttribute("aria-live", "polite");

  await input.fill("reader@example.com");
  await submit.click();
  await expect(status).toHaveText("✓ You are on the list.");

  await input.fill("reader@example.com");
  await submit.click();
  await expect(status).toHaveText("Already on the list.");

  await input.fill("reader@example.com");
  await submit.click();
  await expect(status).toHaveText("That did not go through. Check the address and try once more.");
});

for (const os of ["light", "dark"] as const) {
  test(`every press of the theme button changes the page, starting from a ${os} OS`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: os });
    await page.goto("/");
    const toggle = page.getByTestId("theme-toggle");
    const html = page.locator("html");
    const other = os === "light" ? "dark" : "light";
    // The seed switch arrives after the page and has a ground of its own.
    if (PREVIEW) await expect(page.getByTestId("seed-switch")).toBeVisible();

    // The ground colour of everything that paints one: page, header, scenes.
    const grounds = () =>
      page.evaluate(() =>
        [document.body, ...document.querySelectorAll(".ground")].map((el) => getComputedStyle(el).backgroundColor),
      );

    // The scheme in force is on the page before anyone picks, and the button
    // names the one it goes to.
    await expect(html).toHaveAttribute("data-theme", os);
    await expect(toggle).toHaveText(new RegExp(other, "i"), { useInnerText: true });
    const first = await grounds();
    expect(first.length).toBeGreaterThan(6);

    await toggle.click();
    await expect(html).toHaveAttribute("data-theme", other);
    const second = await grounds();
    second.forEach((colour, i) => expect(colour, `ground ${i} did not change`).not.toBe(first[i]));

    // The choice survives a reload and beats the OS.
    await page.reload();
    await expect(html).toHaveAttribute("data-theme", other);
    if (PREVIEW) await expect(page.getByTestId("seed-switch")).toBeVisible();
    expect(await grounds()).toEqual(second);

    await toggle.click();
    await expect(html).toHaveAttribute("data-theme", os);
    expect(await grounds()).toEqual(first);
  });
}

test("the page follows the OS until the reader picks", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  const html = page.locator("html");
  await expect(html).toHaveAttribute("data-theme", "light");
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(html).toHaveAttribute("data-theme", "dark");
});

test("chrome does not overflow at 375px, closed or open", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 720 });
  await page.goto("/");

  const noOverflow = () =>
    page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

  expect(await noOverflow()).toBe(true);
  await page.getByRole("button", { name: "Menu" }).click();
  await expect(page.locator("#site-menu")).toBeVisible();
  expect(await noOverflow()).toBe(true);
});
