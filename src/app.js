// L'appli : routes, contexte, mode nuit, messages, aperçu « voir comme ».
import { html, useState, useEffect, useCallback } from '../vendor/preact-htm.js';
import { AppContext, dateForcee } from './contexte.js';
import { trouverRoute } from './routes.js';
import { estModeNuit } from './core/nuit.js';
import { sommeilEnCours } from './core/sommeil.js';
import { Colombe, ArcEnCiel } from './ui/illustrations/decor.js';
import { Animal } from './ui/illustrations/animaux.js';
import { ErreurStockage } from './data/local.js';
import { ErreurReseau, ErreurServeur } from './data/supabase.js';
import { EcranConnexion } from './ui/ecrans/connexion.js';
import { ArcheSurLEau } from './ui/illustrations/scene.js';
import { PremierLancement } from './ui/ecrans/premier-lancement.js';
import { BarreAjout } from './ui/composants/barre-ajout.js';
import { Menu } from './ui/composants/menu.js';
import { Toast } from './ui/composants/toast.js';

const cheminActuel = () => location.hash.replace(/^#/, '') || '/';

const lireMembre = () => { try { return globalThis.localStorage.getItem('arche:membre'); } catch { return null; } };

export function App({ store, client = null, synchro = null }) {
  // Carnet partagé : « verif » au démarrage, « rejoindre » sans code valide, « ok » une fois relié.
  const [connexion, setConnexion] = useState(client ? (lireMembre() ? 'ok' : 'verif') : 'local');
  const [etatSynchro, setEtatSynchro] = useState(null);
  const [donnees, setDonnees] = useState(store.etat());
  const [maintenant, setMaintenant] = useState(() => dateForcee() ?? new Date());
  const [chemin, setChemin] = useState(cheminActuel());
  const [message, setMessage] = useState(null);
  const [apercu, setApercu] = useState(null);
  const [erreur, setErreur] = useState(null);
  const [menuOuvert, setMenuOuvert] = useState(false);
  const [fete, setFete] = useState(null);

  // Chaque écriture remet l'heure à jour : une note prise « maintenant » apparaît tout de suite.
  useEffect(() => store.ecouter((d) => { setDonnees(d); if (!dateForcee()) setMaintenant(new Date()); }), []);
  useEffect(() => {
    const changer = () => { setChemin(cheminActuel()); setMenuOuvert(false); window.scrollTo(0, 0); };
    addEventListener('hashchange', changer);
    return () => removeEventListener('hashchange', changer);
  }, []);
  useEffect(() => {
    if (dateForcee()) return undefined;
    const tic = () => setMaintenant(new Date());
    const minuteur = setInterval(tic, 30000);
    const visible = () => document.visibilityState === 'visible' && tic();
    document.addEventListener('visibilitychange', visible);
    return () => { clearInterval(minuteur); document.removeEventListener('visibilitychange', visible); };
  }, []);
  useEffect(() => {
    if (!fete) return undefined;
    const t = setTimeout(() => setFete(null), fete.type === 'colombe' ? 2600 : 3200);
    return () => clearTimeout(t);
  }, [fete]);
  useEffect(() => {
    if (!message) return undefined;
    const t = setTimeout(() => setMessage(null), 5000);
    return () => clearTimeout(t);
  }, [message]);

  const reglages = donnees.reglages ?? {};
  const nuit = estModeNuit(maintenant, reglages.mode_nuit ?? 'auto');
  useEffect(() => {
    document.documentElement.dataset.nuit = nuit ? '1' : '0';
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', nuit ? '#121a31' : '#f8f1e4');
  }, [nuit]);

  const executer = useCallback(async (promesse) => {
    try {
      const r = await promesse;
      setErreur(null);
      return r;
    } catch (err) {
      if (err instanceof ErreurStockage) { setErreur(err.message); return null; }
      throw err;
    }
  }, []);

  useEffect(() => synchro?.ecouter(setEtatSynchro), []);
  // Ce téléphone n'est plus relié au carnet (membre retiré, carnet supprimé) : on repart de zéro.
  const reinitialiser = async () => {
    client.oublierSession();
    for (const cle of ['arche:membre', 'arche:attente', 'arche:dernier-recu']) globalThis.localStorage.removeItem(cle);
    await store.remplacerTout({ enfant: null, membres: [], evenements: [], reglages: null });
    setConnexion('verif');
  };
  const nonRelie = (err) => err instanceof ErreurServeur && [401, 403].includes(err.statut);

  useEffect(() => {
    if (!client) return undefined;
    if (connexion === 'ok') {
      const arreter = synchro.demarrer();
      // Toujours relié ? (un membre retiré perd l'accès)
      client.lire('appareils', 'select=membre_id').then((lignes) => {
        if (!lignes.length) reinitialiser();
      }).catch((err) => { if (nonRelie(err)) reinitialiser(); });
      return arreter;
    }
    if (connexion === 'verif') {
      client.assurerSession()
        .then(() => client.lire('appareils', 'select=membre_id'))
        .then(async (lignes) => {
          if (!lignes.length) {
            // Pas relié : un ancien carnet resté sur le téléphone ne doit pas être remis en ligne par erreur.
            if (lireMembre()) return reinitialiser();
            return setConnexion('rejoindre');
          }
          globalThis.localStorage.setItem('arche:membre', lignes[0].membre_id);
          if (store.etat().reglages?.telephone_de !== lignes[0].membre_id) await store.enregistrerReglages({ telephone_de: lignes[0].membre_id });
          setConnexion('ok');
        })
        .catch((err) => {
          if (nonRelie(err)) return reinitialiser();
          setConnexion(err instanceof ErreurReseau && store.etat().enfant ? 'ok' : 'rejoindre');
        });
    }
    return undefined;
  }, [connexion]);

  const relie = (membreId) => { globalThis.localStorage.setItem('arche:membre', membreId); setConnexion('ok'); location.hash = '#/'; };
  const contexteDeBase = { store, executer, maintenant, client, synchro };
  if (connexion === 'verif') {
    return html`<main class="page" style="padding-top:80px;text-align:center"><${ArcheSurLEau} taille=${180} /><p class="doux" style="margin-top:16px">Connexion au carnet…</p></main>`;
  }
  if (connexion === 'rejoindre') {
    return html`<${AppContext.Provider} value=${contexteDeBase}><${EcranConnexion} onConnecte=${relie} /><//>`;
  }

  const membres = donnees.membres ?? [];
  const moi = membres.find((m) => m.id === reglages.telephone_de && !m.retire_le) ?? null;
  if (!donnees.enfant || !moi) {
    return html`<${AppContext.Provider} value=${contexteDeBase}><${PremierLancement} /><//>`;
  }

  const membre = (apercu && membres.find((m) => m.id === apercu)) || moi;
  const naviguer = (r) => { location.hash = `#${r}`; };
  const toast = (texte, options = {}) => setMessage({ texte, ...options, cle: Date.now() });
  const route = trouverRoute(chemin);
  // Une partie cachée ou un droit absent : un message, même si on tape l'adresse à la main.
  const autorise = !route.garde || route.garde(membre, route.params);
  const Ecran = autorise ? route.ecran : Interdit;

  const valeur = {
    store, donnees, enfant: donnees.enfant, reglages, membres, membre, moi, maintenant, client, synchro, etatSynchro,
    naviguer, toast, executer, apercu, setApercu, ouvrirMenu: () => setMenuOuvert(true),
    celebrer: (type = 'colombe') => setFete({ type, cle: Date.now() }),
  };
  const nomApercu = apercu ? membre?.nom_affiche : null;

  return html`<${AppContext.Provider} value=${valeur}>
    ${apercu ? html`<div class="bandeau bandeau-apercu" role="status">
      <span>Vous voyez l'appli comme ${nomApercu}</span>
      <button type="button" onClick=${() => { setApercu(null); naviguer('/famille'); }}>Revenir</button>
    </div>` : null}
    ${erreur ? html`<div class="bandeau bandeau-erreur" role="alert">
      <span>${erreur}</span><button type="button" onClick=${() => setErreur(null)}>Fermer</button>
    </div>` : null}
    <main class="page"><${Ecran} key=${chemin} ...${route.params} /></main>
    ${route.saisie && autorise ? null : html`<${BarreAjout} surAccueil=${chemin === '/'} dodoEnCours=${Boolean(sommeilEnCours(store.evenements()))} />`}
    ${message ? html`<${Toast} key=${message.cle} ...${message} onFermer=${() => setMessage(null)} />` : null}
    ${menuOuvert ? html`<${Menu} onFermer=${() => setMenuOuvert(false)} />` : null}
    ${fete ? html`<${Fete} key=${fete.cle} type=${fete.type} />` : null}
  <//>`;
}

function Interdit() {
  return html`<div class="vide" style="padding-top:64px"><${Animal} nom="tortue" taille=${88} />
    <p>Cette partie n'est pas ouverte pour vous. Les parents peuvent changer cela dans les réglages.</p>
    <a class="bouton" href="#/" style="display:inline-grid;place-items:center;text-decoration:none">Retour à l'accueil</a></div>`;
}

// Les petites fêtes passent en arrière-plan : elles ne bloquent jamais l'écran.
function Fete({ type }) {
  if (type === 'colombe') {
    return html`<div class="fete-calque" aria-hidden="true">
      <div style="position:absolute;top:28%;left:0;animation:vol 2.4s ease-in-out both"><${Colombe} taille=${72} /></div>
    </div>`;
  }
  const defile = ['lion', 'lionne', 'girafe', 'elephant', 'agneau', 'brebis', 'ourson', 'lapin'];
  return html`<div class="fete-calque" aria-hidden="true">
    <div style="position:absolute;top:18%;left:50%;transform:translateX(-50%)"><${ArcEnCiel} taille=${300} anime=${true} /></div>
    <div style="position:absolute;top:38%;left:0;display:flex;gap:8px;animation:defile 3s linear both">
      ${defile.map((a) => html`<${Animal} nom=${a} etat="fete" taille=${46} />`)}
    </div>
  </div>`;
}
