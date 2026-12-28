// Share images (Open Graph): the same posters as the site, drawn at build time.
import type { Tone } from './art.ts';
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
} from './drawing.ts';

export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;

export type OgPoster = {
  title: string;
  tone: Tone;
  // Small line under the title: topics or a status.
  kicker: string;
  // File name in src/assets/art, without extension.
  art?: string | undefined;
};

const MARGIN = 56;
const ART_WIDTH = 540;
// The art is drawn larger than its column and spills over both sides, on a solid background: the
// text has to end before it.
const ART_BOX = 620;
const GAP = 24;

// Width left for the text.
export function textWidth(hasArt: boolean): number {
  return OG_WIDTH - MARGIN - (hasArt ? (ART_WIDTH + ART_BOX) / 2 + GAP : MARGIN);
}

// Longer titles get smaller type so every title fills the poster without leaving it, and a long
// word sets the limit when it alone would be wider than the column.
export function titleSize(text: string, hasArt: boolean): number {
  const steps = hasArt
    ? [
        [16, 112],
        [30, 92],
        [48, 74],
        [70, 60],
      ]
    : [
        [18, 150],
        [34, 122],
        [56, 100],
        [80, 78],
      ];
  const size = steps.find(([length = 0]) => text.length <= length)?.[1] ?? (hasArt ? 50 : 64);
  const longestWord = Math.max(...text.split(/\s+/).map((word) => word.length));
  return Math.min(size, Math.floor(textWidth(hasArt) / (longestWord * 0.56 + 0.3)));
}

const small = (color: string) => ({
  display: 'flex',
  fontFamily: 'IBM Plex Sans',
  fontWeight: 600,
  fontSize: 26,
  color,
});

export async function posterTree(poster: OgPoster): Promise<Node> {
  const palette = PALETTE[poster.tone];
  const art =
    poster.art && (await placeArt(poster.art, poster.tone, { width: ART_BOX, height: OG_HEIGHT }));
  return element(
    'div',
    {
      display: 'flex',
      width: OG_WIDTH,
      height: OG_HEIGHT,
      backgroundColor: palette.background,
    },
    [
      element(
        'div',
        {
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          width: textWidth(Boolean(art)),
          margin: `${String(MARGIN - 12)}px 0 ${String(MARGIN)}px ${String(MARGIN)}px`,
        },
        [
          signature(48, palette.ink),
          title(poster.title, titleSize(poster.title, Boolean(art)), palette.ink),
          element('div', small(palette.muted), poster.kicker),
        ],
      ),
      art &&
        element(
          'div',
          {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: ART_WIDTH,
            height: OG_HEIGHT,
            marginLeft: 'auto',
          },
          image(art, { flexShrink: 0 }),
        ),
    ],
  );
}

export async function renderPoster(poster: OgPoster): Promise<Uint8Array> {
  return render(await posterTree(poster), OG_WIDTH, OG_HEIGHT);
}

// The site's own share image: the signature, the line under it and his photo in its card, as on the
// home page.
export async function renderSiteImage(tagline: string): Promise<Uint8Array> {
  const side = 470;
  const tree = element(
    'div',
    {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      width: OG_WIDTH,
      height: OG_HEIGHT,
      padding: `0 80px 0 ${String(MARGIN)}px`,
      backgroundColor: '#ffffff',
    },
    [
      element('div', { display: 'flex', flexDirection: 'column', width: 560 }, [
        signature(112, PALETTE.light.ink),
        element(
          'div',
          {
            ...small(PALETTE.light.muted),
            fontSize: 34,
            lineHeight: 1.3,
            marginTop: 22,
            width: 460,
          },
          tagline,
        ),
      ]),
      element(
        'div',
        { display: 'flex', borderRadius: 40, overflow: 'hidden', width: side, height: side },
        [await portrait({ width: side, height: side }, 490)],
      ),
    ],
  );
  return render(tree, OG_WIDTH, OG_HEIGHT);
}

// Where the share image of a page lives: /blog/post -> /og/blog/post.png, in English /og/en/blog/post.png.
export function ogImagePath(pagePath: string, locale: 'en' | 'pt-BR'): string {
  const prefix = locale === 'en' ? '/og/en' : '/og';
  return `${prefix}${pagePath}.png`;
}

export const SITE_OG_IMAGE = '/og/site.png';
