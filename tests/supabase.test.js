import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createClientSupabase, ErreurReseau, ErreurServeur } from '../src/data/supabase.js';

function fauxStockage() { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }; }
function fauxReseau(reponses) {
  const appels = [];
  const f = async (url, options = {}) => {
    appels.push({ url, ...options, corps: options.body ? JSON.parse(options.body) : null });
    const r = reponses.shift();
    if (r instanceof Error) throw r;
    return { ok: r.statut < 400, status: r.statut, headers: new Map(), json: async () => r.corps, text: async () => JSON.stringify(r.corps ?? '') };
  };
  return { f, appels };
}
const session = (expire) => ({ access_token: 'jeton', refresh_token: 'renouv', expires_at: expire, user: { id: 'u1' } });
const URL_ = 'https://exemple.supabase.co';

test('assurerSession crée une session anonyme et la garde', async () => {
  const { f, appels } = fauxReseau([{ statut: 200, corps: session(2e9) }]);
  const stockage = fauxStockage();
  const c = createClientSupabase({ url: URL_, cle: 'publique', stockage, fetch: f });
  const s = await c.assurerSession();
  assert.equal(s.access_token, 'jeton');
  assert.equal(appels[0].url, `${URL_}/auth/v1/signup`);
  assert.equal(appels[0].headers.apikey, 'publique');
  assert.equal(createClientSupabase({ url: URL_, cle: 'publique', stockage, fetch: f }).session().access_token, 'jeton');
});

test('les requêtes portent la clé publique et le jeton de la session', async () => {
  const stockage = fauxStockage(); stockage.setItem('arche:session', JSON.stringify(session(2e9)));
  const { f, appels } = fauxReseau([{ statut: 200, corps: [{ id: 'x' }] }]);
  const c = createClientSupabase({ url: URL_, cle: 'publique', stockage, fetch: f, maintenant: () => 1e12 });
  assert.deepEqual(await c.lire('evenements', 'select=*'), [{ id: 'x' }]);
  assert.equal(appels[0].url, `${URL_}/rest/v1/evenements?select=*`);
  assert.equal(appels[0].headers.Authorization, 'Bearer jeton');
  assert.equal(appels[0].headers.apikey, 'publique');
});

test('une session presque expirée est renouvelée avant la requête', async () => {
  const stockage = fauxStockage(); stockage.setItem('arche:session', JSON.stringify(session(1000)));
  const { f, appels } = fauxReseau([{ statut: 200, corps: session(2e9) }, { statut: 200, corps: [] }]);
  const c = createClientSupabase({ url: URL_, cle: 'publique', stockage, fetch: f, maintenant: () => 990 * 1000 });
  await c.lire('membres');
  assert.equal(appels[0].url, `${URL_}/auth/v1/token?grant_type=refresh_token`);
  assert.deepEqual(appels[0].corps, { refresh_token: 'renouv' });
});

test('écrire envoie un « upsert » sans réponse', async () => {
  const stockage = fauxStockage(); stockage.setItem('arche:session', JSON.stringify(session(2e9)));
  const { f, appels } = fauxReseau([{ statut: 201, corps: null }]);
  const c = createClientSupabase({ url: URL_, cle: 'publique', stockage, fetch: f, maintenant: () => 1e12 });
  await c.ecrire('evenements', [{ id: 'a' }]);
  assert.equal(appels[0].method, 'POST');
  assert.match(appels[0].headers.Prefer, /resolution=merge-duplicates/);
  assert.deepEqual(appels[0].corps, [{ id: 'a' }]);
});

test('sans réseau : ErreurReseau ; refus du serveur : ErreurServeur avec son message', async () => {
  const stockage = fauxStockage(); stockage.setItem('arche:session', JSON.stringify(session(2e9)));
  const { f } = fauxReseau([new TypeError('Failed to fetch'), { statut: 400, corps: { message: 'Code inconnu' } }]);
  const c = createClientSupabase({ url: URL_, cle: 'publique', stockage, fetch: f, maintenant: () => 1e12 });
  await assert.rejects(c.lire('membres'), ErreurReseau);
  await assert.rejects(c.rpc('rejoindre', { code: 'x' }), (e) => e instanceof ErreurServeur && e.message === 'Code inconnu' && e.statut === 400);
});

test('une session refusée par le serveur est oubliée (le téléphone pourra en recréer une)', async () => {
  const stockage = fauxStockage(); stockage.setItem('arche:session', JSON.stringify(session(1000)));
  const { f } = fauxReseau([{ statut: 400, corps: { message: 'Invalid Refresh Token: User not found' } }]);
  const c = createClientSupabase({ url: URL_, cle: 'publique', stockage, fetch: f, maintenant: () => 990 * 1000 });
  await assert.rejects(c.lire('membres'), (e) => e instanceof ErreurServeur && e.statut === 401);
  assert.equal(c.session(), null);
});
