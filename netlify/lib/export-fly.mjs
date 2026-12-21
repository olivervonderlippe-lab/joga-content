// Export-Modul: austauschbarer Starter-Adapter. Schnittstelle: start(spec), stop(id), list(), get(id), app().
// Umsetzung für Fly.io (Machines API). Ein anderer Anbieter braucht nur einen neuen Adapter mit derselben Schnittstelle.
// Jede Maschine: auto_destroy, Neustart-Regel "no", feste Größe vom Server – nie vom Browser.
const API = 'https://api.machines.dev/v1';
export const SIZES = {
  'performance-2x': { cpu_kind: 'performance', cpus: 2, memory_mb: 4096 },
  'performance-4x': { cpu_kind: 'performance', cpus: 4, memory_mb: 8192 },
};
const GONE = new Set(['destroyed', 'destroying']);

export function flyFromEnv(env = process.env, fetchImpl = fetch) {
  if (!env.FLY_API_TOKEN || !env.FLY_APP) { const e = new Error('Fly nicht konfiguriert: ' + ['FLY_API_TOKEN', 'FLY_APP'].filter(k => !env[k]).join(', ')); e.code = 'fly-not-configured'; throw e; }
  return makeFly({ token: env.FLY_API_TOKEN, app: env.FLY_APP, fetchImpl });
}

export function makeFly({ token, app, fetchImpl = fetch }) {
  const auth = /^FlyV1 /.test(token) ? token : 'Bearer ' + token;
  const call = async (method, path, body) => {
    const r = await fetchImpl(API + path, { method, headers: { authorization: auth, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    const text = await r.text();
    let data = null; try { data = text ? JSON.parse(text) : null; } catch (e) { data = null; }
    return { status: r.status, ok: r.ok, data };
  };
  const err = (what, r) => { const e = new Error(`Fly ${what}: HTTP ${r.status} ${(r.data && r.data.error) || ''}`.trim()); e.status = r.status; e.code = 'fly-' + r.status; return e; };
  return {
    name: 'fly', appName: app,
    async app() { const r = await call('GET', `/apps/${app}`); if (!r.ok) throw err('App', r); return { name: r.data.name, status: r.data.status || null, machineCount: r.data.machine_count ?? null }; },
    async list() {
      const r = await call('GET', `/apps/${app}/machines`); if (!r.ok) throw err('Liste', r);
      return (r.data || []).map(m => ({ id: m.id, state: m.state, region: m.region, createdAt: m.created_at, updatedAt: m.updated_at, image: m.config && m.config.image, job: m.config && m.config.metadata && m.config.metadata.joga_job, env: m.config && m.config.metadata && m.config.metadata.joga_env }));
    },
    active(list) { return list.filter(m => !GONE.has(m.state)); },
    async get(id) { const r = await call('GET', `/apps/${app}/machines/${id}`); if (r.status === 404) return null; if (!r.ok) throw err('Maschine', r); return { id: r.data.id, state: r.data.state, createdAt: r.data.created_at }; },
    async start({ image, size, region, env, metadata, name }) {
      const guest = SIZES[size]; if (!guest) throw Object.assign(new Error('Unbekannte Maschinengröße'), { code: 'bad-size' });
      const r = await call('POST', `/apps/${app}/machines`, { name, region, config: { image, auto_destroy: true, restart: { policy: 'no' }, guest, env, metadata } });
      if (!r.ok) throw err('Start', r);
      return { id: r.data.id, state: r.data.state, region: r.data.region };
    },
    // Anlage ohne Start (skip_launch): prüft Region, Größe und Image, ohne Rechenzeit zu verbrauchen
    async probe({ image, size, region }) {
      const guest = SIZES[size]; if (!guest) throw Object.assign(new Error('Unbekannte Maschinengröße'), { code: 'bad-size' });
      const r = await call('POST', `/apps/${app}/machines`, { name: 'probe-' + Date.now().toString(36), region, skip_launch: true, config: { image, auto_destroy: true, restart: { policy: 'no' }, guest, metadata: { joga_probe: '1' } } });
      if (!r.ok) throw err('Startprobe', r);
      return { id: r.data.id, state: r.data.state, region: r.data.region };
    },
    async stop(id) { const r = await call('DELETE', `/apps/${app}/machines/${id}?force=true`); if (!r.ok && r.status !== 404) throw err('Zerstören', r); return true; },
  };
}
