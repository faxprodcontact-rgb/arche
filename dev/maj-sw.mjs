// Met à jour la liste des fichiers mis en cache par sw.js : node dev/maj-sw.mjs
import { readdir, stat, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = fileURLToPath(new URL('..', import.meta.url));
async function lister(dossier) {
  const sortie = [];
  for (const nom of (await readdir(join(RACINE, dossier))).sort()) {
    const chemin = `${dossier}/${nom}`;
    if ((await stat(join(RACINE, chemin))).isDirectory()) sortie.push(...await lister(chemin));
    else if (/\.(js|css|woff2|png|svg)$/.test(nom)) sortie.push(chemin);
  }
  return sortie;
}
const fichiers = ['./', './index.html', './manifest.webmanifest',
  ...[...await lister('src'), ...await lister('styles'), ...await lister('vendor'), ...await lister('icons')].map((f) => `./${f}`)];
const sw = await readFile(join(RACINE, 'sw.js'), 'utf8');
const bloc = `const FICHIERS = [\n${fichiers.map((f) => `  '${f}',`).join('\n')}\n];`;
await writeFile(join(RACINE, 'sw.js'), sw.replace(/const FICHIERS = \[[\s\S]*?\];/, bloc));
console.log(`${fichiers.length} fichiers dans sw.js`);
