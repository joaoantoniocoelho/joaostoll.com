// The pieces every generated picture is made of: the share images (og-image.ts) and the kit for
// the networks (brand/render.ts). Satori lays them out with the real typefaces.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import satori from 'satori';
import sharp from 'sharp';
import type { Tone } from './art.ts';
import { punctuate } from './punctuation.ts';

// The same values as src/styles/global.css.
export const ACCENT = '#fca052';
// The light on the orange backdrop behind him.
const BACKDROP = 'radial-gradient(circle at 50% 38%, #fca052 0%, #f58b38 45%, #dd6a1f 100%)';
export const PALETTE = {
  light: { background: '#f5f5f7', ink: '#000000', muted: '#424245' },
  dark: { background: '#000000', ink: '#f5f5f7', muted: '#a1a1a6' },
} as const;

export type Node = { type: string; props: Record<string, unknown> };
export type Picture = { src: string; width: number; height: number };

export const element = (
  type: string,
  style: Record<string, unknown>,
  children?: unknown,
): Node => ({
  type,
  props: { style: { boxSizing: 'border-box', ...style }, children },
});

// Fraunces ships in this static cut without the soft axis of the site; at these sizes it reads the same.
// Satori reads woff but not woff2.
const FONT_FILES = [
  ['Fraunces', 900, '@fontsource/fraunces/files/fraunces-latin-900-normal.woff'],
  ['IBM Plex Sans', 500, '@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-500-normal.woff'],
  ['IBM Plex Sans', 600, '@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-600-normal.woff'],
] as const;

const fromRoot = (...parts: string[]) => path.join(process.cwd(), ...parts);

let fonts:
  Promise<{ name: string; weight: 500 | 600 | 900; style: 'normal'; data: Buffer }[]> | undefined;

function loadFonts() {
  fonts ??= Promise.all(
    FONT_FILES.map(async ([name, weight, file]) => ({
      name,
      weight,
      style: 'normal' as const,
      data: await readFile(fromRoot('node_modules', file)),
    })),
  );
  return fonts;
}

export async function render(tree: Node, width: number, height: number): Promise<Uint8Array> {
  const svg = await satori(tree, { width, height, fonts: await loadFonts() });
  return new Resvg(svg, { fitTo: { mode: 'width', value: width } }).render().asPng();
}

const asPicture = (data: Buffer, width: number, height: number): Picture => ({
  src: `data:image/png;base64,${data.toString('base64')}`,
  width,
  height,
});

export const image = (picture: Picture, style: Record<string, unknown> = {}): Node => ({
  type: 'img',
  props: { src: picture.src, width: picture.width, height: picture.height, style },
});

const display = (size: number, color: string) => ({
  display: 'flex',
  fontFamily: 'Fraunces',
  fontWeight: 900,
  fontSize: size,
  letterSpacing: size * -0.045,
  color,
});

// The signature, as Name.astro sets it: the name and its orange full stop.
export function signature(size: number, ink: string, lines = false): Node {
  return element(
    'div',
    {
      ...display(size, ink),
      lineHeight: lines ? 0.88 : 1,
      flexDirection: lines ? 'column' : 'row',
      columnGap: size * 0.23,
    },
    [
      element('span', {}, 'joão'),
      element('span', { display: 'flex' }, ['stoll', element('span', { color: ACCENT }, '.')]),
    ],
  );
}

export function title(text: string, size: number, ink: string): Node {
  const { body, mark } = punctuate(text);
  const words = body.split(/\s+/);
  const last = words.pop() ?? '';
  return element(
    'div',
    { ...display(size, ink), flexWrap: 'wrap', columnGap: size * 0.2, lineHeight: 0.9 },
    [
      ...words.map((word) => element('span', {}, word)),
      element('span', { display: 'flex' }, [last, element('span', { color: ACCENT }, mark ?? '.')]),
    ],
  );
}

// A piece of art, already on the background of its tone.
export async function placeArt(
  name: string,
  tone: Tone,
  box: { width: number; height: number },
): Promise<Picture | undefined> {
  const source = await readFile(fromRoot('src', 'assets', 'art', `${name}.webp`)).catch(
    () => undefined,
  );
  if (!source) return undefined;
  const resized = await sharp(source)
    .resize({ ...box, fit: 'inside' })
    .png()
    .toBuffer({ resolveWithObject: true });
  const { width, height } = resized.info;
  if (tone === 'dark') return asPicture(resized.data, width, height);
  // The site blends light art into its paper; here the same multiply is done ahead of time.
  const blended = await sharp({
    create: { width, height, channels: 3, background: PALETTE.light.background },
  })
    .composite([{ input: resized.data, blend: 'multiply' }])
    .png()
    .toBuffer();
  return asPicture(blended, width, height);
}

// His photo cut from its backdrop, in its own colors. Only the background changes.
async function photo(size: number): Promise<Picture> {
  const source = sharp(fromRoot('src', 'assets', 'portrait-cut.webp')).resize(size, size);
  return asPicture(await source.png().toBuffer(), size, size);
}

type PortraitOptions = {
  // Pins the photo to the top instead of the bottom edge.
  top?: number;
};

// The portrait of the site and of every network (Portrait.astro): the photo, sweater in
// the frame, before the orange backdrop. `figure` is the width of the photo.
export async function portrait(
  box: { width: number; height: number },
  figure: number,
  options: PortraitOptions = {},
): Promise<Node> {
  const size = Math.round(figure);
  const left = (box.width - size) / 2;
  const top = options.top ?? box.height - size;
  return element(
    'div',
    {
      display: 'flex',
      position: 'relative',
      overflow: 'hidden',
      flexShrink: 0,
      backgroundImage: BACKDROP,
      ...box,
    },
    [image(await photo(size), { position: 'absolute', left, top })],
  );
}
