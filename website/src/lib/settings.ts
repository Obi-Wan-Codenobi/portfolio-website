import { useSyncExternalStore } from "react";
import { STORAGE_KEY } from "@/lib/before-paint";

export const PHOSPHORS = ["green", "amber", "white"] as const;
export const VOLUMES = ["off", "low", "high"] as const;
export const PICTURES = ["worn", "clean"] as const;

export type Phosphor = (typeof PHOSPHORS)[number];

export type Settings = {
  phosphor: Phosphor;
  volume: (typeof VOLUMES)[number];
  picture: (typeof PICTURES)[number];
};

export const DEFAULTS: Settings = {
  phosphor: "green",
  volume: "off",
  picture: "worn",
};

function pick<T extends string>(options: readonly T[], value: unknown, fallback: T): T {
  return options.includes(value as T) ? (value as T) : fallback;
}

export function parseSettings(raw: string | null): Settings {
  let saved: Partial<Record<keyof Settings, unknown>> | null = null;
  try {
    saved = JSON.parse(raw ?? "null");
  } catch {
    return DEFAULTS;
  }
  return {
    phosphor: pick(PHOSPHORS, saved?.phosphor, DEFAULTS.phosphor),
    volume: pick(VOLUMES, saved?.volume, DEFAULTS.volume),
    picture: pick(PICTURES, saved?.picture, DEFAULTS.picture),
  };
}

export function next<T>(options: readonly T[], current: T): T {
  return options[(options.indexOf(current) + 1) % options.length];
}

let current: Settings | null = null;
const listeners = new Set<() => void>();

function readSaved(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export function getSettings(): Settings {
  current ??= parseSettings(readSaved());
  return current;
}

export function updateSettings(change: Partial<Settings>) {
  current = { ...getSettings(), ...change };
  document.documentElement.dataset.phosphor = current.phosphor;
  document.documentElement.dataset.picture = current.picture;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
  } catch {
    // Storage is blocked in some private modes; the setting still applies to this visit.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useSettings(): Settings {
  return useSyncExternalStore(subscribe, getSettings, () => DEFAULTS);
}
