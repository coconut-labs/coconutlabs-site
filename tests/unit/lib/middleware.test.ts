// @vitest-environment node
import { NextRequest } from "next/server";
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { config, middleware, SITE_KEY_HEADER } from "@/middleware";

const APP = "https://coconutlabs.org/projects/ironwright/app";
/* How Next tells its router to change a header on the forwarded request. */
const forwarded = (name: string) => `x-middleware-request-${name}`;

afterEach(() => vi.unstubAllEnvs());

describe("the Ironwright console mount", () => {
  it.each([undefined, "", "  \n", "two\nlines", "two words"])("does nothing while the key is %j", (key) => {
    vi.stubEnv("IRONWRIGHT_SITE_KEY", key);
    const res = middleware(new NextRequest(APP, { headers: { [SITE_KEY_HEADER]: "guess" } }));
    expect(res.headers.get("x-middleware-next")).toBe("1");
    expect(res.headers.get("x-middleware-rewrite")).toBeNull();
    expect(res.headers.get(forwarded(SITE_KEY_HEADER))).toBeNull();
  });

  it("sends path and query to the Worker unchanged, with the key", () => {
    vi.stubEnv("IRONWRIGHT_SITE_KEY", "k\n");
    const res = middleware(new NextRequest(`${APP}/auth/a%2Fb?next=%2Fx&v=1`));
    expect(res.headers.get("x-middleware-rewrite")).toBe(
      // Spelled out, because this host is the one that receives the key.
      "https://ironwright-platform.shrey77-wrk.workers.dev/projects/ironwright/app/auth/a%2Fb?next=%2Fx&v=1",
    );
    expect(res.headers.get(forwarded(SITE_KEY_HEADER))).toBe("k");
    expect(res.headers.get(SITE_KEY_HEADER), "the visitor never gets the key").toBeNull();
  });

  it("overwrites a key the visitor sent and keeps the other headers", () => {
    vi.stubEnv("IRONWRIGHT_SITE_KEY", "k");
    const res = middleware(
      new NextRequest(APP, {
        headers: { [SITE_KEY_HEADER]: "guess", "x-vercel-forwarded-for": "203.0.113.9", cookie: "s=1" },
      }),
    );
    expect(res.headers.get(forwarded(SITE_KEY_HEADER))).toBe("k");
    expect(res.headers.get(SITE_KEY_HEADER), "the visitor never gets the key").toBeNull();
    expect(res.headers.get(forwarded("x-vercel-forwarded-for"))).toBe("203.0.113.9");
    expect(res.headers.get(forwarded("cookie"))).toBe("s=1");
  });

  it("runs for the console and for no other page", () => {
    const runs = (url: string) => unstable_doesMiddlewareMatch({ config, nextConfig: {}, url });
    expect(runs("/projects/ironwright/app")).toBe(true);
    expect(runs("/projects/ironwright/app/auth/login")).toBe(true);
    for (const url of ["/", "/projects/ironwright", "/projects/ironwright/apples", "/live"]) {
      expect(runs(url), url).toBe(false);
    }
  });
});
