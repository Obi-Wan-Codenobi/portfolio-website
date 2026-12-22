import type { Metadata } from "next";

export const metadata: Metadata = { title: "What this site keeps" };

export default function Privacy() {
  return (
    <article className="page">
      <h1>What this site keeps</h1>
      <div className="prose">
        <p>I like knowing whether real people read this, so the site keeps its own visitor log.</p>
        <ul>
          <li>Which pages you open, for how long, and how far you scroll.</li>
          <li>The site that sent you, your country, your browser and your kind of device.</li>
          <li>
            A fingerprint: a scrambled code made from your IP address and details of your browser and screen. It
            tells me when the same visitor comes back, and helps me spot bots. I can&apos;t turn it back into your
            IP address, and I don&apos;t store the address itself.
          </li>
          <li>Clicks on my kadesingleton.com/go/ links.</li>
        </ul>
        <p>It never leaves my own database. There are no ads, no third-party trackers and no tracking cookies.</p>
        <p>
          To opt out of the visitor log, turn on Global Privacy Control in your browser. The site checks for it
          and logs no page visits.
        </p>
      </div>
    </article>
  );
}
