import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { llmsFullTxt, llmsTxt } from './llms.ts';

const post = { slug: 'first-post', title: 'first post', description: 'what it says.' };
const projects = [
  {
    slug: 'tech-digest',
    name: 'tech digest',
    url: 'https://digest.joaoac.com',
    status: 'live',
    oneLiner: { en: 'links.', 'pt-BR': 'os links.' },
    stack: 'python',
  },
  {
    slug: 'alturo',
    name: 'alturo',
    url: 'https://usealturo.app',
    status: 'coming-soon',
    oneLiner: { en: 'reading.', 'pt-BR': 'leitura.' },
    stack: 'swift',
  },
] as const;
const study = {
  slug: 'tech-digest',
  title: 'tech digest: ranked by code',
  description: 'how it ranks.',
  updated: '2026-12-01',
};

const text = llmsTxt({
  posts: [post],
  projects,
  studies: [study],
  profiles: [{ label: 'linkedin', href: 'https://linkedin.com/in/joaostoll' }],
  contactEmail: 'someone@example.com',
});

describe('llms.txt', () => {
  it('opens with the name and a one-paragraph summary', () => {
    const [heading, , summary] = text.split('\n');
    assert.equal(heading, '# João Stoll');
    assert.match(
      summary ?? '',
      /^> João Stoll \(João Antonio Stoll Coelho, online as ojoaostoll\)/,
    );
    assert.match(summary ?? '', /ADP.*Porto Alegre/);
  });

  it('gives the former name and domain once', () => {
    assert.equal(text.match(/João Coelho/g)?.length, 1);
    assert.equal(text.match(/\(joaoac\.com\)/g)?.length, 1);
  });

  it('links the profile, each product with its case study, and each post', () => {
    assert.match(text, /\[Profile\]\(https:\/\/joaostoll\.com\/en\/experiences\)/);
    assert.match(text, /\[tech digest\]\(https:\/\/digest\.joaoac\.com\): links\./);
    assert.match(text, /\(https:\/\/joaostoll\.com\/en\/projects\/tech-digest\): how it ranks\./);
    assert.match(
      text,
      /\[first post\]\(https:\/\/joaostoll\.com\/en\/blog\/first-post\): what it says\./,
    );
  });

  it('says which products are not released, and links no case study that does not exist', () => {
    assert.match(
      text,
      /\[alturo\]\(https:\/\/usealturo\.app\): coming soon, not released yet\. reading\./,
    );
    assert.doesNotMatch(text, /\/en\/projects\/alturo/);
  });

  it('lists the profiles and the contact address', () => {
    assert.match(text, /^- \[linkedin\]\(https:\/\/linkedin\.com\/in\/joaostoll\)$/m);
    assert.match(text, /^- \[someone@example\.com\]\(mailto:someone@example\.com\)$/m);
  });

  it('every section is a list of links, as the convention asks', () => {
    const [, ...sections] = text.split(/^## .+$/m);
    assert.ok(sections.length > 0);
    for (const line of sections.join('\n').split('\n').filter(Boolean)) {
      assert.match(line, /^- \[[^\]]+\]\([^)\s]+\)(: .+)?$/);
    }
  });
});

describe('llms-full.txt', () => {
  const full = llmsFullTxt({
    posts: [{ ...post, date: '2026-11-07', body: '\nthe whole post.\n' }],
    projects,
    studies: [{ ...study, body: '## the problem\n\ntoo many links.' }],
  });

  it('gives each text its page, its date and its whole body', () => {
    assert.match(
      full,
      /## first post\n\n- page: https:\/\/joaostoll\.com\/en\/blog\/first-post\n- published: 2026-11-07\n\nwhat it says\.\n\nthe whole post\.\n/,
    );
  });

  it('gives a case study the status and stack of its project', () => {
    assert.match(
      full,
      /## tech digest: ranked by code\n\n- page: https:\/\/joaostoll\.com\/en\/projects\/tech-digest\n- updated: 2026-12-01\n- project: tech digest, https:\/\/digest\.joaoac\.com \(live\)\n- stack: python\n\nhow it ranks\.\n\n### the problem\n\ntoo many links\.\n$/,
    );
  });
});
