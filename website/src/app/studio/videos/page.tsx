import type { Metadata, Viewport } from "next";
import Reels from "@/components/reels/reels";
import { OWNER_LIKER, videoCounts } from "@/server/feedback";
import { requireOwner } from "@/server/owner";
import { mediaUrl, VIDEOS } from "@/server/videos";
import {
  commentOnVideo,
  likeVideo,
  removeComment,
  revokeVideoShare,
  shareVideo,
  videoComments,
  videoShares,
} from "./actions";

export const metadata: Metadata = { title: "Videos" };

export const viewport: Viewport = { themeColor: "#000000" };

export default async function Videos() {
  await requireOwner();
  const counts = await videoCounts(
    VIDEOS.map(({ slug }) => slug),
    OWNER_LIKER,
  );
  const reels = VIDEOS.map(({ slug, title, campaign, file, poster }) => ({
    slug,
    title,
    campaign,
    src: mediaUrl(file),
    poster: mediaUrl(poster),
    download: `${mediaUrl(file)}?download=1`,
    ...counts[slug],
  }));
  return (
    <Reels
      reels={reels}
      backHref="/studio"
      actions={{
        like: likeVideo,
        comments: videoComments,
        comment: commentOnVideo,
        remove: removeComment,
        shares: videoShares,
        share: shareVideo,
        revoke: revokeVideoShare,
      }}
    />
  );
}
