export type Job = {
  slug: string;
  title: string;
  when: string;
  where: string;
  points: string[];
};

export type Project = {
  slug: string;
  name: string;
  stack: string;
  description: string;
  url: string;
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
  },
];

export const PROJECTS: Project[] = [
  {
    slug: "this-website",
    name: "This website",
    stack: "Next.js, Docker, Kubernetes, Argo CD",
    description:
      "A push to main builds an image tagged with the commit, and Argo CD rolls it out to my cluster behind a Cloudflare tunnel.",
    url: "https://github.com/Obi-Wan-Codenobi/portfolio-website",
  },
  {
    slug: "c-ddns",
    name: "c-ddns",
    stack: "C, OpenSSL",
    description:
      "Keeps a Cloudflare DNS record pointed at a home IP address that won't sit still. Small enough for a Raspberry Pi Zero.",
    url: "https://github.com/Obi-Wan-Codenobi/c-ddns",
  },
  {
    slug: "cpp-web-server",
    name: "C++ web server",
    stack: "C++23, OpenSSL, zlib",
    description:
      "My own server for my own website. It loads the site into memory, gzips it once and serves it from there.",
    url: "https://github.com/Obi-Wan-Codenobi/cpp-personal-website",
  },
  {
    slug: "musibara",
    name: "Musibara",
    stack: "Senior design, team of five",
    description:
      "A social network for music, with communities called herds and playlists that move between Apple Music and Spotify.",
    url: "https://github.com/wytata/musibara",
  },
  {
    slug: "congressional-insight",
    name: "Congressional Insight",
    stack: "Python, BM25",
    description:
      "Search a topic, get the bills that matter most, and see how each representative voted on them.",
    url: "https://github.com/Obi-Wan-Codenobi/Data-Driven-Congressional-Insight",
  },
  {
    slug: "puzzle-solver",
    name: "Puzzle solver",
    stack: "Python, TensorFlow, Keras",
    description:
      "Unscrambles 2x2 image puzzles. Trained on 80,000 images with a team of four at the TAMU Datathon.",
    url: "https://github.com/Obi-Wan-Codenobi/Datathon_Puzzle-Solver",
  },
];

export const GITHUB_URL = "https://github.com/Obi-Wan-Codenobi";
export const FEEDBACK_URL = `${GITHUB_URL}/portfolio-website/issues`;
