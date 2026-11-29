// Routes de l'appli dans l'adresse (#/biberon, #/note/123…) : marche sur GitHub Pages sans serveur.
export function correspond(motif, chemin) {
  const a = motif.split('/').filter(Boolean);
  const b = chemin.split('/').filter(Boolean);
  if (a.length !== b.length) return null;
  const params = {};
  for (let i = 0; i < a.length; i++) {
    if (a[i].startsWith(':')) params[a[i].slice(1)] = decodeURIComponent(b[i]);
    else if (a[i] !== b[i]) return null;
  }
  return params;
}
