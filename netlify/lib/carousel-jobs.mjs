// Carousel (Phase 2): Entwürfe, Medien und Export-Aufträge in R2. Gemeinsam für /api/carousel und die Hintergrundfunktion.
// Ablage (je Umgebung eigener Bucket): drafts/<id>/draft.json, drafts/<id>/m-<mediaId>.<ext>; Aufträge jobs/<id>.json, Ergebnisse out/<id>/…
import { createHash, createHmac, randomBytes } from 'node:crypto';
import CORE from '../../src/carousel_core.js';

export { CORE };
export const DRAFT_RE = /^[a-f0-9]{24}$/, MEDIA_RE = /^[a-f0-9]{12}$/, JOB_RE = /^[a-f0-9]{32}$/;
export const ck = {
  draft: (d) => `drafts/${d}/draft.json`,
  media: (d, m, ext) => `drafts/${d}/m-${m}.${ext}`,
  job: (id) => `jobs/${id}.json`,
  out: (id, name) => `out/${id}/${name}`,
};
export const sha = (s) => createHash('sha256').update(s).digest('hex');
export const hex = (n) => randomBytes(n).toString('hex');
const iso = () => new Date().toISOString();
export const hist = (j, ev, extra) => { j.history = (j.history || []).concat({ at: iso(), ev, ...(extra || {}) }).slice(-40); };

// Vergleich-und-Setzen über ETag
export async function updateJson(r2, key, fn, tries = 10) {
  for (let i = 0; i < tries; i++) {
    const got = await r2.getJson(key); if (!got) { const e = new Error('Nicht gefunden'); e.http = 404; e.code = 'missing'; throw e; }
    const next = await fn(structuredClone(got.data));
    if (!next) return got.data;
    next.updatedAt = iso();
    const w = await r2.putJson(key, next, { ifMatch: got.etag });
    if (w.ok) return next;
  }
  const e = new Error('Gleichzeitige Änderung – bitte erneut versuchen'); e.http = 409; e.code = 'conflict'; throw e;
}

// Signatur für interne Aufrufe (Hintergrundfunktion, Anstoß der Warteschlange) – dasselbe Schema wie der Aufräum-Worker
export function signedHeaders(secret, path, raw) {
  const ts = String(Math.floor(Date.now() / 1000)), nonce = hex(16);
  return { 'content-type': 'application/json', 'x-joga-ts': ts, 'x-joga-nonce': nonce, 'x-joga-sig': createHmac('sha256', secret).update([ts, nonce, path, sha(raw)].join('.')).digest('hex') };
}
export function verifySigned(req, raw, path, secret, windowS = 300) {
  if (!secret) return false;
  const h = req.headers, ts = +h.get('x-joga-ts'), nonce = h.get('x-joga-nonce') || '', sig = h.get('x-joga-sig') || '';
  if (!ts || Math.abs(Date.now() / 1000 - ts) > windowS || !/^[a-f0-9]{16,64}$/.test(nonce)) return false;
  const want = createHmac('sha256', secret).update([String(ts), nonce, path, sha(raw)].join('.')).digest('hex');
  return want.length === sig.length && createHash('sha256').update(want).digest('hex') === createHash('sha256').update(sig).digest('hex');
}

// Ausgabe eines Auftrags für den Browser (ohne Schlüssel und interne Felder)
export function pubJob(j) {
  return { id: j.id, kind: j.kind, state: j.state, draftId: j.draftId, title: j.draft && j.draft.title, format: j.draft && j.draft.format, slides: j.names ? j.names.items.length : null, videos: j.videos || 0,
    createdAt: j.createdAt, updatedAt: j.updatedAt, finishedAt: j.finishedAt || null, failedAt: j.failedAt || null, error: j.error || null, progress: j.progress || null,
    machineSize: j.size, costTotalUsd: +((j.costs || []).reduce((n, c) => n + (c.usd || 0), 0)).toFixed(5), budgetUsd: j.budgetUsd, costs: j.costs || [], estimate: j.estimate || null, history: j.history || [] };
}
