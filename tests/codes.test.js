import { test } from 'node:test';
import assert from 'node:assert/strict';
import { genererCode, normaliserCode, empreinteCode } from '../src/core/codes.js';

test('un code a la forme ARCHE-XXXX-XXXX-XXXX sans caractères ambigus', () => {
  const code = genererCode();
  assert.match(code, /^ARCHE-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}$/);
  assert.notEqual(genererCode(), genererCode());
});

test('normaliserCode ignore tirets, espaces et minuscules', () => {
  assert.equal(normaliserCode(' arche-7k4f 2qxm-9abc '), 'ARCHE7K4F2QXM9ABC');
});

test('empreinteCode donne exactement la même empreinte que la base (empreinte_code)', async () => {
  assert.equal(await empreinteCode('arche-tata-0000-0001'), 'db8d37191ef7bba3385292f869d49658e7c66a86c4558bbfaee615adbb306029');
  assert.equal(await empreinteCode('ARCHE-7K4F-2QXM-9ABC'), 'f332665beb2ccd1b412b251e94167e27bfe506c8b32bb4bbf196e70a15dc8ded');
});
