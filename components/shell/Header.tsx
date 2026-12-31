"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Mark } from "@/components/brand/Mark";
import { NAV_COLUMNS } from "@/lib/nav";
import { ThemeToggle } from "./ThemeToggle";

/* The header is warm black on every page in both schemes. The ring and the
   name on the left, the menu and the scheme switch on the right. The menu
   columns come from lib/nav.ts, the same object the footer renders. Do not add
   a link here. */

const menuLinkClass =
  "focus-ring flex min-h-[44px] items-center rounded-sm text-[19px] tracking-[-0.01em] text-ink-0 decoration-accent decoration-2 underline-offset-4 hover:underline";

export function Header() {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();
  const previousPathname = useRef(pathname);

  // Any navigation closes the panel.
  useEffect(() => {
    if (previousPathname.current !== pathname) {
      previousPathname.current = pathname;
      setOpen(false);
    }
  }, [pathname]);

  // Escape closes the panel and hands focus back to the toggle.
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const closeMenu = () => setOpen(false);

  return (
    <header className="ground ground-ink no-print sticky top-0 z-50">
      <div className="flex items-center justify-between gap-4 h-[var(--header-height)] border-b border-hair px-[var(--space-page-x)]">
        <Link
          className="focus-ring flex min-h-[44px] items-center gap-[10px] rounded-sm text-[18px] font-medium tracking-[-0.02em] text-ink-0"
          href="/"
        >
          <Mark className="size-[26px]" />
          Coconut Labs
        </Link>

        <div className="flex items-center gap-[clamp(16px,3vw,28px)]">
          <button
            aria-controls="site-menu"
            aria-expanded={open}
            className="focus-ring flex min-h-[44px] cursor-pointer items-center justify-end gap-[10px] rounded-sm px-[2px] py-[6px] text-[15px] text-ink-0"
            onClick={() => setOpen((value) => !value)}
            ref={buttonRef}
            type="button"
          >
            {open ? "Close" : "Menu"}
            <span aria-hidden="true" className="flex flex-col gap-[3px]">
              <span className="block h-px w-4 bg-ink-0" />
              <span className="block h-px w-4 bg-ink-0" />
            </span>
          </button>
          <ThemeToggle />
        </div>
      </div>

      <div className="menu-panel border-b border-rule bg-bg-1" hidden={!open} id="site-menu">
        <nav
          aria-label="Primary"
          className="grid grid-cols-[repeat(auto-fit,minmax(210px,1fr))] gap-[clamp(22px,3vw,44px)] px-[var(--space-page-x)] pb-[clamp(28px,4vw,40px)] pt-[clamp(24px,3vw,36px)]"
        >
          {NAV_COLUMNS.map((column) => (
            <div className="flex flex-col gap-[2px]" key={column.label}>
              <p className="mb-[8px] text-[14px] text-ink-2">
                {column.label}
              </p>
              {column.links.map((link) =>
                link.external || link.plain ? (
                  <a className={menuLinkClass} href={link.href} key={link.href} onClick={closeMenu}>
                    {link.label}
                  </a>
                ) : (
                  <Link className={menuLinkClass} href={link.href} key={link.href} onClick={closeMenu}>
                    {link.label}
                  </Link>
                ),
              )}
            </div>
          ))}

          <div className="flex flex-col gap-[10px] self-start">
            <p className="text-[14px] text-ink-2">Write to us</p>
            <p className="text-[17px] text-ink-0">
              <a
                className="focus-ring rounded-sm transition hover:underline hover:underline-offset-[3px]"
                href="mailto:info@coconutlabs.org"
                onClick={closeMenu}
              >
                info@coconutlabs.org
              </a>
            </p>
          </div>
        </nav>
      </div>
    </header>
  );
}
