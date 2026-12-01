// Place les petits chiffres d'un graphique pour qu'ils ne se cachent pas les uns les autres.

const LARG_CARACTERE = 6; // texte de 10 px en gras, à peu près
const DESSUS = 9; // hauteur du texte au-dessus de sa ligne de base
const DESSOUS = 2;

// La place qu'occupe un texte centré sur x, posé sur la ligne y.
export function boiteTexte(x, y, texte) {
  const demi = (String(texte).length * LARG_CARACTERE + 4) / 2;
  return { g: x - demi, d: x + demi, h: y - DESSUS, b: y + DESSOUS };
}

const dedans = (a, c) => a.g >= c.g && a.d <= c.d && a.h >= c.h && a.b <= c.b;
const surface = (a, b) => Math.max(0, Math.min(a.d, b.d) - Math.max(a.g, b.g)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.h, b.h));

// Positions essayées dans l'ordre : au-dessus, en biais, plus haut, en dessous, à droite, à gauche, encore plus haut.
function essaisParDefaut(texte) {
  const cote = (String(texte).length * LARG_CARACTERE + 4) / 2 + 6;
  return [[0, -9], [cote - 4, -9], [-cote + 4, -9], [0, -20], [0, 17], [cote, 4], [-cote, 4], [0, -31]];
}

// etiquettes : [{ x, y, texte, essais? }] dans l'ordre d'importance. Renvoie les mêmes, avec x et y du texte.
// On garde la première position libre ; sinon celle qui gêne le moins (une autre étiquette gêne bien plus qu'un trait).
export function placerEtiquettes(etiquettes, { cadre, obstacles = [] }) {
  const posees = [];
  return etiquettes.map((e) => {
    const essais = e.essais ?? essaisParDefaut(e.texte);
    let meilleur = null;
    for (const [dx, dy] of essais) {
      const b = boiteTexte(e.x + dx, e.y + dy, e.texte);
      if (!dedans(b, cadre)) continue;
      const gene = posees.reduce((t, p) => t + 20 * surface(b, p), 0) + obstacles.reduce((t, o) => t + surface(b, o), 0);
      if (!meilleur || gene < meilleur.gene) meilleur = { dx, dy, gene };
      if (gene === 0) break;
    }
    const [dx, dy] = meilleur ? [meilleur.dx, meilleur.dy] : essais[0];
    const place = { ...e, x: e.x + dx, y: e.y + dy };
    posees.push(boiteTexte(place.x, place.y, place.texte));
    return place;
  });
}
