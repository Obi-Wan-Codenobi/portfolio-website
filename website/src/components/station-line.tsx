"use client";

import { useEffect, useState } from "react";
import { browserName, osName } from "@/lib/visitor";

export default function StationLine() {
  const [line, setLine] = useState<{ clock: string; visitor: string } | null>(null);

  useEffect(() => {
    const visitor = `Accessing via ${browserName(navigator.userAgent)} on ${osName(navigator.userAgent)}`;
    const update = () =>
      setLine({
        visitor,
        clock: new Date().toLocaleString("en-US", { weekday: "short", hour: "numeric", minute: "2-digit" }),
      });
    update();
    const timer = setInterval(update, 10_000);
    return () => clearInterval(timer);
  }, []);

  return (
    <p className="station-line">
      <span>{line?.clock ?? " "}</span>
      <span>{line?.visitor}</span>
    </p>
  );
}
