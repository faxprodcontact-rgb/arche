import { html, useState, useRef } from '../../../vendor/preact-htm.js';
import { useApp } from '../../contexte.js';
import { cleJour, formatDuree, jourDecale, libelleJour } from '../../core/temps.js';
import { formatNombre } from '../../core/nombres.js';
import { peutVoir, evenementsVisibles } from '../../core/droits.js';
import { courbesJour, nuitsJour } from '../../core/journee.js';
import { placerEtiquettes, boiteTexte } from '../../core/etiquettes.js';
import { NavPeriode } from './navigation-periode.js';

const L = 340;
const H = 228;
const M = { g: 38, d: 38, h: 22, b: 44 };
const Y_NUIT = 196; // la ligne de nuit, sous l'axe
const LARG = L - M.g - M.d;
const HAUT = H - M.h - M.b;
const COULEURS = { lait: 'var(--ciel-fonce)', solides: 'var(--repas-encre)', siestes: 'var(--sommeil-encre)', nuit: 'var(--sommeil-encre)', tire: 'var(--premieres-encre)', maintenant: '#d33f3f' };

const x = (minute) => M.g + (Math.max(0, Math.min(1440, minute)) / 1440) * LARG;
const plafond = (v, pas, min) => Math.max(min, Math.ceil(v / pas) * pas);
const pad = (n) => String(n).padStart(2, '0');
const hhmm = (minute) => { const m = ((Math.round(minute) % 1440) + 1440) % 1440; return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`; };

// La bulle qui donne l'heure exacte d'un point touché.
function Info({ x: cx, y: cy, texte }) {
  const larg = texte.length * 6.3 + 16;
  const gauche = Math.max(2, Math.min(L - 2 - larg, cx - larg / 2));
  const haut = cy - 34 < 2 ? cy + 12 : cy - 34;
  return html`<g class="graphe-info" aria-hidden="true" pointer-events="none">
    <rect x=${gauche} y=${haut} width=${larg} height="22" rx="7" fill="var(--texte)" opacity="0.92" />
    <text x=${gauche + larg / 2} y=${haut + 15} font-size="11" font-weight="700" text-anchor="middle" fill="var(--fond-carte)">${texte}</text>
  </g>`;
}

// Une zone invisible, plus grande que le point, facile à toucher du doigt.
function Cible({ forme = 'cercle', cx, cy, l = 0, h = 0, texte, onChoix }) {
  const choisir = (e) => { e.stopPropagation(); onChoix({ x: cx, y: cy, texte }); };
  const touche = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choisir(e); } };
  const commun = { fill: 'transparent', role: 'button', tabindex: '0', 'aria-label': texte, onClick: choisir, onKeyDown: touche, class: 'graphe-cible' };
  return forme === 'cercle'
    ? html`<circle cx=${cx} cy=${cy} r="13" ...${commun} />`
    : html`<rect x=${cx - l / 2} y=${cy - h / 2} width=${l} height=${h} ...${commun} />`;
}

// Petit symbole de l'aliment principal d'un repas.
function Symbole({ famille, cx, cy }) {
  const t = `translate(${cx} ${cy})`;
  switch (famille) {
    case 'legumes': return html`<g transform=${t}><path d="M-3 -3 L3 -3 L0 6 Z" fill="#e8873a" /><path d="M-2 -3 l-2 -3 M0 -3 v-4 M2 -3 l2 -3" stroke="#6e9a4a" stroke-width="1.4" stroke-linecap="round" /></g>`;
    case 'fruits': return html`<g transform=${t}><circle r="4.5" fill="#d9534f" /><path d="M0 -4 q2 -3 4 -3" stroke="#6e9a4a" stroke-width="1.4" fill="none" stroke-linecap="round" /></g>`;
    case 'feculents': return html`<g transform=${t}><ellipse rx="3" ry="5" fill="#d8b46a" /><path d="M0 -4 v8" stroke="#b08a3c" stroke-width="1" /></g>`;
    case 'proteines': return html`<g transform=${t}><ellipse cx="-1" rx="5" ry="3" fill="#9fb7c7" /><path d="M3 0 l4 -3 v6 Z" fill="#9fb7c7" /></g>`;
    case 'oeufs': return html`<g transform=${t}><ellipse rx="3.6" ry="4.8" fill="#f7efe0" stroke="#c9b28c" stroke-width="1" /></g>`;
    case 'laitages': return html`<g transform=${t}><rect x="-4" y="-3" width="8" height="7" rx="1.5" fill="#f2f2f2" stroke="#b8c4cf" stroke-width="1" /><rect x="-4.5" y="-5" width="9" height="2.5" rx="1" fill="#8fb7d9" /></g>`;
    default: return html`<g transform=${t}><circle r="3.5" fill="var(--croissance-encre)" /></g>`;
  }
}

// Le total cumulé écrit au-dessus d'un point, avec un liseré pour rester lisible sur les courbes.
function Etiquette({ x: ex, y, couleur, children }) {
  return html`<text x=${ex} y=${y} font-size="10" font-weight="600" text-anchor="middle" fill=${couleur}
    stroke="var(--fond-carte)" stroke-width="3" paint-order="stroke">${children}</text>`;
}

// Escalier cumulatif : à plat entre deux biberons, une marche à chaque biberon, jusqu'à maintenant.
function escalier(points, y, finMinute) {
  let d = `M${x(0)} ${y(0)}`;
  let dernier = 0;
  for (const p of points) {
    d += ` H${x(p.minute)} V${y(p.cumul)}`;
    dernier = p.cumul;
  }
  return `${d} H${x(finMinute)} V${y(dernier)}`;
}

// Les mêmes marches, en petites boîtes que les chiffres doivent éviter.
function boitesEscalier(points, y, finMinute) {
  const boites = [];
  let avant = 0;
  points.forEach((p, i) => {
    const xa = x(p.minute);
    const xb = x(points[i + 1]?.minute ?? finMinute);
    boites.push({ g: xa - 1.5, d: xa + 1.5, h: Math.min(y(avant), y(p.cumul)), b: Math.max(y(avant), y(p.cumul)) });
    boites.push({ g: xa, d: Math.max(xa, xb), h: y(p.cumul) - 1.5, b: y(p.cumul) + 1.5 });
    avant = p.cumul;
  });
  return boites;
}
const autour = (cx, cy, r) => ({ g: cx - r, d: cx + r, h: cy - r, b: cy + r });

// Les courbes cachées par le parent sur ce téléphone (simple confort, gardé dans le navigateur).
const CLE_AFFICHAGE = 'arche:graphe-cache';
const lireCachees = () => { try { return new Set(JSON.parse(globalThis.localStorage.getItem(CLE_AFFICHAGE) ?? '[]')); } catch { return new Set(); } };
const garderCachees = (cachees) => { try { globalThis.localStorage.setItem(CLE_AFFICHAGE, JSON.stringify([...cachees])); } catch { /* sans importance */ } };

// La journée en un seul graphique : lait et solides cumulés, siestes, et un trait rouge à l'heure qu'il est.
// Les flèches (ou un glissement du doigt sur le graphique) montrent les jours d'avant.
export function GrapheJournee() {
  const { store, membre, enfant, maintenant } = useApp();
  const [decalage, setDecalageBrut] = useState(0);
  const [choix, setChoix] = useState(null);
  const setDecalage = (d) => { setChoix(null); setDecalageBrut(d); };
  const toucher = useRef(null);
  const aujourdhui = decalage === 0;
  const cle = jourDecale(cleJour(maintenant), decalage);
  const peutReculer = !enfant?.date_naissance || cle > enfant.date_naissance;
  const aller = (pas) => {
    if (pas < 0 && !peutReculer) return;
    if (pas > 0 && aujourdhui) return;
    setDecalage(decalage + pas);
  };
  const debutGlisse = (e) => { const t = e.touches[0]; toucher.current = { x: t.clientX, y: t.clientY }; };
  const finGlisse = (e) => {
    const depart = toucher.current;
    toucher.current = null;
    if (!depart) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - depart.x;
    const dy = t.clientY - depart.y;
    if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) aller(dx > 0 ? -1 : 1);
  };
  const [cachees, setCachees] = useState(lireCachees);
  const basculer = (serie) => {
    const suivantes = new Set(cachees);
    if (suivantes.has(serie)) suivantes.delete(serie); else suivantes.add(serie);
    garderCachees(suivantes);
    setCachees(suivantes);
  };
  const evenements = evenementsVisibles(membre, store.evenements());
  const c = courbesJour(evenements, cle, maintenant);
  const voirRepas = peutVoir(membre, 'repas');
  const voirSommeil = peutVoir(membre, 'sommeil');
  if (!voirRepas && !voirSommeil) return null;
  const montre = { lait: voirRepas && !cachees.has('lait'), solides: voirRepas && !cachees.has('solides'), siestes: voirSommeil && !cachees.has('siestes'), nuit: voirSommeil && !cachees.has('nuit'), tire: voirRepas && !cachees.has('tire') };
  const nuits = nuitsJour(evenements, cle, maintenant);

  const minuteMaintenant = maintenant.getHours() * 60 + maintenant.getMinutes();
  const totalMl = c.lait.at(-1)?.cumul ?? 0;
  const totalG = c.solides.at(-1)?.cumul ?? 0;
  const totalTire = c.tire.at(-1)?.cumul ?? 0;
  const maxMl = plafond(Math.max(totalMl, totalTire), 200, 400);
  const maxG = plafond(totalG, 50, 100);
  const yMl = (v) => M.h + HAUT - (v / maxMl) * HAUT;
  const yG = (v) => M.h + HAUT - (v / maxG) * HAUT;
  const hSieste = (min) => Math.min(1, min / 180) * HAUT * 0.55;
  const totalSieste = c.siestes.reduce((s, p) => s + p.duree, 0);
  const fin = aujourdhui ? Math.min(1440, minuteMaintenant) : 1440;
  const dureeTexte = (min) => formatDuree(new Date(0), new Date(min * 60000));
  const heure = `${pad(maintenant.getHours())}:${pad(maintenant.getMinutes())}`;
  const xHeure = Math.min(L - 30, Math.max(30, x(minuteMaintenant)));

  // Les chiffres : on les place en dernier, par ordre d'importance, sans qu'ils se cachent.
  const etiquettes = [];
  const boiteHeure = boiteTexte(xHeure, M.h - 10, heure);
  const obstacles = aujourdhui ? [
    { ...boiteHeure, g: boiteHeure.g - 3, d: boiteHeure.d + 3 },
    { g: x(minuteMaintenant) - 1.5, d: x(minuteMaintenant) + 1.5, h: M.h - 8, b: M.h + HAUT },
  ] : [];
  const libelle = libelleJour(cle, maintenant);
  const cote = (texte) => (String(texte).length * 6 + 4) / 2 + 7;
  if (montre.lait) {
    obstacles.push(...boitesEscalier(c.lait, yMl, fin), ...c.lait.map((p) => autour(x(p.minute), yMl(p.cumul), 5)));
    etiquettes.push(...c.lait.map((p) => ({ x: x(p.minute), y: yMl(p.cumul), texte: String(p.cumul), couleur: COULEURS.lait })));
  }
  if (montre.solides) {
    obstacles.push(...boitesEscalier(c.solides, yG, fin), ...c.solides.flatMap((p) => [autour(x(p.minute), yG(p.cumul), 5), autour(x(p.minute), yG(p.cumul) - 11, 6.5)]));
    etiquettes.push(...c.solides.map((p) => {
      const texte = `${formatNombre(p.cumul)} g`;
      return { x: x(p.minute), y: yG(p.cumul), texte, couleur: COULEURS.solides, essais: [[0, -20], [0, -31], [cote(texte), 4], [-cote(texte), 4], [0, 17]] };
    }));
  }
  if (montre.tire) {
    obstacles.push(...boitesEscalier(c.tire, yMl, fin), ...c.tire.map((p) => autour(x(p.minute), yMl(p.cumul), 5)));
    etiquettes.push(...c.tire.map((p) => ({ x: x(p.minute), y: yMl(p.cumul), texte: String(p.cumul), couleur: COULEURS.tire })));
  }
  if (montre.siestes) {
    obstacles.push(...c.siestes.map((s) => ({ g: x(s.minute) - 4, d: x(s.minute) + 4, h: M.h + HAUT - hSieste(s.duree), b: M.h + HAUT })));
    etiquettes.push(...c.siestes.map((s) => {
      const texte = dureeTexte(s.duree);
      return { x: x(s.minute), y: M.h + HAUT - hSieste(s.duree), texte, couleur: COULEURS.siestes, essais: [[0, -5], [0, -16], [cote(texte) - 2, 8], [-cote(texte) + 2, 8], [0, -27]] };
    }));
  }
  const placees = placerEtiquettes(etiquettes, { cadre: { g: 2, d: L - 2, h: 0, b: M.h + HAUT }, obstacles });

  return html`<section class="graphe-journee encadre" aria-label=${`La journée : ${libelle}`}>
    <${NavPeriode} titre=${libelle} sousTitre="de 0 h à 24 h · touchez un point pour l'heure" peutReculer=${peutReculer} peutAvancer=${!aujourdhui}
      onReculer=${() => aller(-1)} onAvancer=${() => aller(1)} onRevenir=${aujourdhui ? null : () => setDecalage(0)} />
    <svg viewBox=${`0 0 ${L} ${H}`} role="img" onTouchStart=${debutGlisse} onTouchEnd=${finGlisse} onClick=${() => setChoix(null)}
      aria-label=${`${libelle} : lait ${totalMl} ml, solides ${totalG} g, siestes ${formatDuree(new Date(0), new Date(totalSieste * 60000))}, lait tiré ${totalTire} ml`}>
      ${aujourdhui ? html`<rect x=${x(fin)} y=${M.h} width=${x(1440) - x(fin)} height=${HAUT} fill="var(--fond-creux)" opacity="0.6" />` : null}
      ${[0, 0.5, 1].map((f) => html`<line x1=${M.g} x2=${L - M.d} y1=${M.h + HAUT * (1 - f)} y2=${M.h + HAUT * (1 - f)} stroke="var(--trait)" stroke-dasharray=${f ? '3 4' : null} />`)}
      ${montre.lait ? html`<g font-size="11" fill="var(--texte-doux)">
        <text x=${M.g - 6} y=${yMl(maxMl) + 4} text-anchor="end">${maxMl}</text>
        <text x=${M.g - 6} y=${yMl(maxMl / 2) + 4} text-anchor="end">${maxMl / 2}</text>
        <text x=${M.g - 6} y=${M.h - 8} text-anchor="end" fill=${COULEURS.lait} font-weight="600">ml</text>
      </g>` : null}
      ${montre.solides ? html`<g font-size="11" fill="var(--texte-doux)">
        <text x=${L - M.d + 6} y=${yG(maxG) + 4}>${maxG}</text>
        <text x=${L - M.d + 6} y=${yG(maxG / 2) + 4}>${maxG / 2}</text>
        <text x=${L - M.d + 6} y=${M.h - 8} fill=${COULEURS.solides} font-weight="600">g</text>
      </g>` : null}
      ${[0, 6, 12, 18, 24].map((h) => html`<text x=${x(h * 60)} y=${H - 8} font-size="11" text-anchor="middle" fill="var(--texte-doux)">${h} h</text>`)}
      ${montre.nuit ? html`<g>
        <text x=${M.g - 6} y=${Y_NUIT + 4} font-size="10" font-weight="700" text-anchor="end" fill=${COULEURS.nuit}>nuit</text>
        <line x1=${x(0)} x2=${x(1440)} y1=${Y_NUIT} y2=${Y_NUIT} stroke="var(--trait)" stroke-width="6" stroke-linecap="round" />
        ${nuits.map((n) => html`<line x1=${x(n.de)} x2=${x(n.a)} y1=${Y_NUIT} y2=${Y_NUIT} stroke=${COULEURS.nuit} stroke-width="6" stroke-linecap="round"
          stroke-dasharray=${n.enCours ? '8 4' : null} />`)}
      </g>` : null}

      ${montre.siestes ? c.siestes.map((s) => html`<g>
        <rect x=${x(s.minute) - 4} y=${M.h + HAUT - hSieste(s.duree)} width="8" height=${hSieste(s.duree)} rx="4" fill=${COULEURS.siestes} opacity="0.85" />
      </g>`) : null}

      ${montre.tire ? html`<g>
        <path d=${escalier(c.tire, yMl, fin)} fill="none" stroke=${COULEURS.tire} stroke-width="2.5" stroke-dasharray="6 4" stroke-linejoin="round" />
        ${c.tire.map((p) => html`<circle cx=${x(p.minute)} cy=${yMl(p.cumul)} r="3.5" fill="var(--fond-carte)" stroke=${COULEURS.tire} stroke-width="2" />`)}
      </g>` : null}
      ${montre.solides ? html`<g>
        <path d=${escalier(c.solides, yG, fin)} fill="none" stroke=${COULEURS.solides} stroke-width="2.5" stroke-linejoin="round" />
        ${c.solides.map((p) => html`<g><circle cx=${x(p.minute)} cy=${yG(p.cumul)} r="3.5" fill="var(--fond-carte)" stroke=${COULEURS.solides} stroke-width="2" />
          <${Symbole} famille=${p.famille} cx=${x(p.minute)} cy=${yG(p.cumul) - 11} /></g>`)}
      </g>` : null}
      ${montre.lait ? html`<g>
        <path d=${escalier(c.lait, yMl, fin)} fill="none" stroke=${COULEURS.lait} stroke-width="3" stroke-linejoin="round" />
        ${c.lait.map((p) => html`<circle cx=${x(p.minute)} cy=${yMl(p.cumul)} r="4" fill="var(--fond-carte)" stroke=${COULEURS.lait} stroke-width="2.5" />`)}
      </g>` : null}
      ${placees.map((e) => html`<${Etiquette} x=${e.x} y=${e.y} couleur=${e.couleur}>${e.texte}<//>`)}

      ${aujourdhui ? html`<g>
        <line x1=${x(minuteMaintenant)} x2=${x(minuteMaintenant)} y1=${M.h - 4} y2=${M.h + HAUT} stroke=${COULEURS.maintenant} stroke-width="2" />
        <circle cx=${x(minuteMaintenant)} cy=${M.h - 4} r="3.5" fill=${COULEURS.maintenant} />
        <text x=${xHeure} y=${M.h - 10} font-size="11" text-anchor="middle" fill=${COULEURS.maintenant} font-weight="600">${heure}</text>
      </g>` : null}
      ${montre.nuit ? nuits.map((n) => html`<${Cible} forme="rect" cx=${(x(n.de) + x(n.a)) / 2} cy=${Y_NUIT} l=${Math.max(24, x(n.a) - x(n.de))} h="20"
        texte=${`Nuit ${n.debut} → ${n.fin ?? 'en cours'}`} onChoix=${setChoix} />`) : null}
      ${montre.siestes ? c.siestes.map((p) => html`<${Cible} forme="rect" cx=${x(p.minute)} cy=${M.h + HAUT - hSieste(p.duree) / 2} l="22" h=${Math.max(26, hSieste(p.duree))}
        texte=${`Sieste ${hhmm(p.minute)} → ${hhmm(p.minute + p.duree)}`} onChoix=${setChoix} />`) : null}
      ${montre.tire ? c.tire.map((p) => html`<${Cible} cx=${x(p.minute)} cy=${yMl(p.cumul)} texte=${`${hhmm(p.minute)} · tiré ${p.ml} ml`} onChoix=${setChoix} />`) : null}
      ${montre.solides ? c.solides.map((p) => html`<${Cible} cx=${x(p.minute)} cy=${yG(p.cumul)} texte=${`${hhmm(p.minute)} · repas ${formatNombre(p.g)} g`} onChoix=${setChoix} />`) : null}
      ${montre.lait ? c.lait.map((p) => html`<${Cible} cx=${x(p.minute)} cy=${yMl(p.cumul)} texte=${`${hhmm(p.minute)} · biberon ${p.ml} ml`} onChoix=${setChoix} />`) : null}
      ${choix ? html`<${Info} ...${choix} />` : null}
    </svg>
    <div class="legende-journee" role="group" aria-label="Courbes affichées">
      ${[
        voirRepas && ['lait', `Lait ${totalMl} ml`],
        voirRepas && ['solides', `Solides ${formatNombre(totalG)} g`],
        voirSommeil && ['siestes', `Siestes ${totalSieste ? formatDuree(new Date(0), new Date(totalSieste * 60000)) : '0'}`],
        voirSommeil && ['nuit', 'Nuit'],
        voirRepas && ['tire', `Tiré ${totalTire} ml`],
      ].filter(Boolean).map(([serie, texte]) => html`<button type="button" class="legende-bouton" aria-pressed=${montre[serie] ? 'true' : 'false'}
        aria-label=${`${montre[serie] ? 'Cacher' : 'Afficher'} : ${texte}`} onClick=${() => basculer(serie)}>
        <i style=${`background:${COULEURS[serie]}`}></i>${texte}</button>`)}
    </div>
    <p class="petit doux">Touchez une courbe ci-dessus pour la cacher ou l'afficher.</p>
  </section>`;
}
