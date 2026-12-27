import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { blogJsonLd, breadcrumbJsonLd, postId } from './page-schema.ts';

describe('breadcrumbJsonLd', () => {
  it('numbers the trail from one, in order', () => {
    const { itemListElement } = breadcrumbJsonLd([
      { name: 'textos', url: 'https://joaostoll.com/blog' },
      { name: 'um texto', url: 'https://joaostoll.com/blog/a-post' },
    ]);
    assert.deepEqual(
      itemListElement.map(({ position, name, item }) => [position, name, item]),
      [
        [1, 'textos', 'https://joaostoll.com/blog'],
        [2, 'um texto', 'https://joaostoll.com/blog/a-post'],
      ],
    );
  });
});

describe('blogJsonLd', () => {
  const blog = blogJsonLd([{ slug: 'a-post', title: 'a post' }], 'writing', 'en');

  it('describes the listing of its own language', () => {
    assert.equal(blog.url, 'https://joaostoll.com/en/blog');
    assert.equal(blog.inLanguage, 'en-US');
  });

  it('lists every post under the identifier the post itself uses, with its author', () => {
    const [post] = blog.blogPost;
    assert.ok(post);
    assert.equal(post['@id'], postId('a-post', 'en'));
    assert.equal(post.url, 'https://joaostoll.com/en/blog/a-post');
    assert.equal(post.headline, 'a post');
    assert.equal(post.author['@id'], 'https://joaostoll.com/#person');
  });
});
