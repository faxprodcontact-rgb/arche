import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { VERSION } from '../src/version.js';

const sw = await readFile(new URL('../sw.js', import.meta.url), 'utf8').catch(() => '');

test('sw.js porte la même VERSION que src/version.js', () => {
  const m = sw.match(/const VERSION = '([^']+)'/);
  assert.ok(m, 'VERSION absente de sw.js');
  assert.equal(m[1], VERSION);
});

test('sw.js passe par le réseau avant le cache', () => {
  const reseau = sw.search(/fetch\(event\.request/);
  const cache = sw.indexOf('caches.match');
  assert.ok(reseau > -1 && cache > -1, 'fetch et caches.match attendus');
  assert.ok(reseau < cache, 'le réseau doit être essayé avant le cache');
});

test('le manifeste est installable', async () => {
  const m = JSON.parse(await readFile(new URL('../manifest.webmanifest', import.meta.url), 'utf8'));
  assert.equal(m.display, 'standalone');
  assert.equal(m.start_url, './');
  assert.ok(m.icons.some((i) => i.sizes === '512x512'));
  assert.ok(m.icons.some((i) => i.purpose === 'maskable'));
});

import { readdir, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
const RACINE = fileURLToPath(new URL('..', import.meta.url));
async function lister(dossier) {
  const sortie = [];
  for (const nom of await readdir(join(RACINE, dossier))) {
    const chemin = `${dossier}/${nom}`;
    if ((await stat(join(RACINE, chemin))).isDirectory()) sortie.push(...await lister(chemin));
    else if (/\.(js|css|woff2|png|svg)$/.test(nom)) sortie.push(chemin);
  }
  return sortie;
}
test('sw.js met en cache tous les fichiers de l\'appli (pour l\'ouvrir sans réseau)', async () => {
  const attendus = [...await lister('src'), ...await lister('styles'), ...await lister('vendor'), ...await lister('icons')];
  for (const f of attendus) assert.ok(sw.includes(`'./${f}'`), `${f} manque dans la liste du service worker`);
});
