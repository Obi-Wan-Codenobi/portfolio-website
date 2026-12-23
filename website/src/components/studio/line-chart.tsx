"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { compact, niceTicks, shortDay } from "@/lib/chart";

export type Series = { name: string; slot: number; values: number[] };

const HEIGHT = 240;
const PAD = { top: 12, right: 16, bottom: 28, left: 40 };

export default function LineChart({ title, days, series }: { title: string; days: string[]; series: Series[] }) {
  const frame = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(frame.current!);
    return () => observer.disconnect();
  }, []);

  const ticks = niceTicks(Math.max(0, ...series.flatMap(({ values }) => values)));
  const top = ticks[ticks.length - 1];
  const plotWidth = Math.max(0, width - PAD.left - PAD.right);
  const plotHeight = HEIGHT - PAD.top - PAD.bottom;
  const last = days.length - 1;
  const x = (index: number) => PAD.left + (last ? (index / last) * plotWidth : 0);
  const y = (value: number) => PAD.top + plotHeight * (1 - value / top);
  const color = (slot: number) => `var(--series-${slot})`;
  const labelled = [0, Math.round(last / 2), last];

  const onPointerMove = (event: PointerEvent) => {
    const left = event.clientX - frame.current!.getBoundingClientRect().left;
    setActive(Math.min(last, Math.max(0, Math.round(((left - PAD.left) / plotWidth) * last))));
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    setActive((index) => Math.min(last, Math.max(0, (index ?? last + (step < 0 ? 1 : -1)) + step)));
  };

  return (
    <figure className="chart">
      <figcaption>
        <h2>{title}</h2>
        {series.length > 1 && (
          <ul className="chart-legend">
            {series.map(({ name, slot }) => (
              <li key={slot}>
                <span className="chart-swatch" style={{ background: color(slot) }} />
                {name}
              </li>
            ))}
          </ul>
        )}
      </figcaption>
      <div
        ref={frame}
        className="chart-frame"
        style={{ height: HEIGHT }}
        tabIndex={0}
        role="group"
        aria-label={`${title}. Use the left and right arrow keys to read each day.`}
        onPointerMove={onPointerMove}
        onPointerLeave={() => setActive(null)}
        onKeyDown={onKeyDown}
        onBlur={() => setActive(null)}
      >
        {width > 0 && (
          <svg width={width} height={HEIGHT} aria-hidden="true">
            {ticks.map((tick) => (
              <g key={tick}>
                <line className="chart-grid" x1={PAD.left} x2={width - PAD.right} y1={y(tick)} y2={y(tick)} />
                <text x={PAD.left - 8} y={y(tick)} dy="0.32em" textAnchor="end">
                  {compact(tick)}
                </text>
              </g>
            ))}
            {labelled.map((index, position) => (
              <text key={position} x={x(index)} y={HEIGHT - 8} textAnchor={(["start", "middle", "end"] as const)[position]}>
                {shortDay(days[index])}
              </text>
            ))}
            {active !== null && (
              <line className="chart-crosshair" x1={x(active)} x2={x(active)} y1={PAD.top} y2={PAD.top + plotHeight} />
            )}
            {series.map(({ slot, values }) => (
              <g key={slot}>
                <polyline
                  points={values.map((value, index) => `${x(index)},${y(value)}`).join(" ")}
                  fill="none"
                  stroke={color(slot)}
                  strokeWidth={2}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
                <circle
                  className="chart-dot"
                  cx={x(active ?? last)}
                  cy={y(values[active ?? last])}
                  r={5}
                  fill={color(slot)}
                />
              </g>
            ))}
          </svg>
        )}
        {active !== null && (
          <div
            className="chart-tooltip"
            role="status"
            style={x(active) > width / 2 ? { right: width - x(active) + 12 } : { left: x(active) + 12 }}
          >
            <p>{shortDay(days[active])}</p>
            <ul>
              {series.map(({ name, slot, values }) => (
                <li key={slot}>
                  <span className="chart-swatch" style={{ background: color(slot) }} />
                  <strong>{values[active].toLocaleString("en-US")}</strong> {name}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <details className="chart-data">
        <summary>Show as a table</summary>
        <div className="studio-scroll">
          <table>
            <thead>
              <tr>
                <th>Day</th>
                {series.map(({ name, slot }) => (
                  <th key={slot}>{name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {days
                .map((day, index) => (
                  <tr key={day}>
                    <td>{shortDay(day)}</td>
                    {series.map(({ slot, values }) => (
                      <td key={slot}>{values[index]}</td>
                    ))}
                  </tr>
                ))
                .reverse()}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
