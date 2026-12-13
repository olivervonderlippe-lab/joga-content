// JOGA LAB: Status eines Hintergrund-Auftrags abfragen.
// PR 2 (Korrekturauftrag Abschnitt 15): POST ?reprocess=1 verarbeitet die gespeicherte vollständige Rohantwort eines fehlgeschlagenen
// Creative-Development-Auftrags erneut – ohne KI-Aufruf und ohne Kosten. Der ursprüngliche Befund bleibt im Auftrag erhalten.
import { getStore } from '@netlify/blobs';
import { dataEnv, storeName } from '../lib/env.mjs';
import { checkAuth } from '../lib/auth.mjs';
import { reprocessJob } from '../lib/jobs.mjs';

const J = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
export default async (req, context) => {
  const denied = await checkAuth(req, context, getStore);
  if (denied) { const d = await denied.json(); return J({ status: 'error', stage: 'pin', error: d.error, code: d.code }, denied.status); }
  const u = new URL(req.url), id = u.searchParams.get('id') || '';
  if (!/^[a-z0-9-]{6,60}$/i.test(id)) return J({ status: 'error', stage: 'anfrage', error: 'Ungültige ID' }, 400);
  const store = getStore(storeName('joga-lab', dataEnv(req, context)));
  if (req.method === 'POST' && u.searchParams.get('reprocess') === '1') return J(await reprocessJob(store, id));
  const rec = await store.get('job/' + id, { type: 'json' });
  return J(rec || { status: 'pending' });
};

export const config = { path: '/api/lab-job', rateLimit: { windowLimit: 120, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
