"use client";

import { useCallback, useEffect, useState } from "react";
import { EXPIRY_CHOICES, expiresIn, type ExpiryChoice, type ShareSummary } from "@/lib/feedback";
import type { ReelsActions } from "./reels";
import Sheet from "./sheet";

type Props = { slug: string; actions: ReelsActions; onClose: () => void };

export default function ShareSheet({ slug, actions, onClose }: Props) {
  const [choice, setChoice] = useState<ExpiryChoice>("1d");
  const [url, setUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [links, setLinks] = useState<ShareSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    try {
      setLinks((await actions.shares?.(slug)) ?? []);
    } catch {
      setError("Links didn't load.");
    }
  }, [actions, slug]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const create = async () => {
    if (!actions.share) return;
    setBusy(true);
    setError(null);
    setCopied(false);
    try {
      const result = await actions.share(slug, choice);
      if ("error" in result) return setError(result.error);
      setUrl(`${window.location.origin}${result.path}`);
      await refresh();
    } catch {
      setError("That didn't go through.");
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setError("Copy failed. Select the link and copy it.");
    }
  };

  const revoke = async (id: string) => {
    try {
      await actions.revoke?.(id);
      await refresh();
    } catch {
      setError("That didn't go through.");
    }
  };

  return (
    <Sheet title="Share" onClose={onClose}>
      <p className="share-label" id="share-expiry">
        Link lasts
      </p>
      <div className="share-choices" role="group" aria-labelledby="share-expiry">
        {EXPIRY_CHOICES.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            className="share-choice"
            aria-pressed={choice === id}
            onClick={() => setChoice(id)}
          >
            {label}
          </button>
        ))}
      </div>
      <button type="button" className="share-create" onClick={create} disabled={busy}>
        Create link
      </button>
      {url && (
        <div className="share-result">
          <input aria-label="Share link" readOnly value={url} onFocus={(event) => event.currentTarget.select()} />
          <button type="button" onClick={copy}>
            {copied ? "Copied" : "Copy"}
          </button>
          <p className="share-note">Anyone with this link can watch, like and comment. It is shown only once.</p>
        </div>
      )}
      {error && (
        <p className="sheet-error" role="alert">
          {error}
        </p>
      )}
      <h3 className="share-heading">Active links</h3>
      {links?.length === 0 && <p className="sheet-empty">No active links for this video.</p>}
      <ul className="share-links" aria-label="Active links">
        {links?.map((link) => (
          <li key={link.id}>
            <span>
              <strong>Link #{link.id}</strong>
              <span className="share-meta">{expiresIn(link.expiresAt)}</span>
            </span>
            <button type="button" onClick={() => revoke(link.id)}>
              Revoke
            </button>
          </li>
        ))}
      </ul>
    </Sheet>
  );
}
