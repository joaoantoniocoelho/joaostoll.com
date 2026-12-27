import { localizedPath, type Locale } from './locale.ts';
import { SITE_URL } from './site.ts';

export const TITLE_SUFFIX = ' | João Stoll';

export const HOME_TITLE = {
  en: 'João Stoll — Software, AI & Technology',
  'pt-BR': 'João Stoll — Software, IA e Tecnologia',
} as const;

export const HOME_DESCRIPTION = {
  en: 'João Stoll tests the future before it becomes routine: games, apps and AI experiments, plus writing about technology. Software engineer from Brazil.',
  'pt-BR':
    'João Stoll testa o futuro antes que vire rotina: jogos, apps, experimentos com IA e textos sobre tecnologia. Engenheiro de software em Porto Alegre.',
} as const;

export function absoluteUrl(path: string): string {
  if (!path || path === '/') return SITE_URL;
  return `${SITE_URL}${path}`;
}

export type Alternate = { hreflang: string; href: string };

// English has no region: with en-US, google would send a reader in London to the x-default page.
export function languageAlternates(path: string): Alternate[] {
  return [
    { hreflang: 'pt-BR', href: absoluteUrl(localizedPath(path, 'pt-BR')) },
    { hreflang: 'en', href: absoluteUrl(localizedPath(path, 'en')) },
    { hreflang: 'x-default', href: absoluteUrl(localizedPath(path, 'pt-BR')) },
  ];
}

// Posts are dated by day. Search engines want a full timestamp with an offset, so the day is
// pinned to its start in Brasília, where the posts are written.
export function publishedAt(date: string): string {
  return `${date}T00:00:00-03:00`;
}

export function pageTitle(title: string): string {
  return title.toLowerCase().includes('joão stoll') ? title : `${title}${TITLE_SUFFIX}`;
}

// Pages without art of their own share the site's image, a portrait beside the name.
const SITE_IMAGE_ALT: Record<Locale, string> = {
  en: 'João Stoll: portrait beside the name',
  'pt-BR': 'João Stoll: retrato ao lado do nome',
};

export function shareImageAlt(title: string, locale: Locale, isSiteImage: boolean): string {
  if (isSiteImage) return SITE_IMAGE_ALT[locale];
  return locale === 'pt-BR' ? `capa: ${title}` : `cover: ${title}`;
}

export function ogLocale(locale: Locale): { locale: string; alternate: string } {
  return locale === 'pt-BR'
    ? { locale: 'pt_BR', alternate: 'en_US' }
    : { locale: 'en_US', alternate: 'pt_BR' };
}
