"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Comment, CommentDraft, ShareSummary } from "@/lib/feedback";
import CommentSheet from "./comment-sheet";
import { BackIcon, CommentIcon, DownloadIcon, HeartIcon, Logo, PlayIcon, ShareIcon, SoundOffIcon } from "./icons";
import ShareSheet from "./share-sheet";
import "./reels.css";

export type Reel = {
  slug: string;
  title: string;
  campaign: string;
  src: string;
  poster: string;
  download?: string;
  likes: number;
  liked: boolean;
  comments: number;
};

export type ReelsActions = {
  like: (slug: string, liked: boolean) => Promise<{ liked: boolean; likes: number } | { error: string }>;
  comments: (slug: string) => Promise<Comment[]>;
  comment: (slug: string, draft: CommentDraft) => Promise<{ comment: Comment } | { error: string }>;
  remove?: (id: string) => Promise<void>;
  shares?: (slug: string) => Promise<ShareSummary[]>;
  share?: (slug: string, choice: string) => Promise<{ path: string } | { error: string }>;
  revoke?: (id: string) => Promise<void>;
};

type Sheet = { kind: "comments"; index: number; at: number } | { kind: "share"; index: number };

type Props = { reels: Reel[]; actions: ReelsActions; backHref?: string; askName?: boolean };

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));

const compact = (count: number) =>
  count < 1000 ? String(count) : `${(count / 1000).toFixed(count < 10_000 ? 1 : 0).replace(/\.0$/, "")}K`;

export default function Reels({ reels, actions, backHref, askName = false }: Props) {
  const [state, setState] = useState(() => reels.map(({ likes, liked, comments }) => ({ likes, liked, comments })));
  const [active, setActive] = useState(0);
  const [muted, setMuted] = useState(true);
  const [paused, setPaused] = useState(false);
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const feed = useRef<HTMLDivElement>(null);
  const videos = useRef<(HTMLVideoElement | null)[]>([]);
  const bars = useRef<(HTMLDivElement | null)[]>([]);

  const say = useCallback((message: string) => {
    setToast(message);
    setTimeout(() => setToast((current) => (current === message ? null : current)), 2500);
  }, []);

  useEffect(() => {
    const items = feed.current?.querySelectorAll<HTMLElement>("[data-reel]");
    if (!items) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(Number((entry.target as HTMLElement).dataset.reel));
        }
      },
      { root: feed.current, threshold: 0.6 },
    );
    items.forEach((item) => observer.observe(item));
    return () => observer.disconnect();
  }, []);

  useEffect(() => setPaused(false), [active]);

  useEffect(() => {
    videos.current.forEach((video, index) => {
      if (!video) return;
      video.muted = muted;
      if (index === active && !paused) video.play().catch(() => {});
      else video.pause();
    });
  }, [active, muted, paused]);

  const go = useCallback(
    (step: number) => {
      const next = Math.min(reels.length - 1, Math.max(0, active + step));
      feed.current?.querySelector(`[data-reel="${next}"]`)?.scrollIntoView({ behavior: "smooth" });
    },
    [active, reels.length],
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") return setSheet(null);
      if (sheet || isTyping(event.target)) return;
      if (event.key === "ArrowDown" || event.key === "j") go(1);
      else if (event.key === "ArrowUp" || event.key === "k") go(-1);
      else if (event.key === "m") setMuted((value) => !value);
      else if (event.key === " ") setPaused((value) => !value);
      else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, sheet]);

  const tap = () => {
    if (muted) {
      setMuted(false);
      setPaused(false);
    } else setPaused((value) => !value);
  };

  const like = async (index: number) => {
    const before = state[index];
    const guess = { ...before, liked: !before.liked, likes: before.likes + (before.liked ? -1 : 1) };
    setState((all) => all.map((item, i) => (i === index ? guess : item)));
    try {
      const result = await actions.like(reels[index].slug, guess.liked);
      if ("error" in result) throw new Error(result.error);
      setState((all) => all.map((item, i) => (i === index ? { ...item, ...result } : item)));
    } catch (error) {
      setState((all) => all.map((item, i) => (i === index ? before : item)));
      say(error instanceof Error && error.message !== "Not allowed" ? error.message : "That didn't go through.");
    }
  };

  const changeComments = (index: number, delta: number) =>
    setState((all) => all.map((item, i) => (i === index ? { ...item, comments: item.comments + delta } : item)));

  const seek = (index: number, seconds: number) => {
    const video = videos.current[index];
    if (!video) return;
    video.currentTime = seconds;
    setPaused(false);
    video.play().catch(() => {});
  };

  const progress = (index: number) => {
    const video = videos.current[index];
    const bar = bars.current[index];
    if (video && bar && video.duration) bar.style.transform = `scaleX(${video.currentTime / video.duration})`;
  };

  return (
    <div className="reels">
      <header className="reels-top">
        {backHref ? (
          <Link className="reels-back" href={backHref} aria-label="Back to studio">
            <BackIcon />
            <span>Studio</span>
          </Link>
        ) : (
          <span />
        )}
        <span className="reels-brand">
          <Logo />
          Spool
        </span>
        <span />
      </header>

      <div className="reels-feed" ref={feed}>
        {reels.map((reel, index) => {
          const counts = state[index];
          return (
            <article key={reel.slug} className="reel" data-reel={index} aria-label={reel.title}>
              <div className="reel-backdrop" style={{ backgroundImage: `url(${reel.poster})` }} aria-hidden />
              <div className="reel-stage">
                <video
                  ref={(node) => {
                    videos.current[index] = node;
                  }}
                  className="reel-video"
                  src={reel.src}
                  poster={reel.poster}
                  playsInline
                  loop
                  muted
                  preload={Math.abs(index - active) <= 1 ? "auto" : "metadata"}
                  onClick={tap}
                  onTimeUpdate={() => progress(index)}
                />
                {index === active && paused && (
                  <span className="reel-paused" aria-hidden>
                    <PlayIcon />
                  </span>
                )}
                {muted && (
                  <button type="button" className="reel-unmute" onClick={tap}>
                    <SoundOffIcon />
                    Tap for sound
                  </button>
                )}

                <div className="reel-rail">
                  <button
                    type="button"
                    className={counts.liked ? "rail-button liked" : "rail-button"}
                    aria-label="Like"
                    aria-pressed={counts.liked}
                    onClick={() => like(index)}
                  >
                    <HeartIcon filled={counts.liked} />
                    <span className="rail-count" data-testid="like-count">
                      {compact(counts.likes)}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="rail-button"
                    aria-label="Comments"
                    onClick={() => setSheet({ kind: "comments", index, at: videos.current[index]?.currentTime ?? 0 })}
                  >
                    <CommentIcon />
                    <span className="rail-count" data-testid="comment-count">
                      {compact(counts.comments)}
                    </span>
                  </button>
                  {actions.share && (
                    <button
                      type="button"
                      className="rail-button"
                      aria-label="Share"
                      onClick={() => setSheet({ kind: "share", index })}
                    >
                      <ShareIcon />
                      <span className="rail-count">Share</span>
                    </button>
                  )}
                  {reel.download && (
                    <a className="rail-button" href={reel.download} download aria-label="Download">
                      <DownloadIcon />
                      <span className="rail-count">Save</span>
                    </a>
                  )}
                </div>

                <div className="reel-caption">
                  <strong className="reel-handle">@kodenobi</strong>
                  <p className="reel-title">{reel.title}</p>
                  <p className="reel-tags">#{reel.campaign} #storyboardtoscreen</p>
                </div>
                <div className="reel-progress" aria-hidden>
                  <div
                    ref={(node) => {
                      bars.current[index] = node;
                    }}
                  />
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {sheet?.kind === "comments" && (
        <CommentSheet
          slug={reels[sheet.index].slug}
          at={sheet.at}
          actions={actions}
          askName={askName}
          onSeek={(seconds) => seek(sheet.index, seconds)}
          onCount={(delta) => changeComments(sheet.index, delta)}
          onClose={() => setSheet(null)}
        />
      )}
      {sheet?.kind === "share" && actions.share && (
        <ShareSheet slug={reels[sheet.index].slug} actions={actions} onClose={() => setSheet(null)} />
      )}
      {toast && (
        <p className="reels-toast" role="status">
          {toast}
        </p>
      )}
    </div>
  );
}
