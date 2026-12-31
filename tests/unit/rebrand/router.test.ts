// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
// @ts-expect-error a plain Worker script, no types
import worker from "@/workers/rebrand/index.js";

const seed = (n: string) => ({
  fetch: async (r: Request) => new Response(`seed ${n} ${new URL(r.url).pathname}`, { headers: { "x-robots-tag": "noindex" } }),
});
const env = { SEED_1: seed("1"), SEED_2: seed("2"), SEED_3: seed("3"), LIVE_SEED: "2", IRONWRIGHT_ORIGIN: "https://app.example" };
const ctx = { waitUntil: vi.fn() };
const get = (path: string, headers: Record<string, string> = {}, e: object = env) =>
  worker.fetch(new Request(`https://rebrand.example${path}`, { headers }), e, ctx);

afterEach(() => vi.unstubAllGlobals());

describe("seeds", () => {
  it("shows the live one, and the visitor's own if it exists", async () => {
    expect(await (await get("/about")).text()).toBe("seed 2 /about");
    expect(await (await get("/about", { cookie: "a=1; seed=3" })).text()).toBe("seed 3 /about");
    expect(await (await get("/about", { cookie: "seed=9" })).text()).toBe("seed 2 /about");
  });

  it("is chosen by the address, which is then cleaned", async () => {
    const r = await get("/projects?a=b&seed=3");
    expect(r.status).toBe(302);
    expect(r.headers.get("location")).toBe("/projects?a=b");
    expect(r.headers.get("set-cookie")).toContain("seed=3;");
    expect((await get("/?seed=live")).headers.get("set-cookie")).toContain("Max-Age=0");
  });

  it("never sends the visitor to another site", async () => {
    const r = await get("//evil.example/x?seed=1");
    expect(new URL(r.headers.get("location")!, "https://rebrand.example").host).toBe("rebrand.example");
  });

  it("does not let one seed's page be reused for another", async () => {
    const r = await get("/about");
    expect(r.headers.get("cache-control")).toBe("no-cache");
    expect(r.headers.get("vary")).toContain("cookie");
    expect(r.headers.get("x-robots-tag")).toBe("noindex");
    expect((await get("/_next/static/a.js")).headers.get("cache-control")).toBeNull();
    expect((await get("/seeds/2/film/l/000.avif")).headers.get("cache-control")).toBe("public, max-age=86400");
  });

  it("lists them for the switch", async () => {
    expect(await (await get("/_seeds", { cookie: "seed=1" })).json()).toEqual({ seeds: ["1", "2", "3"], live: "2", showing: "1" });
  });
});

describe("the Ironwright app", () => {
  const APP = "/projects/ironwright/app";

  it("is forwarded with its path and without addresses we did not check", async () => {
    const f = vi.fn(async (..._: unknown[]) => new Response("{}", { headers: { "content-type": "application/json" } }));
    vi.stubGlobal("fetch", f);
    const r = await get(`${APP}/workspaces?x=1`, { "x-forwarded-for": "1.2.3.4", "cf-connecting-ip": "1.2.3.4", authorization: "Bearer t" });
    expect(String(f.mock.calls[0]![0])).toBe(`https://app.example${APP}/workspaces?x=1`);
    const sent = (f.mock.calls[0]![1] as { headers: Headers }).headers;
    expect([sent.get("x-forwarded-for"), sent.get("cf-connecting-ip"), sent.get("authorization")]).toEqual([null, null, "Bearer t"]);
    expect(r.headers.get("x-robots-tag")).toContain("noindex");
  });

  it("does not take the page about Ironwright", async () => {
    expect(await (await get("/projects/ironwright")).text()).toContain("seed 2");
    expect(await (await get("/projects/ironwright/apple")).text()).toContain("seed 2");
  });

  it("says it is waking, and lets the request that wakes it finish", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("fetch", () => new Promise(() => {}));
    const asked = get(`${APP}/console/`, { accept: "text/html" });
    await vi.advanceTimersByTimeAsync(4000);
    const r = await asked;
    vi.useRealTimers();
    expect(r.status).toBe(503);
    expect(await r.text()).toContain("waking up");
    expect(ctx.waitUntil).toHaveBeenCalled();
  });

  it("says so when it has been switched off", async () => {
    vi.stubGlobal("fetch", async () => new Response("modal-http: app for invoked web endpoint is stopped", { status: 404 }));
    expect(await (await get(`${APP}/`, { accept: "text/html" })).text()).toContain("switched off");
    expect(await (await get(`${APP}/`, { accept: "text/html" }, { ...env, IRONWRIGHT_ORIGIN: undefined })).text()).toContain("switched off");
  });
});
