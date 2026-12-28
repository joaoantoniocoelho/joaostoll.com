# joaostoll.com

personal site and blog. astro, mdx, plain css. portuguese at the root, english under `/en`.

- `scripts/check` must pass before a change is done
- pushing to `master` deploys to production
- the public name is joão stoll. the former name and joaoac.com never appear in what the sites show or
  declare. joaoac.com only answers with redirects, plus the digest's old api address
  (`api.digest.joaoac.com`), which links in emails already sent still use
- all interface and content text is lowercase; do not rewrite approved article text
- every visual change follows [`docs/art-direction.md`](docs/art-direction.md): one orange thing in a
  black-and-white world, the signature and its orange full stop, calm centered pages with rounded
  posters, fraunces and ibm plex sans, and `Poster.astro` for anything that presents a text or a project
- his avatar, icon and portrait are always his real photo (`Portrait.astro`), never redrawn or
  generated, with nothing drawn over him
- banners, icons, thumbnails and covers come from `node brand/render.ts`. `brand/` is not served
- a new text needs `art` and `tone` in its english frontmatter, and a line for its cover in the art
  table of `docs/art-direction.md` and in `docs/art-direction/brief.md`. the cover is generated
  from that brief and prepared with `scripts/art.mjs`
- images inside a text are diagrams that explain the text, assembled from cutouts by
  `node brand/figures.ts` (see "inside a text" in the art direction), one per language. every object
  in one stands for something the text says. never swap one for a cover
- never bake text into a piece of editorial art
- `digest/` is a separate project with its own instructions. the tech digest has its own brand, voice
  and audience: read `digest/AGENTS.md` before writing or designing for it
