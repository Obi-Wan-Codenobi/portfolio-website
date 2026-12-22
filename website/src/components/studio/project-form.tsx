"use client";

import { useActionState } from "react";
import { addProject } from "@/app/studio/actions";

export default function ProjectForm() {
  const [state, action, pending] = useActionState(addProject, {});
  return (
    <form action={action} className="studio-form">
      <label>
        Project name
        <input name="name" maxLength={80} placeholder="Resume launch" required />
      </label>
      <button className="studio-button" disabled={pending}>
        Create project
      </button>
      <p role="alert" className="studio-error">
        {state.error}
      </p>
    </form>
  );
}
