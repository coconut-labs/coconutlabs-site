import { BenchScene } from "@/components/home/BenchScene";
import { HeroScene } from "@/components/home/HeroScene";
import { IronwrightScene } from "@/components/home/IronwrightScene";
import { KvwardenScene } from "@/components/home/KvwardenScene";
import { RecentResults, Surfaces, TheLab } from "@/components/home/LabSections";
import { MlxdScene } from "@/components/home/MlxdScene";

/* Five scenes with one ring held still behind them, then the plain part.
   Order is priority: Ironwright is the thing we most want a stranger to run. */
export default function HomePage() {
  return (
    <>
      <HeroScene />
      <IronwrightScene />
      <KvwardenScene />
      <MlxdScene />
      <BenchScene />
      <RecentResults />
      <Surfaces />
      <TheLab />
    </>
  );
}
