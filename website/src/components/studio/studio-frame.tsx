"use client";

import { useSelectedLayoutSegment } from "next/navigation";
import type { ReactNode } from "react";

export default function StudioFrame({ children }: { children: ReactNode }) {
  if (useSelectedLayoutSegment() === "videos") return children;
  return <div className="page page-wide studio">{children}</div>;
}
