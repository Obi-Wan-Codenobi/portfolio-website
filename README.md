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
- **Jobs and projects:** edit `website/src/lib/resume.ts`.
- **Add a channel:** add it to `website/src/lib/channels.ts`, create the page
  under `website/src/app/`, and give it a line in the guide in `page.tsx`.

The television itself is in `website/src/components/set/`: `tube-shader.ts` draws
the scanlines, static and magnet stains, and `sound.ts` makes the noises.

## The studio

`/studio` is private and signed into with `STUDIO_PASSWORD`. If any of the three
values above is missing it stays off and the rest of the site is unaffected.

- **Links** (`/studio/links`): paste an address and get
  `kadesingleton.com/go/<host>/<path>`, which logs the click and redirects. Links
  to the same thing go in one project so they can be compared.

Tables are created on first use from `website/src/server/migrations.ts`. Add new
migrations to the end of that list and never edit one that has shipped.

## Deploying

Pull requests run lint, types, unit and browser tests. A push to `main` runs them
again, builds and pushes `kodenobi/portfolio-website:<commit>` to Docker Hub, and
then points the `argocd-deployment` repo at that tag. If any step fails, the live
site stays as it was.
