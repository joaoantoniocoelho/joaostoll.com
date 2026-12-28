import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { localizedCaseStudies } from './case-studies.ts';

const entry = (id: string, title: string) => ({
  id,
  data: { title, description: `about ${title}`, updated: '2026-12-01' },
});

const entries = [
  entry('game', 'reading'),
  entry('game.pt-BR', 'leitura'),
  entry('digest', 'questions'),
];

describe('localizedCaseStudies', () => {
  it('returns one study per project, under the project slug', () => {
    const studies = localizedCaseStudies(entries, 'en');
    assert.deepEqual(
      studies.map((study) => [study.slug, study.title]),
      [
        ['game', 'reading'],
        ['digest', 'questions'],
      ],
    );
  });

  it('uses the portuguese text when there is one', () => {
    const [game] = localizedCaseStudies(entries, 'pt-BR');
    assert.equal(game?.title, 'leitura');
    assert.equal(game.slug, 'game');
    assert.equal(game.entry.id, 'game.pt-BR');
  });

  it('falls back to english when a translation is missing', () => {
    const studies = localizedCaseStudies(entries, 'pt-BR');
    assert.equal(studies[1]?.title, 'questions');
  });
});
