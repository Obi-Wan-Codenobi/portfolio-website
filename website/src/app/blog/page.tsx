import type { Metadata } from "next";
import Link from "next/link";
import { formatDate, getPosts } from "@/lib/posts";

export const metadata: Metadata = { title: "Blog" };

export default function Blog() {
  return (
    <div className="page">
      <h1>Blog</h1>
      <ul className="posts">
        {getPosts().map((post) => (
          <li key={post.slug}>
            <Link href={`/blog/${post.slug}`} className="post-link">
              <h2>{post.title}</h2>
              <p className="meta">
                <time dateTime={post.date}>{formatDate(post.date)}</time>
              </p>
              <p>{post.summary}</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
