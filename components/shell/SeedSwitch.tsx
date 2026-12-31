"use client";

import { useEffect, useState } from "react";

/* Which brand seed this is, and the others. Preview only: the router on
   rebrand.coconutlabs.org says what there is (workers/rebrand/index.js), so a
   seed built today can link to one built later. The links are "?seed=2" with
   no path, which keeps the reader on the page they are comparing. */

type Seeds = { seeds: string[]; showing: string };

export function SeedSwitch() {
  const [state, setState] = useState<Seeds | null>(null);

  useEffect(() => {
    let gone = false;
    fetch("/_seeds")
      .then((r) => (r.ok ? r.json() : null))
      .then((s: Seeds | null) => {
        if (!gone && s && s.seeds.length > 1) setState(s);
      })
      .catch(() => {
        /* not behind the router: nothing to switch */
      });
    return () => {
      gone = true;
    };
  }, []);

  // On a phone it would sit on the buttons, so it leaves while the reader goes
  // down the page and comes back when they turn round.
  const [away, setAway] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) < 8) return;
      setAway(y > last && y > 80);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (!state) return null;
  return (
    <nav aria-label="Brand seed" className="seed-switch ground ground-ink no-print" data-away={away || undefined} data-testid="seed-switch">
      <span aria-hidden="true">Seed</span>
      {state.seeds.map((n) => (
        // A plain link: the router has to answer it, not the client router.
        <a aria-current={n === state.showing ? "true" : undefined} aria-label={`Seed ${n}`} className="focus-ring" href={`?seed=${n}`} key={n}>
          {n}
        </a>
      ))}
    </nav>
  );
}
