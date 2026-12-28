// Torn paper, for the figures inside the texts (brand/figures.ts).
import sharp from 'sharp';

type Size = { width: number; height: number };

// Smooth noise between -0.5 and 0.5, the same for the same seed, so a redraw changes nothing.
function hash(x: number, y: number, seed: number): number {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function noise(x: number, y: number, seed: number): number {
  const column = Math.floor(x);
  const line = Math.floor(y);
  const ease = (t: number) => t * t * (3 - 2 * t);
  const u = ease(x - column);
  const v = ease(y - line);
  const above = hash(column, line, seed) * (1 - u) + hash(column + 1, line, seed) * u;
  const below = hash(column, line + 1, seed) * (1 - u) + hash(column + 1, line + 1, seed) * u;
  return above * (1 - v) + below * v - 0.5;
}

const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value));

// How far the rip wanders from its line: long waves, then ever finer fibers.
const wander = (x: number, y: number, seed: number) =>
  noise(x / 150, y / 150, seed) * 52 +
  noise(x / 48, y / 48, seed + 1) * 22 +
  noise(x / 15, y / 15, seed + 2) * 9 +
  noise(x / 5, y / 5, seed + 3) * 4.5 +
  noise(x / 2, y / 2, seed + 4) * 2;

// A sheet torn along its top edge, which runs `edge(x)` pixels below the top of the picture: the
// white core of the paper shows over `under`, a flat color or a picture. The figures stack them.
export async function sheet(
  size: Size,
  under: string | Buffer,
  edge: (x: number) => number,
  seed: number,
) {
  const { width, height } = size;
  const source =
    typeof under === 'string'
      ? sharp({ create: { width, height, channels: 3, background: under } })
      : sharp(under).resize(width, height);
  const picture = await source.removeAlpha().raw().toBuffer();
  const pixels = Buffer.alloc(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const slope = edge(x + 1) - edge(x);
      const inside = (y - edge(x)) / Math.hypot(1, slope) + wander(x, y, seed) * 0.8;
      const core =
        13 * (0.55 + 1.5 * clamp(noise(x / 70, y / 70, seed + 9) + 0.5)) +
        noise(x / 6, y / 6, seed + 7) * 9;
      const white = 1 - clamp(inside - core + 0.5);
      const paper = 250 * (0.965 + noise(x / 2.5, y / 2.5, seed + 22) * 0.07);
      const at = y * width + x;
      for (let channel = 0; channel < 3; channel++) {
        pixels[at * 4 + channel] = paper * white + (picture[at * 3 + channel] ?? 0) * (1 - white);
      }
      pixels[at * 4 + 3] = 255 * clamp(inside + 0.5);
    }
  }
  return sharp(pixels, { raw: { width, height, channels: 4 } })
    .png()
    .toBuffer();
}
