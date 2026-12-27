// Every address that is not in use: the www variant, and the hosts of joaoac.com, which moved to
// joaostoll.com host by host in December 2026. Each answers with one permanent redirect straight to the
// final URL. These have to stay up for as long as joaoac.com is registered.
const SITE_HOST = 'joaostoll.com';
const DIGEST_HOST = 'digest.joaostoll.com';
const LINKS_HOST = 'me.joaostoll.com';

const DIGEST_HOSTS = new Set(['digest.joaoac.com', 'www.digest.joaoac.com']);

// The links page has a short address of its own; the other paths there always belonged to the site.
const LINKS_HOSTS = new Set(['me.joaoac.com', 'www.me.joaoac.com']);
const LINKS_PATHS: Record<string, string> = {
  '/': '/',
  '/links': '/',
  '/en': '/en',
  '/en/links': '/en',
};

// Pages that public/_redirects also moves, resolved here so an old link takes one hop, not two, and
// the share image the site had before each page got its own.
const MOVED_PATHS: Record<string, string> = {
  '/about': '/experiences',
  '/en/about': '/en/experiences',
  '/og.png': '/og/site.png',
};

function cleanPath(pathname: string): string {
  // Portuguese lived under /pt-BR before it became the unprefixed language.
  return pathname.replace(/^\/pt-BR(?=\/|$)/, '').replace(/\/+$/, '') || '/';
}

export function targetUrl(requestUrl: string): string {
  const url = new URL(requestUrl);
  if (DIGEST_HOSTS.has(url.hostname)) {
    return `https://${DIGEST_HOST}${url.pathname}${url.search}`;
  }
  const path = cleanPath(url.pathname);
  const linksPath = LINKS_HOSTS.has(url.hostname) ? LINKS_PATHS[path] : undefined;
  if (linksPath) return `https://${LINKS_HOST}${linksPath}${url.search}`;
  return `https://${SITE_HOST}${MOVED_PATHS[path] ?? path}${url.search}`;
}

export default {
  fetch(request: Request): Response {
    // 301 because Search Console's change of address tool looks for that status.
    return Response.redirect(targetUrl(request.url), 301);
  },
};
