"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { follow, handFor, MOST, still } from "@/lib/turn";

/** A flat drawing that turns with the rendered things around it. They have no
    vanishing point, so for a drawing a turn is only a squeeze. With `deep` it
    has a far side too, which slides out from behind as it goes round. */
export function Turned({ children, deep = false, className = "" }: { children: ReactNode; deep?: boolean; className?: string }) {
  const root = useRef<HTMLSpanElement>(null);
  const [turns, setTurns] = useState(false);

  useEffect(() => {
    const el = root.current;
    if (!el || still()) return;
    const { hand, done } = handFor(el);
    const release = hand.hold(el);
    const leave = follow(el, hand, (t) => {
      const a = (t * MOST * Math.PI) / 180;
      el.style.setProperty("--squeeze", Math.cos(a).toFixed(4));
      el.style.setProperty("--slide", Math.sin(a).toFixed(4));
      el.style.setProperty("--far", Math.min(1, Math.abs(Math.sin(a)) * 6).toFixed(3));
      el.dataset.turn = t.toFixed(3);
    });
    setTurns(true);
    return () => {
      leave();
      release();
      done();
      setTurns(false);
    };
  }, []);

  return (
    <span className={`turned ${className}`.trim()} data-turns={turns ? "yes" : undefined} ref={root}>
      {deep && turns ? <span className="turned-far">{children}</span> : null}
      <span className="turned-face">{children}</span>
    </span>
  );
}
