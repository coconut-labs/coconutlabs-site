import Link from "next/link";
import { IRONWRIGHT_APP } from "@/lib/seed";
import { buildMetadata } from "@/lib/seo";
import Commands from "./Commands";
import Replay from "./Replay";
import data from "./runs.json";

export const metadata = buildMetadata({
  title: "Ironwright, a recorded run · Coconut Labs",
  description:
    "Five made-up companies, one recorded run. Open a case and see what the agent found, what policy refused, and what waited for a person. No install, no account.",
  path: "/projects/ironwright/demo",
});

const COMMANDS = `git clone https://github.com/ShreyPatel4/ironwright
cd ironwright
uv sync
uv run ironwright run --pack all
uv run python -m http.server 8001 --bind 127.0.0.1 -d web`;

const delivered = data.packs.reduce((n, p) => n + p.delivered, 0);
const failed = data.packs.reduce((n, p) => n + p.failed, 0);

const LINK = "focus-ring text-accent underline decoration-1 underline-offset-2";

export default function IronwrightDemoPage() {
  return (
    <section className="content-band">
      <div className="content-inner max-w-5xl">
        <p className="font-mono text-xs text-ink-2">
          <Link className={LINK} href="/projects/ironwright">
            Ironwright
          </Link>{" "}
          · recorded run
        </p>
        <h1 className="mt-5 page-title">
          See what the agent may do, and what it may not
        </h1>
        <p className="mt-5 max-w-2xl text-lg leading-8 text-ink-1">
          Five made-up companies run on old files and old databases. Ironwright cleans up the data,
          then an agent works through business decisions on it. Open a case. Where policy says no, you
          see why.
        </p>
        <p className="mt-3 max-w-2xl text-base leading-7 text-ink-1">
          This page plays back one run of the engine. Nothing runs on a server, and nothing you
          click is sent anywhere by the demo.{" "}
          {IRONWRIGHT_APP ? (
            <>
              The running version is{" "}
              <a className="link focus-ring" href={IRONWRIGHT_APP}>
                the live demo
              </a>
              .
            </>
          ) : (
            "It is not the hosted version, which does not exist yet."
          )}
        </p>

        <div className="mt-10">
          <Replay />
        </div>

        <div className="mt-12 rounded-sm border border-danger/40 bg-bg-1 p-6">
          <h2 className="font-mono text-[12px] text-danger">what this does not show</h2>
          <ul className="mt-4 max-w-3xl space-y-3 text-sm leading-6 text-ink-1">
            <li>
              Your data. The companies are generated, and we planted the problems. The answer key comes
              from the same generator, so a full score says the engine works on the cases it was built
              for.
            </li>
            <li>
              A language model. None was called. Rules make the diagnosis, and a template writes the
              text. That is the default setup, and it needs no key.
            </li>
            <li>A person approving anything. The reviewers are simulated, and so are the old systems.</li>
            <li>
              Clean recovery when an old system says no. After this run, {delivered} messages were
              delivered and {failed} failed. Another run can differ, because some timeouts are random.
              When a message failed in this version, the engine reversed the edits, but a record the
              action had created stayed in place. The engine now takes it back too, since{" "}
              <a
                className={LINK}
                href="https://github.com/ShreyPatel4/ironwright/commit/08960839f0fbcbd8d9581dc8bad18dfaabe24040"
              >
                commit 0896083
              </a>
              . This run is older than that.
            </li>
          </ul>
        </div>

        <h2 className="mt-14 text-2xl">Run it yourself</h2>
        <p className="mt-3 max-w-2xl text-base leading-7 text-ink-1">
          You need git and{" "}
          <a className={LINK} href="https://docs.astral.sh/uv/">
            uv
          </a>
          . This makes the same five companies on your machine. It is free and needs no keys.
        </p>
        <div className="mt-4 max-w-2xl">
          <Commands text={COMMANDS} />
        </div>
        <p className="mt-3 max-w-2xl text-base leading-7 text-ink-1">
          Then open http://localhost:8001 for a longer view: every case, the tables, the policy rules,
          and one trace for each kind of diagnosis.
        </p>
      </div>
    </section>
  );
}
