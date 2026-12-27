// Every address that is not the site itself: the www variant, and the hosts the site had until it
// moved from joaoac.com to joaostoll.com. Each answers with one permanent redirect straight to the
// final URL. These have to stay up for as long as joaoac.com is registered.
const SITE_HOST = 'joaostoll.com';
const DIGEST_HOST = 'digest.joaoac.com';

// me.joaoac.com was the links page under a short address; its other paths belonged to the site.
const LINKS_HOSTS = new Set(['me.joaoac.com', 'www.me.joaoac.com']);
const LINKS_PATHS: Record<string, string> = { '/': '/links', '/en': '/en/links' };

// Pages that public/_redirects also moves, resolved here so an old link takes one hop, not two, and
// the share image the site had before each page got its own.
const MOVED_PATHS: Record<string, string> = {
  '/about': '/experiences',
  '/en/about': '/en/experiences',
  '/og.png': '/og/site.png',
};

function sitePath(host: string, pathname: string): string {
  // Portuguese lived under /pt-BR before it became the unprefixed language.
  const path = pathname.replace(/^\/pt-BR(?=\/|$)/, '').replace(/\/+$/, '') || '/';
  const linksPath = LINKS_HOSTS.has(host) ? LINKS_PATHS[path] : undefined;
  return linksPath ?? MOVED_PATHS[path] ?? path;
}

export function targetUrl(requestUrl: string): string {
  const url = new URL(requestUrl);
  const host = url.hostname;
  if (host === 'www.digest.joaoac.com') return `https://${DIGEST_HOST}${url.pathname}${url.search}`;
  return `https://${SITE_HOST}${sitePath(host, url.pathname)}${url.search}`;
}

export default {
  fetch(request: Request): Response {
    // 301 because Search Console's change of address tool looks for that status.
    return Response.redirect(targetUrl(request.url), 301);
  },
};
