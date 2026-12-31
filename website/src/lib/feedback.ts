export const MAX_COMMENT = 500;
export const MAX_NAME = 40;
export const GUEST_NAME = "Guest";
export const OWNER_NAME = "Kodenobi";

export const EXPIRY_CHOICES = [
  { id: "1h", label: "1 hour", seconds: 60 * 60 },
  { id: "6h", label: "6 hours", seconds: 6 * 60 * 60 },
  { id: "1d", label: "1 day", seconds: 24 * 60 * 60 },
  { id: "forever", label: "Forever", seconds: null },
] as const;

export type ExpiryChoice = (typeof EXPIRY_CHOICES)[number]["id"];

export function expiryFor(choice: unknown, now = Date.now()): Date | null | undefined {
  const found = EXPIRY_CHOICES.find(({ id }) => id === choice);
  if (!found) return undefined;
  return found.seconds === null ? null : new Date(now + found.seconds * 1000);
}

export type Comment = {
  id: string;
  author: string;
  byOwner: boolean;
  body: string;
  atSeconds: number | null;
  createdAt: string;
};

export type ShareSummary = { id: string; expiresAt: string | null; createdAt: string };

export type CommentDraft = { body: unknown; name?: unknown; atSeconds?: unknown };

export type ParsedComment = { body: string; author: string; atSeconds: number | null } | { error: string };

const clean = (value: string) => value.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "").trim();

export function parseComment(draft: CommentDraft, videoSeconds: number): ParsedComment {
  const body = typeof draft.body === "string" ? clean(draft.body) : "";
  if (!body) return { error: "Write something first." };
  if (body.length > MAX_COMMENT) return { error: `Keep it under ${MAX_COMMENT} characters.` };
  const name = typeof draft.name === "string" ? clean(draft.name).replace(/\s+/g, " ").slice(0, MAX_NAME) : "";
  const at = draft.atSeconds;
  const atSeconds =
    typeof at === "number" && Number.isFinite(at) && at >= 0 && at <= videoSeconds + 1 ? Math.round(at * 10) / 10 : null;
  return { body, author: name || GUEST_NAME, atSeconds };
}

export function timestamp(seconds: number): string {
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

export function ago(iso: string, now = Date.now()): string {
  const seconds = Math.max(0, Math.round((now - Date.parse(iso)) / 1000));
  if (seconds < 60) return "now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h`;
  return `${Math.floor(seconds / 86400)}d`;
}

export function expiresIn(iso: string | null, now = Date.now()): string {
  if (iso === null) return "Never expires";
  const minutes = Math.max(1, Math.round((Date.parse(iso) - now) / 60000));
  if (minutes < 60) return `Expires in ${minutes}m`;
  if (minutes < 60 * 24) return `Expires in ${Math.round(minutes / 60)}h`;
  return `Expires in ${Math.round(minutes / 1440)}d`;
}

export type FeedbackQuery = { video?: string; since?: Date };

const ISO_8601 = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?)?$/;

export function parseFeedbackQuery(params: URLSearchParams): FeedbackQuery | { error: string } {
  const query: FeedbackQuery = {};
  const video = params.get("video");
  if (video !== null) query.video = video;
  const since = params.get("since")?.replace(" ", "+") ?? null;
  if (since !== null) {
    if (!ISO_8601.test(since) || Number.isNaN(Date.parse(since))) return { error: "since must be an ISO 8601 time" };
    query.since = new Date(since);
  }
  return query;
}
