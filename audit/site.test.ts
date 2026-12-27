// Audits the built site in dist/, so it runs after `astro build` (see the build script).
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, it } from 'node:test';
import { CONTACT_EMAIL, SITE_URL } from '../src/lib/site.ts';

const DIST = join(import.meta.dirname, '..', 'dist');

type Page = { path: string; html: string; english: boolean; indexable: boolean };

function htmlFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const full = join(directory, entry.name);
    if (entry.isDirectory()) return htmlFiles(full);
    return entry.name.endsWith('.html') ? [full] : [];
  });
}

// dist/blog/post.html is served at /blog/post; dist/index.html at /.
function urlPath(file: string): string {
  const path = `/${relative(DIST, file)}`.replace(/\.html$/, '').replace(/\/index$/, '');
  return path === '' ? '/' : path;
}

const pages: Page[] = htmlFiles(DIST).map((file) => {
  const html = readFileSync(file, 'utf8');
  const path = urlPath(file);
  return {
    path,
    html,
    english: path === '/en' || path.startsWith('/en/'),
    indexable: !/<meta name="robots" content="[^"]*noindex/.test(html),
  };
});
const indexable = pages.filter((page) => page.indexable);

function first(html: string, pattern: RegExp): string | undefined {
  return pattern.exec(html)?.[1];
}

function all(html: string, pattern: RegExp): string[] {
  return Array.from(html.matchAll(pattern), (match) => match[1] ?? '');
}

function canonicalOf(path: string): string {
  return path === '/' ? SITE_URL : `${SITE_URL}${path}`;
}

function duplicates(values: readonly string[]): string[] {
  return values.filter((value, index) => values.indexOf(value) !== index);
}

function jsonLdBlocks(html: string): unknown[] {
  return all(html, /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g).map(
    (block): unknown => JSON.parse(block),
  );
}

function existsInDist(path: string): boolean {
  const clean = path.replace(/[?#].*$/, '');
  if (clean === '/' || clean === '') return true;
  return [clean, `${clean}.html`, join(clean, 'index.html')].some((candidate) =>
    existsSync(join(DIST, candidate)),
  );
}

describe('built pages', () => {
  it('found the build output', () => {
    assert.ok(pages.length > 10, `only ${String(pages.length)} pages in dist/`);
  });

  it('only the 404 pages are kept out of search', () => {
    const hidden = pages.filter((page) => !page.indexable).map((page) => page.path);
    assert.deepEqual(hidden.sort(), ['/404', '/en/404']);
  });

  it('every page has exactly one h1', () => {
    for (const page of pages) {
      assert.equal(all(page.html, /<h1[\s>]()/g).length, 1, page.path);
    }
  });

  it('every page has a title and a description', () => {
    for (const page of pages) {
      assert.ok(first(page.html, /<title>([^<]+)<\/title>/), `${page.path} has no title`);
      assert.ok(
        first(page.html, /<meta name="description" content="([^"]+)"/),
        `${page.path} has no description`,
      );
    }
  });

  it('titles and descriptions are unique within each language', () => {
    for (const english of [true, false]) {
      const group = indexable.filter((page) => page.english === english);
      const titles = group.map((page) => first(page.html, /<title>([^<]+)<\/title>/) ?? '');
      const descriptions = group.map(
        (page) => first(page.html, /<meta name="description" content="([^"]+)"/) ?? '',
      );
      assert.deepEqual(duplicates(titles), []);
      assert.deepEqual(duplicates(descriptions), []);
    }
  });

  it('every page is canonical at its own URL on the canonical host', () => {
    for (const page of indexable) {
      assert.equal(
        first(page.html, /<link rel="canonical" href="([^"]+)"/),
        canonicalOf(page.path),
        page.path,
      );
    }
  });

  it('every page names both languages and a default', () => {
    for (const page of indexable) {
      const unprefixed = page.path.replace(/^\/en(?=\/|$)/, '') || '/';
      const alternates = Object.fromEntries(
        Array.from(
          page.html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g),
          (match) => [match[1] ?? '', match[2] ?? ''],
        ),
      );
      assert.deepEqual(
        alternates,
        {
          'pt-BR': canonicalOf(unprefixed),
          'en-US': canonicalOf(unprefixed === '/' ? '/en' : `/en${unprefixed}`),
          'x-default': canonicalOf(unprefixed),
        },
        page.path,
      );
    }
  });

  it('every page links the feed on the canonical host', () => {
    for (const page of pages) {
      assert.match(
        first(
          page.html,
          /<link rel="alternate" type="application\/rss\+xml"[^>]* href="([^"]+)"/,
        ) ?? '',
        /^https:\/\/joaostoll\.com\/(en\/)?feed\.xml$/,
        page.path,
      );
    }
  });

  it('the html language matches the URL', () => {
    for (const page of pages) {
      assert.equal(first(page.html, /<html lang="([^"]+)"/), page.english ? 'en' : 'pt-BR');
    }
  });

  // An empty alt counts: it is how a decorative image is hidden from screen readers.
  it('every image has an alt attribute', () => {
    for (const page of pages) {
      const missing = all(page.html, /(<img\b[^>]*>)/g).filter((tag) => !/\salt[\s=>]/.test(tag));
      assert.deepEqual(missing, [], page.path);
    }
  });

  it('every internal link leads to a page or file that exists', () => {
    for (const page of pages) {
      const broken = all(page.html, /<a\b[^>]*\shref="(\/[^"]*)"/g).filter(
        (href) => !href.startsWith('//') && !existsInDist(href),
      );
      assert.deepEqual(broken, [], page.path);
    }
  });

  it('structured data parses and names the person the same way everywhere', () => {
    for (const page of pages) {
      const blocks = jsonLdBlocks(page.html);
      assert.ok(blocks.length > 0, `${page.path} has no structured data`);
      assert.ok(
        page.html.includes(`"@id":"${SITE_URL}/#person","name":"João Stoll"`),
        `${page.path} does not name the person`,
      );
    }
  });
});

describe('name and domain', () => {
  // The old name and domain survive only as aliases, where they connect old mentions to the new name.
  it('no page shows the former name or domain outside the profile page and structured data', () => {
    for (const page of pages) {
      const html = page.html
        .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, '')
        .replaceAll('digest.joaoac.com', '')
        .replaceAll(CONTACT_EMAIL, '');
      const isProfile = /^(\/en)?\/experiences$/.test(page.path);
      assert.doesNotMatch(html, /joaoac(?!_)/i, page.path);
      if (!isProfile) assert.doesNotMatch(html, /joão coelho/i, page.path);
    }
  });
});

describe('sitemap', () => {
  const sitemap = readFileSync(join(DIST, 'sitemap.xml'), 'utf8');
  const listed = all(sitemap, /<loc>([^<]+)<\/loc>/g);

  it('lists every indexable page, and nothing else', () => {
    const expected = indexable.map((page) => canonicalOf(page.path));
    assert.deepEqual([...listed].sort(), expected.sort());
  });
});

describe('redirects', () => {
  const redirects = readFileSync(join(DIST, '_redirects'), 'utf8');

  it('sends /about to the profile page in each language', () => {
    assert.match(redirects, /^\/about \/experiences 308$/m);
    assert.match(redirects, /^\/en\/about \/en\/experiences 308$/m);
  });

  it('never redirects to a page that does not exist', () => {
    const targets = all(redirects, /^\S+\s+(\/\S*)\s+\d+$/gm).filter(
      (target) => !target.includes(':splat'),
    );
    assert.deepEqual(
      targets.filter((target) => !existsInDist(target)),
      [],
    );
  });
});

describe('answers in the structured data', () => {
  type Node = Record<string, unknown>;

  const isNode = (value: unknown): value is Node => typeof value === 'object' && value !== null;

  function nodesIn(value: unknown): Node[] {
    if (Array.isArray(value)) return value.flatMap(nodesIn);
    if (!isNode(value)) return [];
    return [value, ...Object.values(value).flatMap(nodesIn)];
  }

  function ofType(nodes: readonly Node[], type: string): Node[] {
    return nodes.filter((node) => [node['@type']].flat().includes(type));
  }

  const nodesOf = (page: Page) => nodesIn(jsonLdBlocks(page.html));
  const plainText = (value: string) =>
    value
      .replace(/<[^>]+>/g, '')
      .replaceAll('&#39;', "'")
      .replaceAll('&quot;', '"')
      .replaceAll('&amp;', '&');
  const bodyOf = (page: Page) => plainText(page.html.replace(/^[\s\S]*?<body/, '<body'));
  const caseStudies = pages.filter((page) => /\/projects\/./.test(page.path));
  const posts = pages.filter((page) => /\/blog\/./.test(page.path));

  it('every reference by @id leads to something described on the same page', () => {
    for (const page of pages) {
      const nodes = nodesOf(page);
      const described = new Set(
        nodes.filter((node) => Object.keys(node).length > 1).map((node) => node['@id']),
      );
      const dangling = nodes
        .filter((node) => Object.keys(node).length === 1 && '@id' in node)
        .map((node) => node['@id'])
        .filter((id) => !described.has(id));
      assert.deepEqual(dangling, [], page.path);
    }
  });

  // The first block is the site-wide one about the person; the ones after it describe the page.
  it('every name, headline and description a page declares can be read on it', () => {
    for (const page of pages) {
      const body = bodyOf(page).toLowerCase();
      const hidden = nodesIn(jsonLdBlocks(page.html).slice(1))
        .flatMap((node) => [node.name, node.headline, node.description])
        .filter((text) => typeof text === 'string')
        .filter((text) => !body.includes(text.toLowerCase()));
      assert.deepEqual(hidden, [], page.path);
    }
  });

  it('every image of an article exists in the build', () => {
    for (const page of [...caseStudies, ...posts]) {
      const images = nodesOf(page).flatMap((node) => ('headline' in node ? [node.image] : []));
      assert.ok(images.length > 0, page.path);
      for (const image of images.flat()) {
        assert.ok(typeof image === 'string' && image.startsWith(`${SITE_URL}/`), page.path);
        assert.ok(existsInDist(image.slice(SITE_URL.length)), `${page.path}: ${image}`);
      }
    }
  });

  it('every case study says what the project is and who made it', () => {
    assert.ok(caseStudies.length > 0);
    for (const page of caseStudies) {
      const nodes = nodesOf(page);
      const [article] = ofType(nodes, 'Article');
      assert.ok(article && isNode(article.about) && isNode(article.author), page.path);
      const about = article.about['@id'];
      const product = nodes.find((node) => node['@id'] === about && 'name' in node);
      assert.ok(product, `${page.path} does not describe its project`);
      assert.deepEqual(product.creator, { '@id': `${SITE_URL}/#person` }, page.path);
      assert.equal(article.author['@id'], `${SITE_URL}/#person`, page.path);
    }
  });

  it('posts and case studies have a breadcrumb that ends on the page itself', () => {
    for (const page of [...caseStudies, ...posts]) {
      const nodes = nodesOf(page);
      assert.equal(ofType(nodes, 'BreadcrumbList').length, 1, page.path);
      const trail = ofType(nodes, 'ListItem').map((node) => String(node.item));
      assert.ok(trail.length >= 2, page.path);
      assert.equal(trail.at(-1), canonicalOf(page.path));
      for (const url of trail) assert.ok(existsInDist(url.slice(SITE_URL.length)), url);
    }
  });
});
