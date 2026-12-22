import Link from "next/link";
import StationLine from "@/components/station-line";
import { CHANNELS } from "@/lib/channels";
import { getPosts } from "@/lib/posts";

export default function Home() {
  const [latest] = getPosts();
  const listings: Record<string, string> = {
    "/about": "Get to know me, and why I created this.",
    "/experience": "The jobs so far.",
    "/projects": "Things I've built, mostly the kind without a front end.",
    "/blog": latest ? `Latest: ${latest.title}` : "Nothing yet.",
    "/shell": "Skip the buttons and type your way around.",
    "/coop": "Three chickens, night vision. Feed them.",
  };

  return (
    <div className="page page-wide">
      <h1 className="headline">Welcome to this f<span className="bleep">#</span>ck a** website.</h1>
      <StationLine />
      <ul className="guide" aria-label="Channel guide">
        {CHANNELS.filter(({ path }) => path !== "/").map(({ number, name, path }) => (
          <li key={path}>
            <Link href={path} className="guide-row">
              <span className="guide-number">{number}</span>
              <span className="guide-name">{name}</span>
              <span className="guide-listing">{listings[path]}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
