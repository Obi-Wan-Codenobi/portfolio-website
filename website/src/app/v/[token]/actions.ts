"use server";

import { cookies, headers } from "next/headers";
import { OWNER_NAME, parseComment, type Comment, type CommentDraft } from "@/lib/feedback";
import { studioConfig } from "@/server/config";
import { addComment, findShare, listComments, setLike } from "@/server/feedback";
import { isOwner } from "@/server/owner";
import { createRateLimit } from "@/server/rate-limit";
import { GUEST_COOKIE, guestLiker, isShareToken, newGuestId } from "@/server/tokens";
import { findVideo } from "@/server/videos";
import { rateKey, readVisit } from "@/server/visit";

const EXPIRED = { error: "This link has expired." };
const SLOW_DOWN = { error: "Slow down a little and try again soon." };

const mayLike = createRateLimit(60, 60 * 1000);
const mayCommentNow = createRateLimit(5, 60 * 1000);
const mayCommentHourly = createRateLimit(30, 60 * 60 * 1000);

async function sharedVideo(token: unknown, slug: unknown) {
  const config = studioConfig();
  if (!config || !isShareToken(token)) return null;
  const share = await findShare(token);
  const video = findVideo(slug);
  if (!share || !video || share.video !== video.slug) return null;
  return { config, share, video, owner: await isOwner() };
}

async function guestId(secret: string): Promise<string> {
  const jar = await cookies();
  const existing = guestLiker(jar.get(GUEST_COOKIE)?.value, secret);
  if (existing) return existing;
  const id = newGuestId();
  jar.set(GUEST_COOKIE, id, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 365,
    path: "/",
  });
  return guestLiker(id, secret)!;
}

export async function likeShared(
  token: string,
  slug: string,
  liked: boolean,
): Promise<{ liked: boolean; likes: number } | { error: string }> {
  if (typeof liked !== "boolean") return EXPIRED;
  const shared = await sharedVideo(token, slug);
  if (!shared) return EXPIRED;
  const { video, share, config } = shared;
  if (shared.owner) {
    const result = await setLike(video.slug, { kind: "owner", via: "share", shareId: share.id }, liked);
    return result === "capped" ? SLOW_DOWN : result;
  }
  const requestHeaders = await headers();
  if (!mayLike(rateKey(requestHeaders))) return SLOW_DOWN;
  const result = await setLike(
    video.slug,
    {
      kind: "guest",
      id: await guestId(config.secret),
      shareId: share.id,
      network: readVisit(requestHeaders, config.secret).network,
    },
    liked,
  );
  return result === "capped" ? SLOW_DOWN : result;
}

export async function sharedComments(token: string, slug: string): Promise<Comment[]> {
  const shared = await sharedVideo(token, slug);
  if (!shared) return [];
  return listComments(shared.video.slug, shared.owner ? null : shared.share.id);
}

export async function commentOnShared(
  token: string,
  slug: string,
  draft: CommentDraft,
): Promise<{ comment: Comment } | { error: string }> {
  const shared = await sharedVideo(token, slug);
  if (!shared) return EXPIRED;
  const parsed = parseComment(draft, shared.video.seconds);
  if ("error" in parsed) return parsed;
  const requestHeaders = await headers();
  if (!shared.owner) {
    const ip = rateKey(requestHeaders);
    if (!mayCommentNow(ip) || !mayCommentHourly(ip)) return SLOW_DOWN;
  }
  const comment = await addComment(
    {
      video: shared.video.slug,
      author: shared.owner ? OWNER_NAME : parsed.author,
      byOwner: shared.owner,
      body: parsed.body,
      atSeconds: parsed.atSeconds,
      via: "share",
      shareId: shared.share.id,
      network: shared.owner ? null : readVisit(requestHeaders, shared.config.secret).network,
    },
    !shared.owner,
  );
  return comment === "capped" ? SLOW_DOWN : { comment };
}
