import { BenchScene } from "@/components/home/BenchScene";
import { HeroScene } from "@/components/home/HeroScene";
import { IronwrightScene } from "@/components/home/IronwrightScene";
import { KvwardenScene } from "@/components/home/KvwardenScene";
import { MlxdScene } from "@/components/home/MlxdScene";

/* Five scenes with one ring held still behind them. */
export function Home() {
  return (
    <>
      <HeroScene />
      <IronwrightScene />
      <KvwardenScene />
      <MlxdScene />
      <BenchScene />
    </>
  );
}
