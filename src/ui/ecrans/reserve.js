import { html } from '../../../vendor/preact-htm.js';
import { useApp } from '../../contexte.js';
import { potsEnReserve, ordreUtilisation, potConseille, totauxReserve, etatPot, dateLimite, dureesEnVigueur, libelleLimite } from '../../core/lait.js';
import { peutGerer, peutPrendrePot } from '../../core/droits.js';
import { formatDuree } from '../../core/temps.js';
import { EnteteEcran } from '../composants/entete.js';
import { Carte } from '../composants/carte.js';
import { Animal } from '../illustrations/animaux.js';

const pad = (n) => String(n).padStart(2, '0');
const quand = (iso) => { const d = new Date(iso); return `${pad(d.getDate())}/${pad(d.getMonth() + 1)} à ${d.getHours()} h ${pad(d.getMinutes())}`; };

export function texteLimite(pot, maintenant, durees) {
  const etat = etatPot(pot, maintenant, durees);
  if (etat === 'inconnu') return `tiré il y a ${formatDuree(new Date(pot.debut), maintenant)}`;
  if (etat === 'perime') return 'à jeter';
  return `à utiliser ${libelleLimite(dateLimite(pot, durees), maintenant)}`;
}

function LignePot({ pot, conseille }) {
  const { store, membre, maintenant, reglages, executer, toast, naviguer } = useApp();
  const durees = dureesEnVigueur(reglages);
  const etat = etatPot(pot, maintenant, durees);
  const changer = async (patch, message) => {
    const avant = pot.donnees;
    await executer(store.modifierEvenement(pot.id, { donnees: patch }));
    toast(message, { annuler: () => executer(store.modifierEvenement(pot.id, { donnees: avant })) });
  };
  const parent = peutGerer(membre);
  const couleur = etat === 'perime' || etat === 'bientot' ? 'var(--alerte)' : 'var(--texte-doux)';
  return html`<div class="encadre pile" style="gap:8px">
    <div class="rangee-espacee">
      <p><span class="chiffre" style="font-size:28px">${pot.donnees.ml}</span> <strong class="doux">ml</strong></p>
      ${conseille ? html`<span class="etiquette-badge">À utiliser en premier</span>` : null}
    </div>
    <p class="petit doux">Tiré le ${quand(pot.debut)}${pot.donnees.statut === 'decongele' ? ` · décongelé le ${quand(pot.donnees.decongele_le)}` : ''}</p>
    <p style=${`font-weight: 600;color:${couleur}`}>${texteLimite(pot, maintenant, durees)}</p>
    <div class="rangee" style="flex-wrap:wrap;gap:8px">
      ${parent && pot.donnees.statut === 'congelateur' && etat !== 'perime' ? html`<button type="button" class="bouton" onClick=${() => changer({ statut: 'decongele', decongele_le: new Date().toISOString() }, 'Pot mis à décongeler au frigo')}>Décongeler</button>` : null}
      ${peutPrendrePot(membre) && pot.donnees.statut !== 'congelateur' && etat !== 'perime' ? html`<button type="button" class="bouton" onClick=${() => changer({ statut: 'utilise' }, 'Pot utilisé')}>Utiliser</button>` : null}
      ${parent ? html`<button type="button" class="bouton" onClick=${() => changer({ statut: 'jete' }, 'Pot jeté')}>Jeter</button>` : null}
      ${parent ? html`<button type="button" class="bouton-lien" onClick=${() => naviguer(`/note/${pot.id}`)}>Modifier</button>` : null}
    </div>
  </div>`;
}

export function Reserve() {
  const { store, membre, maintenant, reglages, naviguer } = useApp();
  const durees = dureesEnVigueur(reglages);
  const pots = ordreUtilisation(potsEnReserve(store.evenements()), maintenant, durees);
  const conseille = potConseille(pots, maintenant, durees);
  const { frigoMl, congelateurMl } = totauxReserve(pots);
  const auFrigo = pots.filter((p) => p.donnees.statut !== 'congelateur');
  const auCongelateur = pots.filter((p) => p.donnees.statut === 'congelateur');
  return html`<${EnteteEcran} titre="Réserve de lait" section="repas" animal="ecureuil" />
    <div class="pile-large">
      <div class="rangee" style="gap:12px">
        <div class="encadre" style="flex:1;text-align:center"><p class="petit doux">Au frigo</p><p class="chiffre">${frigoMl}</p><p class="petit doux">ml</p></div>
        <div class="encadre" style="flex:1;text-align:center"><p class="petit doux">Au congélateur</p><p class="chiffre">${congelateurMl}</p><p class="petit doux">ml</p></div>
      </div>
      ${peutGerer(membre) ? html`<button type="button" class="bouton-principal" onClick=${() => naviguer('/tirage')}>Noter un tirage</button>` : null}
      ${pots.length ? null : html`<div class="vide"><${Animal} nom="ecureuil" taille=${88} /><p>La réserve est vide pour l'instant.</p></div>`}
      ${auFrigo.length ? html`<section class="pile"><h2 class="titre-section">Au frigo</h2>${auFrigo.map((p) => html`<${LignePot} key=${p.id} pot=${p} conseille=${conseille?.id === p.id} />`)}</section>` : null}
      ${auCongelateur.length ? html`<section class="pile"><h2 class="titre-section">Au congélateur</h2>${auCongelateur.map((p) => html`<${LignePot} key=${p.id} pot=${p} conseille=${false} />`)}</section>` : null}
      <p class="petit doux">Durées de conservation : ${durees.frigoHeures} h au frigo, ${durees.congelateurMois} mois au congélateur, ${durees.decongeleHeures} h après décongélation, jamais recongelé.
        ${durees.source ? html` Source : <a href=${durees.source.url} target="_blank" rel="noopener">${durees.source.nom}</a>.` : ' Durées réglées par les parents.'}</p>
    </div>`;
}

// La carte de la réserve sur l'accueil.
export function CarteReserve() {
  const { store, maintenant, reglages, naviguer } = useApp();
  const durees = dureesEnVigueur(reglages);
  const pots = potsEnReserve(store.evenements());
  if (!pots.length) return null;
  const { frigoMl, congelateurMl } = totauxReserve(pots);
  const horsCongelo = pots.filter((p) => p.donnees.statut !== 'congelateur');
  const perimes = pots.filter((p) => etatPot(p, maintenant, durees) === 'perime').length;
  const bientot = horsCongelo.filter((p) => etatPot(p, maintenant, durees) === 'bientot');
  const valeur = [frigoMl ? `${frigoMl} ml au frigo` : null, congelateurMl ? `${congelateurMl} ml au congélateur` : null].filter(Boolean).join(' · ');
  const detail = perimes ? `${perimes} pot${perimes > 1 ? 's' : ''} à jeter`
    : bientot.length ? `${bientot.length} pot${bientot.length > 1 ? 's' : ''} à utiliser ${libelleLimite(dateLimite(bientot[0], durees), maintenant)}` : null;
  return html`<${Carte} section="repas" animal="ecureuil" titre="Réserve de lait" valeur=${valeur} detail=${detail}
    alerte=${Boolean(perimes || bientot.length)} onClick=${() => naviguer('/reserve')} />`;
}
