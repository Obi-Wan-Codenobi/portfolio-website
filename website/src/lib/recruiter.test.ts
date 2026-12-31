import { describe, expect, it } from "vitest";
import nextConfig from "../../next.config";
import { isOffAir } from "./channels";
import {
  PROFILE,
  RECRUITER_HOST,
  contactLinks,
  getResume,
  resumeDates,
  resumeFileName,
  skillSummary,
  uncategorizedSkills,
} from "./recruiter";
import { JOBS, PROJECTS } from "./resume";

describe("recruiter host", () => {
  it("serves the recruiter page at the root of the recruiter subdomain and nowhere else", async () => {
    const rewrites = await nextConfig.rewrites!();
    expect(Array.isArray(rewrites)).toBe(false);
    if (Array.isArray(rewrites)) return;
    expect(rewrites.beforeFiles).toEqual([
      { source: "/", has: [{ type: "host", value: RECRUITER_HOST }], destination: "/recruiter" },
    ]);
    expect(rewrites.afterFiles).toEqual([]);
    expect(rewrites.fallback).toEqual([]);
    expect(nextConfig.redirects).toBeUndefined();
  });

  it("takes the recruiter page off the television and leaves every other page on it", () => {
    expect(isOffAir(["recruiter"])).toBe(true);
    expect(isOffAir([])).toBe(false);
    expect(isOffAir(["about"])).toBe(false);
    expect(isOffAir(["studio"])).toBe(false);
  });
});

describe("skills summary", () => {
  it("groups skills in category order and drops empty categories", () => {
    expect(skillSummary([{ skills: ["Kubernetes", "Go"] }, { skills: ["Go", "MariaDB"] }])).toEqual([
      { category: "Languages", skills: ["Go"] },
      { category: "Cloud and infrastructure", skills: ["Kubernetes"] },
      { category: "Data and APIs", skills: ["MariaDB"] },
    ]);
  });

  it("lists only skills that a job or project shows, and every one of them", () => {
    const entries = [...JOBS, ...PROJECTS];
    const evidenced = new Set(entries.flatMap((entry) => entry.skills));
    const listed = skillSummary(entries).flatMap((group) => group.skills);
    expect(uncategorizedSkills(entries)).toEqual([]);
    expect(new Set(listed)).toEqual(evidenced);
  });
});

describe("resume content", () => {
  it("writes dates the way a resume does", () => {
    expect(resumeDates("From December 2023")).toBe("December 2023 – Present");
    expect(resumeDates("June to August 2023")).toBe("June – August 2023");
    expect(resumeDates("August 2022 to April 2023")).toBe("August 2022 – April 2023");
  });

  it("uses the recruiter wording when there is some and keeps the facts", () => {
    const resume = getResume();
    expect(resume.jobs.map((job) => job.title)).toEqual(JOBS.map((job) => job.title));
    expect(resume.jobs.map((job) => job.where)).toEqual(JOBS.map((job) => job.where));
    expect(resume.projects.map((project) => project.url)).toEqual(PROJECTS.map((project) => project.url));
    JOBS.forEach((job, index) => expect(resume.jobs[index].points).toEqual(job.recruiterPoints ?? job.points));
    const musibara = resume.projects.find((project) => project.slug === "musibara")!;
    expect(musibara.description).toBe(PROJECTS.find((project) => project.slug === "musibara")!.recruiterDescription);
  });

  it("shows only the contact details that exist", () => {
    const bare = contactLinks({ ...PROFILE, email: undefined, linkedin: undefined });
    expect(bare.map((link) => link.label)).toEqual(["GitHub", "Website"]);
    const full = contactLinks({ ...PROFILE, email: "me@example.com", linkedin: "https://www.linkedin.com/in/me/" });
    expect(full).toEqual([
      { label: "Email", href: "mailto:me@example.com", text: "me@example.com" },
      { label: "LinkedIn", href: "https://www.linkedin.com/in/me/", text: "linkedin.com/in/me" },
      { label: "GitHub", href: PROFILE.github, text: "github.com/Obi-Wan-Codenobi" },
      { label: "Website", href: PROFILE.website, text: "kadesingleton.com" },
    ]);
  });

  it("names the download after the person", () => {
    expect(resumeFileName("Kade Singleton")).toBe("Kade-Singleton-Resume.pdf");
  });
});
