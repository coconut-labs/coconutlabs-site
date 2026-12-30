"use client";

import { useState } from "react";

/* The reproduce bar from the design system, for more than one line. */
export default function Commands({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="rounded-sm border border-rule bg-bg-1">
      <div className="flex items-center justify-between gap-3 border-b border-rule p-3">
        <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-2">reproduce</span>
        <button
          className="focus-ring min-h-[44px] rounded-sm bg-ink-0 px-4 font-mono text-[11px] uppercase tracking-[0.1em] text-bg-0"
          onClick={() => {
            navigator.clipboard.writeText(text).then(() => {
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1400);
            });
          }}
          type="button"
        >
          {copied ? "✓ copied" : "copy"}
        </button>
      </div>
      <pre
        aria-label="Commands to run Ironwright"
        className="focus-ring overflow-x-auto p-4 font-mono text-[12.5px] leading-6 text-ink-0"
        role="region"
        tabIndex={0}
      >
        {text}
      </pre>
    </div>
  );
}
