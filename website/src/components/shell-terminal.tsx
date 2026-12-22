"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { useTelevision } from "@/components/set/television";
import type { Post } from "@/lib/posts";
import { updateSettings } from "@/lib/settings";
import { buildTree, complete, runCommand, type Line } from "@/lib/shell";
import { browserName, osName } from "@/lib/visitor";

const BANNER: Line[] = [{ text: "PIP-BOY 3000 v1.2.3" }, { text: "INITIALIZING VAULT-OS..." }];

export default function ShellTerminal({ posts }: { posts: Post[] }) {
  const router = useRouter();
  const { degauss } = useTelevision();
  const [tree] = useState(() => buildTree(posts));
  const [lines, setLines] = useState<Line[]>(BANNER);
  const [input, setInput] = useState("");
  const history = useRef<string[]>([]);
  const historyIndex = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const promptRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const agent = navigator.userAgent;
    setLines([
      ...BANNER,
      { text: `ACCESSING VIA ${browserName(agent)} ON ${osName(agent)}` },
      { text: "WELCOME HOME vault dweller" },
      { text: "Type 'help' for assistance, or pick something below." },
      { text: "" },
      ...runCommand(tree, "ls").lines,
    ]);
    if (window.matchMedia("(pointer: fine)").matches) inputRef.current?.focus();
  }, [tree]);

  useEffect(() => {
    promptRef.current?.scrollIntoView({ block: "nearest" });
  }, [lines]);

  const submit = (command: string) => {
    const prompt: Line = { text: `${tree.getCurrentPath()} > ${command}` };
    const { lines: output, effect } = runCommand(tree, command);
    if (command.trim()) history.current.push(command);
    historyIndex.current = history.current.length;
    setInput("");

    if (effect?.type === "clear") {
      setLines([]);
      return;
    }
    const listing = command.startsWith("cd ") && output.length === 0 ? runCommand(tree, "ls").lines : [];
    setLines((previous) => [...previous, prompt, ...output, ...listing]);

    if (effect?.type === "open") router.push(effect.path);
    if (effect?.type === "phosphor") updateSettings({ phosphor: effect.phosphor });
    if (effect?.type === "degauss") degauss();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Tab" && !event.shiftKey && input) {
      event.preventDefault();
      setInput(complete(tree, input));
      return;
    }
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    event.preventDefault();
    const step = event.key === "ArrowUp" ? -1 : 1;
    historyIndex.current = Math.min(history.current.length, Math.max(0, historyIndex.current + step));
    setInput(history.current[historyIndex.current] ?? "");
  };

  return (
    <div className="page page-wide shell" onClick={() => !getSelection()?.toString() && inputRef.current?.focus()}>
      <h1 className="sr-only">Shell</h1>
      <div role="log" aria-label="Shell output">
        {lines.map((line, index) =>
          line.command ? (
            <button
              key={index}
              type="button"
              className="shell-entry"
              onClick={() => submit(line.command!)}
            >
              {line.text}
            </button>
          ) : (
            <p key={index} className="shell-line">
              {line.text || " "}
            </p>
          ),
        )}
      </div>
      <form
        ref={promptRef}
        className="shell-prompt"
        onSubmit={(event) => {
          event.preventDefault();
          submit(input);
        }}
      >
        <label htmlFor="shell-input">{tree.getCurrentPath()} &gt;</label>
        <input
          id="shell-input"
          ref={inputRef}
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={onKeyDown}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
        />
      </form>
    </div>
  );
}
