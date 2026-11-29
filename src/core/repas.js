// Aides pour les biberons et les tétées.
const actif = (e) => !e.supprime_le;
const parDebutDecroissant = (a, b) => (a.debut < b.debut ? 1 : a.debut > b.debut ? -1 : 0);
const minutesDepuis = (iso, maintenant) => Math.max(0, Math.floor((maintenant - new Date(iso)) / 60000));

export function minutesTetee(evt, maintenant = new Date()) {
  const { segments = [], en_cours: enCours = null } = evt.donnees ?? {};
  const termines = segments.reduce((s, x) => s + x.minutes, 0);
  return termines + (enCours ? minutesDepuis(enCours.depuis, maintenant) : 0);
}

export function dernierCote(evenements) {
  const t = evenements.filter((e) => e.type === 'tetee' && actif(e)).sort(parDebutDecroissant)[0];
  if (!t) return null;
  return t.donnees?.en_cours?.cote ?? t.donnees?.segments?.at(-1)?.cote ?? null;
}

export function teteeEnCours(evenements) {
  return evenements.filter((e) => e.type === 'tetee' && !e.fin && actif(e)).sort(parDebutDecroissant)[0] ?? null;
}

export function dernierBiberon(evenements) {
  return evenements.filter((e) => e.type === 'biberon' && actif(e)).sort(parDebutDecroissant)[0] ?? null;
}

const autreCote = (c) => (c === 'gauche' ? 'droit' : 'gauche');

export function segmentsApresChangement(donnees, maintenant) {
  const { segments = [], en_cours: enCours } = donnees;
  return {
    ...donnees,
    segments: [...segments, { cote: enCours.cote, minutes: minutesDepuis(enCours.depuis, maintenant) }],
    en_cours: { cote: autreCote(enCours.cote), depuis: maintenant.toISOString() },
  };
}

export function terminerTetee(evt, maintenant) {
  const { segments = [], en_cours: enCours } = evt.donnees;
  const fermes = enCours ? [...segments, { cote: enCours.cote, minutes: minutesDepuis(enCours.depuis, maintenant) }] : segments;
  return { fin: maintenant.toISOString(), donnees: { ...evt.donnees, segments: fermes, en_cours: null } };
}
