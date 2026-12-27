import StudioNav from "@/components/studio/studio-nav";
import { INFRASTRUCTURE } from "@/server/infrastructure";
import { requireOwner } from "@/server/owner";

export default async function Infrastructure() {
  await requireOwner();
  return (
    <>
      <StudioNav current="Infrastructure" />
      <h1>Infrastructure</h1>
      <p className="lede">The cluster&apos;s own tools. Each asks for a Cloudflare sign-in first.</p>
      <div className="studio-scroll">
        <table>
          <thead>
            <tr>
              <th>Tool</th>
              <th>What it is for</th>
              <th>Address</th>
            </tr>
          </thead>
          <tbody>
            {INFRASTRUCTURE.map(({ name, url, purpose }) => (
              <tr key={name}>
                <td>
                  <a href={url} target="_blank" rel="noopener noreferrer">
                    {name}
                  </a>
                </td>
                <td>{purpose}</td>
                <td className="link-cell">{new URL(url).host}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
