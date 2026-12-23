import Link from "next/link";
import ProjectForm from "@/components/studio/project-form";
import StudioNav from "@/components/studio/studio-nav";
import { listProjects } from "@/server/links";
import { requireOwner } from "@/server/owner";

export default async function LinkProjects() {
  await requireOwner();
  const projects = await listProjects();
  return (
    <>
      <StudioNav current="Links" />
      <h1>Links</h1>
      <p className="lede">Group links to the same thing in a project, then see which one people click.</p>
      <ProjectForm />
      {projects.length > 0 && (
        <div className="studio-scroll">
          <table>
            <thead>
              <tr>
                <th>Project</th>
                <th>Links</th>
                <th>Clicks, all time</th>
              </tr>
            </thead>
            <tbody>
              {projects.map((project) => (
                <tr key={project.id}>
                  <td>
                    <Link href={`/studio/links/${project.id}`}>{project.name}</Link>
                  </td>
                  <td>{project.links}</td>
                  <td>{project.clicks.toLocaleString("en-US")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
