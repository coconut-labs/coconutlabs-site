/* True when the suite runs against a brand seed (playwright.seed.config.ts):
   static files, no signup, redirects answered by Cloudflare with its own
   codes, and a running Ironwright to link to. */
export const PREVIEW = process.env.STATIC_PREVIEW === "1";
export const SEED = process.env.SEED ?? "1";
