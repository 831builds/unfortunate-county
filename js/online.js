// Brings in Firebase, only when somebody wants to play together. The settings are public by design: the database rules decide who gets in.
const V = '13.5.1', at = n => `https://www.gstatic.com/firebasejs/${V}/firebase-${n}.js`;
const q = new URLSearchParams(globalThis.location?.search || '');
export async function online() {
  const cfg = (await import('./settings.js')).default, [A, U, D] = await Promise.all([import(at('app')), import(at('auth')), import(at('database'))]);
  return { cfg, fb: { ...D, signInAnonymously: U.signInAnonymously, initializeApp: c => A.initializeApp(c, 'county'), getAuth: app => U.initializeAuth(app, { persistence: q.get('who') ? [U.inMemoryPersistence] : [U.indexedDBLocalPersistence, U.browserLocalPersistence] }) } }; // ?who=1 is for tests: several players in one browser
}
