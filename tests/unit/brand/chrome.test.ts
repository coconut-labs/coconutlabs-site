import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CHROME } from "@/lib/brand/chrome";

const CSS = readFileSync("styles/tokens.css", "utf8");

function ground(selector: string): string {
  const at = CSS.indexOf(`\n${selector} {`);
  expect(at, `${selector} is in tokens.css`).toBeGreaterThan(-1);
  return CSS.slice(at, CSS.indexOf("}", at)).match(/--bg-0: (#[0-9A-F]{6})/)![1]!;
}

describe("the browser bar", () => {
  it("matches the header in both schemes", () => {
    expect(CHROME.light).toBe(ground(".ground.ground-ink"));
    expect(CHROME.dark).toBe(ground(':root[data-theme="dark"] .ground.ground-ink'));
  });
});

describe("grounds", () => {
  it("each look different in light and in dark", () => {
    for (const name of ["ink", "red", "bench", "copper", "white"]) {
      expect(ground(`.ground.ground-${name}`), name).not.toBe(ground(`:root[data-theme="dark"] .ground.ground-${name}`));
    }
  });
});
