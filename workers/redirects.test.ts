import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import worker, { targetUrl } from './redirects.ts';

describe('targetUrl', () => {
  it('sends every host the site had to the same path on the new domain', () => {
    for (const host of ['joaoac.com', 'www.joaoac.com', 'www.joaostoll.com']) {
      assert.equal(targetUrl(`https://${host}/`), 'https://joaostoll.com/');
      assert.equal(
        targetUrl(`https://${host}/en/blog/some-post?ref=x`),
        'https://joaostoll.com/en/blog/some-post?ref=x',
      );
      assert.equal(targetUrl(`https://${host}/feed.xml`), 'https://joaostoll.com/feed.xml');
    }
  });

  it('sends the old links host to the new one, in each language', () => {
    for (const host of ['me.joaoac.com', 'www.me.joaoac.com']) {
      assert.equal(targetUrl(`https://${host}/?ref=x`), 'https://me.joaostoll.com/?ref=x');
      assert.equal(targetUrl(`https://${host}/en`), 'https://me.joaostoll.com/en');
      assert.equal(targetUrl(`https://${host}/links`), 'https://me.joaostoll.com/');
      assert.equal(targetUrl(`https://${host}/pt-BR`), 'https://me.joaostoll.com/');
      assert.equal(targetUrl(`https://${host}/blog/a-post`), 'https://joaostoll.com/blog/a-post');
    }
  });

  it('resolves paths that moved before, so there is a single hop', () => {
    assert.equal(targetUrl('https://www.joaoac.com/pt-BR'), 'https://joaostoll.com/');
    assert.equal(targetUrl('https://www.joaoac.com/pt-BR/blog'), 'https://joaostoll.com/blog');
    assert.equal(targetUrl('https://www.joaoac.com/about'), 'https://joaostoll.com/experiences');
    assert.equal(
      targetUrl('https://www.joaoac.com/en/about'),
      'https://joaostoll.com/en/experiences',
    );
    assert.equal(targetUrl('https://www.joaoac.com/blog/'), 'https://joaostoll.com/blog');
  });

  it('sends the old share image to the current one', () => {
    assert.equal(targetUrl('https://www.joaoac.com/og.png'), 'https://joaostoll.com/og/site.png');
  });

  it('never leaves the site through a path that looks like a host', () => {
    assert.equal(new URL(targetUrl('https://joaoac.com//evil.com/x')).host, 'joaostoll.com');
  });

  it('sends the old digest host to the same path on the new one', () => {
    for (const host of ['digest.joaoac.com', 'www.digest.joaoac.com']) {
      assert.equal(targetUrl(`https://${host}/`), 'https://digest.joaostoll.com/');
      assert.equal(
        targetUrl(`https://${host}/en/digest/2026-10-21?ref=x`),
        'https://digest.joaostoll.com/en/digest/2026-10-21?ref=x',
      );
      assert.equal(
        targetUrl(`https://${host}/unsubscribe/a-token`),
        'https://digest.joaostoll.com/unsubscribe/a-token',
      );
    }
  });

  it('always lands on https', () => {
    assert.equal(targetUrl('http://joaoac.com/blog'), 'https://joaostoll.com/blog');
  });
});

describe('response', () => {
  it('is a 301', () => {
    const response = worker.fetch(new Request('https://www.joaoac.com/blog'));
    assert.equal(response.status, 301);
    assert.equal(response.headers.get('location'), 'https://joaostoll.com/blog');
  });
});
