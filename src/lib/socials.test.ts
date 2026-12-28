import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { FOLLOW, handleOf } from './socials.ts';

describe('handleOf', () => {
  it('writes each handle the way its network does', () => {
    assert.deepEqual(FOLLOW.map(handleOf), [
      '@ojoaostoll',
      '@ojoaostoll',
      '@ojoaostoll',
      '@ojoaostoll',
      'in/joaostoll',
    ]);
  });
});
