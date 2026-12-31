import { useSyncExternalStore } from "react";

/* One switch, read by the words and by the machine. */
let on = true;
const heard = new Set<() => void>();

export const limitIsOn = () => on;

export function setLimit(value: boolean) {
  on = value;
  for (const f of heard) f();
}

export const useLimit = () =>
  useSyncExternalStore(
    (f) => {
      heard.add(f);
      return () => heard.delete(f);
    },
    limitIsOn,
    () => true,
  );
