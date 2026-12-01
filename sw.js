// Service worker : le réseau d'abord (les mises à jour arrivent toutes seules), le cache si pas de réseau.
const VERSION = '1.4.0';
const CACHE = `arche-${VERSION}`;
const DELAI_RESEAU = 4000;

const FICHIERS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './src/app.js',
  './src/config.js',
  './src/contexte.js',
  './src/core/aliments.js',
  './src/core/bebe.js',
  './src/core/codes.js',
  './src/core/descriptions.js',
  './src/core/droits.js',
  './src/core/etiquettes.js',
  './src/core/fetes.js',
  './src/core/graphe.js',
  './src/core/journee.js',
  './src/core/lait.js',
  './src/core/liturgie.js',
  './src/core/nombres.js',
  './src/core/nuit.js',
  './src/core/premieres.js',
  './src/core/repas.js',
  './src/core/routage.js',
  './src/core/sante.js',
  './src/core/sauvegarde.js',
  './src/core/sommeil.js',
  './src/core/stats.js',
  './src/core/synchro.js',
  './src/core/temps.js',
  './src/core/textes-sacres.js',
  './src/core/textes.js',
  './src/core/versets.js',
  './src/data/local.js',
  './src/data/store.js',
  './src/data/supabase.js',
  './src/data/synchro.js',
  './src/data/uuid.js',
  './src/main.js',
  './src/routes.js',
  './src/ui/composants/avatar.js',
  './src/ui/composants/barre-action.js',
  './src/ui/composants/barre-ajout.js',
  './src/ui/composants/bonus.js',
  './src/ui/composants/carte.js',
  './src/ui/composants/champ-nombre.js',
  './src/ui/composants/champ-note.js',
  './src/ui/composants/choix-heure.js',
  './src/ui/composants/courbe.js',
  './src/ui/composants/enregistrement.js',
  './src/ui/composants/entete.js',
  './src/ui/composants/graphe-journee.js',
  './src/ui/composants/histogramme.js',
  './src/ui/composants/horloge.js',
  './src/ui/composants/icones.js',
  './src/ui/composants/ligne-note.js',
  './src/ui/composants/menu.js',
  './src/ui/composants/pastilles.js',
  './src/ui/composants/portrait-bebe.js',
  './src/ui/composants/toast.js',
  './src/ui/composants/zone-suppression.js',
  './src/ui/ecrans/accueil.js',
  './src/ui/ecrans/aliments.js',
  './src/ui/ecrans/biberon.js',
  './src/ui/ecrans/bientot.js',
  './src/ui/ecrans/connexion.js',
  './src/ui/ecrans/couche.js',
  './src/ui/ecrans/croissance.js',
  './src/ui/ecrans/dents.js',
  './src/ui/ecrans/dodo.js',
  './src/ui/ecrans/famille.js',
  './src/ui/ecrans/formulaires.js',
  './src/ui/ecrans/journal.js',
  './src/ui/ecrans/lait.js',
  './src/ui/ecrans/note.js',
  './src/ui/ecrans/plus.js',
  './src/ui/ecrans/premier-lancement.js',
  './src/ui/ecrans/premieres-fois.js',
  './src/ui/ecrans/reglages-lait.js',
  './src/ui/ecrans/reglages.js',
  './src/ui/ecrans/repas-solide.js',
  './src/ui/ecrans/reserve.js',
  './src/ui/ecrans/sante.js',
  './src/ui/ecrans/sauvegarde.js',
  './src/ui/ecrans/stats.js',
  './src/ui/ecrans/tetee.js',
  './src/ui/ecrans/tirage.js',
  './src/ui/illustrations/animaux.js',
  './src/ui/illustrations/arche.js',
  './src/ui/illustrations/bebe.js',
  './src/ui/illustrations/decor.js',
  './src/ui/illustrations/scene.js',
  './src/ui/illustrations/visages.js',
  './src/version.js',
  './styles/animations.css',
  './styles/base.css',
  './styles/composants.css',
  './styles/tokens.css',
  './vendor/fonts/fraunces-soft.woff2',
  './vendor/fonts/nunito.woff2',
  './vendor/preact-htm.js',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/icon-plein.svg',
  './icons/icon.svg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const noms = await caches.keys();
    await Promise.all(noms.filter((n) => n.startsWith('arche-') && n !== CACHE).map((n) => caches.delete(n)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.includes('/dev/')) return;
  event.respondWith((async () => {
    try {
      const reponse = await Promise.race([
        fetch(event.request, { cache: 'no-cache' }), // revalide toujours : les mises à jour arrivent vite
        new Promise((_, refuse) => setTimeout(() => refuse(new Error('lent')), DELAI_RESEAU)),
      ]);
      if (reponse.ok) {
        const copie = reponse.clone();
        caches.open(CACHE).then((c) => c.put(event.request, copie));
      }
      return reponse;
    } catch {
      const enCache = await caches.match(event.request, { ignoreSearch: true });
      if (enCache) return enCache;
      if (event.request.mode === 'navigate') return caches.match('./index.html');
      return Response.error();
    }
  })());
});
