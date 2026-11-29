// Les premières fois et les 20 dents de lait.

export const MOMENTS_CLASSIQUES = [
  { cle: 'sourire', libelle: 'Premier sourire' },
  { cle: 'rire', libelle: 'Premier éclat de rire' },
  { cle: 'retourne', libelle: 'Se retourne' },
  { cle: 'assis', libelle: 'Tient assis' },
  { cle: 'rampe', libelle: 'Rampe' },
  { cle: 'quatre_pattes', libelle: 'Marche à quatre pattes' },
  { cle: 'debout', libelle: 'Se met debout' },
  { cle: 'premiers_pas', libelle: 'Premiers pas' },
  { cle: 'premier_mot', libelle: 'Premier mot' },
  { cle: 'papa', libelle: 'Dit « papa »' },
  { cle: 'maman', libelle: 'Dit « maman »' },
  { cle: 'coucou', libelle: 'Fait coucou' },
  { cle: 'applaudit', libelle: 'Applaudit' },
  { cle: 'bain', libelle: 'Premier bain' },
  { cle: 'noel', libelle: 'Premier Noël' },
  { cle: 'bapteme', libelle: 'Baptême' },
  { cle: 'nuit_complete', libelle: 'Première nuit complète' },
  { cle: 'cuillere', libelle: 'Première cuillère' },
];

const TYPE_DENT = { 1: 'Incisive centrale', 2: 'Incisive latérale', 3: 'Canine', 4: 'Première molaire', 5: 'Deuxième molaire' };

export const DENTS = ['haut', 'bas'].flatMap((machoire) => ['droite', 'gauche'].flatMap((cote) =>
  [1, 2, 3, 4, 5].map((n) => ({ cle: `${machoire}-${cote}-${n}`, machoire, cote, libelle: `${TYPE_DENT[n]} du ${machoire}, à ${cote}` }))));

export const libelleDent = (cle) => DENTS.find((d) => d.cle === cle)?.libelle ?? cle;

function plusRecentParCle(evenements, type, cleDe) {
  const etat = new Map();
  for (const e of evenements) {
    const cle = e.type === type && !e.supprime_le ? cleDe(e) : null;
    if (!cle) continue;
    const actuel = etat.get(cle);
    if (!actuel || e.modifie_le > actuel.modifie_le) etat.set(cle, e);
  }
  return etat;
}

export const etatPremieres = (evenements) => plusRecentParCle(evenements, 'premiere_fois', (e) => e.donnees?.cle);
export const etatDents = (evenements) => plusRecentParCle(evenements, 'dent', (e) => e.donnees?.dent);
