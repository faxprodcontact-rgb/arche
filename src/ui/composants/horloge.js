import { useState, useEffect } from '../../../vendor/preact-htm.js';

// Une heure qui avance chaque seconde, pour les chronos.
export function useHorloge(actif = true, pas = 1000) {
  const [t, setT] = useState(() => new Date());
  useEffect(() => {
    if (!actif) return undefined;
    const id = setInterval(() => setT(new Date()), pas);
    return () => clearInterval(id);
  }, [actif, pas]);
  return t;
}
