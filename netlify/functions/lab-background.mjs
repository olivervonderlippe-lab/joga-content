// JOGA LAB: Hintergrundfunktion (läuft bis zu 15 Minuten statt 10 Sekunden).
// Antwortet sofort mit 202, ruft Claude auf und legt das Ergebnis unter lab-jobs/<id> in Netlify Blobs ab.
import { getStore } from '@netlify/blobs';
import { runLab } from '../lib/lab-ai.mjs';
import { runContent, CE_SCHEMAS } from '../lib/content-ai.mjs';
import { isContentJob, runClaimed } from '../lib/jobs.mjs';
import { dataEnv, storeName } from '../lib/env.mjs';
import { authOk } from '../lib/auth.mjs';

export default async (req, context) => {
  // Antwortet immer mit 202 (keine Auskunft über die PIN); Fehlversuche zählen trotzdem zur Sperre
  if (!(await authOk(req, context, getStore))) return;
  let body = {};
  try { body = await req.json(); } catch (e) { return; }
  const { jobId, type, params } = body;
  if (!jobId || !/^[a-z0-9-]{6,60}$/i.test(jobId)) return;
  const store = getStore(storeName('joga-lab', dataEnv(req, context)));
  // Content-Aufträge (ce…): atomar einmalig; eine bereits vorhandene Auftrags-ID führt zu keiner zweiten kostenpflichtigen Ausführung
  if (isContentJob(type) && CE_SCHEMAS[type]) { await runClaimed(store, { jobId, type, params }, (t, p) => runContent(t, p, { key: process.env.ANTHROPIC_API_KEY })); return; }
  await store.setJSON('job/' + jobId, { status: 'running', type, startedAt: new Date().toISOString() });
  let rec;
  // Content Engine (Auftragsarten ce…) über ihr eigenes Modul, alles andere unverändert über die Movement Engine
  try { rec = CE_SCHEMAS[type] ? await runContent(type, params, { key: process.env.ANTHROPIC_API_KEY }) : await runLab(type, params, { key: process.env.ANTHROPIC_API_KEY }); }
  catch (e) { rec = { status: 'error', stage: 'intern', error: String(e && e.message || e), type }; }
  await store.setJSON('job/' + jobId, rec);
};

export const config = { background: true };
