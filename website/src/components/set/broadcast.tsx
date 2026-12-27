"use client";

import { useSelectedLayoutSegment } from "next/navigation";
import type { ReactNode } from "react";
import { isOffAir } from "@/lib/channels";
import Television from "./television";

export default function Broadcast({ children }: { children: ReactNode }) {
  const segment = useSelectedLayoutSegment();
  if (isOffAir(segment)) return children;
  return <Television>{children}</Television>;
}
