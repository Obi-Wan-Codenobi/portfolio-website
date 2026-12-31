"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ago, MAX_COMMENT, MAX_NAME, timestamp, type Comment } from "@/lib/feedback";
import type { ReelsActions } from "./reels";
import Sheet from "./sheet";

const NAME_KEY = "spool-name";

type Props = {
  slug: string;
  at: number;
  actions: ReelsActions;
  askName: boolean;
  onSeek: (seconds: number) => void;
  onCount: (delta: number) => void;
  onClose: () => void;
};

export default function CommentSheet({ slug, at, actions, askName, onSeek, onCount, onClose }: Props) {
  const [comments, setComments] = useState<Comment[] | null>(null);
  const [body, setBody] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    actions.comments(slug).then(
      (list) => live && setComments(list),
      () => live && setError("Comments didn't load."),
    );
    try {
      setName(localStorage.getItem(NAME_KEY) ?? "");
    } catch {}
    return () => {
      live = false;
    };
  }, [actions, slug]);

  const post = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const result = await actions.comment(slug, { body, name, atSeconds: at });
      if ("error" in result) return setError(result.error);
      setComments((list) => [result.comment, ...(list ?? [])]);
      onCount(1);
      setBody("");
      try {
        localStorage.setItem(NAME_KEY, name);
      } catch {}
    } catch {
      setError("That didn't go through.");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: string) => {
    if (!actions.remove || !window.confirm("Delete this comment?")) return;
    try {
      await actions.remove(id);
      setComments((list) => list?.filter((comment) => comment.id !== id) ?? null);
      onCount(-1);
    } catch {
      setError("That didn't go through.");
    }
  };

  const footer = (
    <form className="comment-form" onSubmit={post}>
      {askName && (
        <input
          className="comment-name"
          aria-label="Your name"
          placeholder="Your name (optional)"
          maxLength={MAX_NAME}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      )}
      <div className="comment-row">
        <span className="comment-at" title="Your comment is pinned to this moment">
          {timestamp(at)}
        </span>
        <textarea
          aria-label="Add a comment"
          placeholder="Add a comment…"
          rows={1}
          maxLength={MAX_COMMENT}
          value={body}
          onChange={(event) => setBody(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              event.currentTarget.form?.requestSubmit();
            }
          }}
        />
        <button className="comment-post" disabled={busy || !body.trim()}>
          Post
        </button>
      </div>
      {body.length > MAX_COMMENT - 50 && <p className="comment-left">{MAX_COMMENT - body.length} left</p>}
      {error && (
        <p className="sheet-error" role="alert">
          {error}
        </p>
      )}
    </form>
  );

  return (
    <Sheet title={comments ? `${comments.length} ${comments.length === 1 ? "comment" : "comments"}` : "Comments"} onClose={onClose} footer={footer}>
      {comments === null && !error && <p className="sheet-empty">Loading…</p>}
      {comments?.length === 0 && <p className="sheet-empty">No comments yet. Start the conversation.</p>}
      <ul className="comment-list">
        {comments?.map((comment) => (
          <li key={comment.id} className="comment">
            <span className="comment-avatar" aria-hidden>
              {comment.author.slice(0, 1).toUpperCase()}
            </span>
            <div className="comment-main">
              <p className="comment-meta">
                <strong>{comment.author}</strong>
                {comment.byOwner && <span className="comment-badge">Creator</span>}
                <span>{ago(comment.createdAt)}</span>
              </p>
              <p className="comment-body">
                {comment.atSeconds !== null && (
                  <button
                    type="button"
                    className="comment-chip"
                    aria-label={`Jump to ${timestamp(comment.atSeconds)}`}
                    onClick={() => onSeek(comment.atSeconds!)}
                  >
                    {timestamp(comment.atSeconds)}
                  </button>
                )}
                {comment.body}
              </p>
            </div>
            {actions.remove && (
              <button type="button" className="comment-delete" onClick={() => remove(comment.id)}>
                Delete
              </button>
            )}
          </li>
        ))}
      </ul>
    </Sheet>
  );
}
