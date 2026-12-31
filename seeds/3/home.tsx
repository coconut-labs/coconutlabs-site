import {
  EvidenceFoot,
  Figure,
  HeroActions,
  IronwrightFoot,
  KvwardenFoot,
  MlxdFoot,
  Step,
} from "@/components/home/Step";
import { MLXD } from "@/lib/claims";
import { HEADLINE } from "./headline";
import { LimitSwitch } from "./LimitSwitch";
import { Machine } from "./Machine";

/* What the lab does, as a marble machine, from the top down: sort what comes
   in, keep one colour from taking the track, share a small wheel, count. */

const GROUNDS = ["ink", "red", "bench", "copper", "white"];
const still = (n: string) => `/seeds/3/still/${n}.avif`;

export function Home() {
  return (
    <Machine grounds={GROUNDS}>
      <Step ground="ink" labelledBy="hero-title" still={still("whole")}>
        <h1 className="display" id="hero-title">
          {HEADLINE}
        </h1>
        <p className="lede mt-7 max-w-[38ch]">
          Coconut Labs builds tools for old data, shared GPUs and small machines. This is what they
          do, as a marble machine. The machine is a picture. The numbers beside it are measured.
        </p>
        <HeroActions />
      </Step>

      <Step ground="red" id="drum" labelledBy="drum-title" still={still("drum")}>
        <h2 className="scene-title" id="drum-title">
          Odd shapes go in. Marbles come out.
        </h2>
        <p className="lede mt-5 max-w-[42ch]">
          Ironwright takes mainframe files, aging databases and CSV drops to the point where an AI
          agent can make a business decision on them. Policy can refuse it, and every action it
          takes is logged.
        </p>
        <IronwrightFoot />
      </Step>

      <Step ground="bench" id="gate" labelledBy="gate-title" still={still("gate")}>
        <h2 className="scene-title" id="gate-title">
          Nobody gets the whole track.
        </h2>
        <p className="lede mt-5 max-w-[42ch]">
          Yellow is a heavy user, red is a quiet one. KVWarden is the gate: when yellow has had its
          share, it goes in the bucket.
        </p>
        <LimitSwitch />
        <KvwardenFoot />
      </Step>

      <Step ground="copper" id="wheel" labelledBy="wheel-title" still={still("wheel")}>
        <h2 className="scene-title" id="wheel-title">
          Two lanes, one small wheel.
        </h2>
        <p className="lede mt-5 max-w-[42ch]">
          mlxd decides whose turn it is on a Mac. On a busy one, a light user&rsquo;s median request
          took <Figure>{MLXD.through} s</Figure> through mlxd and <Figure>{MLXD.direct} s</Figure>{" "}
          sent direct. The heavy user paid for part of the difference by waiting longer.
        </p>
        <MlxdFoot />
      </Step>

      <Step ground="white" id="count" labelledBy="count-title" still={still("tubes")}>
        <h2 className="scene-title" id="count-title">
          Count what comes out.
        </h2>
        <p className="lede mt-5 max-w-[42ch]">
          Every number we publish says what it was measured on. A failed result gets an entry like
          any other.
        </p>
        <EvidenceFoot />
      </Step>
    </Machine>
  );
}
