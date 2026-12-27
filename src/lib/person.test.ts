import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { PERSON_ID, authorJsonLd, personJsonLd, profilePageJsonLd, profileUrl } from './person.ts';
import { ui } from './ui.ts';

describe('personJsonLd', () => {
  const person = personJsonLd();

  it('uses the public name, with the handle, the full name and the former name as aliases', () => {
    assert.equal(person.name, 'João Stoll');
    assert.deepEqual(person.alternateName, [
      'ojoaostoll',
      'João Antonio Stoll Coelho',
      'João Coelho',
      'joaoac',
    ]);
  });

  it('keeps one stable identifier on the canonical host', () => {
    assert.equal(person['@id'], 'https://joaostoll.com/#person');
    assert.equal(PERSON_ID, person['@id']);
  });

  it('lists every official profile, and only profiles of the person', () => {
    assert.deepEqual(person.sameAs, [
      'https://x.com/ojoaostoll',
      'https://instagram.com/ojoaostoll',
      'https://linkedin.com/in/joaostoll',
      'https://github.com/joaoantoniocoelho',
      'https://www.youtube.com/@ojoaostoll',
    ]);
  });

  it('says what the person works with', () => {
    assert.ok(person.knowsAbout.includes('Artificial Intelligence'));
    assert.equal(person.worksFor.name, 'ADP');
  });
});

describe('profileUrl', () => {
  it('points at the profile page of each language', () => {
    assert.equal(profileUrl('pt-BR'), 'https://joaostoll.com/experiences');
    assert.equal(profileUrl('en'), 'https://joaostoll.com/en/experiences');
  });
});

describe('authorJsonLd', () => {
  it('refers to the same person and links the profile page', () => {
    assert.deepEqual(authorJsonLd('en'), {
      '@type': 'Person',
      '@id': 'https://joaostoll.com/#person',
      name: 'João Stoll',
      url: 'https://joaostoll.com/en/experiences',
    });
  });
});

describe('profilePageJsonLd', () => {
  const page = profilePageJsonLd('pt-BR');

  it('describes the profile page in its own language', () => {
    assert.equal(page['@type'], 'ProfilePage');
    assert.equal(page.url, 'https://joaostoll.com/experiences');
    assert.equal(page.inLanguage, 'pt-BR');
  });

  it('has the person as its main entity', () => {
    assert.equal(page.mainEntity['@id'], PERSON_ID);
    assert.equal(page.mainEntity.name, 'João Stoll');
  });

  it('describes the person with the text of the page, in its language', () => {
    assert.equal(page.mainEntity.description, ui['pt-BR'].about.bio);
    assert.equal(profilePageJsonLd('en').mainEntity.description, ui.en.about.bio);
  });
});
