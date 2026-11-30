// Une phrase courte pour chaque note : dans l'accueil et le journal.
import { formatDuree } from './temps.js';
import { formatNombre } from './nombres.js';
import { minutesTetee } from './repas.js';

const LAIT = { infantile: 'Lait infantile', maternel: 'Lait maternel' };
const CONTENU = { pipi: 'pipi', caca: 'caca', les_deux: 'pipi et caca' };
const ASPECT = { normal: 'Normal', liquide: 'Liquide', dur: 'Dur', autre: 'Autre aspect' };
const APPRECIATION = { aime: 'A aimé', bof: 'Bof', pas_aime: "N'a pas aimé" };
const LIEU = { frigo: 'Au frigo', congelateur: 'Au congélateur', decongele: 'Décongelé, au frigo', utilise: 'Utilisé', jete: 'Jeté' };
const COTE = { gauche: 'Gauche', droit: 'Droit' };
const majuscule = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const joindre = (...parties) => parties.filter(Boolean).join(' · ');

export function decrire(evt, { libelleDent = (cle) => cle } = {}) {
  const d = evt.donnees ?? {};
  switch (evt.type) {
    case 'biberon': {
      const reste = (d.prepare_ml ?? d.ml) - d.ml;
      return { titre: `Biberon de ${d.ml} ml`, detail: joindre(LAIT[d.lait], reste > 0 ? `${reste} ml laissés` : null, d.note) };
    }
    case 'tetee': {
      if (!evt.fin) return { titre: 'Tétée en cours', detail: d.en_cours ? `Côté ${d.en_cours.cote}` : '' };
      const cotes = (d.segments ?? []).map((s) => s.cote).filter((c, i, a) => a.indexOf(c) === i);
      return { titre: `Tétée de ${minutesTetee(evt)} min`, detail: joindre(cotes.map((c, i) => (i ? c : COTE[c])).join(' puis '), d.note) };
    }
    case 'repas':
      return { titre: `Repas : ${(d.aliments ?? []).map((a) => (d.grammes?.[a] ? `${a} (${formatNombre(d.grammes[a])} g)` : a)).join(', ') || 'solide'}`, detail: joindre(APPRECIATION[d.appreciation], (d.reactions ?? []).length ? `À surveiller : ${d.reactions.join(', ')}` : null, d.note) };
    case 'pot_lait':
      return { titre: `Tirage de ${d.ml} ml`, detail: joindre(LIEU[d.statut], d.note) };
    case 'sommeil':
      if (!evt.fin) return { titre: 'Dodo en cours', detail: d.nuit ? 'Nuit' : 'Sieste' };
      return { titre: `${d.nuit ? 'Nuit' : 'Sieste'} de ${formatDuree(new Date(evt.debut), new Date(evt.fin))}`, detail: d.note ?? '' };
    case 'couche':
      return { titre: `Couche : ${CONTENU[d.contenu] ?? ''}`, detail: joindre(ASPECT[d.aspect], d.note) };
    case 'temperature':
      return { titre: `Température : ${formatNombre(d.celsius)} °C`, detail: d.note ?? '' };
    case 'medicament':
      return { titre: `Médicament : ${d.nom}`, detail: joindre(d.dose, d.note) };
    case 'vaccin':
      return { titre: `Vaccin : ${d.nom}`, detail: d.note ?? '' };
    case 'rendez_vous':
      return { titre: `Rendez-vous${d.motif ? ` : ${d.motif}` : ''}`, detail: d.medecin ?? '' };
    case 'note_sante':
      return { titre: 'Note de santé', detail: d.texte ?? '' };
    case 'mesure':
      return {
        titre: 'Mesure',
        detail: joindre(d.poids_kg != null ? `${formatNombre(d.poids_kg, 2)} kg` : null, d.taille_cm != null ? `${formatNombre(d.taille_cm)} cm` : null, d.tete_cm != null ? `tour de tête ${formatNombre(d.tete_cm)} cm` : null),
      };
    case 'premiere_fois':
      return { titre: majuscule(d.libelle ?? 'Première fois'), detail: d.note ?? '' };
    case 'dent':
      return { titre: 'Nouvelle dent', detail: libelleDent(d.dent) };
    default:
      return { titre: evt.type, detail: '' };
  }
}
