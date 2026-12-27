import type { APIRoute } from 'astro';
import { projects } from '../data/projects.ts';
import { caseStudiesFor, postsFor } from '../lib/content.ts';
import { llmsTxt } from '../lib/llms.ts';
import { CONTACT_EMAIL } from '../lib/site.ts';
import { SOCIALS } from '../lib/socials.ts';

export const GET: APIRoute = async () => {
  const text = llmsTxt({
    posts: await postsFor('en'),
    projects,
    studies: await caseStudiesFor('en'),
    profiles: SOCIALS,
    contactEmail: CONTACT_EMAIL,
  });
  return new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
