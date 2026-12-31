import type { ReactNode } from "react";
import type { Ground } from "@/components/brand/Scene";
import { Specs } from "@/components/brand/Specs";

/* The top of a project page: the ground and the ring the project has on the
   home page, so arriving here from there is arriving at the same thing. */
export function ProjectHero({
  name,
  tagline,
  ground,
  ring,
  specs,
  loud = false,
  children,
}: {
  name: string;
  tagline: string;
  ground: Ground;
  ring: ReactNode;
  specs: { label: string; value: string }[];
  loud?: boolean;
  children?: ReactNode;
}) {
  return (
    <header className={`room ground ground-${ground}`}>
      <div className="room-inner">
        <div className="min-w-0">
          <h1 className={loud ? "room-title loud" : "room-title"}>{name}</h1>
          <p className="lede mt-7 max-w-[44ch]">{tagline}</p>
          <Specs className="mt-8 max-w-[34rem]" items={specs} />
          {children ? <div className="mt-8 flex flex-wrap gap-3">{children}</div> : null}
        </div>
        <div aria-hidden="true" className="room-ring">
          {ring}
        </div>
      </div>
    </header>
  );
}
