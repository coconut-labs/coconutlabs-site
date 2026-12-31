import Link from "next/link";
import { RingGauge } from "@/components/brand/RingGauge";
import { ProjectHero } from "@/components/projects/ProjectHero";
import { loadProject } from "@/lib/content";
import { STATE } from "@/lib/estate";
import { Markdown } from "@/lib/markdown";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "KVWarden · Coconut Labs",
  description: "Tenant fairness on shared inference.",
  path: "/projects/kvwarden",
});

export default async function KVWardenPage() {
  const project = await loadProject("kvwarden");
  return (
    <>
      <ProjectHero
        ground="bench"
        name={project.name}
        ring={
          <RingGauge label="ms to first token, p99" live marker={{ ms: 52.4, label: "alone 52.4" }} ms={61.5} />
        }
        specs={[
          { label: "state", value: STATE.kvwarden },
          { label: "result", value: "quiet tenant p99 in a flood: 1.17× of solo, 1.56× on FIFO" },
          { label: "sample", value: "one run per arm, n=310 to 311" },
          { label: "measured on", value: "1× A100, Llama-3.1-8B, vLLM 0.19.1, 300 s, first 10 s left out" },
        ]}
        tagline={project.tagline}
      >
        <Link className="btn btn-solid focus-ring" href="/evidence/benchmarks">
          See the full numbers
        </Link>
        <a className="btn btn-line focus-ring" href={project.outbound} rel="noreferrer" target="_blank">
          {project.outboundLabel ?? "Open kvwarden.org"}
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
