# art direction

the brand of joão stoll is a wall of posters: black-and-white photomontage, heavy serif titles, and
one orange thing in each, down to the full stop that ends his name. the approved reference
for the posters is [`art-direction/reference.webp`](art-direction/reference.webp). its six posters
are examples of the style, not art to reuse.

## what is his

a black-and-white world with one orange thing in it, and him in color. these identify him, and none needs an
explanation. use them always in the same form and add no other symbol.

1. **the orange full stop.** the final `.`, `?` or `!` of a title is orange. `Punct.astro` colors the
   mark a title already ends with and, with `add`, draws a period after a title that has none
2. **the signature.** `joão stoll.` in fraunces 900, full stop included. `Name.astro` sets it as text
3. **his face on orange.** his photo in its own colors, sweater in the frame, in front of an orange
   backdrop with a soft light behind him. nothing else is in the picture: no code, no torn paper, no
   objects. `Portrait.astro` on the site and `portrait()` in the kit
4. **the collages.** see "the art" below

ichiro, his shiba inu, is the character of the site: he peeks in from the side, answers questions and
sleeps on the 404 page. he is a cutout like the objects of the collages, black and white with one
orange thing, his toy monkey. he is lean, never round. he never appears in the art, nor with the
portrait.

the til of joão is a letter like any other. it is never colored, enlarged or used as a symbol.

## the law of orange

- a poster about a **subject** is paper or ink, and one thing in its art is orange
- a **full field of orange** is joão himself: the portrait on the home page, on the about page, on
  `/links`, the avatar and the icon. nothing else gets an orange background
- no project is the face of the brand. the game is one project among the others, the same size as them,
  and never on an avatar, a banner or a template
- on orange, text is ink. white or orange text on orange is not legible
- one button per page may be orange, for the action that matters most there (`button-accent`)
- orange is never small text on white: it fails contrast. it is a mark, a surface or an object

## foundations

- titles in fraunces at weight 900 with `SOFT` 20, text in ibm plex sans, everything in lowercase.
  both are under the ofl and self-hosted through fontsource
- the palette in `src/styles/global.css`: white, paper `#f5f5f7`, ink `#000000`, accent `#fca052`,
  and the grays between them for secondary text
- titles are as large as the width allows, set left, with tight leading. text is at least 14px, and
  16px or more where it is read
- no rounded corners, shadows, gradients or gaps between posters. the light behind his photo is the
  one gradient
- the site has one theme. contrast comes from alternating paper and ink posters, not from a dark mode

## the wall

posters hang edge to edge, as they are pasted in the street: no gap, no margin, the picture bleeding
off the sheet. text outside a poster sits in from the edge by `--gutter`.

`src/components/Poster.astro` is the one editorial surface. it carries a title in the real fonts
and a piece of art, on paper (`tone: light`) or ink (`tone: dark`), with a light grain on top.

| where                         | shape                                   |
| ----------------------------- | --------------------------------------- |
| home, featured text           | wide, with description and link         |
| home, other texts             | a pair, title above the art             |
| blog listing, more texts      | portrait, title above the art           |
| article and case study header | wide, holds the `h1`                    |
| projects page                 | portrait, three in a row, the same size |
| dono da pista, home, projects | wide, ink tone                          |
| dono da pista, links          | compact, ink tone                       |
| links, personal site          | main poster, ink tone                   |
| x and videos, home and links  | compact pair, ink and paper             |
| share images (`/og/...png`)   | 1200×630, signature, title and the art  |
| share image of the site       | the first screen of the home page       |

rules of composition:

- posters of the same size read the same way: title above, art below. neighbours differ by tone
  and by their art, not by layout
- two paper posters side by side keep a thin ink line where they meet
- one subject per poster, large, allowed to touch or cross an edge
- text never sits on top of the art, and no text is baked into an image
- orange appears once in the art and once in the title's punctuation, nowhere else
- nothing decorative is clickable, and nothing clickable is only decorative

## controls

- `.button` is a label cut by hand: ink, no two sides parallel, and the cut changes under the pointer
- `.button-line` is a square outline, for small tools such as sharing and contact
- a link in running text or beside a button is underlined. there are no arrows or chevrons, except
  the `←` that goes back
- the current page has the orange dot under its name in the menu
- the footer is his signature, his tagline and the networks by name and handle. the `seguir`
  button in the menu leads to it. a network always shows its name, never only its icon

## motion

nothing moves by itself. posters lean and grow slightly under the pointer.
with reduced motion everything is still.

## the faces of the brand

`node brand/render.ts` draws all of these from the same parts as the site. the files are in
[`brand/out`](../brand/out) and are not served; the two icons go to `public/`.

| file                                       | size               | what it holds                                                                                                                           |
| ------------------------------------------ | ------------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| `avatar.png`                               | 1024×1024          | his photo in color on the orange backdrop, checked as a circle at 400, 96, 48 and 32px. the same on every network                       |
| `signature-ink.png`, `signature-paper.png` | 1600×440           | the signature on nothing, for the corner of a video or a slide                                                                          |
| `youtube-banner.png`                       | 2560×1440          | his banner. the screen and the hand fit the 1546×423 in the middle, the only part a phone shows                                         |
| `x-header.png`                             | 1500×500           | his banner, whole. the avatar covers the end of the paper                                                                               |
| `linkedin-banner.png`                      | 1584×396           | his banner without the empty black at the top and the bottom                                                                            |
| `thumbnail-*.png`                          | 1280×720           | up to seven words, very large, beside the portrait or a piece of art. nothing at the bottom right, where the player writes the duration |
| `cover-*.png`                              | 1080×1920          | the same, upright. title and picture stay clear of the edges the apps cover                                                             |
| `icon.png`, `apple-touch-icon.png`         | 1024, 180 and 96px | his face and the collar of the sweater, on the same orange. never closer                                                                |

for a new video: `node brand/render.ts thumbnail "título" [art]` and `node brand/render.ts cover
"título" [art]`. without art, the picture is the portrait.

the banner is one picture he chose, in `brand/banner.webp`: a sheet of printer paper, a monitor with an
eye and a hand with an orange plug, on black. nothing is written on it, his name included.

his face and body are never redrawn, retouched or generated. cropping and the background are the
whole treatment, and the photo stays in color. `src/assets/portrait-cut.webp` is `portrait.jpg` without its
backdrop, in its original colors.

## voice

lowercase, first person, short plain sentences he would say out loud, and a claim before an
explanation. no wordplay with his name. it says what worked and
what did not.

## the art

each text and each project has one piece of art, shared by both languages.

- a black-and-white analog photograph, or a collage of photographs, of physical objects
- one surreal move that states the thesis of the text as a metaphor
- one element in orange `#fca052`
- the subject isolated on a seamless background: pure white for `light`, pure black for `dark`
- film grain, halftone and torn paper are welcome on the subject, never on the background
- no text, letters, numbers, logos, frames or borders.
- never: robots, glowing brains, neon, gradients, circuit-board backdrops, 3d renders, stock imagery

the background must be pure because the poster blends the art into its own background (multiply on
paper, screen on ink). a grey or textured background shows up as a rectangle.

to choose the metaphor, read the text and write its thesis in one sentence. then look for an
everyday object that fails, or is misused, in the same way. do not repeat an object already in use.

| art                     | for                                          | tone  | metaphor                                                                                            |
| ----------------------- | -------------------------------------------- | ----- | --------------------------------------------------------------------------------------------------- |
| `puppet-keyboard`       | i delegated the code, not the responsibility | light | a hand working an old keyboard with puppet strings, the strings in orange                           |
| `watching-monitor`      | the agent shouldn't judge its own code       | dark  | a crt monitor whose screen is a human eye, the iris in orange                                       |
| `overflowing-hourglass` | ai didn't give me more time                  | light | an hourglass whose lower bulb overflows, the sand in orange                                         |
| `empty-typewriter`      | coding in the age of ai (draft)              | dark  | a typewriter typing by itself, the empty chair beside it, the sheet in orange                       |
| `sorted-type`           | the art of clean code (draft)                | light | a tray of metal type in perfect order, one piece in orange                                          |
| `wrong-key`             | this breach was preventable (draft)          | dark  | an open padlock with the key still hanging from it, the key in orange                               |
| `sieve-clippings`       | tech digest, project page                    | dark  | a kitchen sieve full of newspaper clippings, one orange clipping falling through                    |
| `single-match`          | por quê?                                     | light | an open matchbox with a single match, its head in orange                                            |
| `giraffe-books`         | alturo                                       | light | a stack of books with a giraffe's neck rising from it, an orange bookmark                           |
| `rolled-newspaper`      | not in use                                   | dark  | a rolled newspaper held by a rubber band, the band in orange                                        |
| `super8-film`           | videos, home and links                       | light | a vintage super 8 movie camera with one orange loop of motion-picture film                          |
| `tin-can-phone`         | x, home and links                            | dark  | two old tin cans joined by a string tangled in a knot, the string in orange                         |
| `roof-ladder`           | dono da pista                                | dark  | a small worn-out car cornering like a race car with a ladder tied to its roof, the ladder in orange |
| `paper-house`           | personal site, links                         | dark  | folded blank paper sheets form a house, the little front door is orange                             |

the tech digest banners on the home page and on `/links` do not use this art. they carry the digest's
own identity, in lime instead of orange (`src/components/DigestPoster.astro`), described in
[`digest/AGENTS.md`](../digest/AGENTS.md).

## generating

the art is generated by a coding agent working in this repository. give it
[`art-direction/brief.md`](art-direction/brief.md) as its only prompt: it lists every image of the
site, where each one goes and how to check the result. when a text or a project is added, add its
line to the table above and to the brief.

## adding art

1. generate the image and save it outside the repository
2. `node scripts/art.mjs <image> <name> <light|dark>` cleans the background and writes
   `src/assets/art/<name>.webp`
3. point to it: `art` and `tone` in the frontmatter of the english post (the translation inherits
   them), or `art` and `tone` in `src/data/projects.ts`
4. `npm run build` and look at the poster on the home page, the page itself and its `/og/` image

while a piece of art does not exist, the poster shows the drawn cover (`PostCover.astro`,
`ProjectCover.astro`) in its place, so a text can ship before its art.

## inside a text

images inside a text are diagrams. they explain what the text says, with its own words: the steps
of a flow, the parts of an example, the levels of an idea. they are assembled like the covers, from
black-and-white cutouts and torn sheets, but every object in one stands for something the text says.
a picture that explains nothing stays on the covers.

`node brand/figures.ts` draws all of them, from the cutouts in `brand/cutouts`:

- the object carries the idea: a pocket knife with one tool per role, a photograph of the stock for
  the cache, two hands and one box for the last unit, plumb lines for how deep to read
- a flow is a wall of posters. the side and the tone say whose turn it is, paper for people and ink
  for agents and code; a big number and a round arrow over the seam give the order
- names in fraunces 900, one short line under each in ibm plex sans. nothing below 48px on the
  1740px sheet, so it reads on a phone. commands are written as they are typed
- one orange object, the one that matters, besides the full stop of a heading
- one file per language in `src/assets/posts/<name>.<locale>.png`, 1740px wide, with alt text that
  says everything the diagram says

a new object is generated in the style of `docs/art-direction/brief.md`, on a transparent
background, then turned to pure gray with its one part in `#fca052` and saved in `brand/cutouts`.

what also stays out of the photomontage style, because it documents something real: the portrait,
the covers of albums, books and films, and the picture of a product at the top of its page.

## the picture of a product

a project whose product is itself an image, like the game dono da pista, can open its page with a
picture of it, in color, above the poster. it lives in `src/assets/projects/<slug>.webp` and its alt
text in `bannerAlt`, in `src/data/projects.ts`. it is shown whole, with nothing written on top, it
does not go through `scripts/art.mjs` and it is never the `art` of a poster.
