import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import Expired from "@/components/reels/expired";
import Reels from "@/components/reels/reels";
import { studioConfig } from "@/server/config";
import { findShare, OWNER_LIKER, videoCounts } from "@/server/feedback";
import { isOwner } from "@/server/owner";
import { GUEST_COOKIE, guestLiker, isShareToken } from "@/server/tokens";
import { findVideo } from "@/server/videos";
import { commentOnShared, likeShared, sharedComments } from "./actions";

export const metadata: Metadata = {
  title: { absolute: "Spool" },
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export const viewport: Viewport = { themeColor: "#000000" };

export default async function SharedVideo({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const config = studioConfig();
  const share = config && isShareToken(token) ? await findShare(token) : null;
  const video = share && findVideo(share.video);
  if (!config || !video) return <Expired />;

  const owner = await isOwner();
  const liker = owner ? OWNER_LIKER : guestLiker((await cookies()).get(GUEST_COOKIE)?.value, config.secret);
  const counts = await videoCounts([video.slug], liker, owner ? null : share.id);
  const reel = {
    slug: video.slug,
    title: video.title,
    campaign: video.campaign,
    src: `/v/${token}/${video.file}`,
    poster: `/v/${token}/${video.poster}`,
    ...counts[video.slug],
  };
  return (
    <Reels
      reels={[reel]}
      askName={!owner}
      actions={{
        like: likeShared.bind(null, token),
        comments: sharedComments.bind(null, token),
        comment: commentOnShared.bind(null, token),
      }}
    />
  );
}
