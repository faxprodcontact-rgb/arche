import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = fileURLToPath(new URL('..', import.meta.url));
// Données personnelles interdites dans le code publié. La liste vit dans docs/mots-interdits.txt,
// un fichier privé qui n'est jamais publié (un mot par ligne). « saint <prénom> » (nom liturgique) est permis.
const echapper = (t) => t.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
const MOTS = (await readFile(join(RACINE, 'docs/mots-interdits.txt'), 'utf8').catch(() => ''))
  .split('\n').map((m) => m.trim()).filter(Boolean);
const INTERDIT = MOTS.length ? new RegExp(MOTS.map((m) => `(?<!saint )\\b${echapper(m)}\\b`).join('|'), 'i') : null;

async function fichiers(dossier) {
  const sortie = [];
  let noms = [];
  try { noms = await readdir(join(RACINE, dossier)); } catch { return sortie; }
  for (const nom of noms) {
    const chemin = join(dossier, nom);
    if ((await stat(join(RACINE, chemin))).isDirectory()) sortie.push(...await fichiers(chemin));
    else if (/\.(js|css|html|webmanifest|json|svg)$/.test(nom)) sortie.push(chemin);
  }
  return sortie;
}

test('aucun prénom ni date personnelle dans le code publié', { skip: !INTERDIT && 'liste privée absente' }, async () => {
  const { execSync } = await import('node:child_process');
  // Tous les fichiers qui partiront sur GitHub (suivis par git), sauf ce test et les copies de vendor/.
  const liste = execSync('git ls-files', { cwd: RACINE, encoding: 'utf8' }).split('\n')
    .filter((f) => f && !f.startsWith('vendor/') && f !== 'tests/socle.test.js' && !/\.(png|woff2)$/.test(f));
  for (const f of liste) {
    let texte;
    try { texte = await readFile(join(RACINE, f), 'utf8'); } catch { continue; }
    assert.doesNotMatch(texte, INTERDIT, `donnée personnelle trouvée dans ${f}`);
  }
});

test('VERSION est une chaîne de version', async () => {
  const { VERSION } = await import('../src/version.js');
  assert.match(VERSION, /^\d+\.\d+\.\d+$/);
});
