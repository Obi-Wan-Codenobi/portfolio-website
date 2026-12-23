import type { Range } from "@/lib/range";
import type { SignalReport } from "@/lib/signal-report";
import { studioConfig } from "./config";
import { db } from "./db";
import type { Tally } from "./links";
import type { Visit } from "./visit";

type Viewer = Omit<Visit, "bot"> & { visitor: string; botReasons: string[] };

export type Verdict = "person" | "unproven" | "bot";

export type PageStats = {
  path: string;
  views: number;
  visitors: number;
  medianMs: number;
  scroll: number;
  exits: number;
};

export type RecentVisit = {
  session: string;
  visitor: string;
  verdict: Verdict;
  reasons: string;
  startedAt: Date;
  referrer: string | null;
  country: string | null;
  device: string;
  browser: string;
  steps: { path: string; ms: number }[];
};

export type SiteReport = {
  people: number;
  unproven: number;
  bots: number;
  views: number;
  medianVisitMs: number;
  onePageVisits: number;
  days: string[];
  dailyPeople: number[];
  dailyViews: number[];
  pages: PageStats[];
  moves: Tally[];
  referrers: Tally[];
  countries: Tally[];
  devices: Tally[];
  browsers: Tally[];
  recent: RecentVisit[];
};

const LATE_FIRST_REPORT_MS = 60_000;
const CLOCK_SLACK_MS = 5_000;

export async function recordView(report: SignalReport, viewer: Viewer): Promise<void> {
  const sql = await db();
  const firstMs = Math.min(report.engagedMs, LATE_FIRST_REPORT_MS);
  await sql`
    insert into page_views (
      id, session, visitor, network, path, started_at, engaged_ms, scroll_depth, interacted, bot_reasons,
      referrer, country, device, browser
    ) values (
      ${report.view}, ${report.session}, ${viewer.visitor}, ${viewer.network}, ${report.path},
      now() - make_interval(secs => ${firstMs / 1000}), ${firstMs}, ${report.scrollDepth}, ${report.interacted},
      ${viewer.botReasons}, ${viewer.referrer}, ${viewer.country}, ${viewer.device}, ${viewer.browser}
    )
    on conflict (id) do update set
      engaged_ms = greatest(page_views.engaged_ms, least(
        ${report.engagedMs}::int,
        (extract(epoch from now() - page_views.started_at) * 1000)::int + ${CLOCK_SLACK_MS}::int
      )),
      scroll_depth = greatest(page_views.scroll_depth, excluded.scroll_depth),
      interacted = page_views.interacted or excluded.interacted
    where page_views.session = excluded.session and page_views.started_at > now() - interval '1 day'`;
}

export async function siteReport(range: Range): Promise<SiteReport> {
  const sql = await db();
  const zone = studioConfig()!.timeZone;
  const today = sql`date_trunc('day', now() at time zone ${zone})`;
  const firstDay = sql`(${today} - make_interval(days => ${range - 1}))`;
  const base = sql`
    seen as (select * from page_views where started_at >= ${firstDay} at time zone ${zone}),
    verdicts as (
      select visitor, case
        when bool_or(cardinality(bot_reasons) > 0) then 'bot'
        when bool_or(interacted) then 'person'
        else 'unproven' end as verdict
      from seen group by visitor
    ),
    people as (select s.* from seen s join verdicts v using (visitor) where v.verdict = 'person'),
    steps as (
      select *, lead(path) over (partition by session order by started_at, id) as next_path from people
    )`;
  const tally = (column: "referrer" | "country" | "device" | "browser") => sql<Tally[]>`
    with ${base}, visits as (
      select distinct on (session) * from people order by session, started_at, id
    )
    select coalesce(${sql(column)}, 'Unknown') as name, count(*)::int as count
    from visits group by 1 order by 2 desc, 1 limit 8`;

  const [verdicts, [totals], daily, pages, moves, referrers, countries, devices, browsers, recent] = await Promise.all([
    sql<{ verdict: Verdict; count: number }[]>`
      with ${base} select verdict, count(*)::int as count from verdicts group by verdict`,
    sql<{ views: number; medianVisitMs: number; onePageVisits: number }[]>`
      with ${base}, visits as (
        select sum(engaged_ms) as ms, count(*) as views from people group by session
      )
      select coalesce(sum(views), 0)::int as views,
        coalesce(percentile_cont(0.5) within group (order by ms), 0)::int as "medianVisitMs",
        coalesce(avg((views = 1)::int), 0)::float as "onePageVisits"
      from visits`,
    sql<{ day: string; people: number; views: number }[]>`
      with ${base}, counted as (
        select date_trunc('day', started_at at time zone ${zone}) as day,
          count(distinct visitor)::int as people, count(*)::int as views
        from people group by 1
      )
      select to_char(d, 'YYYY-MM-DD') as day, coalesce(people, 0) as people, coalesce(views, 0) as views
      from generate_series(${firstDay}, ${today}, interval '1 day') d left join counted on counted.day = d
      order by d`,
    sql<PageStats[]>`
      with ${base}
      select path, count(*)::int as views, count(distinct visitor)::int as visitors,
        percentile_cont(0.5) within group (order by engaged_ms)::int as "medianMs",
        avg(scroll_depth)::int as scroll,
        avg((next_path is null)::int)::float as exits
      from steps group by path order by views desc, path limit 50`,
    sql<Tally[]>`
      with ${base}
      select path || ' → ' || next_path as name, count(*)::int as count
      from steps where next_path is not null and next_path <> path group by 1 order by 2 desc, 1 limit 10`,
    tally("referrer"),
    tally("country"),
    tally("device"),
    tally("browser"),
    sql<RecentVisit[]>`
      with ${base}
      select session, min(visitor) as visitor, min(v.verdict) as verdict,
        coalesce(max(array_to_string(bot_reasons, ', ')), '') as reasons,
        min(started_at) as "startedAt",
        (array_agg(referrer order by started_at, id))[1] as referrer,
        min(country) as country, min(device) as device, min(browser) as browser,
        json_agg(json_build_object('path', path, 'ms', engaged_ms) order by started_at, id) as steps
      from seen join verdicts v using (visitor)
      group by session order by min(started_at) desc limit 25`,
  ]);

  const count = (verdict: Verdict) => verdicts.find((row) => row.verdict === verdict)?.count ?? 0;
  return {
    people: count("person"),
    unproven: count("unproven"),
    bots: count("bot"),
    ...totals,
    days: daily.map(({ day }) => day),
    dailyPeople: daily.map(({ people }) => people),
    dailyViews: daily.map(({ views }) => views),
    pages,
    moves,
    referrers: referrers.map((row) => (row.name === "Unknown" ? { ...row, name: "Direct or hidden" } : row)),
    countries,
    devices,
    browsers,
    recent,
  };
}
