"use client";

import { useRef, useState, type PointerEvent, type RefObject } from "react";
import { addStain, type Point, type Signal } from "./signal";

const STAIN_SPACING = 90;

type Props = {
  tube: RefObject<HTMLElement | null>;
  signal: RefObject<Signal>;
  onStain: () => void;
};

export default function Magnet({ tube, signal, onStain }: Props) {
  const grab = useRef<Point | null>(null);
  const lastStain = useRef<Point | null>(null);
  const [offset, setOffset] = useState<Point | null>(null);

  const leaveStain = (point: Point) => {
    lastStain.current = point;
    signal.current.stains = addStain(signal.current.stains, point);
    signal.current.draw();
    onStain();
  };

  const onPointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    grab.current = { x: event.clientX, y: event.clientY };
    lastStain.current = null;
  };

  const onPointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    if (!grab.current || !tube.current) return;
    setOffset({ x: event.clientX - grab.current.x, y: event.clientY - grab.current.y });

    const screen = tube.current.getBoundingClientRect();
    const point = { x: event.clientX - screen.left, y: event.clientY - screen.top };
    const near = point.x > -60 && point.y > -60 && point.x < screen.width + 60 && point.y < screen.height + 60;
    signal.current.magnet = near ? point : null;
    signal.current.draw();
    const last = lastStain.current;
    if (near && (!last || Math.hypot(point.x - last.x, point.y - last.y) > STAIN_SPACING)) {
      leaveStain(point);
    }
  };

  const release = () => {
    grab.current = null;
    signal.current.magnet = null;
    signal.current.draw();
    setOffset(null);
  };

  const onKeyboardClick = () => {
    if (!tube.current) return;
    leaveStain({
      x: tube.current.clientWidth * (0.2 + Math.random() * 0.6),
      y: tube.current.clientHeight * (0.2 + Math.random() * 0.6),
    });
  };

  return (
    <button
      type="button"
      className="magnet"
      aria-label="Hold a magnet to the screen"
      data-held={offset ? "" : undefined}
      style={offset ? { transform: `translate(${offset.x}px, ${offset.y}px) rotate(-90deg)` } : undefined}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={release}
      onPointerCancel={release}
      onClick={(event) => event.detail === 0 && onKeyboardClick()}
    >
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <path d="M6 44V22a18 18 0 0 1 36 0v22H30V22a6 6 0 0 0-12 0v22z" fill="#b3261e" />
        <path d="M6 44v-9h12v9zM30 44v-9h12v9z" fill="#c9ccd1" />
        <path d="M10 33V22a14 14 0 0 1 9-13" fill="none" stroke="#e8685f" strokeWidth="2" />
      </svg>
    </button>
  );
}
