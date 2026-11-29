// Mode nuit automatique de 21 h à 7 h ; prière du soir de 19 h à 22 h.

export function estModeNuit(maintenant, reglage = 'auto') {
  if (reglage === 'nuit') return true;
  if (reglage === 'jour') return false;
  const h = maintenant.getHours();
  return h >= 21 || h < 7;
}

export function afficherPriere(maintenant, active) {
  const h = maintenant.getHours();
  return Boolean(active) && h >= 19 && h < 22;
}
