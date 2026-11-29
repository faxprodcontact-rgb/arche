// La diversification : les aliments courants, et ceux que le bébé a déjà goûtés.

export const FAMILLES = [
  { cle: 'legumes', libelle: 'Légumes' },
  { cle: 'fruits', libelle: 'Fruits' },
  { cle: 'feculents', libelle: 'Féculents' },
  { cle: 'proteines', libelle: 'Viandes, poissons' },
  { cle: 'oeufs', libelle: 'Œufs' },
  { cle: 'laitages', libelle: 'Laitages' },
];

const liste = (famille, noms) => noms.map((nom) => ({ nom, famille }));

export const ALIMENTS = [
  ...liste('legumes', ['carotte', 'courgette', 'haricot vert', 'potiron', 'butternut', 'patate douce', 'petit pois', 'brocoli',
    'chou-fleur', 'épinard', 'poireau', 'panais', 'betterave', 'artichaut', 'aubergine', 'tomate', 'fenouil', 'avocat', 'navet', 'céleri']),
  ...liste('fruits', ['pomme', 'poire', 'banane', 'pêche', 'abricot', 'prune', 'mangue', 'fraise', 'framboise', 'myrtille',
    'melon', 'kiwi', 'clémentine', 'cerise', 'figue']),
  ...liste('feculents', ['pomme de terre', 'riz', 'semoule', 'pâtes', 'quinoa', 'lentilles corail', 'polenta', 'pain', 'flocons d\'avoine']),
  ...liste('proteines', ['poulet', 'dinde', 'bœuf', 'veau', 'jambon blanc', 'agneau', 'cabillaud', 'saumon', 'colin', 'truite']),
  ...liste('oeufs', ['jaune d\'œuf', 'œuf entier']),
  ...liste('laitages', ['yaourt', 'petit-suisse', 'fromage blanc', 'emmental', 'beurre', 'crème fraîche']),
];

export const REACTIONS = [
  { cle: 'rougeurs', libelle: 'Rougeurs' },
  { cle: 'boutons', libelle: 'Boutons' },
  { cle: 'ventre', libelle: 'Mal au ventre' },
  { cle: 'vomissement', libelle: 'Vomissement' },
  { cle: 'autre', libelle: 'Autre' },
];

export const normaliser = (nom) => nom.trim().toLowerCase();

export function alimentsDecouverts(evenements) {
  const repas = evenements
    .filter((e) => e.type === 'repas' && !e.supprime_le)
    .sort((a, b) => (a.debut < b.debut ? -1 : 1));
  const parNom = new Map();
  for (const r of repas) {
    for (const brut of r.donnees?.aliments ?? []) {
      const nom = normaliser(brut);
      const fiche = parNom.get(nom) ?? { nom, premiereFois: new Date(r.debut), derniereAppreciation: null, reactions: [] };
      fiche.derniereAppreciation = r.donnees.appreciation ?? fiche.derniereAppreciation;
      for (const x of r.donnees.reactions ?? []) if (!fiche.reactions.includes(x)) fiche.reactions.push(x);
      parNom.set(nom, fiche);
    }
  }
  return [...parNom.values()].sort((a, b) => a.premiereFois - b.premiereFois);
}
