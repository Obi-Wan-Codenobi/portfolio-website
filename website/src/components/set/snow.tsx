"use client";

import { useEffect } from "react";
import { useTelevision } from "./television";

export default function Snow({ level }: { level: number }) {
  const { setBaseSnow } = useTelevision();
  useEffect(() => {
    setBaseSnow(level);
    return () => setBaseSnow(0);
  }, [level, setBaseSnow]);
  return null;
}
