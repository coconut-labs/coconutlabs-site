"use client";

import { useEffect } from "react";
import { CHROME } from "@/lib/brand/chrome";

/* Light or dark, one button. Every press changes what is on screen: the old
   three-step cycle (system, light, dark) always had one press that did
   nothing, because "system" already was one of the other two.

   The scheme in force is always on <html data-theme>. The no-flash script in
   app/layout.tsx puts it there before first paint, from the reader's stored
   choice or else the OS. The label comes from CSS keyed off that attribute,
   so it is right before hydration and cannot drift from the page. */

function apply(theme: "light" | "dark") {
  document.documentElement.setAttribute("data-theme", theme);
  for (const meta of document.querySelectorAll('meta[name="theme-color"]')) {
    meta.setAttribute("content", CHROME[theme]);
  }
}

function stored(): string | null {
  try {
    return localStorage.getItem("theme");
  } catch {
    return null;
  }
}

export function ThemeToggle() {
  // Until the reader picks, keep following the OS if it changes.
  useEffect(() => {
    const os = window.matchMedia("(prefers-color-scheme: dark)");
    const follow = () => {
      if (!stored()) apply(os.matches ? "dark" : "light");
    };
    os.addEventListener("change", follow);
    return () => os.removeEventListener("change", follow);
  }, []);

  const flip = () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    apply(next);
    try {
      localStorage.setItem("theme", next);
    } catch {
      /* storage unavailable: still applied for this page view */
    }
  };

  return (
    <button
      className="focus-ring flex min-h-[44px] cursor-pointer items-center gap-[8px] rounded-sm px-[2px] py-[6px] text-[15px] text-ink-1"
      data-testid="theme-toggle"
      onClick={flip}
      type="button"
    >
      <span className="to-dark">
        <span aria-hidden="true">● </span>Dark<span className="sr-only"> theme</span>
      </span>
      <span className="to-light">
        <span aria-hidden="true">○ </span>Light<span className="sr-only"> theme</span>
      </span>
    </button>
  );
}
