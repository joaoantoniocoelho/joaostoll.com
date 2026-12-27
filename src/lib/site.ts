export const SITE_URL = 'https://joaostoll.com';
export const SITE_LAST_UPDATED = '2026-12-27';
export const SITE_NAME = 'joão stoll';
// The public name, the one search results and bylines should show; the others are only aliases.
export const SITE_AUTHOR = 'João Stoll';
export const SITE_AUTHOR_FULL_NAME = 'João Antonio Stoll Coelho';
// The name and handle used until December 2026. They stay in the structured data, llms.txt and one
// sentence of the profile page, so search engines connect the old mentions to the new name.
export const FORMER_NAME = 'João Coelho';
export const FORMER_HANDLE = 'joaoac';
export const SITE_HANDLE = 'ojoaostoll';
export const CONTACT_EMAIL = 'joao@joaostoll.com';

// The digest has its own site; `ref` tells its analytics which part of this site sent the reader.
export function digestUrl(locale: 'en' | 'pt-BR', ref: string, path = ''): string {
  const prefix = locale === 'en' ? '/en' : '';
  return `https://digest.joaoac.com${prefix}${path || (prefix ? '' : '/')}?ref=${ref}`;
}
