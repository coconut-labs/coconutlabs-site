/* The header colour in each scheme, for the browser's own bar. A meta tag
   cannot read a token, so these repeat .ground-ink in styles/tokens.css.
   tests/unit/brand/chrome.test.ts keeps the two the same. */
export const CHROME = { light: "#EDE8E1", dark: "#130E0A" } as const;
