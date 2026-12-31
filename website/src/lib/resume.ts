export type Job = {
  slug: string;
  title: string;
  when: string;
  where: string;
  points: string[];
  recruiterPoints?: string[];
  skills: string[];
};

export type Project = {
  slug: string;
  name: string;
  stack: string;
  description: string;
  recruiterName?: string;
  recruiterDescription?: string;
  url: string;
  skills: string[];
};

export const JOBS: Job[] = [
  {
    slug: "software-engineer",
    title: "Software Development Engineer",
    when: "From December 2023",
    where: "Houston, TX",
    points: [
      "Built a web API in Go on EC2 to get away from serverless cold starts, backed by MariaDB and a third-party API.",
      "Made the website easier to maintain with HTMX, Bootstrap and a little JavaScript, served from S3.",
    ],
    recruiterPoints: [
      "Built a Go web API on AWS EC2, backed by MariaDB and a third-party API, moving off serverless to eliminate cold starts.",
      "Simplified maintenance of the website by moving it to HTMX, Bootstrap and lightweight JavaScript, served from AWS S3.",
    ],
    skills: ["Go", "JavaScript", "AWS EC2", "AWS S3", "MariaDB", "HTMX", "Bootstrap"],
  },
  {
    slug: "engineering-intern",
    title: "Software Development Engineer Intern",
    when: "June to August 2023",
    where: "Houston, TX",
    points: [
      "Built a React scheduling dashboard that notifies and dispatches workers to shipping terminals.",
      "Cut calls to the operator by up to 60% by moving that back-and-forth to Twilio SMS and serverless functions.",
      "Replaced a paid mass-texting subscription with an in-house tool.",
      "Prototyped the real-time database on Firebase and Google Cloud with Node.js.",
    ],
    recruiterPoints: [
      "Built a React scheduling dashboard that notifies and dispatches workers to shipping terminals.",
      "Reduced operator call volume by up to 60% by moving dispatch communication to Twilio SMS and serverless functions.",
      "Replaced a paid mass-texting subscription with an in-house tool.",
      "Prototyped a real-time database on Firebase and Google Cloud using Node.js.",
    ],
    skills: ["JavaScript", "React", "Node.js", "Twilio", "Serverless functions", "Firebase", "Google Cloud"],
  },
  {
    slug: "data-analyst",
    title: "Data Analyst",
    when: "August 2022 to April 2023",
    where: "College Station, TX",
    points: [
      "Worked in a team of 8 studying how students think about science.",
      "Wrote the Python that sorted free-response answers, using NLTK tokenization and scikit-learn to group similar ones.",
      "Helped show that research-based physiology classes broaden how students see science.",
    ],
    recruiterPoints: [
      "Analyzed how students think about science as part of an eight-person research team.",
      "Wrote Python tooling that grouped similar free-response answers, using NLTK tokenization and scikit-learn.",
      "Contributed to findings that research-based physiology courses broaden how students see science.",
    ],
    skills: ["Python", "NLTK", "scikit-learn"],
  },
];

export const PROJECTS: Project[] = [
  {
    slug: "this-website",
    name: "This website",
    stack: "Next.js, Docker, Kubernetes, Argo CD",
    description:
      "A push to main builds an image tagged with the commit, and Argo CD rolls it out to my cluster behind a Cloudflare tunnel.",
    recruiterName: "kadesingleton.com",
    recruiterDescription:
      "Personal site shipped through GitOps: each push to main builds a commit-tagged Docker image that Argo CD rolls out to a personal Kubernetes cluster behind a Cloudflare Tunnel.",
    url: "https://github.com/Obi-Wan-Codenobi/portfolio-website",
    skills: ["Next.js", "Docker", "Kubernetes", "Argo CD", "Cloudflare"],
  },
  {
    slug: "c-ddns",
    name: "c-ddns",
    stack: "C, OpenSSL",
    description:
      "Keeps a Cloudflare DNS record pointed at a home IP address that won't sit still. Small enough for a Raspberry Pi Zero.",
    recruiterDescription:
      "Dynamic DNS client in C that keeps a Cloudflare DNS record in sync with a changing home IP address; light enough to run on a Raspberry Pi Zero.",
    url: "https://github.com/Obi-Wan-Codenobi/c-ddns",
    skills: ["C", "OpenSSL", "Cloudflare"],
  },
  {
    slug: "cpp-web-server",
    name: "C++ web server",
    stack: "C++23, OpenSSL, zlib",
    description:
      "My own server for my own website. It loads the site into memory, gzips it once and serves it from there.",
    recruiterDescription:
      "Custom C++23 web server for a personal site that loads the site into memory, compresses it once with gzip and serves it from memory.",
    url: "https://github.com/Obi-Wan-Codenobi/cpp-personal-website",
    skills: ["C++", "OpenSSL", "zlib"],
  },
  {
    slug: "musibara",
    name: "Musibara",
    stack: "Senior design, team of five",
    description:
      "A social network for music, with communities called herds and playlists that move between Apple Music and Spotify.",
    recruiterDescription:
      "Music social network with community groups and playlist transfer between Apple Music and Spotify.",
    url: "https://github.com/wytata/musibara",
    skills: [],
  },
  {
    slug: "congressional-insight",
    name: "Congressional Insight",
    stack: "Python, BM25",
    description:
      "Search a topic, get the bills that matter most, and see how each representative voted on them.",
    recruiterDescription:
      "Search tool that ranks the congressional bills most relevant to a topic and shows how each representative voted on them.",
    url: "https://github.com/Obi-Wan-Codenobi/Data-Driven-Congressional-Insight",
    skills: ["Python", "BM25"],
  },
  {
    slug: "puzzle-solver",
    name: "Puzzle solver",
    stack: "Python, TensorFlow, Keras",
    description:
      "Unscrambles 2x2 image puzzles. Trained on 80,000 images with a team of four at the TAMU Datathon.",
    recruiterDescription:
      "Neural network that unscrambles 2x2 image puzzles, trained on 80,000 images with a team of four at the TAMU Datathon.",
    url: "https://github.com/Obi-Wan-Codenobi/Datathon_Puzzle-Solver",
    skills: ["Python", "TensorFlow", "Keras"],
  },
];

export const GITHUB_URL = "https://github.com/Obi-Wan-Codenobi";
export const FEEDBACK_URL = `${GITHUB_URL}/portfolio-website/issues`;
