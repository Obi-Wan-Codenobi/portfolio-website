import type { Metadata } from "next";
import ShellTerminal from "@/components/shell-terminal";
import { getPosts } from "@/lib/posts";

export const metadata: Metadata = { title: "Shell" };

export default function Shell() {
  return <ShellTerminal posts={getPosts()} />;
}
