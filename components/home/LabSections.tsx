import Link from "next/link";
import { EmailLink } from "@/components/primitives/EmailLink";
import { getAllPosts } from "@/lib/content";
import { STATE } from "@/lib/estate";

/* The quiet half of the home page. It follows the reader's own scheme. */

const GRID = "content-inner grid gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]";

export async function RecentResults() {
  const posts = await getAllPosts();
  return (
    <section className="content-band">
      <div className={GRID}>
        <div>
          <h2 className="scene-title">Recent results</h2>
          <p className="mt-5 max-w-[34ch] leading-7 text-ink-1">
            A failed result gets an entry like any other.
          </p>
          <p className="mt-6">
            <Link className="link focus-ring" href="/evidence">
              All evidence
            </Link>
          </p>
        </div>
        <div className="border-t border-rule">
          {posts.slice(0, 4).map((post) => (
            <Link
              className="row-link focus-ring block border-b border-rule py-6"
              href={`/evidence/${post.slug}`}
              key={post.slug}
            >
              <h3 className="text-[clamp(1.25rem,1.7vw,1.6rem)] leading-tight tracking-[-0.02em]">{post.title}</h3>
              <p className="mt-2 max-w-[64ch] leading-7 text-ink-1">{post.dek}</p>
              <p className="mt-3 font-mono text-[12px] text-ink-2">{post.date}</p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

/* Every surface we run, with a real sentence and its state. A door in an
   unusual state says so. */
const SURFACES = [
  { host: "kvwarden.org", href: "https://kvwarden.org", state: STATE.kvwarden, copy: "The page and the package for KVWarden." },
  { host: "masterclass.coconutlabs.org", href: "https://masterclass.coconutlabs.org", state: "open", copy: "Five chapters on forward-deployed engineering." },
  { host: "The book under Coconut OS", href: "https://coconutos-learn.pages.dev", state: "open", copy: "Nineteen pages from the transistor to the scheduler." },
  { host: "coconutos.org", href: "https://coconutos.org", state: STATE.coconutOs, copy: "A Linux distribution that knows what an agent is. On hold while we rework it." },
  { host: "coconutlabs.org/live", href: "/live", state: "running", copy: "The operations record and the nightly loop." },
];

export function Surfaces() {
  return (
    <section className="content-band pt-0">
      <div className={GRID}>
        <h2 className="scene-title">One lab, several surfaces</h2>
        <ul className="border-t border-rule">
          {SURFACES.map((s) => (
            <li className="border-b border-rule" key={s.host}>
              <a
                className="row-link focus-ring grid gap-x-8 gap-y-1 py-4 md:grid-cols-[minmax(0,17rem)_minmax(0,1fr)_minmax(0,12rem)]"
                href={s.href}
              >
                <span className="font-medium leading-6">{s.host}</span>
                <span className="leading-6 text-ink-1">{s.copy}</span>
                <span className="font-mono text-[12px] leading-6 text-ink-2">{s.state}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function TheLab() {
  return (
    <section className="content-band pt-0">
      <div className={GRID}>
        <h2 className="scene-title">One engineer, close to the work.</h2>
        <div className="max-w-[60ch] space-y-5 text-[clamp(1.1rem,1.4vw,1.3rem)] leading-[1.6] text-ink-1">
          <p>
            Coconut Labs is the name I publish under. The work happens in the open at{" "}
            <a className="link focus-ring" href="https://github.com/coconut-labs">
              github.com/coconut-labs
            </a>{" "}
            and shows up here when there is a result worth standing behind. Jay Patel has built
            alongside me on several of these and is credited on them.
          </p>
          <p>
            <Link className="link focus-ring" href="/about">
              How I work
            </Link>
          </p>
          <div className="border-t border-rule pt-6">
            <p className="text-ink-0">Building something at this layer? Write us.</p>
            <div className="mt-4">
              <EmailLink className="text-[17px]" email="info@coconutlabs.org" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
