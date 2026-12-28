# joaostoll.com

joão stoll's corner of the web: i build software and write about what i learn along the way.

- `/` — [joaostoll.com](https://joaostoll.com). home, writing (mdx posts in english and portuguese), projects, experience and a few things outside of code. static astro site.
- `digest/` — [digest.joaostoll.com](https://digest.joaostoll.com). the tech digest: a free daily email in portuguese with up to five links on what happened in tech. astro rendered on demand, edge-cached, reads the tech digest api.
- `porque/` — [porque.app](https://porque.app). landing page for por quê?, an iphone app with one interesting question a day. static astro.
- `workers/` — permanent redirects from `www.joaostoll.com` and from the former addresses (`joaoac.com` and its subdomains) to the same place on joaostoll.com. they must stay up. `me.joaostoll.com` shows the `/links` page.

## stack

astro · mdx · typescript · plain css · cloudflare workers · node test runner

## run

```bash
npm ci && npm run dev
cd porque && npm ci && npm run dev
cd digest && npm ci && npm run dev   # needs .dev.vars, see .dev.vars.example
scripts/check                        # format, lint, types, tests, build and the audit of the built pages
```

## write

- posts: `src/content/posts/<slug>.mdx` and `<slug>.pt-BR.mdx`
- case studies: `src/content/case-studies/<project-slug>.mdx` and `<project-slug>.pt-BR.mdx`
- projects, experience, ichiro: `src/data/`
- interface copy: `src/lib/ui.ts`, `digest/src/lib/copy.ts`
- editorial art: `node scripts/art.mjs <image> <name> <light|dark>`, then `art` and `tone` in the post or project
- banners, avatar, icons, video thumbnails and covers: `node brand/render.ts`, in `brand/out`

the visual identity, the poster and the rules for new art are in [`docs/art-direction.md`](docs/art-direction.md). the tech digest has its own identity, audience and voice, in [`digest/AGENTS.md`](digest/AGENTS.md).

## deploy

```bash
npm run deploy             # site
npm run deploy:redirects   # redirects from the former addresses
npm run deploy:me          # me.joaostoll.com
cd porque && npm run deploy
cd digest && npm run deploy
```

the digest needs `DIGEST_REVALIDATE_TOKEN` (`npx wrangler secret put`), the same token the tech digest api sends to `/api/revalidate` after each daily send.
