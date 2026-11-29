import { test } from 'node:test';
import assert from 'node:assert/strict';
import { correspond } from '../src/core/routage.js';

test('correspond : chemin exact, paramètres, refus', () => {
  assert.deepEqual(correspond('/', '/'), {});
  assert.deepEqual(correspond('/biberon', '/biberon'), {});
  assert.deepEqual(correspond('/note/:id', '/note/abc-123'), { id: 'abc-123' });
  assert.deepEqual(correspond('/sante/:type', '/sante/temperature'), { type: 'temperature' });
  assert.equal(correspond('/biberon', '/tetee'), null);
  assert.equal(correspond('/note/:id', '/note'), null);
  assert.equal(correspond('/', '/biberon'), null);
});
