import type { Metadata } from "next";
import Link from "next/link";
import { FEEDBACK_URL } from "@/lib/resume";

export const metadata: Metadata = { title: "About" };

export default function About() {
  return (
    <article className="page">
      <h1>Get to know me.</h1>
      <p className="lede">and why i created this.</p>

      <section className="asides">
        <h2>Intro</h2>
        <p>
          This website is the sandbox of experiments I have been wanting to create for a while now. I plan
          to &apos;publish&apos; / &apos;make public&apos; some of my work I have done, and force myself to
          create more. Let&apos;s dive into who I am, the need for this website, and the type of content I
          want here.
        </p>
        <p className="aside">
          *psp* Please don&apos;t judge my writing that closely. If you have any suggestions, please{" "}
          <a href={FEEDBACK_URL}>reach out here</a>.
        </p>
      </section>

      <section className="asides">
        <h2>whoami</h2>
        <p>
          I&apos;m from Texas (get ready for my writing to have &quot;y&apos;all&quot; everywhere), and
          I&apos;m gonna leave it at that.
        </p>
        <p className="aside">
          ... and no I&apos;m not from f*ck#ss dallas smh (sorry to the Dallas dwellers)
        </p>
        <p>
          I graduated high school with an associates and went with the good ol&apos; university route (GIG
          &apos;EM). Originally, I went to university for pre-med with the idea in my head that one day I
          wanted to become a doctor. Well, after I finished Organic Chemistry 2 and some health sciences
          classes, I decided I was not as interested in medicine as I thought.
        </p>
        <p className="aside">
          I just didn&apos;t like all the memorization. Felt like I was not learning a skill.
        </p>
        <p>
          I tried looking into hospital admin and other specialities, but I couldn&apos;t find a fit. It
          felt like I had wasted the past 3 years (this includes my time getting my associates), but luckily
          my partner suggested that I look into computers. I really enjoyed building PCs growing up and
          always wanted to learn to code. So I decided I wanted to give computer science a try. I also liked
          how it felt like I was going to walk away from college with a skill.
        </p>
        <p>
          Unfortunately, I tried to join in probably the largest surge of computer science undergraduates in
          our history, which was right after the Covid-19 pandemic. I was rejected and I had to reapply
          before I was accepted. Once I got over this hurdle, it felt like things were starting to click into
          place.
        </p>
        <p>
          Now, after joining a sweaty major with people who have been coding since birth, I had to try and
          catch up if I was going to get internships. I grinded projects and applications while doing
          classes. Unfortunately, internships were few and far between, plus they expected you to have some
          type of experience already.
        </p>
        <p className="aside">Which I did not have.</p>
        <p>
          I was able to pick up an internship with a local union that summer to build them a dashboard. I did
          this for free because I was focused on building experience. This later turned into a nice side
          hustle job in college. When I returned to school that following fall, I kept grinding and landed 2
          internship interviews. Just shows how important experience is. I bombed the first interview. I
          practiced (not as much as I should have) for the second interview, and thought I fumbled this one
          too. I ended up getting a call back.
        </p>
      </section>

      <section className="asides">
        <h2>Why this exists</h2>
        <p>
          Now I&apos;m busy pondering what I should do in my free time, which of course is to learn more. So
          here I am trying to make this website / idea come to fruition. I constantly see people on LinkedIn
          posting their portfolios as well, so I guess this will be my sh*tty portfolio too now.
        </p>
        <p>
          I have 2 dogs and 3 chickens at the time of writing this. There&apos;s one{" "}
          <button type="button" className="annotated" data-comment="Her name is Bella">
            dog
          </button>{" "}
          that I love.
        </p>
        <p className="aside">
          Trying to think about what else there is to say about myself that doesn&apos;t doxx me more than I
          already have lol
        </p>
        <p>
          I&apos;m currently really inspired by early 2000&apos;s websites and all the aura they had with
          them, which is kind of what I am trying to base this website around. Also, I do not consider myself
          a front-end engineer whatsoever.
        </p>
        <p>
          This site counts its visitors. <Link href="/privacy">Here is what it keeps</Link>.
        </p>
      </section>
    </article>
  );
}
