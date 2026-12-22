"use client";

import { useState, type ReactNode } from "react";

export function CopyButton({ path }: { path: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(`${window.location.origin}${path}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <button type="button" className="studio-button" onClick={copy}>
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

type ConfirmProps = {
  action: (form: FormData) => Promise<void>;
  name: string;
  value: string;
  question: string;
  children: ReactNode;
};

export function ConfirmButton({ action, name, value, question, children }: ConfirmProps) {
  return (
    <form action={action} onSubmit={(event) => !window.confirm(question) && event.preventDefault()}>
      <input type="hidden" name={name} value={value} />
      <button className="studio-button">{children}</button>
    </form>
  );
}
