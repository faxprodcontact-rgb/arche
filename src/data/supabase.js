// Un petit client pour Supabase, sans bibliothèque : connexion anonyme, lecture, écriture, fonctions.
// Seule la clé publique est utilisée ; les règles d'accès de la base font le reste.

export class ErreurReseau extends Error {
  constructor() { super('Pas de réseau pour le moment.'); this.name = 'ErreurReseau'; }
}
export class ErreurServeur extends Error {
  constructor(message, statut) { super(message); this.name = 'ErreurServeur'; this.statut = statut; }
}

export function createClientSupabase({ url, cle, stockage = globalThis.localStorage, fetch: f = (...a) => globalThis.fetch(...a), cleSession = 'arche:session', maintenant = () => Date.now() }) {
  const lireSession = () => { try { return JSON.parse(stockage.getItem(cleSession)); } catch { return null; } };
  const garderSession = (s) => stockage.setItem(cleSession, JSON.stringify(s));

  async function brut(methode, chemin, { corps, entetes = {}, jeton = null } = {}) {
    let r;
    try {
      r = await f(`${url}${chemin}`, {
        method: methode,
        headers: { apikey: cle, 'Content-Type': 'application/json', ...(jeton ? { Authorization: `Bearer ${jeton}` } : {}), ...entetes },
        body: corps === undefined ? undefined : JSON.stringify(corps),
      });
    } catch {
      throw new ErreurReseau();
    }
    if (r.status === 204 || r.status === 201 && entetes.Prefer?.includes('return=minimal')) return { r, json: null };
    const json = await r.json().catch(() => null);
    if (!r.ok) throw new ErreurServeur(json?.message ?? json?.msg ?? json?.error_description ?? `Erreur ${r.status}`, r.status);
    return { r, json };
  }

  async function renouveler(s) {
    try {
      const { json } = await brut('POST', '/auth/v1/token?grant_type=refresh_token', { corps: { refresh_token: s.refresh_token } });
      garderSession(json);
      return json;
    } catch (err) {
      if (err instanceof ErreurReseau) throw err;
      // Le serveur ne reconnaît plus cette session (supprimée) : on l'oublie, une nouvelle sera créée.
      stockage.removeItem(cleSession);
      throw new ErreurServeur('Session expirée', 401);
    }
  }

  async function jeton() {
    let s = lireSession();
    if (!s) throw new ErreurServeur('Pas de session', 401);
    if (s.expires_at && s.expires_at * 1000 - maintenant() < 60000) s = await renouveler(s);
    return s.access_token;
  }

  async function appel(methode, chemin, options = {}) {
    try {
      return (await brut(methode, chemin, { ...options, jeton: await jeton() })).json;
    } catch (err) {
      if (!(err instanceof ErreurServeur) || err.statut !== 401 || !lireSession()) throw err;
      const s = await renouveler(lireSession());
      return (await brut(methode, chemin, { ...options, jeton: s.access_token })).json;
    }
  }

  return {
    session: lireSession,
    async assurerSession() {
      const s = lireSession();
      if (s) return s;
      const { json } = await brut('POST', '/auth/v1/signup', { corps: {} });
      garderSession(json);
      return json;
    },
    oublierSession: () => stockage.removeItem(cleSession),
    lire: (table, requete = 'select=*') => appel('GET', `/rest/v1/${table}?${requete}`),
    ecrire: (table, lignes) => appel('POST', `/rest/v1/${table}`, { corps: lignes, entetes: { Prefer: 'resolution=merge-duplicates,return=minimal' } }),
    // Mise à jour d'une ligne qui existe déjà (« filtre » ajoute des conditions, ex. modifie_le=lt.…).
    modifier: (table, id, ligne, filtre = '') => appel('PATCH', `/rest/v1/${table}?id=eq.${encodeURIComponent(id)}${filtre}`, { corps: ligne, entetes: { Prefer: 'return=minimal' } }),
    rpc: (nom, args = {}) => appel('POST', `/rest/v1/rpc/${nom}`, { corps: args }),
  };
}
