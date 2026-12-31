import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/react";
import { Footer } from "@/components/shell/Footer";
import { Header } from "@/components/shell/Header";
import { SeedSwitch } from "@/components/shell/SeedSwitch";
import { buildMetadata } from "@/lib/seo";
import { SEED } from "@/lib/seed";
import "./globals.css";
import { CHROME } from "@seed/brand";
import { fontClass } from "@seed/fonts";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://coconutlabs.org"),
  ...buildMetadata({
    title: "Coconut Labs",
    description: "Tools for old data, shared GPUs and small machines, with their insides showing: how each one works, what we measured, and what failed.",
  }),
  icons: {
    icon: "/favicon.svg",
  },
};

/* The browser chrome matches the header in either scheme. ThemeToggle keeps it
   right after a press. */
export const viewport: Viewport = {
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: CHROME.light },
    { media: "(prefers-color-scheme: dark)", color: CHROME.dark },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      className={fontClass}
      data-seed={SEED}
      lang="en"
      suppressHydrationWarning
    >
      <body>
        {/* No-flash theme replay. Parser-blocking and first in the document
            body, so the scheme (the stored choice, or else the OS) is on <html>
            before anything paints. App Router owns <head>, and React does not hoist inline
            scripts, so first-in-body is the earliest slot we control; it
            runs before first paint of any content below it. Kept tiny and
            try/wrapped: storage can be unavailable (private mode). */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              '(function(){var t;try{t=localStorage.getItem("theme")}catch(e){}if(t!=="light"&&t!=="dark"){t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}document.documentElement.setAttribute("data-theme",t)})();',
          }}
        />
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <div className="page-shell">
          <Header />
          <main id="main">{children}</main>
          <Footer />
          {/* Vercel serves the script this loads, so it 404s anywhere else. */}
          {process.env.STATIC_PREVIEW === "1" ? <SeedSwitch /> : <Analytics />}
        </div>
      </body>
    </html>
  );
}
