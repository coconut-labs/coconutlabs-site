import Link from "next/link";
import { RingRender } from "@/components/brand/RingRender";
import { ProjectHero } from "@/components/projects/ProjectHero";
import { loadProject } from "@/lib/content";
import { STATE } from "@/lib/estate";
import { Markdown } from "@/lib/markdown";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "mlxd · Coconut Labs",
  description: "Tenant-fair LLM inference on Apple Silicon.",
  path: "/projects/mlxd",
});

export default async function MlxdPage() {
  const project = await loadProject("mlxd");
  return (
    <>
      <ProjectHero
        ground="copper"
        name={project.name}
        ring={<RingRender eager material="copper" />}
        specs={[
          { label: "state", value: STATE.mlxd },
          { label: "result", value: "a light tenant’s median request: 43.3 s direct, 9.4 s through mlxd" },
          { label: "measured on", value: "one 60 s run per arm, n=12, gemma-3-12b on LM Studio, chip not recorded" },
        ]}
        tagline={project.tagline}
      >
        <Link className="btn btn-solid focus-ring" href="/evidence/one-noisy-tenant-on-a-mac">
          Read the measurement
        </Link>
        <a className="btn btn-line focus-ring" href={project.outbound} rel="noreferrer" target="_blank">
          {project.outboundLabel ?? "Open the project"}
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
