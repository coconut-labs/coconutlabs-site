import Link from "next/link";
import { buildMetadata } from "@/lib/seo";
import Replay from "./Replay";

export const metadata = buildMetadata({
  title: "Try Ironwright · Coconut Labs",
  description:
    "Five made-up companies, one recorded run. Open a case and see what the agent found, what policy refused, and what waited for a person. No install, no account.",
  path: "/projects/ironwright/demo",
});

const LINK = "focus-ring text-accent underline decoration-1 underline-offset-2";

export default function IronwrightDemoPage() {
  return (
    <section className="content-band">
      <div className="content-inner max-w-5xl">
        <p className="font-mono text-xs uppercase text-ink-2">
          <Link className={LINK} href="/projects/ironwright">
            Ironwright
          </Link>{" "}
          · recorded run
        </p>
        <h1 className="mt-5 text-[clamp(30px,4vw,46px)] leading-[1.05]">
          See what the agent may do, and what it may not
        </h1>
        <p className="mt-5 max-w-2xl text-lg leading-8 text-ink-1">
          Five made-up companies run on old files and old databases. Ironwright cleans up the data,
          then an agent works through business decisions on it. Open a case. Where policy says no, you
          see which rule said it.
        </p>
        <p className="mt-3 max-w-2xl text-base leading-7 text-ink-1">
          This page plays back one run of the engine. Nothing runs on a server, and nothing you
          click is sent anywhere by the demo. It is not the hosted version, which does not exist yet.
        </p>

        <div className="mt-10">
          <Replay />
        </div>

        <h2 className="mt-14 text-2xl">What this does not show</h2>
        <ul className="mt-4 grid max-w-2xl list-disc gap-3 pl-5 text-base leading-7 text-ink-1">
          <li>
            The companies and their data are generated, and we planted the problems. The answer key
            comes from the same generator, so a full score says the engine works on the cases it was
            built for. It says nothing about your data.
          </li>
          <li>
            No language model was called. Rules make the diagnosis, and a template writes the text.
            That is the default setup, and it needs no key.
          </li>
          <li>The reviewers are simulated. In this run no person approved anything. The old
            systems are stand-ins too.</li>
        </ul>

        <h2 className="mt-14 text-2xl">Run it yourself</h2>
        <p className="mt-3 max-w-2xl text-base leading-7 text-ink-1">
          You need git and{" "}
          <a className={LINK} href="https://docs.astral.sh/uv/">
            uv
          </a>
          . This makes the same five companies on your machine. It is free and needs no keys.
        </p>
        <pre
          aria-label="Commands to run Ironwright"
          className="focus-ring mt-4 max-w-2xl overflow-x-auto rounded-sm border border-rule bg-bg-2 p-4 font-mono text-[12.5px] leading-6 text-ink-0"
          role="region"
          tabIndex={0}
        >
          {`git clone https://github.com/ShreyPatel4/ironwright
cd ironwright
uv sync
uv run ironwright run --pack all
uv run python -m http.server 8001 --bind 127.0.0.1 -d web`}
        </pre>
        <p className="mt-3 max-w-2xl text-base leading-7 text-ink-1">
          Then open http://localhost:8001 for the full view: every table, check, rule and trace.
        </p>
      </div>
    </section>
  );
}
