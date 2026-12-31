/* The header colour in each scheme. A meta tag cannot read a token, so these
   repeat .ground-ink in seed.css, and a test keeps them the same. */
export const CHROME = { light: "#BFE3DD", dark: "#062A2D" } as const;

/** Half a coconut, from slightly above: the bowl, the rim, the hollow. */
export function Mark({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden="true" className={className} focusable="false" viewBox="-106 -92 212 212">
      <path
        d="M-100 0A100 38 0 0 1 100 0A100 100 0 0 1 -100 0ZM-78 0A78 24 0 0 0 78 0A78 24 0 0 0 -78 0Z"
        fill="currentColor"
        fillRule="evenodd"
      />
    </svg>
  );
}
