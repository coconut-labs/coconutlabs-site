import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { contrastOn } from "@/components/drawings/inks";
import { CHROME as CHROME_1 } from "@/seeds/1/brand";
import { CHROME as CHROME_2 } from "@/seeds/2/brand";
import { CHROME as CHROME_3 } from "@/seeds/3/brand";

/* Every seed, both schemes, every ground: the words can be read, the theme
   button has something to change, and the browser bar matches the header. */

const GROUNDS = ["ink", "red", "bench", "copper", "white"];
const CHROME: Record<string, { light: string; dark: string }> = { "1": CHROME_1, "2": CHROME_2, "3": CHROME_3 };
const seeds = readdirSync("seeds").filter((n) => /^\d+$/.test(n));

function block(css: string, selector: string): Record<string, string> {
  const at = css.indexOf(`\n${selector} {`);
  expect(at, `${selector} exists`).toBeGreaterThan(-1);
  const body = css.slice(at, css.indexOf("\n}", at));
  return Object.fromEntries([...body.matchAll(/--([a-z0-9-]+): (#[0-9A-Fa-f]{6});/g)].map((m) => [m[1]!, m[2]!]));
}

for (const n of seeds) {
  const css = readFileSync(n === "1" ? "styles/tokens.css" : `seeds/${n}/seed.css`, "utf8");
  const root = n === "1" ? "" : `:root[data-seed="${n}"] `;
  const dark = n === "1" ? ':root[data-theme="dark"] ' : `:root[data-seed="${n}"][data-theme="dark"] `;

  describe(`seed ${n}`, () => {
    for (const g of GROUNDS) {
      const l = () => block(css, `${root}.ground.ground-${g}`);
      const d = () => block(css, `${dark}.ground.ground-${g}`);

      it(`${g} is different in light and dark`, () => {
        expect(l()["bg-0"]).not.toBe(d()["bg-0"]);
      });

      for (const [scheme, get] of [["light", l], ["dark", d]] as const) {
        it(`${g} can be read in ${scheme}`, () => {
          const t = get();
          for (const ink of ["ink-0", "ink-1", "ink-2", "accent"]) {
            const r = contrastOn(t[ink]!, t["bg-0"]!);
            expect(r, `${ink} ${t[ink]} on ${t["bg-0"]} is ${r.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5);
          }
        });
      }
    }

    it("gives the browser bar the header's colour", () => {
      expect(CHROME[n], `add seed ${n} to CHROME in this test`).toBeTruthy();
      expect(CHROME[n]!.light).toBe(block(css, `${root}.ground.ground-ink`)["bg-0"]);
      expect(CHROME[n]!.dark).toBe(block(css, `${dark}.ground.ground-ink`)["bg-0"]);
    });
  });
}
