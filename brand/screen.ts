// Code open in an editor, as a photograph of the screen would show it: numbered lines, syntax set
// apart in grays, a little glow and a slight tilt. The code is real, from a file in `brand/code`.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import satori from 'satori';
import sharp from 'sharp';
import { element } from '../src/lib/drawing.ts';

const ROOT = path.join(import.meta.dirname, '..');
const FONT = 'node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-600-normal.woff';
const GLASS = '#121214';
const INK = {
  keyword: '#ffffff',
  name: '#d6d6da',
  string: '#a4a4ab',
  mark: '#8a8a92',
  line: '#5e5e66',
};

type Size = { width: number; height: number };
type Options = { file: string; first: number; type: number; tilt: number; x: number; y: number };

const TOKENS =
  /("[^"]*"|#.*)|\b(def|return|for|in|if|elif|else|and|or|not|True|False|None)\b|(\w+|\s+)|(.)/g;

const paint = (line: string) =>
  [...line.matchAll(TOKENS)].map(([text, string, keyword, name]) =>
    element(
      'span',
      { color: string ? INK.string : keyword ? INK.keyword : name ? INK.name : INK.mark },
      text,
    ),
  );

// `x` and `y` place the first line number; `first` is that number.
export async function screen(size: Size, options: Options): Promise<Buffer> {
  const { file, first, type, tilt, x, y } = options;
  const lines = (await readFile(path.join(ROOT, 'brand', 'code', file), 'utf8')).split('\n');
  const tree = element(
    'div',
    {
      display: 'flex',
      flexDirection: 'column',
      position: 'relative',
      ...size,
      backgroundColor: GLASS,
      fontFamily: 'IBM Plex Mono',
      fontSize: type,
      lineHeight: 1.5,
    },
    [
      element(
        'div',
        {
          display: 'flex',
          flexDirection: 'column',
          position: 'absolute',
          left: x,
          top: y,
          transform: `rotate(${String(tilt)}deg)`,
          transformOrigin: '0 0',
        },
        lines.map((line, index) =>
          element('div', { display: 'flex', whiteSpace: 'pre' }, [
            element('span', { color: INK.line }, `${String(first + index).padStart(3)}  `),
            ...paint(line),
          ]),
        ),
      ),
    ],
  );
  const data = await readFile(path.join(ROOT, FONT));
  const svg = await satori(tree, {
    ...size,
    fonts: [{ name: 'IBM Plex Mono', weight: 600, style: 'normal', data }],
  });
  const text = Buffer.from(new Resvg(svg).render().asPng());
  const glow = await sharp(text)
    .blur(type * 0.4)
    .linear(0.7)
    .toBuffer();
  return sharp(text)
    .composite([{ input: glow, blend: 'screen' }])
    .png()
    .toBuffer();
}
