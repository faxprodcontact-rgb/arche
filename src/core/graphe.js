// Petites aides pour dessiner les courbes en SVG.
const net = (x) => Number(x.toFixed(6));

export function echelle([d0, d1], [p0, p1]) {
  if (d0 === d1) return () => (p0 + p1) / 2;
  return (v) => p0 + ((v - d0) / (d1 - d0)) * (p1 - p0);
}

export function bornesAgreables(valeurs, pas) {
  const min = net(Math.floor(Math.min(...valeurs) / pas) * pas);
  const max = net(Math.ceil(Math.max(...valeurs) / pas) * pas);
  return min === max ? [net(min - pas), net(max + pas)] : [min, max];
}
