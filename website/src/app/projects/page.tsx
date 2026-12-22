import type { Metadata } from "next";
import { GITHUB_URL, PROJECTS } from "@/lib/resume";

export const metadata: Metadata = { title: "Projects" };

export default function Projects() {
  return (
    <article className="page page-wide">
      <h1>Projects</h1>
      <p className="lede">
        The rest, finished or not, is on <a href={GITHUB_URL}>GitHub</a>.
      </p>
      <ul className="projects">
        {PROJECTS.map((project) => (
          <li key={project.slug}>
            <a href={project.url} className="project">
              <h2>{project.name}</h2>
              <p className="meta">{project.stack}</p>
              <p>{project.description}</p>
            </a>
          </li>
        ))}
      </ul>
    </article>
  );
}
