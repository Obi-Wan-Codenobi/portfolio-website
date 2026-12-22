import type { Metadata } from "next";
import Link from "next/link";
import Snow from "@/components/set/snow";

export const metadata: Metadata = { title: "No signal" };

export default function NotFound() {
  return (
    <div className="page no-signal">
      <Snow level={0.3} />
      <h1 className="headline">No signal</h1>
      <p>Nothing is broadcasting at this address.</p>
      <p>
        <Link href="/">Back to the channel guide</Link>
      </p>
    </div>
  );
}
