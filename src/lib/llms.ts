import type { Project, ProjectStatus } from '../data/projects.ts';
import { localizedPath } from './locale.ts';
import { PROFILE_PATH } from './person.ts';
import { mdxToMarkdown } from './plain-text.ts';
import { caseStudyPath } from './project-schema.ts';
import { FORMER_NAME, SITE_AUTHOR, SITE_AUTHOR_FULL_NAME, SITE_HANDLE, SITE_URL } from './site.ts';

type Entry = { title: string; description?: string | undefined; url: string };
type Post = { slug: string; title: string; description: string };
type CaseStudy = { slug: string; title: string; description: string; updated: string };
type ListedProject = Pick<Project, 'slug' | 'name' | 'url' | 'status' | 'oneLiner' | 'stack'>;

export type LlmsInput = {
  posts: readonly Post[];
  projects: readonly ListedProject[];
  studies: readonly CaseStudy[];
  profiles: readonly { label: string; href: string }[];
  contactEmail: string;
};

export type LlmsFullInput = {
  posts: readonly (Post & { date: string; updated?: string | undefined; body: string })[];
  projects: readonly ListedProject[];
  studies: readonly (CaseStudy & { body: string })[];
};

export const FULL_TEXT_PATH = '/llms-full.txt';

const STATUS: Record<ProjectStatus, string> = {
  live: 'live',
  'coming-soon': 'coming soon, not released yet',
};

const link = ({ title, description, url }: Entry) =>
  `- [${title}](${url})${description ? `: ${description}` : ''}`;
const page = (path: string) => `${SITE_URL}${localizedPath(path, 'en')}`;

// A plain-text summary of the site for language models, following the llms.txt convention.
// English, because that is what the convention's readers expect; each page also exists in Portuguese.
export function llmsTxt({ posts, projects, studies, profiles, contactEmail }: LlmsInput): string {
  const sections = [
    `# ${SITE_AUTHOR}`,
    `> ${SITE_AUTHOR} (${SITE_AUTHOR_FULL_NAME}, online as ${SITE_HANDLE}) makes games, apps and AI experiments, and writes and posts about technology. By day he is a senior software engineer at ADP, in Porto Alegre, Brazil.`,
    [
      `He was known online as ${FORMER_NAME} (joaoac.com) until December 2026.`,
      `This is his personal site. Every page exists in Portuguese at ${SITE_URL} and in English under ${SITE_URL}/en.`,
      'He holds a degree in software engineering from PUCRS and is pursuing an MBA in data science, AI and analytics at USP/Esalq.',
      'The tech digest email and the por quê? and alturo apps are in Brazilian Portuguese.',
    ].join(' '),
    '## About',
    [
      link({
        title: 'Profile',
        description: 'who he is, where he has worked and what he studied',
        url: page(PROFILE_PATH),
      }),
      link({
        title: 'Links',
        description: 'every place to find him, on one page',
        url: page('/links'),
      }),
    ].join('\n'),
    '## Products',
    [
      link({
        title: 'Projects',
        description: 'the products he created, with the decisions behind each one',
        url: page('/projects'),
      }),
      ...projects.flatMap((project) => [
        link({
          title: project.name,
          // The summaries describe an app the same way before and after its release.
          description:
            project.status === 'live'
              ? project.oneLiner.en
              : `${STATUS[project.status]}. ${project.oneLiner.en}`,
          url: project.url,
        }),
        ...studies
          .filter((study) => study.slug === project.slug)
          .map((study) =>
            link({
              title: `${project.name}: how it was built`,
              description: study.description,
              url: page(caseStudyPath(study.slug)),
            }),
          ),
      ]),
    ].join('\n'),
    '## Writing',
    [
      link({ title: 'Blog', description: 'all posts', url: page('/blog') }),
      ...posts.map((post) =>
        link({
          title: post.title,
          description: post.description,
          url: page(`/blog/${post.slug}`),
        }),
      ),
    ].join('\n'),
    '## Profiles and contact',
    [
      ...profiles.map(({ label, href }) => link({ title: label, url: href })),
      link({ title: contactEmail, url: `mailto:${contactEmail}` }),
    ].join('\n'),
    // In the convention, "Optional" holds what a reader short of context can skip.
    '## Optional',
    link({
      title: 'Full text',
      description: 'every post and case study listed above, in one markdown file',
      url: `${SITE_URL}${FULL_TEXT_PATH}`,
    }),
  ];
  return `${sections.join('\n\n')}\n`;
}

// The published posts and case studies as one markdown file, from the same mdx the pages render.
// Each text opens with its page, which is the address to cite.
export function llmsFullTxt({ posts, projects, studies }: LlmsFullInput): string {
  const document = (title: string, facts: readonly string[], description: string, body: string) =>
    [
      `## ${title}`,
      facts.map((fact) => `- ${fact}`).join('\n'),
      description,
      mdxToMarkdown(body, 'en'),
    ].join('\n\n');

  const sections = [
    `# ${SITE_AUTHOR}: posts and case studies`,
    `> The full text of what ${SITE_AUTHOR} published in English on ${SITE_URL}. Each text also exists in Portuguese, at the same address without /en. Who he is and what he makes: ${SITE_URL}/llms.txt`,
    ...posts.map((post) =>
      document(
        post.title,
        [
          `page: ${page(`/blog/${post.slug}`)}`,
          `published: ${post.date}`,
          ...(post.updated ? [`updated: ${post.updated}`] : []),
        ],
        post.description,
        post.body,
      ),
    ),
    ...projects.flatMap((project) =>
      studies
        .filter((study) => study.slug === project.slug)
        .map((study) =>
          document(
            study.title,
            [
              `page: ${page(caseStudyPath(study.slug))}`,
              `updated: ${study.updated}`,
              `project: ${project.name}, ${project.url} (${STATUS[project.status]})`,
              `stack: ${project.stack}`,
            ],
            study.description,
            study.body,
          ),
        ),
    ),
  ];
  return `${sections.join('\n\n')}\n`;
}
