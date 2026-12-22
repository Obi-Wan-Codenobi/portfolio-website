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

| Command | What it does |
| --- | --- |
| `npm test` | Unit tests |
| `npm run e2e` | Builds the site and drives it in a real browser |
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

## Deploying

Pull requests run lint, types, unit and browser tests. A push to `main` runs them
again, builds and pushes `kodenobi/portfolio-website:<commit>` to Docker Hub, and
then points the `argocd-deployment` repo at that tag. If any step fails, the live
site stays as it was.
