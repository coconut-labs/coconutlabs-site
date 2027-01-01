import { expect, test } from "@playwright/test";
import data from "../../app/projects/ironwright/demo/runs.json" with { type: "json" };

test("the Ironwright page leads to the demo", async ({ page }) => {
  await page.goto("/projects/ironwright");
  await page.getByRole("link", { name: "Click through a recorded run" }).click();
  await expect(page).toHaveURL(/\/projects\/ironwright\/demo$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("what it may not");
});

test("it opens on a refused action and names the rule", async ({ page }) => {
  await page.goto("/projects/ironwright/demo");
  const detail = page.getByTestId("case");
  await expect(detail).toContainText("delist item");
  await expect(detail).toContainText("refused by policy");
  await expect(detail).toContainText("policy: forbidden by no-agent-delisting");
});

/* Every case of every company, against the data file. The readings are written
   out here on purpose: importing them from the page would let a wrong one pass. */
const READING: Record<string, string> = {
  denied: "refused by policy",
  needs_approval: "stopped, needs a person",
  applied: "allowed and recorded",
  applied_pending_sync: "allowed and recorded",
};
const ENDING: Record<string, string> = {
  applied: "Recorded in the new platform. Nothing was sent to an old system.",
  applied_pending_sync: "Recorded, and a message to the old system was queued. Delivery came later and can fail.",
  no_action: "Nothing to do. The agent took no action.",
};
const SOURCES: Record<string, string> = {
  retail: "6 of 10 sources, the rest are databases",
  supply_chain: "5 of 8 sources, the rest are databases",
  banking_aml: "4 of 6 sources, the rest are databases",
  insurance_claims: "4 of 6 sources, the rest are databases",
  insurance_policy: "6 of 6 sources)",
};
for (const pack of data.packs) {
  test(`every case opens: ${pack.company}`, async ({ page }) => {
    await page.goto("/projects/ironwright/demo");
    const replay = page.getByTestId("replay");
    await replay.getByRole("button", { name: pack.company }).click();
    await expect(replay).toContainText(pack.question);
    await expect(replay).toContainText(`${pack.correct} of ${pack.cases} diagnoses match`);
    await expect(replay).toContainText(SOURCES[pack.id]!);
    await expect(replay).toContainText(`${pack.cases} cases, ${pack.paths.length} different ways`);
    const cases = replay.getByRole("listitem").getByRole("button");
    await expect(cases).toHaveCount(pack.paths.length);
    for (const [i, path] of pack.paths.entries()) {
      await cases.nth(i).click();
      await expect(cases.nth(i)).toHaveAttribute("aria-pressed", "true");
      const detail = page.getByTestId("case");
      await expect(detail).toContainText(path.subject);
      await expect(detail).toContainText(path.narrative);
      await expect(cases.nth(i)).toContainText(path.count === 1 ? /(^|\D)1 case ·/ : `${path.count} cases ·`);
      const steps = detail.getByRole("listitem");
      await expect(steps).toHaveCount(path.attempts.length + (path.review ? 1 : 0));
      for (const [j, a] of path.attempts.entries()) {
        await expect(steps.nth(j)).toContainText(a.action.replaceAll("_", " "));
        await expect(steps.nth(j)).toContainText(READING[a.status]!);
      }
      await expect(detail.getByText(ENDING[path.end]!, { exact: true })).toBeVisible();
      await expect(detail.getByText("simulated")).toHaveCount(path.review ? 1 : 0);
      await expect(detail.getByText("Reviewer approved it")).toHaveCount(path.review?.approved ? 1 : 0);
    }
  });
}

test("the page says what it is not", async ({ page }) => {
  await page.goto("/projects/ironwright/demo");
  await expect(page.getByText("It is not the hosted version", { exact: false })).toBeVisible();
  await expect(page.getByText("The reviewers are simulated", { exact: false })).toBeVisible();
  await expect(page.getByText("None was called", { exact: false })).toBeVisible();
});

test("it gives the delivery result and the gap", async ({ page }) => {
  await page.goto("/projects/ironwright/demo");
  const sum = (k: "delivered" | "failed") => data.packs.reduce((n, p) => n + p[k], 0);
  await expect(
    page.getByText(`${sum("delivered")} messages were delivered and ${sum("failed")} failed`, { exact: false }),
  ).toContainText("a record the action had created stayed in place. The engine now takes it back");
});

test("on a phone a tapped case comes into view", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/projects/ironwright/demo");
  // The first case has the whole list between it and the detail.
  await page.getByTestId("replay").getByRole("button", { name: /out of stock/ }).click();
  await expect
    .poll(async () => (await page.getByTestId("case").boundingBox())?.y ?? Infinity)
    .toBeLessThan(120);
});

/* One case of each kind, with the words written out. */
for (const [company, diagnosis, summary] of [
  ["Brightline Retail", "out of stock", "8 cases · allowed by policy"],
  ["Brightline Retail", "weak demand", "10 cases · refused, then took the allowed step"],
  ["Brightline Retail", "low facings", "5 cases · waited for a person"],
  ["Harborview Bank", "low risk", "4 cases · refused, then a person approved"],
  ["Quillback Casualty", "covered", "43 cases · no action needed"],
] as const) {
  test(`the list says how it went: ${company}, ${diagnosis}`, async ({ page }) => {
    await page.goto("/projects/ironwright/demo");
    const replay = page.getByTestId("replay");
    await replay.getByRole("button", { name: company }).click();
    await expect(replay.getByRole("button", { name: `${diagnosis} ${summary}`, exact: true })).toBeVisible();
  });
}

test("the copy button says it copied", async ({ page }) => {
  // Clipboard permissions differ per browser, so the test stands in for it.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: async (t: string) => void ((window as unknown as { copied: string }).copied = t) },
    });
  });
  await page.goto("/projects/ironwright/demo");
  await page.getByRole("button", { name: "copy", exact: true }).click();
  await expect(page.getByRole("button", { name: "✓ copied" })).toBeVisible();
  const copied = await page.evaluate(() => (window as unknown as { copied: string }).copied);
  expect(copied.split("\n")).toEqual([
    "git clone https://github.com/ShreyPatel4/ironwright",
    "cd ironwright",
    "uv sync",
    "uv run ironwright run --pack all",
    "uv run python -m http.server 8001 --bind 127.0.0.1 -d web",
  ]);
});

test("nothing sticks out sideways on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/projects/ironwright/demo");
  await page.getByText("First lines of the old files").click();
  await expect(page.locator("main pre").first()).toBeVisible();
  // The page shell clips what sticks out, so the document width alone proves nothing, and
  // text can run out of a box that fits. So measure every box and every line of text, and
  // let only a box that scrolls by itself hide some of it.
  const out = await page.locator("main").evaluate((main) => {
    // Hidden on purpose: inside a box that scrolls, or only for screen readers.
    const mayHide = (node: Node) => {
      for (let p = node.parentElement; p && p !== main; p = p.parentElement)
        if (["auto", "scroll"].includes(getComputedStyle(p).overflowX) || p.classList.contains("sr-only")) return true;
      return false;
    };
    const found: string[] = [];
    const walk = document.createTreeWalker(main, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      // An element's range would include what its scrollers hide, so only text uses one.
      let rects = walk.currentNode instanceof Element ? walk.currentNode.getClientRects() : null;
      if (!rects) {
        const range = document.createRange();
        range.selectNode(walk.currentNode);
        rects = range.getClientRects();
      }
      const sticksOut = [...rects].some((r) => r.width > 0 && (r.right > innerWidth + 1 || r.left < -1));
      if (sticksOut && !mayHide(walk.currentNode))
        found.push(`${walk.currentNode.nodeName} "${(walk.currentNode.textContent ?? "").trim().slice(0, 40)}"`);
    }
    return found;
  });
  expect(out).toEqual([]);
});
