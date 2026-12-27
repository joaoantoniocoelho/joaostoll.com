import { localizedPath, type Locale } from './locale.ts';
import { LANGUAGE_TAG, PERSON_ID, authorJsonLd } from './person.ts';
import { absoluteUrl } from './seo.ts';
import { SITE_URL } from './site.ts';

export type Crumb = { name: string; url: string };

// Mirrors the "‹ section" link at the top of a page. A node for a @graph, so it has no @context.
export function breadcrumbJsonLd(trail: readonly Crumb[]) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: trail.map((crumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: crumb.name,
      item: crumb.url,
    })),
  };
}

export function postUrl(slug: string, locale: Locale): string {
  return absoluteUrl(localizedPath(`/blog/${slug}`, locale));
}

// The same identifier on the post and on the list of posts, one per language.
export function postId(slug: string, locale: Locale): string {
  return `${postUrl(slug, locale)}#post`;
}

export function blogJsonLd(
  posts: readonly { slug: string; title: string }[],
  name: string,
  locale: Locale,
) {
  const url = absoluteUrl(localizedPath('/blog', locale));
  return {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    '@id': `${url}#blog`,
    url,
    name,
    inLanguage: LANGUAGE_TAG[locale],
    author: { '@id': PERSON_ID },
    isPartOf: { '@id': `${SITE_URL}/#website` },
    blogPost: posts.map((post) => ({
      '@type': 'BlogPosting',
      '@id': postId(post.slug, locale),
      headline: post.title,
      url: postUrl(post.slug, locale),
      author: authorJsonLd(locale),
    })),
  };
}
