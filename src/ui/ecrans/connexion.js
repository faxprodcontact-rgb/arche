import { html, useState, useEffect } from '../../../vendor/preact-htm.js';
import { useApp } from '../../contexte.js';
import { versLigne } from '../../core/synchro.js';
import { fusionner } from '../../core/sauvegarde.js';
import { ErreurReseau } from '../../data/supabase.js';
import { ArcheSurLEau } from '../illustrations/scene.js';
import { PremierLancement } from './premier-lancement.js';

const messageErreur = (err) => (err instanceof ErreurReseau
  ? "Pas de réseau pour l'instant. Réessayez dans un moment."
  : /Code inconnu/.test(err.message) ? 'Ce code ne marche pas. Vérifiez-le, ou demandez-en un nouveau aux parents.'
    : `Une erreur est survenue : ${err.message}`);

// Rejoindre le carnet partagé avec un code, ou le créer depuis le premier téléphone.
export function EcranConnexion({ onConnecte }) {
  const { store, client, synchro } = useApp();
  const [carnetExiste, setCarnetExiste] = useState(null);
  const [etape, setEtape] = useState('choix');
  const [code, setCode] = useState('');
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState(null);
  const donneesLocales = store.etat();
  const carnetLocal = Boolean(donneesLocales.enfant && donneesLocales.reglages?.telephone_de);

  const verifier = async () => {
    setErreur(null);
    try {
      await client.assurerSession();
      setCarnetExiste(await client.rpc('carnet_existe'));
    } catch (err) { setErreur(messageErreur(err)); }
  };
  useEffect(() => { verifier(); }, []);

  async function faire(action) {
    setOccupe(true);
    setErreur(null);
    try { await action(); } catch (err) { setErreur(messageErreur(err)); } finally { setOccupe(false); }
  }

  // Le premier téléphone met son carnet en ligne (créé à l'instant, ou déjà rempli).
  const mettreEnLigne = () => faire(async () => {
    const d = store.etat();
    const parents = store.membresActifs().filter((m) => m.role === 'parent');
    await client.assurerSession();
    await client.rpc('creer_carnet', { enfant: versLigne('enfants', d.enfant), parents: parents.map((p) => versLigne('membres', p)), moi: d.reglages.telephone_de });
    synchro.toutMettreEnFile();
    await synchro.synchroniser();
    onConnecte(d.reglages.telephone_de);
  });

  // Un autre téléphone rejoint avec son code ; ses éventuelles notes locales sont gardées et envoyées.
  const rejoindre = () => faire(async () => {
    await client.assurerSession();
    const membreId = await client.rpc('rejoindre', { code });
    const local = store.etat();
    await store.remplacerTout({ enfant: null, membres: [], evenements: [], reglages: null });
    globalThis.localStorage?.removeItem('arche:dernier-recu');
    await synchro.tirer();
    if (local.enfant && local.evenements.length) {
      await store.remplacerTout(fusionner(store.etat(), { ...local, reglages: null }));
      synchro.toutMettreEnFile();
    }
    await store.enregistrerReglages({ telephone_de: membreId, mode_nuit: local.reglages?.mode_nuit ?? 'auto' });
    await synchro.synchroniser();
    onConnecte(membreId);
  });

  if (etape === 'creation') {
    return html`<${PremierLancement} apresCreation=${mettreEnLigne} />`;
  }

  return html`<main class="page pile-large" style="padding-top:24px">
    <div style="text-align:center" class="pile">
      <${ArcheSurLEau} taille=${200} />
      <h1>Bienvenue à bord</h1>
      <p class="doux">Le carnet est partagé entre les téléphones de la famille.</p>
    </div>

    ${etape === 'code' || carnetExiste ? html`<section class="encadre pile">
      <h2>J'ai un code</h2>
      <p class="doux">Tapez le code reçu des parents, par exemple ARCHE-7K4F-2QXM-9ABC. On ne le demande qu'une fois.</p>
      <label class="champ"><span>Code d'accès</span>
        <input type="text" autocomplete="one-time-code" autocapitalize="characters" spellcheck="false" value=${code}
          onInput=${(e) => setCode(e.currentTarget.value)} placeholder="ARCHE-…" /></label>
      <button type="button" class="bouton-principal" disabled=${occupe || code.replace(/[^A-Za-z0-9]/g, '').length < 10} onClick=${rejoindre}>Rejoindre le carnet</button>
    </section>` : null}

    ${carnetExiste === false ? html`<section class="encadre pile">
      <h2>Premier téléphone</h2>
      ${carnetLocal
        ? html`<p class="doux">Ce téléphone a déjà un carnet. Mettez-le en ligne pour le partager avec l'autre parent et la famille.</p>
          <button type="button" class="bouton-principal" disabled=${occupe} onClick=${mettreEnLigne}>Mettre ce carnet en ligne</button>`
        : html`<p class="doux">Personne n'a encore créé le carnet. Commencez ici, puis donnez un code à l'autre parent.</p>
          <button type="button" class="bouton-principal" disabled=${occupe} onClick=${() => setEtape('creation')}>Créer le carnet</button>`}
      ${etape === 'code' ? null : html`<button type="button" class="bouton-lien" onClick=${() => setEtape('code')}>J'ai déjà un code</button>`}
    </section>` : null}

    ${carnetExiste === null && !erreur ? html`<p class="doux" style="text-align:center">Connexion…</p>` : null}
    ${erreur ? html`<p class="erreur" role="alert">${erreur}</p>
      ${carnetExiste === null ? html`<button type="button" class="bouton" onClick=${verifier}>Réessayer</button>` : null}` : null}
  </main>`;
}
