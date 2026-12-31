import type { Comment, FeedbackQuery, ShareSummary } from "@/lib/feedback";
import { db } from "./db";
import { hashShareToken, newShareToken } from "./tokens";

export type Via = "studio" | "share";

export type VideoCounts = { likes: number; liked: boolean; comments: number };

export type Share = { id: string; video: string };

export type FeedbackReport = {
  videos: {
    slug: string;
    title: string;
    likes: { owner: boolean; guests: number };
    truncated: boolean;
    comments: {
      id: string;
      author: string;
      by_owner: boolean;
      body: string;
      at_seconds: number | null;
      created_at: string;
      via: Via;
    }[];
  }[];
};

export const OWNER_LIKER = "owner";
export const API_COMMENTS_PER_VIDEO = 50;
export const CAPS = { commentsPerShareHour: 100, guestLikesPerShareHour: 300, guestLikesPerNetworkVideo: 3 };
const MAX_LISTED_COMMENTS = 200;

export async function videoCounts(
  slugs: string[],
  liker: string | null,
  shareId: string | null = null,
): Promise<Record<string, VideoCounts>> {
  const sql = await db();
  const [likes, comments] = await Promise.all([
    sql<{ video: string; likes: number; liked: boolean }[]>`
      select video, count(*)::int as likes, coalesce(bool_or(liker = ${liker}), false) as liked
      from video_likes where video = any(${slugs}::text[]) group by video`,
    sql<{ video: string; comments: number }[]>`
      select video, count(*)::int as comments from video_comments
      where video = any(${slugs}::text[]) ${shareId ? sql`and share_id = ${shareId}` : sql``}
      group by video`,
  ]);
  return Object.fromEntries(
    slugs.map((slug) => {
      const like = likes.find((row) => row.video === slug);
      return [
        slug,
        {
          likes: like?.likes ?? 0,
          liked: like?.liked ?? false,
          comments: comments.find((row) => row.video === slug)?.comments ?? 0,
        },
      ];
    }),
  );
}

export type Liker =
  | { kind: "owner"; via: Via; shareId: string | null }
  | { kind: "guest"; id: string; shareId: string; network: string };

export async function setLike(
  video: string,
  liker: Liker,
  liked: boolean,
): Promise<{ liked: boolean; likes: number } | "capped"> {
  const sql = await db();
  const id = liker.kind === "owner" ? OWNER_LIKER : liker.id;
  if (!liked) {
    await sql`delete from video_likes where video = ${video} and liker = ${id}`;
  } else if (liker.kind === "owner") {
    await sql`
      insert into video_likes (video, liker, via, share_id) values (${video}, ${id}, ${liker.via}, ${liker.shareId})
      on conflict do nothing`;
  } else {
    await sql`
      insert into video_likes (video, liker, via, share_id, network)
      select ${video}, ${id}, 'share', ${liker.shareId}, ${liker.network}
      where (
        select count(*) from video_likes
        where share_id = ${liker.shareId} and created_at > now() - interval '1 hour'
      ) < ${CAPS.guestLikesPerShareHour}
      and (
        select count(*) from video_likes where video = ${video} and network = ${liker.network}
      ) < ${CAPS.guestLikesPerNetworkVideo}
      on conflict do nothing`;
  }
  const [state] = await sql<{ liked: boolean; likes: number }[]>`
    select coalesce(bool_or(liker = ${id}), false) as liked, count(*)::int as likes
    from video_likes where video = ${video}`;
  return state.liked === liked ? state : "capped";
}

type CommentRow = {
  id: string;
  author: string;
  byOwner: boolean;
  body: string;
  atSeconds: number | null;
  createdAt: Date;
};

const toComment = (row: CommentRow): Comment => ({ ...row, createdAt: row.createdAt.toISOString() });

export async function listComments(video: string, shareId: string | null = null): Promise<Comment[]> {
  const sql = await db();
  const rows = await sql<CommentRow[]>`
    select id, author, by_owner as "byOwner", body, at_seconds as "atSeconds", created_at as "createdAt"
    from video_comments where video = ${video} ${shareId ? sql`and share_id = ${shareId}` : sql``}
    order by created_at desc, id desc limit ${MAX_LISTED_COMMENTS}`;
  return rows.map(toComment);
}

export type NewComment = {
  video: string;
  author: string;
  byOwner: boolean;
  body: string;
  atSeconds: number | null;
  via: Via;
  shareId: string | null;
  network: string | null;
};

export async function addComment(comment: NewComment, capped = false): Promise<Comment | "capped"> {
  const sql = await db();
  const [row] = await sql<CommentRow[]>`
    insert into video_comments (video, author, by_owner, body, at_seconds, via, share_id, network)
    select ${comment.video}, ${comment.author}, ${comment.byOwner}, ${comment.body}, ${comment.atSeconds},
      ${comment.via}, ${comment.shareId}, ${comment.network}
    where not ${capped} or (
      select count(*) from video_comments
      where share_id = ${comment.shareId} and created_at > now() - interval '1 hour'
    ) < ${CAPS.commentsPerShareHour}
    returning id, author, by_owner as "byOwner", body, at_seconds as "atSeconds", created_at as "createdAt"`;
  return row ? toComment(row) : "capped";
}

export async function deleteComment(id: string): Promise<void> {
  const sql = await db();
  await sql`delete from video_comments where id = ${id}`;
}

export async function createShare(video: string, expiresAt: Date | null): Promise<string> {
  const sql = await db();
  const token = newShareToken();
  await sql`
    insert into video_shares (video, token_hash, expires_at) values (${video}, ${hashShareToken(token)}, ${expiresAt})`;
  return token;
}

export async function findShare(token: string): Promise<Share | null> {
  const sql = await db();
  const [share] = await sql<Share[]>`
    select id, video from video_shares
    where token_hash = ${hashShareToken(token)} and revoked_at is null and (expires_at is null or expires_at > now())`;
  return share ?? null;
}

export async function listShares(video: string): Promise<ShareSummary[]> {
  const sql = await db();
  const rows = await sql<{ id: string; expiresAt: Date | null; createdAt: Date }[]>`
    select id, expires_at as "expiresAt", created_at as "createdAt" from video_shares
    where video = ${video} and revoked_at is null and (expires_at is null or expires_at > now())
    order by created_at desc`;
  return rows.map((row) => ({ id: row.id, expiresAt: row.expiresAt?.toISOString() ?? null, createdAt: row.createdAt.toISOString() }));
}

export async function revokeShare(id: string): Promise<void> {
  const sql = await db();
  await sql`update video_shares set revoked_at = now() where id = ${id} and revoked_at is null`;
}

export async function feedbackReport(
  videos: readonly { slug: string; title: string }[],
  { since }: FeedbackQuery,
): Promise<FeedbackReport> {
  const sql = await db();
  const slugs = videos.map(({ slug }) => slug);
  const [likes, comments] = await Promise.all([
    sql<{ video: string; owner: boolean; guests: number }[]>`
      select video, bool_or(liker = ${OWNER_LIKER}) as owner, count(*) filter (where liker <> ${OWNER_LIKER})::int as guests
      from video_likes where video = any(${slugs}::text[]) group by video`,
    sql<(Omit<FeedbackReport["videos"][number]["comments"][number], "created_at"> & { video: string; created_at: Date })[]>`
      select id, video, author, by_owner, body, at_seconds, created_at, via from (
        select *, row_number() over (partition by video order by created_at desc, id desc) as newest
        from video_comments
        where video = any(${slugs}::text[]) ${since ? sql`and created_at > ${since}` : sql``}
      ) ranked
      where newest <= ${API_COMMENTS_PER_VIDEO + 1}
      order by created_at desc, id desc`,
  ]);
  return {
    videos: videos.map(({ slug, title }) => {
      const like = likes.find((row) => row.video === slug);
      const own = comments.filter((row) => row.video === slug);
      return {
        slug,
        title,
        likes: { owner: like?.owner ?? false, guests: like?.guests ?? 0 },
        truncated: own.length > API_COMMENTS_PER_VIDEO,
        comments: own
          .slice(0, API_COMMENTS_PER_VIDEO)
          .map(({ id, author, by_owner, body, at_seconds, created_at, via }) => ({
            id,
            author,
            by_owner,
            body,
            at_seconds,
            created_at: created_at.toISOString(),
            via,
          })),
      };
    }),
  };
}
