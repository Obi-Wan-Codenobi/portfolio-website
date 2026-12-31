import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import { CREATIVE_URL, RECRUITER_URL, RESUME_PATH, getResume, resumeFileName } from "@/lib/recruiter";
import "./recruiter.css";

const sans = Geist({ variable: "--font-sans", subsets: ["latin"] });

const resume = getResume();
const { profile } = resume;
const title = `${profile.name} | Resume`;
const description = `${profile.headline}. ${profile.summary}`;

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: RECRUITER_URL },
  robots: { index: true, follow: true },
  openGraph: { title, description, type: "profile", url: RECRUITER_URL },
};

export const viewport: Viewport = { themeColor: "#ffffff" };

export default function Recruiter() {
  return (
    <div className={`resume ${sans.variable}`}>
      <nav className="resume-bar" aria-label="Site">
        <a href={CREATIVE_URL}>View the full creative site →</a>
      </nav>

      <main className="resume-page">
        <header className="resume-header">
          <div>
            <h1>{profile.name}</h1>
            <p className="resume-headline">{profile.headline}</p>
            <p className="resume-muted">{profile.location}</p>
          </div>
          <a className="resume-download" href={RESUME_PATH} download={resumeFileName(profile.name)}>
            Download resume
          </a>
        </header>

        <ul className="resume-contacts" aria-label="Contact">
          {resume.contacts.map((link) => (
            <li key={link.label}>
              <span className="resume-muted">{link.label}</span> <a href={link.href}>{link.text}</a>
            </li>
          ))}
        </ul>

        <section aria-labelledby="summary">
          <h2 id="summary">Summary</h2>
          <p>{profile.summary}</p>
        </section>

        <section aria-labelledby="experience">
          <h2 id="experience">Experience</h2>
          {resume.jobs.map((job) => (
            <article key={job.slug} className="resume-entry">
              <div className="resume-entry-head">
                <h3>{job.title}</h3>
                <p className="resume-muted">
                  {job.when} · {job.where}
                </p>
              </div>
              <ul>
                {job.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </article>
          ))}
        </section>

        <section aria-labelledby="projects">
          <h2 id="projects">Selected projects</h2>
          {resume.projects.map((project) => (
            <article key={project.slug} className="resume-entry">
              <div className="resume-entry-head">
                <h3>
                  <a href={project.url}>{project.name}</a>
                </h3>
                <p className="resume-muted">{project.stack}</p>
              </div>
              <p>{project.description}</p>
            </article>
          ))}
        </section>

        <section aria-labelledby="skills">
          <h2 id="skills">Skills</h2>
          <dl className="resume-skills">
            {resume.skills.map((group) => (
              <div key={group.category}>
                <dt>{group.category}</dt>
                <dd>{group.skills.join(", ")}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="education">
          <h2 id="education">Education</h2>
          {resume.education.map((entry) => (
            <div key={entry.school} className="resume-entry-head">
              <h3>{entry.school}</h3>
              <p className="resume-muted">{entry.detail}</p>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}
