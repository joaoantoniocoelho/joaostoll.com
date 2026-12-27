import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { projects } from '../data/projects.ts';
import { projectJsonLd, projectsJsonLd } from './project-schema.ts';

const bySlug = (slug: string) => {
  const project = projects.find((candidate) => candidate.slug === slug);
  assert.ok(project, `no project called ${slug}`);
  return project;
};

describe('projectJsonLd', () => {
  it('describes the iphone apps as mobile applications', () => {
    const app = projectJsonLd(bySlug('alturo'), 'en');
    assert.equal(app['@type'], 'MobileApplication');
    assert.equal(app.operatingSystem, 'iOS');
    assert.equal(app.url, 'https://usealturo.app');
  });

  it('describes the digest as a web application', () => {
    assert.equal(projectJsonLd(bySlug('tech-digest'), 'en')['@type'], 'WebApplication');
  });

  it('describes dono da pista as a game that is also a web application', () => {
    const game = projectJsonLd(bySlug('dono-da-pista'), 'pt-BR');
    assert.deepEqual(game['@type'], ['VideoGame', 'WebApplication']);
    assert.equal(game.applicationCategory, 'GameApplication');
    assert.equal(game.genre, 'corrida');
  });

  it('credits the person as the creator', () => {
    const app = projectJsonLd(bySlug('porque'), 'pt-BR');
    assert.deepEqual(app.author, { '@id': 'https://joaostoll.com/#person' });
    assert.deepEqual(app.creator, app.author);
  });

  it('keeps one identifier across languages and links the case study of each', () => {
    const english = projectJsonLd(bySlug('porque'), 'en');
    const portuguese = projectJsonLd(bySlug('porque'), 'pt-BR');
    assert.equal(english['@id'], portuguese['@id']);
    assert.equal(english.mainEntityOfPage, 'https://joaostoll.com/en/projects/porque');
    assert.equal(portuguese.mainEntityOfPage, 'https://joaostoll.com/projects/porque');
  });

  it('never states a price, a rating, availability or a language it cannot vouch for', () => {
    for (const project of projects) {
      const keys = Object.keys(projectJsonLd(project, 'en'));
      for (const invented of [
        'offers',
        'aggregateRating',
        'review',
        'datePublished',
        'inLanguage',
      ]) {
        assert.ok(!keys.includes(invented), `${project.slug} states ${invented}`);
      }
    }
  });
});

describe('projectsJsonLd', () => {
  const page = projectsJsonLd(projects, 'en');
  const items = page.mainEntity.itemListElement;

  it('lists every project in the order of the page', () => {
    assert.equal(page.url, 'https://joaostoll.com/en/projects');
    assert.equal(page.mainEntity.numberOfItems, projects.length);
    assert.deepEqual(
      items.map(({ position, item }) => [position, item.name]),
      projects.map((project, index) => [index + 1, project.name]),
    );
  });

  it('says what each one is with the sentence the page shows', () => {
    assert.deepEqual(
      items.map(({ item }) => item.description),
      projects.map((project) => project.oneLiner.en),
    );
  });
});
