// Zugriffsschutz für alle Functions.
// - Fail closed: Ohne konfiguriertes APP_PIN wird jeder Zugriff verweigert (503), statt offen zu sein.
// - Vergleich in konstanter Zeit (SHA-256-Digests, timingSafeEqual).
// - Schutz vor Durchprobieren: Fehlversuche je IP-Adresse dauerhaft in Netlify Blobs (Store "joga-auth"), atomar per ETag
//   fortgeschrieben (onlyIfMatch/onlyIfNew). Ab MAX_FAILS Fehlversuchen in WINDOW_MS wird die Adresse für LOCK_MS gesperrt,
//   auch für richtige PINs. Gespeichert wird nur ein Hash der IP-Adresse, nie die PIN oder die Adresse selbst.
// - Admin: zusätzliche Berechtigung ADMIN_PIN für Kopie aus Live und spätere Wiederherstellung/Backup-Löschung.
//   Fehlt ADMIN_PIN, sind diese Aktionen gesperrt. Kein Sitzungs-Token: jede Admin-Anfrage braucht die Eingabe erneut.
// Geheimnisse erscheinen nie in Antworten oder Logs.
import { createHash, timingSafeEqual } from 'node:crypto';

export const AUTH_STORE = 'joga-auth';
export const MAX_FAILS = 5, WINDOW_MS = 15 * 60 * 1000, LOCK_MS = 15 * 60 * 1000;
const sha = (s) => createHash('sha256').update(String(s), 'utf8').digest();
export const safeEqual = (a, b) => timingSafeEqual(sha(a), sha(b));
const ipKey = (ip) => 'fail/' + createHash('sha256').update('joga-auth|' + (ip || 'unbekannt')).digest('hex').slice(0, 32);
const parse = (d) => { if (d == null) return null; if (typeof d === 'string') { try { return JSON.parse(d); } catch (e) { return null; } } return d; };
const res = (obj, status, extra = {}) => new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...extra } });

// Fehlversuch atomar zählen (mehrere Versuche gleichzeitig gehen nicht verloren)
export async function recordFail(store, ip, now = Date.now()) {
  const key = ipKey(ip);
  for (let i = 0; i < 15; i++) {
    const e = await store.getWithMetadata(key, { consistency: 'strong' });
    const rec = (e && parse(e.data)) || { fails: [] };
    rec.fails = (rec.fails || []).filter(t => now - t < WINDOW_MS).concat(now);
    if (rec.fails.length >= MAX_FAILS) rec.lockedUntil = now + LOCK_MS;
    const w = await store.set(key, JSON.stringify(rec), e ? { onlyIfMatch: e.etag } : { onlyIfNew: true });
    if (w && w.modified) return rec;
  }
  return null;
}
export async function lockState(store, ip, now = Date.now()) {
  const rec = parse(await store.get(ipKey(ip)));
  return rec && rec.lockedUntil && rec.lockedUntil > now ? rec.lockedUntil : 0;
}

// Prüft PIN (und optional Admin-PIN). Gibt null zurück, wenn der Zugriff erlaubt ist, sonst die Antwort.
export async function checkAuth(req, context, getStore, opts = {}) {
  const pin = process.env.APP_PIN;
  if (!pin) return res({ error: 'Zugriff gesperrt: APP_PIN ist auf dem Server nicht konfiguriert.', code: 'not-configured' }, 503);
  const store = getStore(AUTH_STORE), ip = (context && context.ip) || req.headers.get('x-nf-client-connection-ip') || '';
  const now = Date.now();
  const locked = await lockState(store, ip, now);
  if (locked) return res({ error: 'Zu viele Fehlversuche. Zugriff vorübergehend gesperrt.', code: 'locked', until: new Date(locked).toISOString() }, 429, { 'retry-after': String(Math.ceil((locked - now) / 1000)) });
  if (!safeEqual(req.headers.get('x-joga-pin') || '', pin)) { await recordFail(store, ip, now); return res({ error: 'PIN falsch', code: 'pin' }, 401); }
  if (opts.admin) {
    const admin = process.env.ADMIN_PIN;
    if (!admin) return res({ error: 'Admin-Aktionen sind gesperrt: ADMIN_PIN ist auf dem Server nicht konfiguriert.', code: 'admin-not-configured' }, 503);
    if (!safeEqual(req.headers.get('x-joga-admin') || '', admin)) { await recordFail(store, ip, now); return res({ error: 'Admin-PIN falsch', code: 'admin' }, 403); }
  }
  return null;
}
// Für Hintergrund-Functions ohne Antwort an den Browser
export async function authOk(req, context, getStore) { return (await checkAuth(req, context, getStore)) === null; }
