import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Markdown from "react-markdown";
import { formatDate, getPosts } from "@/lib/posts";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return getPosts().map(({ slug }) => ({ slug }));
}

async function findPost({ params }: Props) {
  const { slug } = await params;
  return getPosts().find((post) => post.slug === slug) ?? notFound();
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { title, summary } = await findPost(props);
  return { title, description: summary };
}

export default async function PostPage(props: Props) {
  const post = await findPost(props);
  return (
    <article className="page">
      <h1>{post.title}</h1>
      <p className="meta">
        <time dateTime={post.date}>{formatDate(post.date)}</time>
      </p>
      <div className="prose">
        <Markdown>{post.body}</Markdown>
      </div>
      <p>
        <Link href="/blog">All posts</Link>
      </p>
    </article>
  );
}
