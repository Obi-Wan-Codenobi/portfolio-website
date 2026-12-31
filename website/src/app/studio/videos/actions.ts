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
  revokeShare,
  setLike,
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

export async function likeVideo(slug: string, liked: boolean): Promise<{ liked: boolean; likes: number } | { error: string }> {
  const video = await ownedVideo(slug);
  if (typeof liked !== "boolean") throw new Error("Bad like");
  const result = await setLike(video.slug, { kind: "owner", via: "studio", shareId: null }, liked);
  return result === "capped" ? { error: "That didn't go through." } : result;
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
  return comment === "capped" ? { error: "That didn't go through." } : { comment };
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
