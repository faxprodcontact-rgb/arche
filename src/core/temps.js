// Dates et durées. Les dates de naissance sont des clés 'AAAA-MM-JJ' en heure locale.

const MINUTE = 60000;
const pad2 = (n) => String(n).padStart(2, '0');

export function cleJour(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function debutDuJour(cle) {
  const [a, m, j] = cle.split('-').map(Number);
  return new Date(a, m - 1, j);
}

function joursEntre(d1, d2) {
  const a = new Date(d1.getFullYear(), d1.getMonth(), d1.getDate());
  const b = new Date(d2.getFullYear(), d2.getMonth(), d2.getDate());
  return Math.round((b - a) / 86400000);
}

function ajouterMois(naissance, mois) {
  const annee = naissance.getFullYear();
  const index = naissance.getMonth() + mois;
  const dernierJour = new Date(annee, index + 1, 0).getDate();
  return new Date(annee, index, Math.min(naissance.getDate(), dernierJour));
}

export function ageDe(naissance, date) {
  const debut = debutDuJour(naissance);
  const jour = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  let mois = 0;
  while (ajouterMois(debut, mois + 1) <= jour) mois++;
  return { mois, jours: joursEntre(ajouterMois(debut, mois), jour), totalJours: joursEntre(debut, jour) };
}

const pluriel = (n, un, plusieurs) => `${n} ${n > 1 ? plusieurs : un}`;

function joindre(parties) {
  if (parties.length <= 1) return parties[0] ?? '';
  return `${parties.slice(0, -1).join(', ')} et ${parties.at(-1)}`;
}

export function formatAge({ mois, jours }) {
  const ans = Math.floor(mois / 12);
  const resteMois = mois % 12;
  const parties = [];
  if (ans) parties.push(pluriel(ans, 'an', 'ans'));
  if (resteMois) parties.push(`${resteMois} mois`);
  if (jours) parties.push(pluriel(jours, 'jour', 'jours'));
  return parties.length ? joindre(parties) : '0 jour';
}

export function formatDuree(debut, fin) {
  const minutes = Math.floor((fin - debut) / MINUTE);
  if (minutes < 1) return "à l'instant";
  if (minutes < 60) return `${minutes} min`;
  if (minutes < 1440) {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return m ? `${h} h ${pad2(m)}` : `${h} h`;
  }
  const j = Math.floor(minutes / 1440);
  const h = Math.floor((minutes % 1440) / 60);
  return h ? `${j} j ${h} h` : `${j} j`;
}

const TOLERANCE_FUTUR = 5 * MINUTE;

export function verifierPlage(debut, fin, maintenant) {
  const invalide = (d) => !(d instanceof Date) || Number.isNaN(d.getTime());
  if (invalide(debut) || (fin !== null && fin !== undefined && invalide(fin))) return "Cette heure n'est pas valide.";
  const limite = maintenant.getTime() + TOLERANCE_FUTUR;
  if (debut.getTime() > limite) return 'Cette heure est dans le futur.';
  if (fin) {
    if (fin < debut) return 'La fin est avant le début.';
    if (fin.getTime() > limite) return 'Cette heure est dans le futur.';
  }
  return null;
}

// Champs <input type="datetime-local"> et <input type="date"> : heure locale, sans fuseau.
export function versSaisieLocale(date) {
  return `${cleJour(date)}T${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

export function depuisSaisieLocale(texte) {
  if (!texte) return null;
  const [jour, heure = '00:00'] = texte.split('T');
  const [a, m, j] = jour.split('-').map(Number);
  const [h, min] = heure.split(':').map(Number);
  const d = new Date(a, m - 1, j, h, min);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function formatIlYa(debut, maintenant) {
  const d = formatDuree(debut, maintenant);
  return d === "à l'instant" ? d : `il y a ${d}`;
}

// Ajoute des mois en gardant l'heure ; le 31 octobre + 4 mois donne le 28 février, pas le 3 mars.
export function ajouterMoisDate(date, mois) {
  const index = date.getMonth() + mois;
  const dernierJour = new Date(date.getFullYear(), index + 1, 0).getDate();
  return new Date(date.getFullYear(), index, Math.min(date.getDate(), dernierJour), date.getHours(), date.getMinutes(), date.getSeconds());
}

// Une date choisie sans heure : enregistrée à midi, ramenée à maintenant si c'est aujourd'hui avant midi,
// et refusée (null) si elle est dans le futur ou vide.
export function dateDuJourChoisi(jour, maintenant = new Date()) {
  if (!jour || jour > cleJour(maintenant)) return null;
  const d = depuisSaisieLocale(`${jour}T12:00`);
  if (!d) return null;
  return d > maintenant ? new Date(maintenant) : d;
}

// Le jour n jours avant (n < 0) ou après (n > 0) ; on compte en dates, pas en heures, pour ignorer l'heure d'été.
export function jourDecale(cle, n) {
  const d = debutDuJour(cle);
  return cleJour(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n));
}

const JOURS_SEMAINE = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

// « Aujourd'hui », « Hier », sinon « Lundi 30 novembre » (avec l'année si ce n'est pas celle-ci).
export function libelleJour(cle, maintenant) {
  const aujourdhui = cleJour(maintenant);
  if (cle === aujourdhui) return "Aujourd'hui";
  if (cle === jourDecale(aujourdhui, -1)) return 'Hier';
  const d = debutDuJour(cle);
  const annee = d.getFullYear() === maintenant.getFullYear() ? '' : ` ${d.getFullYear()}`;
  return `${JOURS_SEMAINE[d.getDay()]} ${d.getDate()} ${MOIS[d.getMonth()]}${annee}`;
}

// « Semaine du 23 au 29 novembre » ; le mois (et l'année) seulement quand il le faut.
export function libelleSemaine(lundi, maintenant) {
  const a = debutDuJour(lundi);
  const b = debutDuJour(jourDecale(lundi, 6));
  const annee = (d) => (d.getFullYear() === maintenant.getFullYear() && a.getFullYear() === b.getFullYear() ? '' : ` ${d.getFullYear()}`);
  const debut = a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear() ? `${a.getDate()}` : `${a.getDate()} ${MOIS[a.getMonth()]}${annee(a)}`;
  return `Semaine du ${debut} au ${b.getDate()} ${MOIS[b.getMonth()]}${annee(b)}`;
}
