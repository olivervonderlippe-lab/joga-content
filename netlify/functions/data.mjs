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
      await store.set(KEY, raw);
      await store.setJSON('seeded.json', { at: new Date().toISOString(), bytes: raw.length });
      return json({ ok: true, copiedAt: new Date().toISOString(), bytes: raw.length }, 200, env);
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

export default makeHandler((name) => blobStore(name));

export const config = { path: '/api/data' };
