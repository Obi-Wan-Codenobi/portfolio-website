import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { removeLink, removeProject, toggleLink } from "@/app/studio/actions";
import { ConfirmButton, CopyButton } from "@/components/studio/buttons";
import LineChart from "@/components/studio/line-chart";
import LinkForm from "@/components/studio/link-form";
import { BarList, RangePicker, StatRow } from "@/components/studio/pieces";
import StudioNav from "@/components/studio/studio-nav";
import { toSeries } from "@/lib/chart";
import { parseRange } from "@/lib/range";
import { studioConfig } from "@/server/config";
import { projectReport } from "@/server/links";
import { requireOwner } from "@/server/owner";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ days?: string }> };

export default async function LinkProject({ params, searchParams }: Props) {
  await requireOwner();
  const { id } = await params;
  const range = parseRange((await searchParams).days);
  const report = /^\d{1,18}$/.test(id) ? await projectReport(id, range) : null;
  if (!report) notFound();

  const host = (await headers()).get("host") ?? "";
  const timeZone = studioConfig()!.timeZone;
  const sum = (key: "clicks" | "bots") => report.links.reduce((total, link) => total + link[key], 0);
  const clicks = sum("clicks");
  const leader = [...report.links].sort((a, b) => b.visitors - a.visitors)[0];

  return (
    <>
      <StudioNav current="Links" />
      <p>
        <Link href="/studio/links">All projects</Link>
      </p>
      <h1>{report.name}</h1>
      <LinkForm project={report.id} host={host} />

      {report.links.length > 0 && (
        <>
          <RangePicker path={`/studio/links/${report.id}`} range={range} />
          <StatRow
            stats={[
              { label: "Clicks", value: clicks },
              { label: "Most visitors", value: leader.visitors ? leader.label : "None yet" },
              { label: "Bots ignored", value: sum("bots") },
            ]}
          />
          <LineChart
            title="Clicks per day"
            days={report.days}
            series={toSeries(report.links.map((link) => ({ name: link.label, values: report.daily[link.id] })))}
          />
          <h2>Links</h2>
          <div className="studio-scroll">
            <table className="link-table" role="table">
              <thead role="rowgroup">
                <tr role="row">
                  <th role="columnheader">Link</th>
                  <th role="columnheader">Clicks</th>
                  <th role="columnheader">Visitors</th>
                  <th role="columnheader">Share</th>
                  <th role="columnheader">Last click</th>
                  <th role="columnheader">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody role="rowgroup">
                {report.links.map((link) => (
                  <tr key={link.id} role="row">
                    <td role="cell" className="link-cell">
                      <strong>{link.label}</strong>
                      {!link.active && " (off)"}
                      <span>
                        {host}/go/{link.slug}
                      </span>
                      <span className="meta">to {link.destination}</span>
                    </td>
                    <td role="cell" data-label="Clicks">{link.clicks.toLocaleString("en-US")}</td>
                    <td role="cell" data-label="Visitors">{link.visitors.toLocaleString("en-US")}</td>
                    <td role="cell" data-label="Share">{clicks ? `${Math.round((link.clicks / clicks) * 100)}%` : "0%"}</td>
                    <td role="cell" className="nowrap" data-label="Last click">
                      {link.lastClick?.toLocaleString("en-US", { timeZone, month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) ??
                        "Never"}
                    </td>
                    <td role="cell" className="actions-cell">
                      <div className="studio-actions">
                        <CopyButton path={`/go/${link.slug}`} />
                        <form action={toggleLink}>
                          <input type="hidden" name="link" value={link.id} />
                          <input type="hidden" name="active" value={String(!link.active)} />
                          <button className="studio-button">Turn {link.active ? "off" : "on"}</button>
                        </form>
                        <ConfirmButton
                          action={removeLink}
                          name="link"
                          value={link.id}
                          question={`Delete "${link.label}" and its click history?`}
                        >
                          Delete
                        </ConfirmButton>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="studio-columns">
            <BarList title="Came from" rows={report.referrers} />
            <BarList title="Countries" rows={report.countries} />
            <BarList title="Devices" rows={report.devices} />
          </div>
        </>
      )}
      <ConfirmButton
        action={removeProject}
        name="project"
        value={report.id}
        question={`Delete "${report.name}", its links and their click history?`}
      >
        Delete project
      </ConfirmButton>
    </>
  );
}
