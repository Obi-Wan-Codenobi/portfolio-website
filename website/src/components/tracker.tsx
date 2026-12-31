"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { readBrowser } from "@/lib/fingerprint";
import type { SignalReport } from "@/lib/signal-report";

const SESSION_KEY = "tv-session";
const TICK_MS = 1000;
const REPORT_EVERY_MS = 15_000;
const IDLE_AFTER_MS = 60_000;
const ACTIVITY = ["pointermove", "pointerdown", "keydown", "wheel", "touchstart"] as const;

let browser: ReturnType<typeof readBrowser> | undefined;
let interacted = false;

function sessionId(): string {
  const id = sessionStorage.getItem(SESSION_KEY) ?? crypto.randomUUID();
  sessionStorage.setItem(SESSION_KEY, id);
  return id;
}

const optedOut = () => (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true;

function watch(path: string): () => void {
  const picture = document.querySelector(".picture");
  const view = crypto.randomUUID();
  const session = sessionId();
  let identity: Awaited<ReturnType<typeof readBrowser>> | undefined;
  let engagedMs = 0;
  let scrollDepth = 0;
  let lastTick = performance.now();
  let lastActivity = lastTick;
  let lastReport = lastTick;
  let sent = "";

  const measureScroll = () => {
    if (!picture) return;
    const depth = ((picture.scrollTop + picture.clientHeight) / picture.scrollHeight) * 100;
    scrollDepth = Math.max(scrollDepth, Math.min(100, Math.round(depth)));
  };
  const tick = () => {
    const now = performance.now();
    if (!document.hidden && now - lastActivity < IDLE_AFTER_MS) engagedMs += Math.min(now - lastTick, TICK_MS * 2);
    lastTick = now;
    if (now - lastReport >= REPORT_EVERY_MS) report();
  };
  const report = () => {
    if (!identity) return;
    lastReport = performance.now();
    const body: SignalReport = {
      view,
      session,
      path,
      ...identity,
      engagedMs: Math.round(engagedMs),
      scrollDepth,
      interacted,
      referrer: document.referrer,
    };
    const payload = JSON.stringify(body);
    if (payload === sent) return;
    sent = payload;
    navigator.sendBeacon("/api/signal", new Blob([payload], { type: "application/json" }));
  };
  const onActivity = (event: Event) => {
    if (!event.isTrusted) return;
    interacted = true;
    lastActivity = performance.now();
  };
  const onScroll = () => {
    lastActivity = performance.now();
    measureScroll();
  };
  const leave = () => {
    tick();
    report();
  };
  const onVisibility = () => {
    if (document.hidden) leave();
    else lastTick = lastActivity = performance.now();
  };

  let gone = false;
  browser ??= readBrowser();
  browser.then(
    (read) => {
      if (gone) return;
      identity = read;
      measureScroll();
      report();
    },
    () => {},
  );

  const timer = setInterval(tick, TICK_MS);
  ACTIVITY.forEach((name) => window.addEventListener(name, onActivity, { passive: true }));
  picture?.addEventListener("scroll", onScroll, { passive: true });
  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("pagehide", leave);
  return () => {
    gone = true;
    leave();
    clearInterval(timer);
    ACTIVITY.forEach((name) => window.removeEventListener(name, onActivity));
    picture?.removeEventListener("scroll", onScroll);
    document.removeEventListener("visibilitychange", onVisibility);
    window.removeEventListener("pagehide", leave);
  };
}

export default function Tracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (pathname.startsWith("/studio") || pathname.startsWith("/v/") || !window.isSecureContext || optedOut()) return;
    try {
      return watch(pathname);
    } catch {}
  }, [pathname]);

  return null;
}
