import { RecentResults, Surfaces, TheLab } from "@/components/home/LabSections";
import { Home } from "@seed/home";

/* The seed's own opening, then the plain part every seed shares. Order is
   priority: Ironwright is the thing we most want a stranger to run. */
export default function HomePage() {
  return (
    <>
      <Home />
      <RecentResults />
      <Surfaces />
      <TheLab />
    </>
  );
}
