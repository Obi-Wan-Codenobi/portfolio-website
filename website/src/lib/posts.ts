import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import matter from "gray-matter";

export type Post = {
  slug: string;
  title: string;
  date: string;
  summary: string;
  body: string;
};

const POSTS_DIR = path.join(process.cwd(), "content", "posts");

export function parsePost(slug: string, source: string): Post {
  const { data, content } = matter(source);
  const date = new Date(data.date);
  if (!data.title || !data.summary || Number.isNaN(date.getTime())) {
    throw new Error(`Post "${slug}" needs a title, a summary and a valid date`);
  }
  return {
    slug,
    title: String(data.title),
    date: date.toISOString().slice(0, 10),
    summary: String(data.summary),
    body: content.trim(),
  };
}

export function getPosts(): Post[] {
  return readdirSync(POSTS_DIR)
    .filter((file) => file.endsWith(".md"))
    .map((file) =>
      parsePost(
        file.replace(/\.md$/, ""),
        readFileSync(path.join(POSTS_DIR, file), "utf8"),
      ),
    )
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function formatDate(date: string): string {
  return new Date(date).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}
