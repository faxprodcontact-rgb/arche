// Petits accords de texte selon le bébé.
export const pronom = (enfant) => (enfant?.sexe === 'F' ? 'elle' : 'il');
export const accord = (enfant, masculin, feminin) => (enfant?.sexe === 'F' ? feminin : masculin);
