export const SITE_URL = 'https://joaostoll.com';
export const SITE_LAST_UPDATED = '2026-12-27';
export const SITE_NAME = 'joão stoll';
// The public name, and the only one the site uses.
export const SITE_AUTHOR = 'João Stoll';
export const SITE_HANDLE = 'ojoaostoll';
export const CONTACT_EMAIL = 'joao@joaostoll.com';

// The digest has its own site; `ref` tells its analytics which part of this site sent the reader.
export function digestUrl(locale: 'en' | 'pt-BR', ref: string, path = ''): string {
  const prefix = locale === 'en' ? '/en' : '';
  return `https://digest.joaostoll.com${prefix}${path || (prefix ? '' : '/')}?ref=${ref}`;
}
