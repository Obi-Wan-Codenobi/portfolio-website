import type { Range } from "@/lib/range";
import { cleanSlug, numberedSlug, suggestSlug } from "@/lib/short-link";
import { studioConfig } from "./config";
import { db } from "./db";
import type { Visit } from "./visit";

export type LinkProject = { id: string; name: string; links: number; clicks: number };

export type LinkStats = {
  id: string;
  slug: string;
  label: string;
  destination: string;
  active: boolean;
  clicks: number;
  visitors: number;
  bots: number;
  lastClick: Date | null;
};

export type Tally = { name: string; count: number };

export type ProjectReport = {
  id: string;
  name: string;
  links: LinkStats[];
  days: string[];
  daily: Record<string, number[]>;
  referrers: Tally[];
  countries: Tally[];
  devices: Tally[];
};

const MAX_ATTEMPTS = 50;

export async function findActiveLink(slug: string): Promise<{ id: string; destination: string } | null> {
  const sql = await db();
  const [link] = await sql<{ id: string; destination: string }[]>`
    select id, destination from links where lower(slug) = lower(${slug}) and active`;
  return link ?? null;
}

export async function recordClick(linkId: string, visit: Visit): Promise<void> {
  const sql = await db();
  await sql`
    insert into link_clicks ${sql({ link_id: linkId, ...visit })}`;
}

export async function listProjects(): Promise<LinkProject[]> {
  const sql = await db();
  return sql<LinkProject[]>`
    select p.id, p.name,
      count(distinct l.id)::int as links,
      count(c.id) filter (where not c.bot)::int as clicks
    from link_projects p
    left join links l on l.project_id = p.id
    left join link_clicks c on c.link_id = l.id
    group by p.id
    order by p.created_at desc`;
}

export async function createProject(name: string): Promise<string> {
  const sql = await db();
  const [{ id }] = await sql<{ id: string }[]>`insert into link_projects (name) values (${name}) returning id`;
  return id;
}

export async function deleteProject(id: string): Promise<void> {
  const sql = await db();
  await sql`delete from link_projects where id = ${id}`;
}

export async function createLink(input: {
  projectId: string;
  destination: string;
  label: string;
  slug: string;
}): Promise<"created" | "taken"> {
  const sql = await db();
  const custom = cleanSlug(input.slug);
  const base = custom || suggestSlug(input.destination);
  for (let attempt = 1; attempt <= (custom ? 1 : MAX_ATTEMPTS); attempt++) {
    const slug = numberedSlug(base, attempt);
    const created = await sql`
      insert into links (project_id, slug, label, destination)
      values (${input.projectId}, ${slug}, ${input.label || slug}, ${input.destination})
      on conflict (lower(slug)) do nothing
      returning id`;
    if (created.length) return "created";
  }
  return "taken";
}

export async function setLinkActive(id: string, active: boolean): Promise<void> {
  const sql = await db();
  await sql`update links set active = ${active} where id = ${id}`;
}

export async function deleteLink(id: string): Promise<void> {
  const sql = await db();
  await sql`delete from links where id = ${id}`;
}

export async function projectReport(id: string, range: Range): Promise<ProjectReport | null> {
  const sql = await db();
  const zone = studioConfig()!.timeZone;
  const [project] = await sql<{ id: string; name: string }[]>`select id, name from link_projects where id = ${id}`;
  if (!project) return null;

  const since = sql`((date_trunc('day', now() at time zone ${zone}) - make_interval(days => ${range - 1})) at time zone ${zone})`;
  const clicks = sql`link_clicks c join links l on l.id = c.link_id
    where l.project_id = ${id} and c.clicked_at >= ${since}`;
  const tally = (column: "referrer" | "country" | "device") => sql<Tally[]>`
    select coalesce(${sql(column)}, 'Unknown') as name, count(*)::int as count
    from ${clicks} and not c.bot group by 1 order by 2 desc, 1 limit 8`;

  const [links, daily, referrers, countries, devices] = await Promise.all([
    sql<LinkStats[]>`
      select l.id, l.slug, l.label, l.destination, l.active,
        count(c.id) filter (where not c.bot)::int as clicks,
        count(distinct c.network) filter (where not c.bot)::int as visitors,
        count(c.id) filter (where c.bot)::int as bots,
        max(c.clicked_at) filter (where not c.bot) as "lastClick"
      from links l left join link_clicks c on c.link_id = l.id and c.clicked_at >= ${since}
      where l.project_id = ${id}
      group by l.id order by l.created_at, l.id`,
    sql<{ day: string; linkId: string | null; count: number }[]>`
      select to_char(d, 'YYYY-MM-DD') as day, t.link_id as "linkId", coalesce(t.count, 0)::int as count
      from generate_series(
        date_trunc('day', now() at time zone ${zone}) - make_interval(days => ${range - 1}),
        date_trunc('day', now() at time zone ${zone}), interval '1 day') d
      left join (
        select date_trunc('day', c.clicked_at at time zone ${zone}) as day, c.link_id, count(*) as count
        from ${clicks} and not c.bot group by 1, 2
      ) t on t.day = d
      order by d`,
    tally("referrer"),
    tally("country"),
    tally("device"),
  ]);

  const days = [...new Set(daily.map(({ day }) => day))];
  const counts = new Map(daily.map(({ day, linkId, count }) => [`${linkId}:${day}`, count]));
  return {
    ...project,
    links,
    days,
    daily: Object.fromEntries(links.map((link) => [link.id, days.map((day) => counts.get(`${link.id}:${day}`) ?? 0)])),
    referrers: referrers.map((row) => (row.name === "Unknown" ? { ...row, name: "Direct or hidden" } : row)),
    countries,
    devices,
  };
}
