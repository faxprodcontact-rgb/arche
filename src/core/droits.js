// Droits de la famille (§ 2) : des parties visibles + un interrupteur « peut noter quand il garde ».

export const SECTIONS = ['repas', 'sommeil', 'couches', 'sante', 'croissance', 'premieres_fois'];

const SECTION_DU_TYPE = {
  biberon: 'repas', tetee: 'repas', repas: 'repas', pot_lait: 'repas',
  sommeil: 'sommeil',
  couche: 'couches',
  temperature: 'sante', medicament: 'sante', vaccin: 'sante', rendez_vous: 'sante', note_sante: 'sante',
  mesure: 'croissance',
  premiere_fois: 'premieres_fois', dent: 'premieres_fois',
};

export const TYPES_NOTABLES_FAMILLE = ['biberon', 'repas', 'sommeil', 'couche', 'temperature', 'medicament'];
const SECTIONS_POUR_NOTER = ['repas', 'sommeil', 'couches', 'sante'];

export const PRESETS = {
  nouvelles: { parties_visibles: ['repas', 'sommeil', 'croissance', 'premieres_fois'], peut_noter: false },
  garde: { parties_visibles: [...SECTIONS], peut_noter: true },
};

export const sectionDuType = (type) => SECTION_DU_TYPE[type];
const estParent = (m) => m?.role === 'parent';

export const peutGerer = (membre) => estParent(membre);

export function peutVoir(membre, section) {
  if (estParent(membre)) return true;
  return Boolean(membre?.parties_visibles?.includes(section));
}

export const peutVoirType = (membre, type) => peutVoir(membre, sectionDuType(type));

export function peutNoter(membre, type) {
  if (estParent(membre)) return true;
  return Boolean(membre?.peut_noter) && TYPES_NOTABLES_FAMILLE.includes(type) && peutVoirType(membre, type);
}

export function peutModifier(membre, evenement) {
  if (estParent(membre)) return true;
  return evenement.auteur_id === membre?.id && peutNoter(membre, evenement.type);
}

export const peutTerminerDodo = (membre, evenement) =>
  evenement.type === 'sommeil' && !evenement.fin && peutNoter(membre, 'sommeil');

export const peutPrendrePot = (membre) =>
  estParent(membre) || (Boolean(membre?.peut_noter) && peutVoir(membre, 'repas'));

export const evenementsVisibles = (membre, evenements) =>
  evenements.filter((e) => peutVoirType(membre, e.type));

export function appliquerPreset(membre, nom) {
  const p = PRESETS[nom];
  return { ...membre, parties_visibles: [...p.parties_visibles], peut_noter: p.peut_noter };
}

export function avecPeutNoter(membre, oui) {
  if (!oui) return { ...membre, peut_noter: false };
  const visibles = new Set([...(membre.parties_visibles ?? []), ...SECTIONS_POUR_NOTER]);
  return { ...membre, peut_noter: true, parties_visibles: SECTIONS.filter((s) => visibles.has(s)) };
}
