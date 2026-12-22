export type Point = { x: number; y: number };

export type Stain = Point & { strength: number };

export type Signal = {
  snow: number;
  baseSnow: number;
  degauss: number;
  magnet: Point | null;
  stains: Stain[];
  draw: () => void;
};

export const MAX_STAINS = 8;

export function createSignal(): Signal {
  return { snow: 0, baseSnow: 0, degauss: 0, magnet: null, stains: [], draw: () => {} };
}

export function addStain(stains: Stain[], point: Point): Stain[] {
  return [...stains, { ...point, strength: 1 }].slice(-MAX_STAINS);
}

export function prefersStill(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function ramp(duration: number, onFrame: (remaining: number) => void): Promise<void> {
  return new Promise((resolve) => {
    const start = performance.now();
    const tick = (now: number) => {
      const remaining = Math.max(0, 1 - (now - start) / duration);
      onFrame(remaining);
      if (remaining > 0) requestAnimationFrame(tick);
      else resolve();
    };
    requestAnimationFrame(tick);
  });
}
