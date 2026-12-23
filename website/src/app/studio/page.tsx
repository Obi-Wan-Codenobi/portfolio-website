import LineChart from "@/components/studio/line-chart";
import { BarList, RangePicker, StatRow } from "@/components/studio/pieces";
import StudioNav from "@/components/studio/studio-nav";
import { duration } from "@/lib/duration";
import { parseRange } from "@/lib/range";
import { studioConfig } from "@/server/config";
import { requireOwner } from "@/server/owner";
import { siteReport } from "@/server/views";

const VERDICTS = { person: "Person", unproven: "Unproven", bot: "Bot" };

const percent = (share: number) => `${Math.round(share * 100)}%`;

export default async function Visitors({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  await requireOwner();
  const range = parseRange((await searchParams).days);
  const report = await siteReport(range);
  const timeZone = studioConfig()!.timeZone;

  return (
    <>
      <StudioNav current="Visitors" />
      <h1>Visitors</h1>
      <RangePicker path="/studio" range={range} />
      <StatRow
        stats={[
          { label: "People", value: report.people },
          { label: "Page views", value: report.views },
          { label: "Typical visit", value: duration(report.medianVisitMs) },
          { label: "Left after one page", value: percent(report.onePageVisits) },
          { label: "Unproven", value: report.unproven },
          { label: "Bots", value: report.bots },
        ]}
      />
      <p className="meta">
        A person moved, typed, tapped or scrolled. Unproven visitors never did. Everything below counts people
        only, except the recent visits.
      </p>
      <LineChart
        title="People and page views per day"
        days={report.days}
        series={[
          { name: "People", slot: 1, values: report.dailyPeople },
          { name: "Page views", slot: 2, values: report.dailyViews },
        ]}
      />

      <h2>Pages</h2>
      <div className="studio-scroll">
        <table>
          <thead>
            <tr>
              <th>Page</th>
              <th>Views</th>
              <th>People</th>
              <th>Typical time</th>
              <th>Scrolled</th>
              <th>Left from here</th>
            </tr>
          </thead>
          <tbody>
            {report.pages.map((page) => (
              <tr key={page.path}>
                <td className="page-cell">{page.path}</td>
                <td>{page.views.toLocaleString("en-US")}</td>
                <td>{page.visitors.toLocaleString("en-US")}</td>
                <td>{duration(page.medianMs)}</td>
                <td>{page.scroll}%</td>
                <td>{percent(page.exits)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="studio-columns">
        <BarList title="Where they go next" rows={report.moves} />
        <BarList title="Came from" rows={report.referrers} />
        <BarList title="Countries" rows={report.countries} />
        <BarList title="Devices" rows={report.devices} />
        <BarList title="Browsers" rows={report.browsers} />
      </div>

      <h2>Recent visits</h2>
      <div className="studio-scroll">
        <table>
          <thead>
            <tr>
              <th>When</th>
              <th>Who</th>
              <th>From</th>
              <th>Path taken</th>
            </tr>
          </thead>
          <tbody>
            {report.recent.map((visit) => (
              <tr key={visit.session}>
                <td className="nowrap">
                  {visit.startedAt.toLocaleString("en-US", {
                    timeZone,
                    month: "short",
                    day: "numeric",
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </td>
                <td className="nowrap">
                  {VERDICTS[visit.verdict]} {visit.visitor.slice(0, 6)}
                  <br />
                  <span className="meta">{visit.reasons || `${visit.browser}, ${visit.device}`}</span>
                </td>
                <td>{[visit.referrer ?? "Direct", visit.country].filter(Boolean).join(", ")}</td>
                <td className="page-cell">
                  {visit.steps.map(({ path, ms }) => `${path} ${duration(ms)}`).join(" → ")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
