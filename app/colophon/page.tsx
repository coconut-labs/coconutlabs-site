import Link from "next/link";
import { ColophonSection } from "@/components/colophon/ColophonSection";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Colophon · Coconut Labs",
  description: "Fonts, stack, and build notes for coconutlabs.org.",
  path: "/colophon",
});

export default function ColophonPage() {
  return (
    <section className="content-band">
      <div className="content-inner">
        <h1 className="page-title">How this page is made.</h1>
        <p className="mt-6 max-w-2xl text-base leading-7 text-ink-1">
          The type, the stack, and the build notes behind coconutlabs.org, for anyone curious how
          the site itself is put together.
        </p>
        <p className="mt-6">
          <Link
            className="link focus-ring"
            href="/projects"
          >
            For the work itself, see projects
          </Link>
        </p>
        <div className="mt-16">
          <ColophonSection title="Type">
            <p>Archivo for display, body, and interface text, stretched to its widest and heaviest cut for one word per page at most. IBM Plex Mono for code and for the small print under a number. Both are open source.</p>
          </ColophonSection>
          <ColophonSection title="The ring">
            <p>
              The mark is a halved coconut seen from the cut side: a circle of 100 with a hollow of
              66, set 13 off centre. It is drawn flat, as a dial, and as a construction drawing, and
              rendered in stone, iron and copper by a small path tracer written for the purpose.
              Every version uses the same numbers, so they line up when you scroll from one to the
              next.
            </p>
          </ColophonSection>
          <ColophonSection title="Colour">
            <p>
              Each project has a ground. Red is Ironwright, cool grey is KVWarden, black is mlxd,
              white is the demos, and warm black is the lab. Orange means a measurement of ours or
              something to press, and nothing else.
            </p>
          </ColophonSection>
          <ColophonSection title="Stack">
            <p>Next.js App Router, React, TypeScript, Tailwind CSS, MDX content files, Playwright, Vitest, axe-core, and Lighthouse CI.</p>
          </ColophonSection>
          <ColophonSection title="Inspiration">
            <p>Cutaway drawings, specimen drawers, bench instruments, and web pages that leave room for the result.</p>
          </ColophonSection>
        </div>
      </div>
    </section>
  );
}
