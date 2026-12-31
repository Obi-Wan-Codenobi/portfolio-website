"use server";

import {
  expiryFor,
  OWNER_NAME,
  parseComment,
  type Comment,
  type CommentDraft,
  type ShareSummary,
} from "@/lib/feedback";
import {
  addComment,
  createShare,
  deleteComment,
  listComments,
  listShares,
  OWNER_LIKER,
  revokeShare,
  toggleLike,
} from "@/server/feedback";
import { isOwner } from "@/server/owner";
import { findVideo, type Video } from "@/server/videos";

async function ownedVideo(slug: unknown): Promise<Video> {
  const video = findVideo(slug);
  if (!(await isOwner()) || !video) throw new Error("Not allowed");
  return video;
}

const recordId = (value: unknown) => {
  if (typeof value !== "string" || !/^\d{1,18}$/.test(value)) throw new Error("Bad id");
  return value;
};

export async function likeVideo(slug: string): Promise<{ liked: boolean; likes: number }> {
  const video = await ownedVideo(slug);
  return toggleLike(video.slug, OWNER_LIKER, "studio");
}

export async function videoComments(slug: string): Promise<Comment[]> {
  return listComments((await ownedVideo(slug)).slug);
}

export async function commentOnVideo(slug: string, draft: CommentDraft): Promise<{ comment: Comment } | { error: string }> {
  const video = await ownedVideo(slug);
  const parsed = parseComment(draft, video.seconds);
  if ("error" in parsed) return parsed;
  const comment = await addComment({
    video: video.slug,
    author: OWNER_NAME,
    byOwner: true,
    body: parsed.body,
    atSeconds: parsed.atSeconds,
    via: "studio",
    shareId: null,
    network: null,
  });
  return { comment };
}

export async function removeComment(id: string): Promise<void> {
  if (!(await isOwner())) throw new Error("Not allowed");
  await deleteComment(recordId(id));
}

export async function videoShares(slug: string): Promise<ShareSummary[]> {
  return listShares((await ownedVideo(slug)).slug);
}

export async function shareVideo(slug: string, choice: string): Promise<{ path: string } | { error: string }> {
  const video = await ownedVideo(slug);
  const expiresAt = expiryFor(choice);
  if (expiresAt === undefined) return { error: "Pick how long the link lasts." };
  return { path: `/v/${await createShare(video.slug, expiresAt)}` };
}

export async function revokeVideoShare(id: string): Promise<void> {
  if (!(await isOwner())) throw new Error("Not allowed");
  await revokeShare(recordId(id));
}
