"use client";

import { useSelectedLayoutSegments } from "next/navigation";
import type { ReactNode } from "react";
import { isOffAir } from "@/lib/channels";
import Television from "./television";

export default function Broadcast({ children }: { children: ReactNode }) {
  if (isOffAir(useSelectedLayoutSegments())) return children;
  return <Television>{children}</Television>;
}
