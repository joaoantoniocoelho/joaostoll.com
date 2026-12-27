import type { Project } from '../data/projects.ts';
import { localizedPath, type Locale } from './locale.ts';
import { LANGUAGE_TAG, PERSON_ID } from './person.ts';
import { absoluteUrl } from './seo.ts';
import { SITE_URL } from './site.ts';
import { ui } from './ui.ts';

export function caseStudyPath(slug: string): string {
  return `/projects/${slug}`;
}

// The same identifier in both languages: each product is one thing, described twice.
export function projectId(slug: string): string {
  return `${SITE_URL}/projects#${slug}`;
}

// The projects that are games, a more exact type than an app.
const GAMES: Record<string, { genre: Record<Locale, string> }> = {
  'dono-da-pista': { genre: { en: 'racing', 'pt-BR': 'corrida' } },
};

// Google shows no rich result for a VideoGame alone, so the game keeps its application type too:
// https://developers.google.com/search/docs/appearance/structured-data/software-app
function kindJsonLd(project: Project, locale: Locale) {
  const game = GAMES[project.slug];
  if (project.kind === 'ios') return { '@type': 'MobileApplication', operatingSystem: 'iOS' };
  if (!game) return { '@type': 'WebApplication', operatingSystem: 'Any' };
  return {
    '@type': ['VideoGame', 'WebApplication'],
    operatingSystem: 'Any',
    applicationCategory: 'GameApplication',
    genre: game.genre[locale],
  };
}

// The product as its own page describes it. No price, rating or availability on purpose: two of the
// apps are not released, and those fields would have to be invented. No language either: the page
// exists in two, but the iphone apps speak only portuguese.
export function projectJsonLd(project: Project, locale: Locale) {
  return {
    ...kindJsonLd(project, locale),
    '@id': projectId(project.slug),
    name: project.name,
    url: project.url,
    author: { '@id': PERSON_ID },
    creator: { '@id': PERSON_ID },
    mainEntityOfPage: absoluteUrl(localizedPath(caseStudyPath(project.slug), locale)),
  };
}

// The projects page also shows what each product is, in one sentence.
export function projectsJsonLd(projects: readonly Project[], locale: Locale) {
  const url = absoluteUrl(localizedPath('/projects', locale));
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': `${url}#page`,
    url,
    name: ui[locale].nav.projects,
    inLanguage: LANGUAGE_TAG[locale],
    isPartOf: { '@id': `${SITE_URL}/#website` },
    author: { '@id': PERSON_ID },
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: projects.length,
      itemListElement: projects.map((project, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        item: { ...projectJsonLd(project, locale), description: project.oneLiner[locale] },
      })),
    },
  };
}
