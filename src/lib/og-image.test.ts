import assert from 'node:assert/strict';
import test from 'node:test';
import sharp from 'sharp';
import { OG_WIDTH, renderPoster, textWidth, titleSize } from './og-image.ts';

const TITLES = [
  'terceirizei o código, não a responsabilidade',
  'o agente não deveria ser o juiz do próprio código',
];

test('the text column ends before the art, which spills over its own column', () => {
  // The art is 620px wide, centered in the 540px at the right edge.
  assert.ok(56 + textWidth(true) < OG_WIDTH - 540 / 2 - 620 / 2);
});

test('no title of a share image is cut by the art', async () => {
  for (const title of TITLES) {
    const png = await renderPoster({ title, tone: 'light', kicker: '', art: 'puppet-keyboard' });
    // The art starts at 620px: the 24px before it stay empty.
    const strip = await sharp(png)
      .extract({ left: 596, top: 150, width: 24, height: 330 })
      .greyscale()
      .raw()
      .toBuffer();
    assert.ok(Math.min(...strip) > 200, `"${title}" at ${String(titleSize(title, true))}px`);
  }
});
