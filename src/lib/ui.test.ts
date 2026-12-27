import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { projects } from '../data/projects.ts';
import type { Locale } from './locale.ts';
import { ui } from './ui.ts';

const LOCALES: Locale[] = ['pt-BR', 'en'];

// Answer engines quote one sentence out of the page, so the sentence that answers a question has to
// name its subject and hold up without the ones around it.
describe('sentences that answer a question', () => {
  it('the first sentence about joão stoll says who he is and what he makes', () => {
    const answers: Record<Locale, RegExp> = {
      'pt-BR': /^sou o joão stoll, engenheiro de software [^.]*jogos, apps e experimentos com ia\./,
      en: /^i am joão stoll, a software engineer [^.]*games, apps and ai experiments\./,
    };
    for (const locale of LOCALES) assert.match(ui[locale].about.bio, answers[locale]);
  });

  it('the credit on the projects page names every project it is about', () => {
    for (const locale of LOCALES) {
      for (const project of projects) {
        assert.ok(
          ui[locale].projects.creditBefore.includes(project.name),
          `${project.name} is missing from the ${locale} credit`,
        );
      }
    }
  });
});
