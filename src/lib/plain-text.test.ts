import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { mdxToMarkdown } from './plain-text.ts';

describe('mdx as plain markdown', () => {
  it('drops imports and says what a component shows', () => {
    const text = mdxToMarkdown(
      'import AmbitionChart from \'../../components/AmbitionChart.astro\';\n\nbefore.\n\n<AmbitionChart locale="en" />\n\nafter.',
      'en',
    );
    assert.match(text, /^before\.\n\n\[chart: the more i can do, .+no real data\.\]\n\nafter\.$/);
  });

  it('keeps what an image shows and drops its source path', () => {
    assert.equal(
      mdxToMarkdown('![a diagram: one, two.](../../assets/posts/flow.en.png)', 'en'),
      '[image: a diagram: one, two.]',
    );
  });

  it('says what a video shows, and fails on one without a label', () => {
    assert.equal(
      mdxToMarkdown('<Clip src={race} poster={still} label="two cars in a corner." />', 'en'),
      '[video: two cars in a corner.]',
    );
    assert.throws(() => mdxToMarkdown('<Clip src={race} />', 'en'), /no plain text for this mdx/);
  });

  it('moves headings one level down', () => {
    assert.equal(
      mdxToMarkdown('## the problem\n\n### detail', 'en'),
      '### the problem\n\n#### detail',
    );
  });

  it('leaves code, links and emphasis as written', () => {
    const code = '```ts\nimport a from "b";\n# note\n\n\nconst c = <T>{ d };\n```';
    for (const text of ['see `/users/{id}`.', '**a** [b](https://c.dev).', code]) {
      assert.equal(mdxToMarkdown(text, 'en'), text);
    }
  });

  it('fails on a component or expression it has no text for', () => {
    assert.throws(() => mdxToMarkdown('<NewChart />', 'en'), /no plain text for this mdx/);
    assert.throws(() => mdxToMarkdown('total: {1 + 1}', 'en'), /no plain text for this mdx/);
  });
});
