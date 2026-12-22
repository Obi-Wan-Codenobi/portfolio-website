export const YARD = { width: 256, height: 144, top: 84, bottom: 134 };

export const FRAMING = 0.24;

export type Hen = {
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  facing: 1 | -1;
  pose: "walk" | "peck" | "idle";
  timer: number;
};

export type Feed = { x: number; y: number };

export type Coop = { hens: Hen[]; feed: Feed[] };

const WALK_SPEED = 14;
const RUN_SPEED = 52;
const REACH = 13;
const MAX_FEED = 24;
const PERSONAL_SPACE = { x: 20, y: 9 };

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

export function createCoop(): Coop {
  const hen = (x: number, y: number, facing: 1 | -1): Hen => ({
    x,
    y,
    targetX: x,
    targetY: y,
    facing,
    pose: "idle",
    timer: 1,
  });
  return { hens: [hen(92, 104, 1), hen(150, 122, -1), hen(204, 98, -1)], feed: [] };
}

export function throwFeed(coop: Coop, x: number, y: number, random = Math.random): Coop {
  const grains = Array.from({ length: 6 }, () => ({
    x: clamp(x + (random() - 0.5) * 34, 12, YARD.width - 12),
    y: clamp(y + (random() - 0.5) * 14, YARD.top, YARD.bottom),
  }));
  return { ...coop, feed: [...coop.feed, ...grains].slice(-MAX_FEED) };
}

function nearest(hen: Hen, feed: Feed[]): Feed | null {
  let best: Feed | null = null;
  let bestDistance = Infinity;
  for (const grain of feed) {
    const distance = Math.hypot(grain.x - hen.x, grain.y - hen.y);
    if (distance < bestDistance) {
      best = grain;
      bestDistance = distance;
    }
  }
  return best;
}

function spread(hens: Hen[], seconds: number): Hen[] {
  return hens.map((hen, i) => {
    let { x, y } = hen;
    hens.forEach((other, j) => {
      const dx = hen.x - other.x;
      const dy = hen.y - other.y;
      if (i === j || Math.abs(dx) >= PERSONAL_SPACE.x || Math.abs(dy) >= PERSONAL_SPACE.y) return;
      x += (dx === 0 ? Math.sign(i - j) : Math.sign(dx)) * RUN_SPEED * seconds;
      y += (dy === 0 ? Math.sign(i - j) : Math.sign(dy)) * WALK_SPEED * seconds;
    });
    return { ...hen, x: clamp(x, 12, YARD.width - 12), y: clamp(y, YARD.top, YARD.bottom) };
  });
}

export function visibleYard(width: number, height: number) {
  const scale = Math.max(width / YARD.width, height / YARD.height);
  return {
    scale,
    left: (YARD.width - width / scale) * FRAMING,
    top: (YARD.height - height / scale) / 2,
    width: width / scale,
  };
}

export function stepCoop(coop: Coop, seconds: number, random = Math.random): Coop {
  let feed = coop.feed;
  const hens = coop.hens.map((previous): Hen => {
    const hen = { ...previous, timer: previous.timer - seconds };
    if (hen.pose === "peck" && hen.timer > 0) return hen;

    const grain = nearest(hen, feed);
    if (grain) {
      hen.targetX = grain.x;
      hen.targetY = grain.y;
    }

    const dx = hen.targetX - hen.x;
    const dy = hen.targetY - hen.y;
    const distance = Math.hypot(dx, dy);

    if (grain && distance <= REACH) {
      feed = feed.filter((other) => other !== grain);
      return { ...hen, pose: "peck", timer: 0.5 };
    }
    if (distance > 1) {
      const stride = Math.min(distance, (grain ? RUN_SPEED : WALK_SPEED) * seconds);
      hen.x += (dx / distance) * stride;
      hen.y += (dy / distance) * stride;
      hen.pose = "walk";
      if (Math.abs(dx) > 1) hen.facing = dx > 0 ? 1 : -1;
      return hen;
    }
    if (hen.timer > 0) return hen.pose === "walk" ? { ...hen, pose: "idle" } : hen;

    if (random() < 0.45) return { ...hen, pose: "peck", timer: 0.4 + random() * 0.8 };
    if (random() < 0.4) return { ...hen, pose: "idle", timer: 0.8 + random() * 2 };
    return {
      ...hen,
      pose: "walk",
      timer: 0.5,
      targetX: clamp(hen.x + (random() - 0.5) * 110, 78, YARD.width - 14),
      targetY: YARD.top + 6 + random() * (YARD.bottom - YARD.top - 10),
    };
  });
  return { hens: spread(hens, seconds), feed };
}
