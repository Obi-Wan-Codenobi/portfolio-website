"use client";

import { useActionState, useState } from "react";
import { addLink } from "@/app/studio/actions";
import { cleanSlug, parseDestination, suggestSlug } from "@/lib/short-link";

function Fields({ host }: { host: string }) {
  const [destination, setDestination] = useState("");
  const [slug, setSlug] = useState("");
  const parsed = parseDestination(destination);
  const preview = cleanSlug(slug) || (parsed ? suggestSlug(parsed) : "");
  return (
    <>
      <label className="studio-wide">
        Where it goes
        <input
          name="destination"
          value={destination}
          onChange={(event) => setDestination(event.target.value)}
          placeholder="https://github.com/you/project"
          required
        />
      </label>
      <label>
        Label
        <input name="label" maxLength={80} placeholder="LinkedIn post" />
      </label>
      <label>
        Short address (optional)
        <input name="slug" value={slug} onChange={(event) => setSlug(event.target.value)} />
      </label>
      <p className="meta studio-wide">{preview ? `${host}/go/${preview}` : "Paste an address to see its link."}</p>
    </>
  );
}

export default function LinkForm({ project, host }: { project: string; host: string }) {
  const [state, action, pending] = useActionState(addLink, {});
  return (
    <form action={action} className="studio-form">
      <input type="hidden" name="project" value={project} />
      <Fields key={state.done} host={host} />
      <button className="studio-button" disabled={pending}>
        Create link
      </button>
      <p role="alert" className="studio-error">
        {state.error}
      </p>
    </form>
  );
}
