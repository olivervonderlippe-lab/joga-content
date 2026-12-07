// JOGA LAB: Status eines Hintergrund-Auftrags abfragen.
import { getStore } from '@netlify/blobs';
import { dataEnv, storeName } from '../lib/env.mjs';
import { checkAuth } from '../lib/auth.mjs';

export default async (req, context) => {
  const denied = await checkAuth(req, context, getStore);
  if (denied) { const d = await denied.json(); return new Response(JSON.stringify({ status: 'error', stage: 'pin', error: d.error, code: d.code }), { status: denied.status, headers: { 'content-type': 'application/json' } }); }
  const id = new URL(req.url).searchParams.get('id') || '';
  if (!/^[a-z0-9-]{6,60}$/i.test(id)) return new Response(JSON.stringify({ status: 'error', stage: 'anfrage', error: 'Ungültige ID' }), { status: 400, headers: { 'content-type': 'application/json' } });
  const rec = await getStore(storeName('joga-lab', dataEnv(req, context))).get('job/' + id, { type: 'json' });
  return new Response(JSON.stringify(rec || { status: 'pending' }), { status: 200, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
};

export const config = { path: '/api/lab-job', rateLimit: { windowLimit: 120, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
