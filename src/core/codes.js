// Les codes d'accès : ARCHE-XXXX-XXXX-XXXX, 12 caractères tirés au hasard (sans 0/O, 1/I/L).
const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

export function genererCode() {
  const octets = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const c = [...octets].map((o) => ALPHABET[o % ALPHABET.length]).join('');
  return `ARCHE-${c.slice(0, 4)}-${c.slice(4, 8)}-${c.slice(8, 12)}`;
}

export const normaliserCode = (code) => code.toUpperCase().replace(/[^A-Z0-9]/g, '');

// Même calcul que la fonction empreinte_code() de la base : SHA-256 du code normalisé, en hexadécimal.
export async function empreinteCode(code) {
  const octets = new TextEncoder().encode(normaliserCode(code));
  const hache = await globalThis.crypto.subtle.digest('SHA-256', octets);
  return [...new Uint8Array(hache)].map((o) => o.toString(16).padStart(2, '0')).join('');
}
