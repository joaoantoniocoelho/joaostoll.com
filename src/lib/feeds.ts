import { localizedPath, type Locale } from './locale.ts';

export type FeedPost = {
  slug: string;
  title: string;
  description: string;
  date: string;
  updated?: string | undefined;
};

const escapeXml = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

type RssInput = {
  siteUrl: string;
  siteName: string;
  author: string;
  email: string;
  posts: readonly FeedPost[];
  locale: Locale;
};

// Readers know a post by its guid. Posts published before the move to joaostoll.com keep the guid
// they had, otherwise every old post would show up as new to subscribers.
const MOVED_ON = '2026-12-27';
const FORMER_SITE_URL = 'https://www.joaoac.com';

const FEED_COPY: Record<Locale, { description: string; language: string }> = {
  en: {
    description: 'Writing on AI, technology and building things for the internet.',
    language: 'en-US',
  },
  'pt-BR': {
    description: 'Textos sobre IA, tecnologia e criar coisas na internet.',
    language: 'pt-BR',
  },
};

export function rssXml({ siteUrl, siteName, author, email, posts, locale }: RssInput): string {
  const copy = FEED_COPY[locale];
  const items = posts
    .map((post) => {
      const path = localizedPath(`/blog/${post.slug}`, locale);
      const link = `${siteUrl}${path}`;
      const guid = post.date <= MOVED_ON ? `${FORMER_SITE_URL}${path}` : link;
      return `    <item>
      <title>${escapeXml(post.title)}</title>
      <link>${link}</link>
      <guid isPermaLink="false">${guid}</guid>
      <pubDate>${new Date(`${post.date}T00:00:00Z`).toUTCString()}</pubDate>
      <description>${escapeXml(post.description)}</description>
    </item>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>${escapeXml(siteName)}</title>
    <link>${siteUrl}${localizedPath('/blog', locale)}</link>
    <description>${copy.description}</description>
    <language>${copy.language}</language>
    <managingEditor>${escapeXml(`${email} (${author})`)}</managingEditor>
${items}
  </channel>
</rss>
`;
}

type SitemapInput = {
  siteUrl: string;
  pages: readonly string[];
  pagesUpdated: string;
  posts: readonly FeedPost[];
  // Pages with a date of their own, such as the case studies.
  dated?: readonly { path: string; lastModified: string }[];
};

const LOCALES: Locale[] = ['en', 'pt-BR'];

export function sitemapXml({
  siteUrl,
  pages,
  pagesUpdated,
  posts,
  dated = [],
}: SitemapInput): string {
  const entries = [
    ...pages.map((path) => ({ path, lastModified: pagesUpdated })),
    ...posts.map((post) => ({
      path: `/blog/${post.slug}`,
      lastModified: post.updated ?? post.date,
    })),
    ...dated,
  ].flatMap(({ path, lastModified }) =>
    LOCALES.map((locale) => {
      const localized = localizedPath(path, locale);
      const url = localized === '/' ? siteUrl : `${siteUrl}${localized}`;
      return `  <url>\n    <loc>${url}</loc>\n    <lastmod>${lastModified}</lastmod>\n  </url>`;
    }),
  );

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.join('\n')}
</urlset>
`;
}
