// Phase 1 : les données vivent dans le stockage du navigateur, en un seul document JSON.

export class ErreurStockage extends Error {
  constructor(cause) {
    super(cause?.name === 'QuotaExceededError'
      ? 'Le carnet est plein sur ce téléphone. Envoyez une sauvegarde depuis les réglages, puis prévenez la personne qui a installé l\'appli.'
      : "Impossible d'enregistrer sur ce téléphone. Vérifiez que la navigation privée est désactivée.");
    this.name = 'ErreurStockage';
    this.cause = cause;
  }
}

export function createLocalAdapter(storage = globalThis.localStorage, cle = 'arche:v1') {
  return {
    async lire() {
      let texte;
      try { texte = storage.getItem(cle); } catch (err) { throw new ErreurStockage(err); }
      return texte ? JSON.parse(texte) : null;
    },
    async ecrire(donnees) {
      try { storage.setItem(cle, JSON.stringify(donnees)); } catch (err) { throw new ErreurStockage(err); }
    },
  };
}

export async function demanderStockageDurable() {
  try { return Boolean(await globalThis.navigator?.storage?.persist?.()); } catch { return false; }
}
