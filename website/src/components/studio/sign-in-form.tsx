"use client";

import { useActionState } from "react";
import { signIn } from "@/app/studio/actions";

export default function SignInForm() {
  const [state, action, pending] = useActionState(signIn, {});
  return (
    <form action={action} className="studio-form">
      <label>
        Password
        <input type="password" name="password" autoComplete="current-password" required autoFocus />
      </label>
      <button className="studio-button" disabled={pending}>
        Sign in
      </button>
      <p role="alert" className="studio-error">
        {state.error}
      </p>
    </form>
  );
}
