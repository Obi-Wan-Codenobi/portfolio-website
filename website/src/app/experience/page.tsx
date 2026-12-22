import type { Metadata } from "next";
import { JOBS } from "@/lib/resume";

export const metadata: Metadata = { title: "Experience" };

export default function Experience() {
  return (
    <article className="page">
      <h1>Experience</h1>
      <p className="lede">Back-end engineering, mostly. Distributed systems are the part I like best.</p>
      {JOBS.map((job) => (
        <section key={job.slug} className="job">
          <h2>{job.title}</h2>
          <p className="meta">
            {job.when}, {job.where}
          </p>
          <ul>
            {job.points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        </section>
      ))}
    </article>
  );
}
