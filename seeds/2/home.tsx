import { FilmStage } from "@/components/home/FilmStage";
import {
  EvidenceFoot,
  Figure,
  HeroActions,
  IronwrightFoot,
  KvwardenFoot,
  MlxdFoot,
  Step,
} from "@/components/home/Step";
import { KVWARDEN, MLXD } from "@/lib/claims";
import { FILM } from "./film";
import { HEADLINE } from "./headline";

/* The outside of a coconut is the hard part and the useful part is inside.
   Each layer is one of our projects, in the order you meet them on the way in. */

const GROUNDS = ["ink", "ink", "red", "bench", "copper", "white"];
const IDLE = [0.005, 0.105] as const;
const still = (n: string) => `/seeds/2/still/${n}.avif`;

const LAYERS = [
  { id: "husk", layer: "Husk", name: "Ironwright" },
  { id: "shell", layer: "Shell", name: "KVWarden" },
  { id: "flesh", layer: "Flesh", name: "mlxd" },
  { id: "water", layer: "Water", name: "The evidence" },
];

export function Home() {
  return (
    <FilmStage film={FILM} grounds={GROUNDS} idle={IDLE}>
      <Step ground="ink" labelledBy="hero-title" still={still("whole")}>
        <h1 className="display" id="hero-title">
          {HEADLINE}
        </h1>
        <p className="lede mt-7 max-w-[38ch]">
          Old files, crowded GPUs, small machines. Coconut Labs builds tools that get through to
          what is useful inside, and publishes what it measured on the way.
        </p>
        <HeroActions />
      </Step>

      <Step className="step-all" ground="ink" labelledBy="layers-title" still={still("apart")}>
        <h2 className="scene-title" id="layers-title">
          Four layers, four pieces of work.
        </h2>
        <ul className="layer-list">
          {LAYERS.map((l) => (
            <li key={l.id}>
              <a className="focus-ring" href={`#${l.id}`}>
                <span className="layer-name">{l.layer}</span>
                <span>{l.name}</span>
              </a>
            </li>
          ))}
        </ul>
      </Step>

      <Step ground="red" id="husk" labelledBy="husk-title" still={still("husk")}>
        <h2 className="scene-title" id="husk-title">
          The husk is old data.
        </h2>
        <p className="lede mt-5 max-w-[42ch]">
          It is tough, tangled, and wrapped around everything. Ironwright takes mainframe files,
          aging databases and CSV drops to the point where an AI agent can make a business decision
          on them. Policy can refuse it, and every action it takes is logged.
        </p>
        <IronwrightFoot />
      </Step>

      <Step ground="bench" id="shell" labelledBy="shell-title" still={still("shell")}>
        <h2 className="scene-title" id="shell-title">
          The shell is a limit.
        </h2>
        <p className="lede mt-5 max-w-[42ch]">
          KVWarden keeps one heavy user from taking everyone else&rsquo;s GPU time. In a flood, a quiet
          user waits <Figure>{KVWARDEN.withLimit} ms</Figure> for a first token at p99 with the limit
          on, and <Figure>{KVWARDEN.noLimit} ms</Figure> without it. The price: {KVWARDEN.refused} of
          the heavy user&rsquo;s requests were refused.
        </p>
        <KvwardenFoot />
      </Step>

      <Step ground="copper" id="flesh" labelledBy="flesh-title" still={still("flesh")}>
        <h2 className="scene-title" id="flesh-title">
          The flesh is the machine you already own.
        </h2>
        <p className="lede mt-5 max-w-[42ch]">
          mlxd decides whose turn it is on a Mac. On a busy one, a light user&rsquo;s median request
          took <Figure>{MLXD.through} s</Figure> through mlxd and <Figure>{MLXD.direct} s</Figure>{" "}
          sent direct. The heavy user paid for part of the difference by waiting longer.
        </p>
        <MlxdFoot />
      </Step>

      <Step ground="white" id="water" labelledBy="water-title" still={still("water")}>
        <h2 className="scene-title" id="water-title">
          The water is the proof.
        </h2>
        <p className="lede mt-5 max-w-[42ch]">
          It is clear, and it is in the middle of everything. Every number here says what it was
          measured on, and a failed result gets an entry like any other.
        </p>
        <EvidenceFoot />
      </Step>
    </FilmStage>
  );
}
