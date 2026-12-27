import { GITHUB_URL, JOBS, PROJECTS, type Job, type Project } from "./resume";

export const RECRUITER_HOST = "recruit.kadesingleton.com";
export const RECRUITER_URL = `https://${RECRUITER_HOST}/`;
export const CREATIVE_URL = "https://kadesingleton.com/";
export const RESUME_PATH = "/recruiter/resume.pdf";

export type ContactLink = { label: string; href: string; text: string };

export type Profile = {
  name: string;
  headline: string;
  location: string;
  summary: string;
  email?: string;
  linkedin?: string;
  github: string;
  website: string;
};

export const PROFILE: Profile = {
  name: "Kade Singleton",
  headline: "Software Development Engineer · Back end and distributed systems",
  location: "Houston, TX",
  summary:
    "Back-end software engineer who builds APIs and cloud services in Go and JavaScript on AWS and Google Cloud, with data work in Python. Runs a personal Kubernetes cluster deployed through Argo CD with GitOps, and writes systems software in C and C++.",
  email: "placeholder@example.com",
  linkedin: "https://www.linkedin.com/in/placeholder",
  github: GITHUB_URL,
  website: CREATIVE_URL,
};

export const EDUCATION = [
  { school: "Texas A&M University", detail: "B.S. Computer Science, 20XX" },
  { school: "Associate degree", detail: "Earned alongside high school" },
];

export const SKILL_CATEGORIES = {
  Languages: ["Go", "Python", "JavaScript", "C", "C++"],
  "Frameworks and libraries": [
    "React",
    "Next.js",
    "Node.js",
    "HTMX",
    "Bootstrap",
    "TensorFlow",
    "Keras",
    "scikit-learn",
    "NLTK",
  ],
  "Cloud and infrastructure": [
    "AWS EC2",
    "AWS S3",
    "Serverless functions",
    "Google Cloud",
    "Firebase",
    "Docker",
    "Kubernetes",
    "Argo CD",
    "Cloudflare",
  ],
  "Data and APIs": ["MariaDB", "BM25", "Twilio", "OpenSSL", "zlib"],
} as const satisfies Record<string, readonly string[]>;

export type SkillGroup = { category: string; skills: string[] };

export function skillSummary(entries: { skills: string[] }[]): SkillGroup[] {
  const evidenced = new Set(entries.flatMap((entry) => entry.skills));
  return Object.entries(SKILL_CATEGORIES)
    .map(([category, skills]) => ({ category, skills: skills.filter((skill) => evidenced.has(skill)) }))
    .filter((group) => group.skills.length > 0);
}

export function uncategorizedSkills(entries: { skills: string[] }[]): string[] {
  const known = new Set<string>(Object.values(SKILL_CATEGORIES).flat());
  return [...new Set(entries.flatMap((entry) => entry.skills))].filter((skill) => !known.has(skill));
}

export function resumeDates(when: string): string {
  return when.replace(/^From (.+)$/, "$1 – Present").replace(" to ", " – ");
}

export type ResumeJob = { slug: string; title: string; when: string; where: string; points: string[] };
export type ResumeProject = { slug: string; name: string; stack: string; description: string; url: string };

export const resumeJob = (job: Job): ResumeJob => ({
  slug: job.slug,
  title: job.title,
  when: resumeDates(job.when),
  where: job.where,
  points: job.recruiterPoints ?? job.points,
});

export const resumeProject = (project: Project): ResumeProject => ({
  slug: project.slug,
  name: project.recruiterName ?? project.name,
  stack: project.stack,
  description: project.recruiterDescription ?? project.description,
  url: project.url,
});

export function contactLinks(profile: Profile = PROFILE): ContactLink[] {
  const links: (ContactLink | null)[] = [
    profile.email ? { label: "Email", href: `mailto:${profile.email}`, text: profile.email } : null,
    profile.linkedin ? { label: "LinkedIn", href: profile.linkedin, text: displayUrl(profile.linkedin) } : null,
    { label: "GitHub", href: profile.github, text: displayUrl(profile.github) },
    { label: "Website", href: profile.website, text: displayUrl(profile.website) },
  ];
  return links.filter((link) => link !== null);
}

export const displayUrl = (url: string) => url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");

export function getResume() {
  return {
    profile: PROFILE,
    contacts: contactLinks(),
    jobs: JOBS.map(resumeJob),
    projects: PROJECTS.map(resumeProject),
    skills: skillSummary([...JOBS, ...PROJECTS]),
    education: EDUCATION,
  };
}

export type Resume = ReturnType<typeof getResume>;

export const resumeFileName = (name: string) => `${name.replace(/\s+/g, "-")}-Resume.pdf`;
