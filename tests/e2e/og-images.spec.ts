import { expect, test } from "@playwright/test";
import { PREVIEW } from "../preview";

test("every page's social card exists and is an image", async ({ request }) => {
  for (const route of ["/", "/projects", "/evidence/2026-in-review"]) {
    const html = await (await request.get(route)).text();
    const card = html.match(/<meta property="og:image" content="([^"]+)"/)?.[1];
    expect(card, route).toBeTruthy();
    const res = await request.get(new URL(card!).pathname);
    expect(res.ok(), card).toBe(true);
    expect(res.headers()["content-type"]).toContain("image/png");
  }
});

test("a card cannot be made for a page that does not exist", async ({ request }) => {
  test.skip(PREVIEW, "Cloudflare answers 301");
  expect((await request.get("/og/anything-you-like.png")).status()).toBe(404);
  // The old address took any title from the query string.
  const old = await request.get("/api/og?title=Anything", { maxRedirects: 0 });
  expect(old.status()).toBe(308);
  expect(old.headers().location).toContain("/og/home.png");
});
