// Le petit portrait du bébé sur l'accueil : son stade selon l'âge, ses mesures, ses dents.

export const APPARENCE_PAR_DEFAUT = { peau: '#f3d2bd', cheveux: '#b5793f', yeux: '#5b86a8', tenue: '#aab3e3' };

export const CHOIX_APPARENCE = {
  peau: [['Très claire', '#f8e0d0'], ['Claire', '#f3d2bd'], ['Dorée', '#e5b48e'], ['Mate', '#c98d67'], ['Brune', '#9a6443'], ['Foncée', '#6b432c']],
  cheveux: [['Blond', '#e9c77b'], ['Châtain clair', '#b5793f'], ['Châtain', '#7c4f2c'], ['Brun', '#4a3022'], ['Noir', '#2a211d'], ['Roux', '#c4612f']],
  yeux: [['Bleus', '#5b86a8'], ['Verts', '#6e8b4e'], ['Noisette', '#8a6a3c'], ['Marron', '#6a4630'], ['Noirs', '#2f2622']],
  tenue: [['Lavande', '#aab3e3'], ['Ciel', '#a8cde0'], ['Sauge', '#b2d0a0'], ['Miel', '#f0d58a'], ['Abricot', '#f1b48a'], ['Lilas', '#d2b6dc']],
};

export function stadeBebe(mois) {
  if (mois < 3) return 'nouveau-ne';
  if (mois < 6) return 'petit';
  if (mois < 12) return 'assis';
  return 'debout';
}

export function mesuresRecentes(evenements) {
  const mesures = evenements.filter((e) => e.type === 'mesure' && !e.supprime_le).sort((a, b) => (a.debut < b.debut ? 1 : -1));
  const derniere = (cle) => mesures.find((m) => m.donnees?.[cle] != null)?.donnees[cle] ?? null;
  return { poids_kg: derniere('poids_kg'), taille_cm: derniere('taille_cm'), tete_cm: derniere('tete_cm') };
}

export function dentsVisibles(presentes) {
  const compter = (machoire) => Math.min(4, [...presentes].filter((c) => c.startsWith(`${machoire}-`)).length);
  return { haut: compter('haut'), bas: compter('bas') };
}
