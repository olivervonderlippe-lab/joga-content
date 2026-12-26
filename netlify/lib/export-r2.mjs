// Export-Modul (Architektur C): minimaler S3-Client für Cloudflare R2 (EU-Jurisdiktion) über aws4fetch.
// Schlüssel nur aus Umgebungsvariablen, nie in Antworten oder Logs. Signierte URLs werden nie geloggt.
import { AwsClient } from 'aws4fetch';

const enc = (key) => key.split('/').map(encodeURIComponent).join('/');
const xmlAll = (xml, tag) => { const out = []; const re = new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`, 'g'); let m; while ((m = re.exec(xml))) out.push(m[1]); return out; };
const xml1 = (xml, tag) => xmlAll(xml, tag)[0];
// ETag normalisieren: Cloudflare liefert bei komprimierten Antworten schwache ETags (W/"…")
export const unq = (s) => String(s || '').replace(/&quot;/g, '"').trim().replace(/^W\//i, '').replace(/^"|"$/g, '');

export function r2FromEnv(env = process.env) {
  const need = ['R2_ACCOUNT_ID', 'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY', 'R2_BUCKET'];
  const missing = need.filter(k => !env[k]);
  if (missing.length) { const e = new Error('R2 nicht konfiguriert: ' + missing.join(', ')); e.code = 'r2-not-configured'; throw e; }
  return makeR2({ accountId: env.R2_ACCOUNT_ID, accessKeyId: env.R2_ACCESS_KEY_ID, secretAccessKey: env.R2_SECRET_ACCESS_KEY, bucket: env.R2_BUCKET, jurisdiction: env.R2_JURISDICTION || '' });
}

export function makeR2({ accountId, accessKeyId, secretAccessKey, bucket, jurisdiction, fetchImpl }) {
  const host = jurisdiction === 'eu' ? `${accountId}.eu.r2.cloudflarestorage.com` : `${accountId}.r2.cloudflarestorage.com`;
  const base = `https://${host}/${bucket}`;
  const aws = new AwsClient({ accessKeyId, secretAccessKey, service: 's3', region: 'auto' });
  const url = (key, query = {}) => { const u = new URL(key ? `${base}/${enc(key)}` : base); for (const [k, v] of Object.entries(query)) u.searchParams.set(k, v); return u; };
  const call = async (method, key, { query, headers, body } = {}) => {
    const r = await aws.fetch(url(key, query).toString(), { method, headers, body });
    return r;
  };
  const fail = async (what, r) => { const t = await r.text().catch(() => ''); const e = new Error(`R2 ${what}: HTTP ${r.status} ${xml1(t, 'Code') || ''}`.trim()); e.status = r.status; e.code = 'r2-' + r.status; throw e; };

  return {
    bucket, jurisdiction,
    async headBucket() { const r = await call('HEAD', ''); return { ok: r.ok, status: r.status }; },
    async getJson(key) {
      const r = await call('GET', key, { headers: { 'accept-encoding': 'identity' } });
      if (r.status === 404) return null;
      if (!r.ok) return fail('GET', r);
      const text = await r.text();
      return { data: JSON.parse(text), etag: unq(r.headers.get('etag')) };
    },
    // Bedingtes Schreiben: ifMatch = ETag (Vergleich-und-Setzen) oder ifNoneMatch='*' (nur neu)
    async putJson(key, obj, { ifMatch, ifNoneMatch } = {}) {
      const headers = { 'content-type': 'application/json' };
      if (ifMatch) headers['if-match'] = `"${ifMatch}"`;
      if (ifNoneMatch) headers['if-none-match'] = ifNoneMatch;
      const r = await call('PUT', key, { headers, body: JSON.stringify(obj) });
      if (r.status === 412 || r.status === 409) return { ok: false, status: r.status };
      if (!r.ok) return fail('PUT', r);
      return { ok: true, etag: unq(r.headers.get('etag')) };
    },
    async putObject(key, body, contentType = 'application/octet-stream') {
      const r = await call('PUT', key, { headers: { 'content-type': contentType }, body });
      if (!r.ok) return fail('PUT', r);
      return { ok: true, etag: unq(r.headers.get('etag')) };
    },
    async getBuffer(key) {
      const r = await call('GET', key, { headers: { 'accept-encoding': 'identity' } });
      if (r.status === 404) return null;
      if (!r.ok) return fail('GET', r);
      return Buffer.from(await r.arrayBuffer());
    },
    async head(key) { const r = await call('HEAD', key); if (r.status === 404) return null; if (!r.ok) return fail('HEAD', r); return { size: +r.headers.get('content-length'), contentType: r.headers.get('content-type') }; },
    async del(key) { const r = await call('DELETE', key); if (!r.ok && r.status !== 404) return fail('DELETE', r); return true; },
    async list(prefix, max = 1000) {
      const out = []; let token = '';
      do {
        const q = { 'list-type': '2', prefix, 'max-keys': String(Math.min(1000, max)) };
        if (token) q['continuation-token'] = token;
        const r = await call('GET', '', { query: q }); if (!r.ok) return fail('LIST', r);
        const t = await r.text();
        for (const c of xmlAll(t, 'Contents')) out.push({ key: xml1(c, 'Key'), size: +xml1(c, 'Size'), lastModified: xml1(c, 'LastModified'), etag: unq(xml1(c, 'ETag')) });
        token = xml1(t, 'IsTruncated') === 'true' ? xml1(t, 'NextContinuationToken') : '';
      } while (token && out.length < max);
      return out;
    },
    async createMultipart(key, contentType) {
      const r = await call('POST', key, { query: { uploads: '' }, headers: { 'content-type': contentType || 'application/octet-stream' } });
      if (!r.ok) return fail('CreateMultipartUpload', r);
      return xml1(await r.text(), 'UploadId');
    },
    async listParts(key, uploadId) {
      const parts = []; let marker = '';
      for (let i = 0; i < 20; i++) {
        const q = { uploadId }; if (marker) q['part-number-marker'] = marker;
        const r = await call('GET', key, { query: q });
        if (r.status === 404) return null;
        if (!r.ok) return fail('ListParts', r);
        const t = await r.text();
        for (const p of xmlAll(t, 'Part')) parts.push({ n: +xml1(p, 'PartNumber'), etag: unq(xml1(p, 'ETag')), size: +xml1(p, 'Size'), lastModified: xml1(p, 'LastModified') });
        if (xml1(t, 'IsTruncated') !== 'true') break; marker = xml1(t, 'NextPartNumberMarker');
      }
      return parts;
    },
    async completeMultipart(key, uploadId, parts) {
      const body = '<CompleteMultipartUpload>' + parts.sort((a, b) => a.n - b.n).map(p => `<Part><PartNumber>${p.n}</PartNumber><ETag>"${unq(p.etag)}"</ETag></Part>`).join('') + '</CompleteMultipartUpload>';
      const r = await call('POST', key, { query: { uploadId }, headers: { 'content-type': 'application/xml' }, body });
      const t = await r.text();
      if (!r.ok || /<Error>/.test(t)) { const e = new Error('R2 CompleteMultipartUpload: HTTP ' + r.status + ' ' + (xml1(t, 'Code') || '')); e.status = r.status; e.code = 'r2-complete'; throw e; }
      return true;
    },
    async abortMultipart(key, uploadId) { const r = await call('DELETE', key, { query: { uploadId } }); return r.ok || r.status === 404; },
    // Signierte URL (Abfrage-Signatur). expires in Sekunden.
    async presign(method, key, expires, query = {}) {
      const u = url(key, { ...query, 'X-Amz-Expires': String(expires) });
      const signed = await aws.sign(u.toString(), { method, aws: { signQuery: true } });
      return signed.url;
    },
  };
}
