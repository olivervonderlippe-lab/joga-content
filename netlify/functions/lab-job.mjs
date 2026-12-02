// JOGA LAB: Status eines Hintergrund-Auftrags abfragen.
import { getStore } from '@netlify/blobs';
import { dataEnv, storeName } from '../lib/env.mjs';

export default async (req, context) => {
  const pin = process.env.APP_PIN;
  if (pin && (req.headers.get('x-joga-pin') || '') !== pin) return new Response(JSON.stringify({ status: 'error', stage: 'pin', error: 'PIN falsch' }), { status: 401, headers: { 'content-type': 'application/json' } });
  const id = new URL(req.url).searchParams.get('id') || '';
  if (!/^[a-z0-9-]{6,60}$/i.test(id)) return new Response(JSON.stringify({ status: 'error', stage: 'anfrage', error: 'Ungültige ID' }), { status: 400, headers: { 'content-type': 'application/json' } });
  const rec = await getStore(storeName('joga-lab', dataEnv(req, context))).get('job/' + id, { type: 'json' });
  return new Response(JSON.stringify(rec || { status: 'pending' }), { status: 200, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
};

export const config = { path: '/api/lab-job' };
