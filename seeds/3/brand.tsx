/* The header colour in each scheme. A meta tag cannot read a token, so these
   repeat .ground-ink in seed.css, and a test keeps them the same. */
export const CHROME = { light: "#1F3CE8", dark: "#070B24" } as const;

/** A marble on its rail. */
export function Mark({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden="true" className={className} focusable="false" viewBox="-106 -106 212 212">
      <circle cx="-22" cy="-30" fill="currentColor" r="58" />
      <path d="M-92 34L92 76" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="24" />
    </svg>
  );
}
