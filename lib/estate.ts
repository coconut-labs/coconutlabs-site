/* One state per project, in one place. The home page once said Coconut OS was
   paused in one strip and in spec phase in another. Components print these
   words and do not write their own. */
export const STATE = {
  // The preview host runs it. coconutlabs.org does not, so the word differs.
  ironwright: process.env.STATIC_PREVIEW === "1" ? "public source, live demo" : "public source, no hosted service",
  kvwarden: "released, v0.1.6 on PyPI",
  mlxd: "v0.1 built, not released",
  coconutOs: "paused",
} as const;
