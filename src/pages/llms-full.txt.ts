import type { APIRoute } from 'astro';
import { projects } from '../data/projects.ts';
import { caseStudiesFor, postsFor } from '../lib/content.ts';
import { llmsFullTxt } from '../lib/llms.ts';

// `body` is the mdx source of the entry, without its frontmatter.
const withBody = <T extends { entry: { body?: string | undefined } }>(text: T) => ({
  ...text,
  body: text.entry.body ?? '',
});

export const GET: APIRoute = async () => {
  const text = llmsFullTxt({
    posts: (await postsFor('en')).map(withBody),
    projects,
    studies: (await caseStudiesFor('en')).map(withBody),
  });
  return new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
