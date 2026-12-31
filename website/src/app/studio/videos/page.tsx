import StudioNav from "@/components/studio/studio-nav";
import { duration } from "@/lib/duration";
import { requireOwner } from "@/server/owner";
import { mediaUrl, VIDEOS } from "@/server/videos";

export default async function Videos() {
  await requireOwner();
  return (
    <>
      <StudioNav current="Videos" />
      <h1>Videos</h1>
      <p className="lede">Finished storyboard-to-screen shorts.</p>
      <div className="studio-videos">
        {VIDEOS.map(({ slug, title, campaign, seconds, file, poster }) => (
          <figure key={slug}>
            <video controls playsInline preload="metadata" poster={mediaUrl(poster)} src={mediaUrl(file)} />
            <figcaption>
              <strong>{title}</strong>
              <span className="meta">
                {campaign} · {duration(seconds * 1000)}
              </span>
            </figcaption>
          </figure>
        ))}
      </div>
    </>
  );
}
