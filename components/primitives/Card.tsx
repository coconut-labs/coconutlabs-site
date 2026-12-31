import type { ReactNode } from "react";

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-sm border border-rule bg-bg-1 p-6 ${className}`.trim()}>{children}</div>;
}
