import { expect, test } from "@playwright/test";
import data from "../../app/projects/ironwright/demo/runs.json" with { type: "json" };

test("the Ironwright page leads to the demo", async ({ page }) => {
  await page.goto("/projects/ironwright");
  await page.getByRole("link", { name: "Try it in your browser" }).click();
  await expect(page).toHaveURL(/\/projects\/ironwright\/demo$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("what it may not");
});

test("it opens on a refused action and names the rule", async ({ page }) => {
  await page.goto("/projects/ironwright/demo");
  const detail = page.getByTestId("case");
  await expect(detail).toContainText("delist item");
  await expect(detail).toContainText("refused by policy");
  await expect(detail).toContainText("rule: forbidden by no-agent-delisting");
});

/* Every case of every company, against the data file. */
for (const pack of data.packs) {
  test(`every case opens: ${pack.company}`, async ({ page }) => {
    await page.goto("/projects/ironwright/demo");
    const replay = page.getByTestId("replay");
    await replay.getByRole("button", { name: pack.company }).click();
    await expect(replay).toContainText(pack.question);
    await expect(replay).toContainText(`${pack.correct} of ${pack.cases} diagnoses match`);
    const cases = replay.getByRole("listitem").getByRole("button");
    await expect(cases).toHaveCount(pack.paths.length);
    for (const [i, path] of pack.paths.entries()) {
      await cases.nth(i).click();
      await expect(cases.nth(i)).toHaveAttribute("aria-pressed", "true");
      const detail = page.getByTestId("case");
      await expect(detail).toContainText(path.subject);
      await expect(detail).toContainText(path.narrative);
      await expect(detail.getByText("simulated")).toHaveCount(path.review ? 1 : 0);
    }
  });
}

test("the page says what it is not", async ({ page }) => {
  await page.goto("/projects/ironwright/demo");
  await expect(page.getByText("It is not the hosted version", { exact: false })).toBeVisible();
  await expect(page.getByText("The reviewers are simulated", { exact: false })).toBeVisible();
  await expect(page.getByText("No language model was called", { exact: false })).toBeVisible();
});

test("nothing scrolls sideways on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/projects/ironwright/demo");
  await page.getByText("The old files it started from").click();
  const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(over).toBeLessThanOrEqual(0);
});
