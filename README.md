# portfolio-website

Source for [kadesingleton.com](https://kadesingleton.com). The whole browser
window is an old television and every page is a channel. The site lives in
`website/`; earlier versions are kept in `old_websites/`.

## Working on it

```bash
cd website
npm install
npm run dev
```

The site runs without a database. The studio needs one: `npm run db` starts a
throwaway Postgres in Docker on port 5433, and `website/.env.local` points at it:

```
DATABASE_URL=postgres://postgres:postgres@localhost:5433/postgres
STUDIO_PASSWORD=<12+ characters>
STUDIO_SECRET=<32+ characters, e.g. from `openssl rand -hex 32`>
```

`STUDIO_TIME_ZONE` sets where a day starts and defaults to `America/Chicago`.

| Command | What it does |
| --- | --- |
| `npm test` | Unit tests |
| `npm run e2e` | Builds the site and drives it in a real browser; needs `npm run db` |
| `npm run lint`, `npm run typecheck` | Static checks |

The first `e2e` run needs a browser: `npx playwright install chromium`.

## Changing what's on

- **Write a post:** add `website/content/posts/<slug>.md` with `title`, `date`
  and `summary` in the front matter. It shows up on the blog, the home page and
  in the shell.
- **Jobs and projects:** edit `website/src/lib/resume.ts`. Each entry's
  `recruiterPoints`, `recruiterName` and `recruiterDescription` hold the
  plainer wording for the recruiter view, and `skills` lists what the entry
  shows; the recruiter skills summary is built from those.
- **Recruiter view:** `/recruiter`, also served at the root of
  `recruit.kadesingleton.com` (the rewrite is in `website/next.config.ts`). It
  is a plain one-page resume outside the television; its name, headline,
  summary, contact details and education are in `website/src/lib/recruiter.ts`.
  `/recruiter/resume.pdf` is drawn from the same data at build time.
- **Add a channel:** add it to `website/src/lib/channels.ts`, create the page
  under `website/src/app/`, and give it a line in the guide in `page.tsx`.

The television itself is in `website/src/components/set/`: `tube-shader.ts` draws
the scanlines, static and magnet stains, and `sound.ts` makes the noises.

## The studio

`/studio` is private and signed into with `STUDIO_PASSWORD`. If any of the three
values above is missing it stays off and the rest of the site is unaffected.

- **Visitors** (`/studio`): who came, which pages they read, for how long, where
  they went next and where they left. Time only counts while the page is in view
  and the visitor was active in the last minute.
- **Links** (`/studio/links`): paste an address and get
  `kadesingleton.com/go/<host>/<path>`, which logs the click and redirects. Links
  to the same thing go in one project so they can be compared.

Visitors are told apart by a hash of their browser's fingerprint and IP address;
neither is stored as is. Anyone whose browser gives itself away as automated is a
bot, anyone who moved, typed, tapped or scrolled is a person, and the rest are
unproven. Signed-in visits and browsers that send Global Privacy Control are not
recorded. `/privacy` tells visitors all this, so keep it true when changing
`website/src/components/tracker.tsx`.

Tables are created on first use from `website/src/server/migrations.ts`. Add new
migrations to the end of that list and never edit one that has shipped.

## Deploying

Pull requests run lint, types, unit and browser tests. A push to `main` runs them
again, builds and pushes `kodenobi/portfolio-website:<commit>` to Docker Hub, and
then points the `argocd-deployment` repo at that tag. If any step fails, the live
site stays as it was.
