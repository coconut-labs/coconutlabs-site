import Link from "next/link";
import type { ReactNode } from "react";
import { Specs } from "@/components/brand/Specs";
import { KVWARDEN, MLXD } from "@/lib/claims";
import { loadEvidenceFeed } from "@/lib/content";
import { STATE } from "@/lib/estate";
import { IRONWRIGHT_APP } from "@/lib/seed";

/* One screenful of a staged home page (seeds 2 and up): a still for readers
   who get no film, and the words. */
export function Step({
  ground,
  id,
  still,
  labelledBy,
  className = "",
  children,
}: {
  ground: string;
  id?: string;
  /** The picture shown when the stage is not running: its path up to `-WIDTH.avif`. */
  still?: string;
  labelledBy: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={labelledBy} className={`step ground ground-${ground} ${className}`.trim()} id={id}>
      {still ? (
        // Already sized and encoded, and an export has no image optimiser.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          alt=""
          className="step-still"
          decoding="async"
          height={900}
          loading={id ? "lazy" : "eager"}
          sizes="(max-width: 899px) 94vw, 46vw"
          src={`${still}-900.avif`}
          srcSet={[900, 1600, 2400].map((w) => `${still}-${w}.avif ${w}w`).join(", ")}
          width={900}
        />
      ) : null}
      <div className="step-copy">{children}</div>
    </section>
  );
}

const Row = ({ children }: { children: ReactNode }) => <div className="mt-7 flex flex-wrap gap-3">{children}</div>;

/* The part under each project's words is the same in every seed: what state it
   is in, what the numbers were measured on, and where to go next. */

export async function HeroActions() {
  const latest = (await loadEvidenceFeed())[0];
  return (
    <Row>
      {IRONWRIGHT_APP ? (
        <a className="btn btn-solid focus-ring" data-cta="hero" href={IRONWRIGHT_APP}>
          Open Ironwright
        </a>
      ) : (
        <Link className="btn btn-solid focus-ring" data-cta="hero" href="/projects/ironwright/demo">
          Click through Ironwright
        </Link>
      )}
      {latest ? (
        <Link className="btn btn-line focus-ring" href={latest.href}>
          Read the latest result
        </Link>
      ) : null}
    </Row>
  );
}

export function IronwrightFoot() {
  return (
    <>
      <Specs
        className="mt-7 max-w-[30rem]"
        items={[
          { label: "state", value: STATE.ironwright },
          { label: "try it on", value: "five made-up companies" },
        ]}
      />
      <Row>
        {IRONWRIGHT_APP ? (
          <a className="btn btn-solid focus-ring" href={IRONWRIGHT_APP}>
            Open the live demo
          </a>
        ) : (
          <Link className="btn btn-solid focus-ring" href="/projects/ironwright/demo">
            Click through a recorded run
          </Link>
        )}
        <Link className="btn btn-line focus-ring" href="/projects/ironwright">
          How it works
        </Link>
      </Row>
    </>
  );
}

export function KvwardenFoot() {
  return (
    <>
      <Specs
        className="mt-7 max-w-[30rem]"
        items={[
          { label: "state", value: STATE.kvwarden },
          { label: "measured on", value: KVWARDEN.regime },
          { label: "sample", value: KVWARDEN.sample },
        ]}
      />
      <Row>
        <Link className="btn btn-solid focus-ring" href="/evidence/benchmarks">
          See the full numbers
        </Link>
        <Link className="btn btn-line focus-ring" href="/projects/kvwarden">
          About KVWarden
        </Link>
      </Row>
    </>
  );
}

export function MlxdFoot() {
  return (
    <>
      <Specs
        className="mt-7 max-w-[30rem]"
        items={[
          { label: "state", value: STATE.mlxd },
          { label: "measured on", value: MLXD.regime },
          { label: "sample", value: MLXD.sample },
        ]}
      />
      <Row>
        <Link className="btn btn-solid focus-ring" href="/evidence/one-noisy-tenant-on-a-mac">
          Read the measurement
        </Link>
        <Link className="btn btn-line focus-ring" href="/projects/mlxd">
          About mlxd
        </Link>
      </Row>
    </>
  );
}

export function EvidenceFoot() {
  return (
    <Row>
      <Link className="btn btn-solid focus-ring" href="/evidence">
        Read the evidence
      </Link>
      <Link className="btn btn-line focus-ring" href="/projects/gallery">
        Try the demos
      </Link>
    </Row>
  );
}

export const Figure = ({ children }: { children: ReactNode }) => <strong className="figure">{children}</strong>;
