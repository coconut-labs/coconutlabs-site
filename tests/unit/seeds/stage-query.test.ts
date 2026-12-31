import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { TWO_COLUMNS } from "@/lib/stage-query";

it("frames the picture for the same layout the page is in", () => {
  const css = readFileSync("styles/stage.css", "utf8");
  const queries = [...css.matchAll(/@media (.*(?:width|height|ratio).*) \{/g)].map((m) => m[1]);
  expect(queries.length).toBeGreaterThan(1);
  for (const q of queries) expect([TWO_COLUMNS, `not (${TWO_COLUMNS})`]).toContain(q);
});
