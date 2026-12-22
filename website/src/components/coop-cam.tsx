"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { prefersStill } from "@/components/set/signal";
import { createCoop, FRAMING, stepCoop, throwFeed, visibleYard, YARD, type Coop, type Hen } from "@/lib/coop";
import { useSettings } from "@/lib/settings";

const STAND = [
  "..........##....",
  "..........####..",
  ".........#####..",
  "##.......##o#++.",
  "###......####...",
  "####....#####...",
  ".############...",
  ".############...",
  "..###---#####...",
  "..####-#####....",
  "...########.....",
  ".....####.......",
];
const LEGS = [
  ["......+.+.......", "......+.+.......", ".....++.++......"],
  [".....+...+......", "....+.....+.....", "...++.....++...."],
];
const PECK = [
  "................",
  "##..............",
  "###.............",
  "####............",
  ".##########.....",
  ".############...",
  "..###---######..",
  "..####-#######..",
  "...########o##..",
  ".....####..####.",
  "......+.+...##+.",
  "......+.+.....+.",
  ".....++.++......",
];
const DOG = [
  "...................##.......",
  "...................###......",
  "..................-#####....",
  ".......########...-##--##...",
  "....#############.--######+.",
  "..#################-#######.",
  ".##################--####...",
  ".#####-#############........",
  "######--##########-#####....",
  "##.#####-#######...#######..",
  "####........................",
];

const COOP_LEFT = 36;

type Shades = { dark: string; mid: string; lit: string; hot: string };

function drawSprite(
  ctx: CanvasRenderingContext2D,
  rows: string[],
  left: number,
  top: number,
  flip: boolean,
  shades: Shades,
) {
  const palette: Record<string, string> = { "#": shades.lit, "-": shades.mid, "+": shades.hot, o: "#000" };
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const color = palette[row[x]];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(left) + (flip ? row.length - 1 - x : x), Math.round(top) + y, 1, 1);
    }
  });
}

function drawHen(ctx: CanvasRenderingContext2D, hen: Hen, time: number, shades: Shades) {
  const bob = hen.pose === "peck" && Math.sin(time * 22) > 0;
  const stride = hen.pose === "walk" && Math.floor(time * 9) % 2 ? 1 : 0;
  const rows = bob ? PECK : [...STAND, ...LEGS[stride]];
  ctx.fillStyle = "rgba(0,0,0,0.45)";
  ctx.fillRect(Math.round(hen.x) - 6, Math.round(hen.y), 12, 2);
  drawSprite(ctx, rows, hen.x - 8, hen.y - rows.length + 1, hen.facing === -1, shades);
}

function drawYard(ctx: CanvasRenderingContext2D, shades: Shades) {
  const { width, height } = YARD;
  ctx.fillStyle = shades.dark;
  ctx.fillRect(0, 0, width, height);

  ctx.globalAlpha = 0.16;
  ctx.fillStyle = shades.mid;
  ctx.fillRect(0, 74, width, height - 74);
  ctx.globalAlpha = 0.5;
  for (let i = 1; i <= 150; i++) {
    const x = (i * 0.61803) % 1;
    const y = (i * i * 0.41421) % 1;
    ctx.fillRect(x * width, 78 + Math.floor(y * (height - 80)), 1 + (i % 3), 1);
  }

  ctx.globalAlpha = 0.45;
  for (let x = 100; x < width; x += 16) ctx.fillRect(x, 48, 3, 30);
  ctx.fillRect(96, 54, width, 2);
  ctx.fillRect(96, 66, width, 2);

  ctx.globalAlpha = 0.6;
  ctx.fillRect(COOP_LEFT, 36, 52, 46);
  ctx.globalAlpha = 1;
  ctx.fillStyle = shades.mid;
  for (let i = 0; i < 16; i++) ctx.fillRect(COOP_LEFT + 11 - i, 20 + i, 30 + i * 2, 1);
  ctx.fillStyle = shades.dark;
  for (let x = COOP_LEFT + 6; x < COOP_LEFT + 52; x += 7) ctx.fillRect(x, 37, 1, 45);
  ctx.fillStyle = "#000";
  ctx.fillRect(COOP_LEFT + 18, 54, 17, 28);
  ctx.fillStyle = shades.mid;
  for (let i = 0; i < 4; i++) ctx.fillRect(COOP_LEFT + 16 - i, 82 + i * 2, 21 + i * 2, 1);
}

export default function CoopCam() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const coop = useRef<Coop>(createCoop());
  const fedAt = useRef(-Infinity);
  const [clock, setClock] = useState("");
  const { phosphor } = useSettings();

  useEffect(() => {
    const update = () => setClock(new Date().toLocaleString("sv-SE"));
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const css = getComputedStyle(canvas);
    const shade = (name: string) => css.getPropertyValue(name).trim();
    const shades: Shades = {
      dark: shade("--tube"),
      mid: shade("--phosphor-dim"),
      lit: shade("--phosphor"),
      hot: shade("--phosphor-hot"),
    };
    const still = prefersStill();
    const yard = document.createElement("canvas");
    yard.width = YARD.width;
    yard.height = YARD.height;
    const yardCtx = yard.getContext("2d");
    if (yardCtx) drawYard(yardCtx, shades);

    let request = 0;
    let last = performance.now();
    const loop = (now: number) => {
      request = requestAnimationFrame(loop);
      const seconds = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!still || now - fedAt.current < 6000) coop.current = stepCoop(coop.current, seconds);

      ctx.drawImage(yard, 0, 0);
      drawSprite(ctx, DOG, 44, 106, false, { ...shades, mid: shades.dark });
      if (!still) {
        const breath = Math.floor(now / 700) % 4;
        ctx.fillStyle = shades.lit;
        ctx.font = "8px monospace";
        ctx.fillText("z".repeat(breath), 70, 103 - breath);
      }
      ctx.fillStyle = shades.hot;
      for (const grain of coop.current.feed) ctx.fillRect(Math.round(grain.x), Math.round(grain.y), 2, 1);
      for (const hen of [...coop.current.hens].sort((a, b) => a.y - b.y)) {
        drawHen(ctx, hen, still ? 0 : now / 1000, shades);
      }
    };
    request = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(request);
  }, [phosphor]);

  const feed = useCallback((x: number, y: number) => {
    fedAt.current = performance.now();
    coop.current = throwFeed(coop.current, x, y);
  }, []);

  const onPointerDown = (event: PointerEvent<HTMLCanvasElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const view = visibleYard(box.width, box.height);
    feed(view.left + (event.clientX - box.left) / view.scale, view.top + (event.clientY - box.top) / view.scale);
  };

  const onThrow = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const view = visibleYard(canvas.clientWidth, canvas.clientHeight);
    feed(view.left + view.width * (0.5 + Math.random() * 0.35), 94 + Math.random() * 32);
  };

  return (
    <div className="coop">
      <canvas
        ref={canvasRef}
        width={YARD.width}
        height={YARD.height}
        className="coop-view"
        style={{ objectPosition: `${FRAMING * 100}% 50%` }}
        role="img"
        aria-label="Night-vision camera in a chicken yard: three chickens wander around while a dog sleeps by the coop."
        onPointerDown={onPointerDown}
      />
      <div className="coop-overlay">
        <h1>Coop cam</h1>
        <p className="coop-clock">{clock}</p>
      </div>
      <button type="button" className="coop-feed" onClick={onThrow}>
        Throw feed
      </button>
    </div>
  );
}
