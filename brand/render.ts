// Draws the kit for the networks and the site's icons from the same parts as the site.
//   node brand/render.ts                          the whole kit, in brand/out, and the icons
//   node brand/render.ts thumbnail "title" [art]  one video thumbnail, 1280x720
//   node brand/render.ts cover "title" [art]      one vertical cover, 1080x1920
// Without art, the picture is his portrait. Art is a file name in src/assets/art.
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import sharp from 'sharp';
import type { Tone } from '../src/lib/art.ts';
import {
  PALETTE,
  element,
  image,
  placeArt,
  portrait,
  render,
  signature,
  title,
  type Node,
} from '../src/lib/drawing.ts';

const ROOT = path.join(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'brand', 'out');

type Box = { width: number; height: number };

async function toneOf(art: string): Promise<Tone> {
  const { data } = await sharp(path.join(ROOT, 'src', 'assets', 'art', `${art}.webp`))
    .extract({ left: 4, top: 4, width: 1, height: 1 })
    .raw()
    .toBuffer({ resolveWithObject: true });
  return (data[0] ?? 0) > 127 ? 'light' : 'dark';
}

// One poster of the wall: a piece of art on the paper or the ink it was made for. `fill` is how
// much of the panel's height the art takes; above 1 it bleeds.
async function panel(art: string, box: Box, fill = 1): Promise<Node> {
  const tone = await toneOf(art);
  const height = Math.round(box.height * fill);
  const picture = await placeArt(art, tone, { width: height * 2, height });
  if (!picture) throw new Error(`no art called ${art}`);
  return element(
    'div',
    {
      display: 'flex',
      position: 'relative',
      overflow: 'hidden',
      flexShrink: 0,
      backgroundColor: PALETTE[tone].background,
      ...box,
    },
    [
      image(picture, {
        position: 'absolute',
        left: (box.width - picture.width) / 2,
        top: (box.height - picture.height) / 2,
      }),
    ],
  );
}

const row = (children: Node[], style: Record<string, unknown> = {}) =>
  element('div', { display: 'flex', ...style }, children);

const column = (children: Node[], style: Record<string, unknown> = {}) =>
  element('div', { display: 'flex', flexDirection: 'column', ...style }, children);

// The size at which a title fills a box, from the width of its words.
function fit(text: string, box: Box, largest: number): number {
  const words = text.split(/\s+/);
  for (let size = largest; size > 40; size -= 4) {
    const width = (word: string) => word.length * size * 0.55;
    let lines = 1;
    let used = 0;
    for (const word of words) {
      if (used > 0 && used + size * 0.2 + width(word) > box.width) {
        lines += 1;
        used = 0;
      }
      used += (used > 0 ? size * 0.2 : 0) + width(word);
    }
    const widest = Math.max(...words.map(width));
    if (widest + size * 0.3 <= box.width && lines * size * 0.9 <= box.height) return size;
  }
  return 40;
}

// Close enough for the face to read at 32px, far enough for the sweater to show.
const AVATAR = { width: 1024, height: 1024 };
const avatar = () => portrait(AVATAR, 1190, { top: -62 });

// The icon of the site and of the highlight about him, with enough distance for the neck and the
// sweater. Any closer and the lens rounds his face.
const icon = (side: number) =>
  portrait({ width: side, height: side }, side * 1.6, { top: side * -0.1 });

// His banner, the same picture on every network: the paper, the screen that looks back and the hand
// with the plug. Nothing is written on it. It is 3:1, so x takes it whole.
const BANNER = path.join(ROOT, 'brand', 'banner.webp');
const INK = '#070707';
const X: Box = { width: 1500, height: 500 };
const LINKEDIN: Box = { width: 1584, height: 396 };
const YOUTUBE: Box = { width: 2560, height: 1440 };

const x = () => sharp(BANNER).resize(X.width, X.height).png().toBuffer();

// The avatar covers the paper on the left; the empty black at the top and the bottom goes.
const linkedin = () =>
  sharp(BANNER)
    .resize({ width: LINKEDIN.width })
    .extract({ left: 0, top: 80, ...LINKEDIN })
    .png()
    .toBuffer();

// Computers show the 2560x423 in the middle, phones 1546 of it and televisions everything. The whole
// screen fits that height, and both ends fade into the black before the edge.
async function youtube(): Promise<Buffer> {
  const { width, height } = { width: 2240, height: 747 };
  const fade = Buffer.from(
    `<svg width="${String(width)}" height="${String(height)}"><defs><linearGradient id="g">` +
      `<stop offset=".02" stop-color="${INK}"/><stop offset=".2" stop-color="${INK}" stop-opacity="0"/>` +
      `<stop offset=".84" stop-color="${INK}" stop-opacity="0"/><stop offset=".99" stop-color="${INK}"/>` +
      `</linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>`,
  );
  const picture = await sharp(BANNER)
    .resize(width, height)
    .composite([{ input: fade }])
    .png()
    .toBuffer();
  return sharp({ create: { ...YOUTUBE, channels: 3, background: INK } })
    .composite([{ input: picture, left: 160, top: 328 }])
    .png()
    .toBuffer();
}

async function saveBanners(): Promise<void> {
  await writeFile(out('youtube-banner.png'), await youtube());
  await writeFile(out('x-header.png'), await x());
  await writeFile(out('linkedin-banner.png'), await linkedin());
}

async function picture(art: string | undefined, box: Box): Promise<Node> {
  if (art) return panel(art, box, box.height > box.width ? 0.86 : 1);
  // Shoulders out of the frame in a narrow box.
  return portrait(box, Math.min(box.height * 0.98, box.width * 1.5));
}

// 1280x720. The bottom right corner stays free: the player writes the duration there.
async function thumbnail(text: string, art?: string): Promise<Node> {
  const palette = PALETTE[art ? await toneOf(art) : 'dark'];
  const box = { width: 660, height: 520 };
  return row(
    [
      column([title(text, fit(text, box, 176), palette.ink), signature(52, palette.ink)], {
        width: 744,
        height: 720,
        justifyContent: 'space-between',
        padding: '44px 0 40px 48px',
      }),
      await picture(art, { width: 536, height: 720 }),
    ],
    { backgroundColor: palette.background },
  );
}

// 1080x1920. The title and the face stay inside the 1080x1440 that profile grids show, and clear
// of the buttons the apps draw over the bottom.
async function cover(text: string, art?: string): Promise<Node> {
  const palette = PALETTE[art ? await toneOf(art) : 'dark'];
  const box = { width: 960, height: 470 };
  return column(
    [
      column([signature(72, palette.ink), title(text, fit(text, box, 212), palette.ink)], {
        height: 860,
        padding: '260px 0 0 60px',
        rowGap: 28,
      }),
      await picture(art, { width: 1080, height: 1060 }),
    ],
    { backgroundColor: palette.background },
  );
}

// The signature alone, on nothing, for the corner of a video or a slide.
const mark = (ink: string) =>
  element(
    'div',
    { display: 'flex', width: 1600, height: 440, padding: '0 0 0 40px', alignItems: 'center' },
    signature(326, ink),
  );

async function save(file: string, tree: Node, { width, height }: Box): Promise<void> {
  await mkdir(path.dirname(file), { recursive: true });
  const png = sharp(await render(tree, width, height)).png();
  await writeFile(file, await png.toBuffer());
  process.stdout.write(`${path.relative(ROOT, file)} ${String(width)}x${String(height)}\n`);
}

const THUMBNAIL = { width: 1280, height: 720 };
const COVER = { width: 1080, height: 1920 };
const out = (name: string) => path.join(OUT, name);
const [kind, text, art] = process.argv.slice(2);

if (kind === 'thumbnail' && text) {
  await save(out('thumbnail.png'), await thumbnail(text, art), THUMBNAIL);
} else if (kind === 'cover' && text) {
  await save(out('cover.png'), await cover(text, art), COVER);
} else {
  await save(out('avatar.png'), await avatar(), AVATAR);
  await save(out('signature-ink.png'), mark(PALETTE.light.ink), { width: 1600, height: 440 });
  await save(out('signature-paper.png'), mark(PALETTE.dark.ink), { width: 1600, height: 440 });
  await saveBanners();
  const sample = 'a ia não me deu mais tempo';
  await save(out('thumbnail-face.png'), await thumbnail(sample), THUMBNAIL);
  await save(out('thumbnail-art.png'), await thumbnail(sample, 'overflowing-hourglass'), THUMBNAIL);
  await save(out('cover-face.png'), await cover(sample), COVER);
  await save(out('cover-art.png'), await cover(sample, 'overflowing-hourglass'), COVER);
  await save(out('icon.png'), await icon(1024), AVATAR);
  const icons = [
    ['icon.png', 96],
    ['apple-touch-icon.png', 180],
  ] as const;
  for (const [name, side] of icons) {
    await save(path.join(ROOT, 'public', name), await icon(side), { width: side, height: side });
  }
}
