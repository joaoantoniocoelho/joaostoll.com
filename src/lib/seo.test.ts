import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  HOME_DESCRIPTION,
  HOME_TITLE,
  absoluteUrl,
  languageAlternates,
  pageTitle,
  publishedAt,
  shareImageAlt,
} from './seo.ts';

describe('home metadata', () => {
  it('opens the title with the name and says the profession', () => {
    assert.equal(HOME_TITLE['pt-BR'], 'João Stoll — Software, IA e Tecnologia');
    assert.equal(HOME_TITLE.en, 'João Stoll — Software, AI & Technology');
  });

  it('keeps descriptions within what search results show', () => {
    for (const description of Object.values(HOME_DESCRIPTION)) {
      assert.match(description, /^João Stoll /);
      assert.ok(description.length <= 160, `${String(description.length)} characters`);
    }
  });
});

describe('pageTitle', () => {
  it('adds the name to page titles', () => {
    assert.equal(pageTitle('projetos'), 'projetos | João Stoll');
  });

  it('does not repeat the name, whatever its casing', () => {
    assert.equal(pageTitle(HOME_TITLE.en), HOME_TITLE.en);
    assert.equal(pageTitle('joão stoll, links'), 'joão stoll, links');
  });
});

describe('languageAlternates', () => {
  it('pairs each page with its translation and defaults to portuguese', () => {
    assert.deepEqual(languageAlternates('/blog'), [
      { hreflang: 'pt-BR', href: 'https://joaostoll.com/blog' },
      { hreflang: 'en', href: 'https://joaostoll.com/en/blog' },
      { hreflang: 'x-default', href: 'https://joaostoll.com/blog' },
    ]);
  });

  it('writes the home page without a trailing slash', () => {
    assert.equal(absoluteUrl('/'), 'https://joaostoll.com');
    assert.equal(languageAlternates('/')[1]?.href, 'https://joaostoll.com/en');
  });
});

describe('shareImageAlt', () => {
  it('describes the portrait on the site image and the title on a page image', () => {
    assert.equal(shareImageAlt('blog', 'pt-BR', true), 'João Stoll: retrato ao lado do nome');
    assert.equal(shareImageAlt('blog', 'en', true), 'João Stoll: portrait beside the name');
    assert.equal(shareImageAlt('a text', 'en', false), 'cover: a text');
    assert.equal(shareImageAlt('um texto', 'pt-BR', false), 'capa: um texto');
  });
});

describe('publication dates', () => {
  it('turns a day into a timestamp with the Brasília offset', () => {
    assert.equal(publishedAt('2026-11-07'), '2026-11-07T00:00:00-03:00');
    assert.equal(new Date(publishedAt('2026-11-07')).toISOString(), '2026-11-07T03:00:00.000Z');
  });
});
