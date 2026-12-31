import Link from "next/link";
import { RingConstruction } from "@/components/brand/RingConstruction";
import { Scene } from "@/components/brand/Scene";
import { Turned } from "@/components/brand/Turned";

const ROWS = [
  { href: "/projects/risk-hotpath", name: "Pre-trade risk gate", what: "Checks an order before it leaves, in the hot path." },
  { href: "/projects/silent-data-regression-guardrail", name: "Silent data-regression guardrail", what: "Catches data that changed without an error." },
  { href: "/projects/latent-diffusion", name: "Latent diffusion mechanics", what: "What the model does to an image at each step." },
  { href: "/projects/agentic-mlops", name: "Agentic MLOps atlas", what: "A platform case study you can walk through." },
  { href: "/drawings", name: "Working drawings", what: "The lab’s systems, drawn as construction documents." },
];

export function BenchScene() {
  return (
    <Scene ground="white" labelledBy="bench-title" ring={<Turned deep><RingConstruction /></Turned>}>
      <div className="scene-copy">
        <h2 className="scene-title" id="bench-title">
          The smaller pieces run right here.
        </h2>
        <p className="lede mt-5 max-w-[42ch]">
          Demos you can use in the browser. The construction lines are left in.
        </p>
        <ul className="mt-7 border-t border-rule">
          {ROWS.map((r) => (
            <li className="border-b border-rule" key={r.href}>
              <Link className="row-link focus-ring block py-[0.8rem]" href={r.href}>
                <span className="block text-[17px] font-medium leading-snug">{r.name}</span>
                <span className="mt-0.5 block text-[14.5px] leading-snug text-ink-1">{r.what}</span>
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-7">
          <Link className="btn btn-solid focus-ring" href="/projects/gallery">
            Open the hall of demos
          </Link>
        </div>
      </div>
    </Scene>
  );
}
