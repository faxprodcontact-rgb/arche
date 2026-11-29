// Les parents tapent « 7,5 » : la virgule et le point sont acceptés partout.

export function lireNombre(texte) {
  if (typeof texte === 'number') return Number.isFinite(texte) ? texte : null;
  if (typeof texte !== 'string') return null;
  const propre = texte.trim().replace(/\s/g, '');
  if (!/^-?\d+(?:[.,]\d+)?$/.test(propre)) return null;
  return Number(propre.replace(',', '.'));
}

export function formatNombre(n, decimales = 1) {
  return String(Number(n.toFixed(decimales))).replace('.', ',');
}
