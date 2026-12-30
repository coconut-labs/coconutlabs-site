import { describe, expect, it } from "vitest";
import data from "@/app/projects/ironwright/demo/runs.json";

describe("the Ironwright demo data", () => {
  it("has five companies whose groups add up to their cases", () => {
    expect(data.packs).toHaveLength(5);
    for (const p of data.packs) {
      expect(p.paths.reduce((n, x) => n + x.count, 0), p.id).toBe(p.cases);
      expect(new Set(p.paths.map((x) => x.ref)).size, p.id).toBe(p.paths.length);
    }
  });

  it("uses only status codes the page has words for", () => {
    for (const x of data.packs.flatMap((p) => p.paths)) {
      expect(["applied", "applied_pending_sync", "no_action"]).toContain(x.end);
      for (const a of x.attempts) {
        expect(["denied", "needs_approval", "applied", "applied_pending_sync"]).toContain(a.status);
      }
    }
  });

  it("never lets a stopped action through without a review", () => {
    for (const x of data.packs.flatMap((p) => p.paths)) {
      const last = x.attempts.at(-1);
      if (last?.status === "needs_approval") expect(x.review?.approved).toBe(true);
      expect(last?.status).not.toBe("denied");
    }
  });
});
