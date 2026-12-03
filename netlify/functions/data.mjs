// Speichert den kompletten App-Zustand als ein JSON-Dokument in Netlify Blobs.
// Zugriff nur mit PIN (Umgebungsvariable APP_PIN). Ohne APP_PIN ist die Function offen – nicht empfohlen.
// Live und Test sind getrennt: Deploy-Previews lesen und schreiben nur den Speicher "joga-content-test".
// Die Testumgebung kann mit einer Kopie der Live-Daten neu gestartet werden. Der Live-Speicher wird
// dabei nur gelesen. Eine Übertragung von Test nach Live gibt es nicht.
import { getStore as blobStore } from '@netlify/blobs';
import { dataEnv, storeName } from '../lib/env.mjs';

const KEY = 'state.json';
const BASE = 'joga-content';
const json = (obj, status, env) => new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json', 'x-joga-data': env, 'cache-control': 'no-store' } });

export function makeHandler(getStore) {
  return async (req, context) => {
    const env = dataEnv(req, context);
    const pin = process.env.APP_PIN;
    const sent = req.headers.get('x-joga-pin') || '';
    if (pin && sent !== pin) return json({ error: 'PIN falsch' }, 401, env);
    const store = getStore(storeName(BASE, env));
    const action = new URL(req.url).searchParams.get('action') || '';

    if (req.method === 'GET') {
      const raw = await store.get(KEY);
      return new Response(raw || 'null', { status: 200, headers: { 'content-type': 'application/json', 'x-joga-data': env, 'cache-control': 'no-store' } });
    }

    if (req.method === 'POST' && action === 'seed-from-live') {
      if (env !== 'test') return json({ error: 'Nur in der Testumgebung möglich' }, 403, env);
      const raw = await getStore(BASE).get(KEY); // Live nur lesen
      if (!raw) return json({ error: 'Keine Live-Daten gefunden' }, 404, env);
      // Fachliche Prüfstände der Testumgebung bleiben erhalten (03.12.). Bei abweichenden Einträgen gilt der Teststand;
      // die Abweichungen werden gemeldet, nicht still überschrieben.
      const { data, kept, conflicts } = mergeKeepReview(JSON.parse(raw), parseOr(await store.get(KEY)));
      const out = JSON.stringify(data);
      await store.set(KEY, out);
      await store.setJSON('seeded.json', { at: new Date().toISOString(), bytes: out.length, kept, conflicts });
      return json({ ok: true, copiedAt: new Date().toISOString(), bytes: out.length, kept, conflicts }, 200, env);
    }

    if (req.method === 'PUT') {
      const body = await req.text();
      try { JSON.parse(body); } catch { return json({ error: 'Kein gültiges JSON' }, 400, env); }
      await store.set(KEY, body);
      return json({ ok: true, savedAt: new Date().toISOString() }, 200, env);
    }

    return new Response('Method not allowed', { status: 405, headers: { 'x-joga-data': env } });
  };
}

const parseOr = (raw) => { try { return raw ? JSON.parse(raw) : null; } catch { return null; } };
const REVIEW_KEYS = ['labReview', 'labLibReview', 'labEdgeReview'];
const KEEP_KEYS = ['labReviewBackups', 'labImportLog'];
const norm = (e) => JSON.stringify(Object.keys(e || {}).filter(k => k !== 'at' && k !== 'via').sort().map(k => [k, e[k]]));
// Live-Daten übernehmen, Prüfstände und Protokolle der Testumgebung behalten
export function mergeKeepReview(live, test) {
  const data = { ...live }; let kept = 0; const conflicts = [];
  if (!test) return { data, kept, conflicts };
  REVIEW_KEYS.forEach(box => {
    if (!test[box] && !live[box]) return;
    const t = test[box] || {}, l = live[box] || {}; const merged = { ...l };
    Object.entries(t).forEach(([k, e]) => { if (l[k] && norm(l[k]) !== norm(e)) conflicts.push(box + ':' + k); merged[k] = e; kept++; });
    data[box] = merged;
  });
  const tb = (test.labSettings || {}).breath; if (tb && Object.keys(tb).length) { const lb = (live.labSettings || {}).breath; if (lb && JSON.stringify(lb) !== JSON.stringify(tb)) conflicts.push('labSettings:breath'); data.labSettings = { ...(live.labSettings || {}), breath: tb }; kept++; }
  KEEP_KEYS.forEach(k => { if (test[k]) data[k] = test[k]; });
  return { data, kept, conflicts };
}

export default makeHandler((name) => blobStore(name));

export const config = { path: '/api/data' };
