import Link from "next/link";
import { signOut } from "@/app/studio/actions";

const SECTIONS = [
  { name: "Visitors", path: "/studio" },
  { name: "Links", path: "/studio/links" },
  { name: "Videos", path: "/studio/videos" },
  { name: "Infrastructure", path: "/studio/infrastructure" },
] as const;

export default function StudioNav({ current }: { current: (typeof SECTIONS)[number]["name"] }) {
  return (
    <nav className="studio-nav" aria-label="Studio">
      {SECTIONS.map(({ name, path }) => (
        <Link key={name} href={path} aria-current={name === current ? "true" : undefined}>
          {name}
        </Link>
      ))}
      <form action={signOut}>
        <button className="studio-button">Sign out</button>
      </form>
    </nav>
  );
}
