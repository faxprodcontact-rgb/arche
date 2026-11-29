import { html, useState } from '../../../vendor/preact-htm.js';
import { useApp } from '../../contexte.js';
import { uuid } from '../../data/uuid.js';
import { demanderStockageDurable } from '../../data/local.js';
import { cleJour } from '../../core/temps.js';
import { Arche } from '../illustrations/arche.js';
import { Vagues } from '../illustrations/decor.js';
import { Animal, ANIMAUX, NOMS_ANIMAUX } from '../illustrations/animaux.js';
import { Pastilles } from '../composants/pastilles.js';
import { lireSauvegarde, fusionner, ErreurSauvegarde } from '../../core/sauvegarde.js';

export function ChoixAnimal({ valeur, onChange, etiquette = 'Son animal' }) {
  return html`<div class="champ"><span class="etiquette">${etiquette}</span>
    <div class="grille-animaux" role="group" aria-label=${etiquette}>
      ${ANIMAUX.map((a) => html`<button type="button" aria-pressed=${valeur === a ? 'true' : 'false'} onClick=${() => onChange(a)}>
        <${Animal} nom=${a} taille=${44} />${NOMS_ANIMAUX[a]}
      </button>`)}
    </div>
  </div>`;
}

// Après la récupération d'une sauvegarde : il ne reste qu'à dire à qui est ce téléphone.
function ChoixTelephone({ parents }) {
  const { store, executer } = useApp();
  const [choix, setChoix] = useState(parents[0].id);
  const valider = async () => {
    await executer(store.enregistrerReglages({ telephone_de: choix, mode_nuit: 'auto', derniere_sauvegarde: null }));
    location.hash = '#/';
  };
  return html`<main class="page pile-large" style="padding-top:24px">
    <div style="text-align:center" class="pile"><div class="tangue" style="width:200px;margin:0 auto"><${Arche} taille=${200} /></div><${Vagues} />
      <h1>Sauvegarde récupérée</h1><p class="doux">Il ne reste qu'une question.</p></div>
    <section class="encadre pile">
      <${Pastilles} etiquette="Ce téléphone est celui de" valeur=${choix} onChange=${setChoix} options=${parents.map((p) => ({ valeur: p.id, libelle: p.nom_affiche }))} />
    </section>
    <button type="button" class="bouton-principal" onClick=${valider}>Commencer</button>
  </main>`;
}

function RecupererAuDemarrage() {
  const { store, executer } = useApp();
  const [erreur, setErreur] = useState(null);
  async function recuperer(e) {
    const fichier = e.currentTarget.files?.[0];
    e.currentTarget.value = '';
    if (!fichier) return;
    try {
      const { donnees } = lireSauvegarde(await fichier.text());
      await executer(store.remplacerTout(fusionner(store.etat(), donnees)));
    } catch (err) {
      setErreur(err instanceof ErreurSauvegarde ? err.message : 'Impossible de lire ce fichier.');
    }
  }
  return html`<section class="encadre pile">
    <h2>Un deuxième téléphone ?</h2>
    <p class="doux">Si l'appli est déjà installée sur le téléphone de l'autre parent, récupérez sa sauvegarde ici pour garder les mêmes notes.</p>
    <label class="bouton" style="display:grid;place-items:center;cursor:pointer">Récupérer une sauvegarde
      <input type="file" accept=".json,application/json" class="visuellement-cache" onChange=${recuperer} /></label>
    ${erreur ? html`<p class="erreur" role="alert">${erreur}</p>` : null}
  </section>`;
}

// Fait une seule fois, par l'ami, en installant l'appli sur le téléphone d'un parent.
export function PremierLancement() {
  const { store } = useApp();
  const existants = store.etat().enfant ? store.membresActifs().filter((m) => m.role === 'parent') : [];
  return existants.length ? html`<${ChoixTelephone} parents=${existants} />` : html`<${Formulaire} />`;
}

function Formulaire() {
  const { store, executer } = useApp();
  const [prenom, setPrenom] = useState('');
  const [naissance, setNaissance] = useState('');
  const [sexe, setSexe] = useState('M');
  const [p1, setP1] = useState({ id: uuid(), nom: '', animal: 'lion' });
  const [p2, setP2] = useState({ id: uuid(), nom: '', animal: 'lionne' });
  const [telephone, setTelephone] = useState(null);
  const [erreur, setErreur] = useState(null);

  const parents = [p1, p2].filter((p) => p.nom.trim());
  const aujourdhui = cleJour(new Date());

  async function commencer() {
    if (!prenom.trim()) return setErreur('Écrivez le prénom du bébé.');
    if (!naissance || naissance > aujourdhui) return setErreur('Choisissez une date de naissance valide.');
    if (!p1.nom.trim()) return setErreur('Écrivez le prénom d\'au moins un parent.');
    const proprietaire = parents.find((p) => p.id === telephone) ?? parents[0];
    await executer((async () => {
      await store.enregistrerEnfant({ id: uuid(), prenom: prenom.trim(), date_naissance: naissance, sexe });
      for (const p of parents) {
        await store.enregistrerMembre({ id: p.id, nom_affiche: p.nom.trim(), lien: 'Parent', animal: p.animal, role: 'parent', parties_visibles: [], peut_noter: true });
      }
      await store.enregistrerReglages({
        consignes_garde: '', durees_lait: null, priere_du_soir: true, telephone_de: proprietaire.id,
        mode_nuit: 'auto', derniere_sauvegarde: null,
      });
    })());
    demanderStockageDurable();
    location.hash = '#/';
  }

  return html`<main class="page pile-large" style="padding-top:24px">
    <div style="text-align:center" class="pile">
      <div class="tangue" style="width:200px;margin:0 auto"><${Arche} taille=${200} /></div>
      <${Vagues} />
      <h1>Bienvenue à bord</h1>
      <p class="doux">Quelques informations pour préparer l'arche. Tout se modifie plus tard dans les réglages.</p>
    </div>

    <section class="encadre pile">
      <h2>Le bébé</h2>
      <label class="champ"><span>Son prénom</span>
        <input type="text" autocomplete="off" value=${prenom} onInput=${(e) => setPrenom(e.currentTarget.value)} /></label>
      <label class="champ"><span>Sa date de naissance</span>
        <input type="date" value=${naissance} max=${aujourdhui} onInput=${(e) => setNaissance(e.currentTarget.value)} /></label>
      <${Pastilles} etiquette="C'est" valeur=${sexe} onChange=${setSexe}
        options=${[{ valeur: 'M', libelle: 'Un garçon' }, { valeur: 'F', libelle: 'Une fille' }]} />
    </section>

    <section class="encadre pile">
      <h2>Premier parent</h2>
      <label class="champ"><span>Prénom</span>
        <input type="text" autocomplete="off" value=${p1.nom} onInput=${(e) => setP1({ ...p1, nom: e.currentTarget.value })} /></label>
      <${ChoixAnimal} valeur=${p1.animal} onChange=${(a) => setP1({ ...p1, animal: a })} />
    </section>

    <section class="encadre pile">
      <h2>Second parent <span class="doux petit">(facultatif)</span></h2>
      <label class="champ"><span>Prénom</span>
        <input type="text" autocomplete="off" value=${p2.nom} onInput=${(e) => setP2({ ...p2, nom: e.currentTarget.value })} /></label>
      <${ChoixAnimal} valeur=${p2.animal} onChange=${(a) => setP2({ ...p2, animal: a })} />
    </section>

    ${parents.length > 1 ? html`<section class="encadre pile">
      <${Pastilles} etiquette="Ce téléphone est celui de" valeur=${telephone ?? parents[0].id} onChange=${setTelephone}
        options=${parents.map((p) => ({ valeur: p.id, libelle: p.nom.trim() }))} />
      <p class="petit doux">Les notes prises sur ce téléphone seront signées de ce prénom.</p>
    </section>` : null}

    ${erreur ? html`<p class="erreur" role="alert">${erreur}</p>` : null}
    <button type="button" class="bouton-principal" onClick=${commencer}>Commencer</button>
    <${RecupererAuDemarrage} />
  </main>`;
}
