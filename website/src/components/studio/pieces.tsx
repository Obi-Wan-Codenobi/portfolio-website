import Link from "next/link";
import { compact } from "@/lib/chart";
import { RANGES, type Range } from "@/lib/range";

export function RangePicker({ path, range }: { path: string; range: Range }) {
  return (
    <nav className="studio-ranges" aria-label="Date range">
      {RANGES.map((days) => (
        <Link key={days} href={`${path}?days=${days}`} aria-current={days === range ? "true" : undefined} scroll={false}>
          {days} days
        </Link>
      ))}
    </nav>
  );
}

export function StatRow({ stats }: { stats: { label: string; value: string | number }[] }) {
  return (
    <dl className="stats">
      {stats.map(({ label, value }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{typeof value === "number" ? compact(value) : value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function BarList({ title, rows }: { title: string; rows: { name: string; count: number }[] }) {
  const max = Math.max(1, ...rows.map(({ count }) => count));
  return (
    <section>
      <h2>{title}</h2>
      {rows.length === 0 && <p className="meta">Nothing yet.</p>}
      <ul className="bars">
        {rows.map(({ name, count }) => (
          <li key={name}>
            <span className="bar-name">{name}</span>
            <span className="bar-count">{count.toLocaleString("en-US")}</span>
            <span className="bar" style={{ width: `${(count / max) * 100}%` }} />
          </li>
        ))}
      </ul>
    </section>
  );
}
