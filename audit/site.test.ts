// Audits the built site in dist/, so it runs after `astro build` (see the build script).
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, it } from 'node:test';
import { runInNewContext } from 'node:vm';
import { SITE_URL } from '../src/lib/site.ts';
import { targetUrl } from '../workers/redirects.ts';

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
          en: canonicalOf(unprefixed === '/' ? '/en' : `/en${unprefixed}`),
          'x-default': canonicalOf(unprefixed),
        },
        page.path,
      );
    }
  });

  it('every page in search allows a large image preview', () => {
    for (const page of indexable) {
      assert.equal(
        first(page.html, /<meta name="robots" content="([^"]+)"/),
        'max-image-preview:large',
        page.path,
      );
    }
  });

  it('every share image exists, has the size the page declares and a description', () => {
    for (const page of pages) {
      const meta = (property: string) =>
        first(page.html, new RegExp(`<meta property="${property}" content="([^"]+)"`)) ?? '';
      const image = readFileSync(join(DIST, new URL(meta('og:image')).pathname));
      // A PNG keeps its width and height at bytes 16 and 20.
      assert.equal(String(image.readUInt32BE(16)), meta('og:image:width'), page.path);
      assert.equal(String(image.readUInt32BE(20)), meta('og:image:height'), page.path);
      assert.ok(meta('og:image:alt'), `${page.path} has no share image alt`);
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

  // /blog/ and /blog.html answer with a redirect to /blog, so a link to them wastes a hop.
  it('every internal link uses the final form of the URL', () => {
    for (const page of pages) {
      const redirected = all(page.html, /<a\b[^>]*\shref="(\/[^"]*)"/g)
        .map((href) => href.replace(/[?#].*$/, ''))
        .filter((path) => path !== '/' && /(\/|\.html)$/.test(path));
      assert.deepEqual(redirected, [], page.path);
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
  // The GitHub user name is the only trace left, and a feed keeps the ids its readers already know.
  it('nothing the site serves has the former name or domain', () => {
    const files = ['llms.txt', 'llms-full.txt', 'robots.txt', 'sitemap.xml', 'feed.xml'].map(
      (file) => ({ path: file, html: readFileSync(join(DIST, file), 'utf8') }),
    );
    for (const { path, html } of [...pages, ...files]) {
      const text = html
        .replaceAll('github.com/joaoantoniocoelho', '')
        .replace(/<guid[\s\S]*?<\/guid>/g, '');
      assert.doesNotMatch(text, /joaoac|coelho/i, path);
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

describe('language redirect', () => {
  // Runs the inline script of a built page the way a browser would and returns where it goes.
  function destination(path: string, languages: string[], userAgent: string): string | undefined {
    const page = pages.find((candidate) => candidate.path === path);
    const script = all(page?.html ?? '', /<script>([\s\S]*?)<\/script>/g).find((code) =>
      code.includes('location.replace'),
    );
    assert.ok(page && script, `${path} has no language script`);
    let target: string | undefined;
    runInNewContext(script, {
      document: {
        addEventListener: () => undefined,
        querySelector: () => (page.indexable ? null : {}),
      },
      localStorage: { getItem: () => null },
      location: {
        pathname: path,
        search: '',
        hash: '',
        replace: (url: string) => {
          target = url;
        },
      },
      navigator: { languages, userAgent },
    });
    return target;
  }

  const CHROME = 'AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36';

  it('takes a reader in english to the same page in english', () => {
    assert.equal(destination('/', ['en-GB'], `Mozilla/5.0 ${CHROME}`), '/en');
    assert.equal(destination('/blog', ['en-US'], `Mozilla/5.0 ${CHROME}`), '/en/blog');
  });

  it('leaves portuguese readers, english pages and the 404 where they are', () => {
    assert.equal(destination('/', ['pt-BR', 'en'], `Mozilla/5.0 ${CHROME}`), undefined);
    assert.equal(destination('/en', ['pt-BR'], `Mozilla/5.0 ${CHROME}`), undefined);
    assert.equal(destination('/404', ['en-US'], `Mozilla/5.0 ${CHROME}`), undefined);
  });

  // Google renders pages with an english browser, so a redirect would hide the portuguese ones.
  it('never moves a google crawler', () => {
    for (const token of [
      'Googlebot/2.1; +http://www.google.com/bot.html',
      'Google-InspectionTool/1.0',
      'GoogleOther',
    ]) {
      const userAgent = `Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X) ${CHROME} (compatible; ${token})`;
      for (const page of indexable) {
        assert.equal(destination(page.path, ['en-US'], userAgent), undefined, page.path);
      }
    }
  });
});

describe('cache headers', () => {
  const blocks = readFileSync(join(DIST, '_headers'), 'utf8')
    .split(/\n(?=\/)/)
    .filter((block) => /^\s+cache-control:/im.test(block))
    .map((block) => block.split('\n')[0]?.trim() ?? '');

  it('names only files that exist', () => {
    const files = blocks.filter((rule) => !rule.includes('*'));
    assert.deepEqual(
      files.filter((file) => !existsSync(join(DIST, file))),
      [],
    );
  });

  // Every rule that matches a file applies, and two cache times would be joined into one header.
  it('gives no file two cache rules', () => {
    const folders = blocks.filter((rule) => rule.endsWith('/*')).map((rule) => rule.slice(0, -1));
    const overlapping = blocks.filter((rule) =>
      folders.some((folder) => rule !== `${folder}*` && rule.startsWith(folder)),
    );
    assert.deepEqual(overlapping, []);
  });
});

describe('move from joaoac.com', () => {
  // What the old site listed in its sitemap on the day it moved, without the language prefix. The
  // projects taken down since then (alturo, por quê?) go to the projects page through _redirects.
  const OLD_PAGES = [
    '/',
    '/experiences',
    '/projects',
    '/blog',
    '/blog/i-delegated-the-code-not-the-responsibility',
    '/blog/the-agent-shouldnt-judge-its-own-code',
    '/blog/ai-didnt-give-me-more-time',
    '/projects/dono-da-pista',
    '/projects/tech-digest',
  ];
  const localized = (prefix: string, path: string) =>
    path === '/' ? prefix || '/' : prefix + path;
  const canonicals = new Set(indexable.map((page) => canonicalOf(page.path)));
  const landing = (url: string) => targetUrl(url).replace(/\/$/, '');

  it('every page the old site listed lands on a canonical page in one hop', () => {
    for (const host of ['www.joaoac.com', 'joaoac.com']) {
      for (const path of OLD_PAGES) {
        // /pt-BR is where portuguese lived until october 2026.
        for (const [prefix, now] of [
          ['', ''],
          ['/en', '/en'],
          ['/pt-BR', ''],
        ] as const) {
          const url = `https://${host}${localized(prefix, path)}`;
          assert.equal(landing(url), canonicalOf(localized(now, path)), url);
          assert.ok(canonicals.has(landing(url)), `${url} lands outside the site`);
        }
      }
    }
  });

  it('every other old address lands on a page or file that exists', () => {
    for (const url of [
      'https://www.joaoac.com/about',
      'https://www.joaoac.com/en/about',
      'https://www.joaoac.com/links',
      'https://www.joaoac.com/en/links',
      'https://www.joaoac.com/feed.xml',
      'https://www.joaoac.com/en/feed.xml',
      'https://www.joaoac.com/sitemap.xml',
      'https://www.joaoac.com/robots.txt',
      'https://www.joaoac.com/llms.txt',
      'https://www.joaoac.com/og.png',
      'https://www.joaoac.com/avatar.png',
    ]) {
      const target = new URL(targetUrl(url));
      assert.equal(target.origin, SITE_URL);
      assert.ok(existsInDist(target.pathname), `${url} lands on ${target.pathname}`);
    }
  });
});

describe('redirects', () => {
  const redirects = readFileSync(join(DIST, '_redirects'), 'utf8');

  it('sends /about to the profile page in each language', () => {
    assert.match(redirects, /^\/about \/experiences 308$/m);
    assert.match(redirects, /^\/en\/about \/en\/experiences 308$/m);
  });

  it('sends the pages of the projects taken down to the projects page in each language', () => {
    for (const slug of ['alturo', 'porque']) {
      assert.ok(redirects.includes(`\n/projects/${slug} /projects 301\n`));
      assert.ok(redirects.includes(`\n/en/projects/${slug} /en/projects 301\n`));
    }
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

describe('language models', () => {
  const summary = readFileSync(join(DIST, 'llms.txt'), 'utf8');
  const full = readFileSync(join(DIST, 'llms-full.txt'), 'utf8');
  const texts = pages.filter((page) => /^\/en\/(blog|projects)\/./.test(page.path));

  it('llms.txt links every english post and case study, and no page that does not exist', () => {
    const linked = all(summary, /\]\(https:\/\/joaostoll\.com(\/[^)]*)\)/g);
    assert.deepEqual(
      linked.filter((path) => !existsInDist(path)),
      [],
    );
    assert.deepEqual(
      texts.map((page) => page.path).filter((path) => !linked.includes(path)),
      [],
    );
  });

  // Built pages exclude drafts, so matching them one to one also keeps drafts out.
  it('llms-full.txt has every english post and case study, and no draft', () => {
    const included = all(full, /^- page: https:\/\/joaostoll\.com(\/\S+)$/gm);
    assert.deepEqual([...included].sort(), texts.map((page) => page.path).sort());
  });

  it('llms-full.txt has no mdx left in it', () => {
    assert.doesNotMatch(full, /^import .+ from |^<[A-Z]|\]\(\.\.?\//m);
  });

  it('the plain-text versions stay out of search', () => {
    const headers = readFileSync(join(DIST, '_headers'), 'utf8');
    for (const file of ['llms.txt', 'llms-full.txt']) {
      assert.ok(headers.includes(`/${file}\n  X-Robots-Tag: noindex\n`), file);
    }
  });

  it('robots.txt lets every crawler in and points to the sitemap', () => {
    const robots = readFileSync(join(DIST, 'robots.txt'), 'utf8');
    assert.match(robots, /^User-agent: \*\nAllow: \/$/m);
    assert.doesNotMatch(robots, /^Disallow: *\S/m);
    assert.ok(robots.includes(`Sitemap: ${SITE_URL}/sitemap.xml`));
  });
});
