import Link from "next/link";
import type { Ground } from "@/components/brand/Scene";
import { loadProject, loadWork } from "@/lib/content";
import { STATE } from "@/lib/estate";
import { leadOf, Markdown } from "@/lib/markdown";
import { IRONWRIGHT_APP } from "@/lib/seed";
import { buildMetadata } from "@/lib/seo";
import { SeedObject } from "@seed/object";

export const metadata = buildMetadata({
  title: "Projects · Coconut Labs",
  description: "The lab's projects: Ironwright, KVWarden, mlxd, Coconut OS, the hall of demos, and the smaller tools behind the public work. One lab, several surfaces.",
  path: "/projects",
});

// The entries carry the opening of each project page, up to its first heading.
// It goes through the renderer: printed as a plain string it shipped link
// brackets and "##" as text.
function ProjectLead({ content }: { content: string }) {
  return (
    <div className="mt-5 max-w-[62ch] space-y-4 leading-7 text-ink-1 [&_a]:text-accent [&_a]:underline [&_a]:decoration-1 [&_a]:underline-offset-2">
      <Markdown content={leadOf(content)} />
    </div>
  );
}

/* One specimen per project: its ring on its ground, then what it is, then its
   state. The tile is a link target for the eye only; the heading is the link. */
function Specimen({
  ground,
  ring,
  name,
  tagline,
  state,
  href,
  children,
  links,
}: {
  ground: Ground;
  ring: React.ReactNode;
  name: string;
  tagline: string;
  state: string;
  href: string;
  children: React.ReactNode;
  links: { label: string; href: string }[];
}) {
  return (
    <article className="grid gap-x-14 gap-y-7 border-t border-rule py-10 md:grid-cols-[minmax(0,19rem)_minmax(0,1fr)]">
      <div aria-hidden="true" className={`specimen-tile ground ground-${ground} relative aspect-square max-md:max-w-[15rem]`}>
        <div className="absolute inset-[15%]">{ring}</div>
      </div>
      <div>
        <h2 className="scene-title">
          <Link className="focus-ring rounded-sm decoration-accent decoration-2 underline-offset-[0.14em] hover:underline" href={href}>
            {name}
          </Link>
        </h2>
        <p className="mt-2 text-lg text-ink-0">{tagline}</p>
        <p className="mt-2 font-mono text-[12px] text-ink-2">{state}</p>
        {children}
        <p className="mt-6 flex flex-wrap gap-x-7 gap-y-2">
          {links.map((l) => (
            <a className="link focus-ring" href={l.href} key={l.href}>
              {l.label}
            </a>
          ))}
        </p>
      </div>
    </article>
  );
}

export default async function ProjectsPage() {
  const [kvwarden, mlxd, coconutOs, work] = await Promise.all([
    loadProject("kvwarden"),
    loadProject("mlxd"),
    loadProject("coconut-os"),
    loadWork(),
  ]);

  // Filter the tools list — flagships are projects, not tools.
  const tools = work.filter((entry) => !["KVWarden", "mlxd", "Coconut OS", "Ironwright"].includes(entry.name));

  return (
    <section className="content-band">
      <div className="content-inner">
        <h1 className="page-title">Projects</h1>
        <p className="lede mt-6 max-w-[56ch]">
          One lab, several surfaces. Each project says what state it is in. kvwarden.org and
          coconutos.org are separate domains for now, but everything here is Coconut Labs.
        </p>

        <div className="mt-14">
          <Specimen
            ground="red"
            href="/projects/ironwright"
            links={[
              ...(IRONWRIGHT_APP ? [{ label: "Open the live demo", href: IRONWRIGHT_APP }] : []),
              { label: "Click through a recorded run", href: "/projects/ironwright/demo" },
              { label: "GitHub", href: "https://github.com/ShreyPatel4/ironwright" },
            ]}
            name="Ironwright"
            ring={<SeedObject eager of="ironwright" />}
            state={STATE.ironwright}
            tagline="Old files go in. A decision you can audit comes out."
          >
            <p className="mt-5 max-w-[62ch] leading-7 text-ink-1">
              Mainframe files, aging databases and CSV drops, taken to the point where an AI agent
              can make a business decision on them. Five made-up companies to try it on, in your
              browser or on your own machine, for $0.
            </p>
          </Specimen>

          <Specimen
            ground="bench"
            href="/projects/kvwarden"
            links={[
              { label: "Read the launch", href: "/evidence/tenant-fairness-on-shared-inference" },
              { label: "GitHub", href: "https://github.com/coconut-labs/kvwarden" },
            ]}
            name={kvwarden.name}
            ring={<SeedObject of="kvwarden" />}
            state={`${STATE.kvwarden} · ${kvwarden.result}`}
            tagline={kvwarden.tagline}
          >
            <ProjectLead content={kvwarden.content} />
          </Specimen>

          <Specimen
            ground="copper"
            href="/projects/mlxd"
            links={[{ label: "Read the measurement", href: "/evidence/one-noisy-tenant-on-a-mac" }]}
            name={mlxd.name}
            ring={<SeedObject of="mlxd" />}
            state={STATE.mlxd}
            tagline={mlxd.tagline}
          >
            <ProjectLead content={mlxd.content} />
          </Specimen>

          <Specimen
            ground="ink"
            href="/projects/coconut-os"
            links={[{ label: "coconutos.org", href: "https://coconutos.org" }]}
            name={coconutOs.name}
            ring={<SeedObject of="coconut-os" />}
            state={`${STATE.coconutOs} · specs and kernel prototypes`}
            tagline={coconutOs.tagline}
          >
            <ProjectLead content={coconutOs.content} />
          </Specimen>

          <Specimen
            ground="white"
            href="/projects/gallery"
            links={[{ label: "The atlas", href: "/projects/agentic-mlops" }]}
            name="Hall of demos"
            ring={<SeedObject of="demos" />}
            state="running in your browser"
            tagline="An agentic MLOps atlas and a set of measured prototypes."
          >
            <p className="mt-5 max-w-[62ch] leading-7 text-ink-1">
              One method at two scales: a deep platform case study, and small free-standing
              prototypes, each solving one company&rsquo;s real data-systems bottleneck, with a
              guardrail you can run.
            </p>
          </Specimen>
        </div>

        {/* Tools & experiments */}
        <div className="border-t border-rule pt-10" id="tools">
          <h2 className="text-2xl tracking-[-0.02em]">Tools and experiments</h2>
          <p className="mt-3 max-w-2xl leading-7 text-ink-1">
            Smaller things, mostly the scaffolding behind the public work.
          </p>
          {tools.length === 0 ? (
            <p className="mt-8 text-ink-1">
              Nothing here yet. The repos live at{" "}
              <a className="link focus-ring" href="https://github.com/coconut-labs">
                github.com/coconut-labs
              </a>
              .
            </p>
          ) : (
            <ul className="mt-8 grid gap-x-14 md:grid-cols-2">
              {tools.map((tool) => (
                <li className="border-t border-rule py-5" key={tool.name}>
                  <a className="row-link focus-ring inline-flex items-baseline gap-3 text-xl text-ink-0" href={tool.repo_url}>
                    <span className="font-medium">{tool.name}</span>
                    <span className="font-mono text-xs text-ink-2">{tool.language}</span>
                  </a>
                  <p className="mt-1 max-w-prose text-[15px] leading-6 text-ink-1">{tool.description}</p>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-10">
            <a className="link focus-ring" href="/rss.xml">
              Subscribe by RSS
            </a>
          </p>
        </div>
      </div>
    </section>
  );
}
