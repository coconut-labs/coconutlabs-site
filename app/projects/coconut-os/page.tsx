import { RingConstruction } from "@/components/brand/RingConstruction";
import { ProjectHero } from "@/components/projects/ProjectHero";
import { loadProject } from "@/lib/content";
import { STATE } from "@/lib/estate";
import { Markdown } from "@/lib/markdown";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Coconut OS · Coconut Labs",
  description: "A Linux distribution where agents are first-class.",
  path: "/projects/coconut-os",
});

export default async function CoconutOsPage() {
  const project = await loadProject("coconut-os");
  return (
    <>
      {/* Only a drawing, because that is what it is: specs and prototypes. */}
      <ProjectHero
        ground="ink"
        name={project.name}
        ring={<RingConstruction />}
        specs={[
          { label: "state", value: STATE.coconutOs },
          { label: "what exists", value: "specs and kernel prototypes, nothing to install" },
        ]}
        tagline={project.tagline}
      >
        <a className="btn btn-line focus-ring" href={project.outbound} rel="noreferrer" target="_blank">
          {project.outboundLabel ?? "Open coconutos.org"}
        </a>
      </ProjectHero>
      <section className="content-band">
        <div className="content-inner">
          <div className="post-body post-lead">
            <Markdown content={project.content} />
          </div>
        </div>
      </section>
    </>
  );
}
