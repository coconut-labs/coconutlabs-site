import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/react";
import { Footer } from "@/components/shell/Footer";
import { Header } from "@/components/shell/Header";
import { buildMetadata } from "@/lib/seo";
import { archivo, plexMono } from "./fonts";
import "./globals.css";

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

/* The header is the same warm black in both schemes, so the browser chrome
   above it is too. */
export const viewport: Viewport = {
  colorScheme: "light dark",
  themeColor: "#130E0A",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      className={`${archivo.variable} ${plexMono.variable}`}
      lang="en"
      suppressHydrationWarning
    >
      <body>
        {/* No-flash theme replay. Parser-blocking and first in the document
            body, so a stored explicit theme lands on <html> before anything
            paints. App Router owns <head>, and React does not hoist inline
            scripts, so first-in-body is the earliest slot we control; it
            runs before first paint of any content below it. Kept tiny and
            try/wrapped: storage can be unavailable (private mode). */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              '(function(){try{var t=localStorage.getItem("theme");if(t==="light"||t==="dark"){document.documentElement.setAttribute("data-theme",t)}}catch(e){}})();',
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
          {process.env.STATIC_PREVIEW === "1" ? null : <Analytics />}
        </div>
      </body>
    </html>
  );
}
