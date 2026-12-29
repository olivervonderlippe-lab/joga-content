const { useState, useEffect, useMemo, useRef } = React;

/* ---------- Basis ---------- */
const TYPES = ['REACH', 'DO', 'ME', 'US'];
const TYPE_INFO = { REACH: 'neue Menschen holen', DO: 'Mitmachen / Nutzwert', ME: 'Oliver / Haltung', US: 'Gespräch / Bedürfnisse' };
// Primäre Kennzahl je Typ: daran wird grün/rot gemessen
const TYPE_METRIC = { REACH: 'followers', DO: 'saves', ME: 'comments', US: 'comments' };
const US_QUESTIONS = [
  'Was willst du mit 70 noch können?',
  'Was fällt dir heute schwerer als vor zehn Jahren?',
  'Welche Bewegung fehlt dir im Alltag?',
  'Was hast du als Kind gekonnt und heute verlernt?',
  'Wann hast du zuletzt auf dem Boden gesessen – freiwillig?',
  'Welche Treppe nervt dich am meisten?',
  'Was würdest du gern wieder ohne Nachdenken tun?',
  'Für wen willst du mit 70 noch beweglich sein?',
  'Was machst du morgens als Erstes gegen die Steifheit?',
  'Ihr habt gesagt: … Also machen wir heute genau das.',
];
const SKILLS = ['vom Boden aufstehen', 'Treppen steigen', 'Schuhe binden', 'über Kopf greifen', 'Balance halten', 'auf einem Bein stehen', 'mit Enkeln auf dem Boden spielen', 'wandern', 'lange sitzen ohne Schmerz', 'ruhig schlafen'];
const AREAS = ['Hüfte', 'Rücken', 'Nacken/Schulter', 'Beine', 'Hände', 'Augen', 'Balance', 'Kraft', 'Boden', 'Atem', 'Ganzkörper'];
const SITUATIONS = ['morgens eingerostet', 'nach 8 Stunden Sitzen', 'bevor du aufs Sofa gehst', 'vom Boden aufstehen', 'Treppe ohne Schnaufen', 'Schuhe binden', 'nach dem Autofahren', 'vor dem Einschlafen'];
const PATTERNS = {
  REACH: [
    { name: 'Versprechen + Zahl', form: '[N] Moves, die [Wirkung]', ex: '2 Moves, die dich 20 Jahre jünger wirken lassen.' },
    { name: 'Superlativ-Behauptung', form: 'Die [Adjektiv] [Sache] der Welt', ex: 'Die geilste Bewegungsroutine der Welt.' },
    { name: 'Fähigkeit mit 70', form: 'Mach das, damit du mit 70 noch [Fähigkeit]', ex: 'Mach das, damit du mit 70 noch ohne Hände vom Boden hochkommst.' },
    { name: 'Diagnose-Umkehr', form: 'Du bist nicht [X]. Du bist [Y].', ex: 'Du bist morgens nicht alt. Du bist eingerostet.' },
  ],
  DO: [
    { name: 'Nutzen + Dauer', form: '1 MINUTE JOGA – [NUTZEN]', ex: '1 MINUTE JOGA – FÜR DEINE HÜFTE' },
    { name: 'Situation + Dauer', form: '1 MINUTE JOGA – [SITUATION]', ex: '1 MINUTE JOGA – NACH 8 STUNDEN SITZEN' },
    { name: 'Körperteil spricht', form: 'Dein [Körperteil] [Zustand] gerade.', ex: 'Dein Nacken hasst dich gerade.' },
    { name: 'Ersatz', form: '[Bewegung] statt [Gewohnheit]', ex: 'Mach das statt Kaffee.' },
  ],
  US: [
    { name: 'Große Frage', form: 'Was willst du mit 70 noch können?', ex: 'Meine Antwort kennst du. Jetzt interessiert mich deine.' },
    { name: 'Vergleich zu früher', form: 'Was fällt dir heute schwerer als vor zehn Jahren?', ex: 'Bei mir: Schuhe binden im Stehen.' },
    { name: 'Lücke im Alltag', form: 'Welche Bewegung fehlt dir im Alltag?', ex: 'Nicht Sport. Bewegung.' },
    { name: 'Ihr habt gesagt', form: 'Ihr habt gesagt: [Problem]. Also machen wir heute genau das.', ex: 'Petra will mit 70 noch mit den Enkeln auf dem Boden spielen. Petra: Diese 3 sind für dich.' },
  ],
  ME: [
    { name: 'Nicht für X, sondern Y', form: 'Mit 56 [tue ich] nicht mehr für [X]. Sondern für [Y].', ex: 'Mit 56 trainiere ich nicht mehr für Optik. Sondern dafür, mit 70 noch beweglich zu sein.' },
    { name: 'Damals / heute', form: 'Was ich mit 56 anders mache als mit 36.', ex: 'Mit 56 zählt Pause mehr als Puls.' },
    { name: 'Heute ehrlich', form: 'Heute [Zustand]. Also [Handlung].', ex: 'Heute hatte ich keinen Bock. Also zehn Minuten.' },
    { name: 'Objekt-Metapher', form: 'Dein Körper ist kein [Objekt].', ex: 'Dein Körper ist kein Campingstuhl.' },
  ],
};
const GOALS_DEFAULT = { saves: 0.019, followers: 0.008, comments: 0.00035, commentsUS: 0.001, start: '2026-09-15', weeks: 4 };
const BASELINE = [
  { id: 'b1', date: '2026-08-27', type: 'DO', hook: 'Die geilste Bewegungsroutine der Welt', len: 48, recutOf: '', views: 159536, v3: 78180, saves: 3171, reacts: 1918, shares: 132, comments: 36, followers: 846, notes: 'Baseline' },
  { id: 'b2', date: '2026-08-31', type: 'REACH', hook: '2 Moves, die dich 20 Jahre jünger wirken lassen', len: 16, recutOf: '', views: 189986, v3: 88975, saves: 2864, reacts: 2919, shares: 182, comments: 38, followers: 1656, notes: 'Baseline' },
  { id: 'b3', date: '2026-09-02', type: 'ME', hook: 'Mit 56 trainiere ich nicht mehr für Optik', len: 28, recutOf: '', views: 205624, v3: 128831, saves: 2146, reacts: 2347, shares: 114, comments: 80, followers: 1313, notes: 'Baseline' },
];
const REVIEW_Q = [
  'Kommentieren dieselben Namen wiederholt?',
  'Funktioniert „1 Minute JOGA“ wiederholt?',
  'Reagieren Menschen auf Oliver – nicht nur auf die Übung?',
  'ME-Videos: weniger Views, mehr Gespräch?',
  'Taucht „meine JOGA-Minute“ von selbst auf?',
  'Welche Bedürfnisse/Themen tauchen wiederholt in Kommentaren auf?',
];
// Bewertung eines Reels nach der Kennzahl seines Typs: 'ok' | 'bad' | null
function verdict(r, g) {
  if (r.views === '' || r.views == null) return null;
  const m = TYPE_METRIC[r.type] || 'saves';
  const v = pct(r[m], r.views); if (v == null) return null;
  const goal = m === 'saves' ? g.saves : m === 'followers' ? g.followers : (r.type === 'US' ? g.commentsUS : g.comments);
  return v >= goal ? 'ok' : 'bad';
}
const fmtP3 = (x) => x == null ? '–' : (x * 100).toFixed(x < 0.001 ? 3 : 2).replace('.', ',') + ' %';

const uid = () => Math.random().toString(36).slice(2, 9);
const todayISO = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
// Zeitzonensicher: reines UTC-Kalenderrechnen. (Die frühere Version rechnete lokal und gab UTC aus – in Hamburg verschob das jedes Datum um einen Tag zurück.)
const addDays = (iso, n) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const dayDiff = (a, b) => Math.round((new Date(a + 'T00:00:00Z') - new Date(b + 'T00:00:00Z')) / 864e5); // a − b in Tagen
const WD = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
const wdName = (iso) => WD[new Date(iso + 'T00:00:00Z').getUTCDay()];
const fmtD = (iso) => iso ? iso.slice(8, 10) + '.' + iso.slice(5, 7) + '.' : '';
const pct = (a, b) => (b > 0 && a !== '' && a != null) ? a / b : null;
const fmtP = (x) => x == null ? '–' : (x * 100).toFixed(2).replace('.', ',') + ' %';
const fmtN = (x) => (x == null || x === '') ? '–' : Number(x).toLocaleString('de-DE');
const weekOf = (iso, goals) => { if (!iso) return null; const s = new Date(goals.start), d = new Date(iso); const diff = Math.floor((d - s) / 864e5); if (diff < 0) return 0; return Math.floor(diff / 7) + 1; };
const weekLabel = (w) => w === 0 ? 'Base' : 'W' + w;

/* ---------- Speicher ---------- */
const PIN_KEY = 'joga_pin';
const api = {
  headers() { return { 'content-type': 'application/json', 'x-joga-pin': localStorage.getItem(PIN_KEY) || '' }; },
  env: null, // 'live' oder 'test', vom Server gemeldet (Deploy-Previews arbeiten mit getrennten Testdaten)
  // Laden liefert Daten plus Serverkennung (ETag, Revision). Netzwerkfehler und Serverfehler werden unterschieden.
  async load() { let r; try { r = await fetch('/api/data', { headers: this.headers(), cache: 'no-store' }); } catch (e) { throw apiErr('offline', 'Keine Verbindung'); }
    this.env = r.headers.get('x-joga-data') || this.env; if (r.status === 401) throw new Error('PIN'); if (!r.ok) throw await httpErr(r, 'Laden fehlgeschlagen');
    const text = await r.text(); return { raw: text, data: JSON.parse(text), etag: r.headers.get('x-joga-etag') || 'none', rev: +(r.headers.get('x-joga-rev') || 0), savedAt: r.headers.get('x-joga-saved-at') || null, bytes: SYNC.utf8(text), writer: r.headers.get('x-joga-writer') || null }; },
  async meta() { const r = await fetch('/api/data?action=meta', { headers: this.headers(), cache: 'no-store' }); if (r.status === 401) throw new Error('PIN'); if (!r.ok) throw apiErr('server', 'Messung fehlgeschlagen (' + r.status + ')'); return r.json(); },
  // Backups (Schritt C + D1). Admin-PIN nur für Löschen und Wiederherstellen, je Anfrage.
  async bk(q, init = {}) { let r; try { r = await fetch('/api/backup?' + q, { ...init, headers: { ...this.headers(), ...(init.headers || {}) }, cache: 'no-store' }); } catch (e) { throw apiErr('offline', 'Keine Verbindung'); }
    if (r.status === 401) throw new Error('PIN'); return r; },
  async bkJson(q, init) { const r = await this.bk(q, init); const d = await r.json().catch(() => ({})); if (!r.ok) throw apiErr(d.code || 'server', d.error || 'Fehler (' + r.status + ')'); return d; },
  backupList() { return this.bkJson('action=list'); },
  backupCreate() { return this.bkJson('action=create', { method: 'POST' }); },
  async backupText(key) { const r = await this.bk('action=download&key=' + encodeURIComponent(key)); if (!r.ok) { const d = await r.json().catch(() => ({})); throw apiErr(d.code || 'server', d.error || 'Download fehlgeschlagen (' + r.status + ')'); }
    const text = await r.text(); if (r.headers.get('x-joga-backup-ok') !== '1') throw apiErr('corrupt', 'Backup nicht bestätigt geprüft'); return { text, ok: true }; },
  backupDelete(key, admin) { return this.bkJson('key=' + encodeURIComponent(key), { method: 'DELETE', headers: { 'x-joga-admin': admin } }); },
  backupCheck(src) { return this.bkJson('action=check' + (src.key ? '&key=' + encodeURIComponent(src.key) : ''), { method: 'POST', body: src.key ? undefined : src.text }); },
  // Live: zusätzlich das Bestätigungswort als Header (serverseitig geprüft)
  restore(src, admin, base, confirm) { return this.bkJson('action=restore' + (src.key ? '&key=' + encodeURIComponent(src.key) : ''), { method: 'POST', body: src.key ? undefined : src.text, headers: { 'x-joga-admin': admin, 'x-joga-base-etag': base || 'none', ...(confirm ? { 'x-joga-confirm': confirm } : {}) } }); },
  restoreLock(locked, admin) { return this.bkJson('action=restore-lock', { method: 'POST', body: JSON.stringify({ locked }), headers: { 'x-joga-admin': admin } }); },
  restoreLog() { return this.bkJson('action=restore-log'); },
  // Admin-Aktion: Admin-PIN nur für diese eine Anfrage (Header), nie gespeichert, nie in der URL. Basisstand macht die Kopie atomar.
  async seedPreview(opts) { const r = await fetch('/api/data?action=seed-preview', { method: 'POST', body: JSON.stringify(opts || {}), headers: { ...this.headers(), 'content-type': 'application/json' }, cache: 'no-store' }); const d = await r.json().catch(() => ({})); if (!r.ok) throw apiErr(d.code || 'server', d.error || 'Vorschau fehlgeschlagen (' + r.status + ')'); return d; },
  async seedFromLive(admin, base, opts) { const r = await fetch('/api/data?action=seed-from-live', { method: 'POST', body: JSON.stringify(opts || {}), headers: { ...this.headers(), 'content-type': 'application/json', 'x-joga-admin': admin, 'x-joga-base-etag': base || 'none' } }); const d = await r.json().catch(() => ({})); if (!r.ok) throw apiErr(d.code || 'server', d.error || 'Kopieren fehlgeschlagen (' + r.status + ')'); return d; },
  // Speichern nur auf bekanntem Stand (ETag). 409 = Konflikt: der Server wurde inzwischen von anderer Stelle geändert.
  async save(body, base, rev) { let r; try { r = await fetch('/api/data', { method: 'PUT', headers: { ...this.headers(), 'x-joga-base-etag': base || 'none', 'x-joga-rev': String(rev), 'x-joga-client': syncClient() }, body }); } catch (e) { throw apiErr('offline', 'Keine Verbindung'); }
    if (r.status === 401) throw new Error('PIN'); const d = await r.json().catch(() => ({}));
    if (r.status === 409) throw apiErr('conflict', d.error || 'Konflikt', d.server); if (r.status === 413) throw apiErr('toolarge', 'Dokument zu groß für die Übertragung'); if (r.status === 428) throw apiErr('base', d.error || 'Basisstand fehlt');
    if (r.status === 429) throw apiErr('locked', d.error || 'Vorübergehend gesperrt'); if (r.status === 503) throw apiErr('config', d.error || 'Server nicht konfiguriert');
    if (r.status === 423) throw apiErr('restorelock', d.error || 'Wiederherstellung läuft – Speichern pausiert');
    if (!r.ok) throw apiErr('server', 'Serverfehler (' + r.status + ')'); return d; },
  // Speicherarchitektur S1: Konzept-Objekte (/api/ce). Rückgabe immer { status, data, text, headers }, nie eine Ausnahme bei HTTP-Fehlern.
  async ce(method, query, init = {}) { let r; try { r = await fetch('/api/ce?' + query, { method, headers: { ...this.headers(), ...(init.headers || {}) }, body: init.body, cache: 'no-store' }); } catch (e) { return { status: 0, data: { error: 'Keine Verbindung' } }; }
    if (r.status === 401) throw new Error('PIN'); const text = await r.text(); let data = null; try { data = JSON.parse(text); } catch (e) { data = null; }
    return { status: r.status, data, text, headers: { etag: r.headers.get('x-joga-etag') || '', rev: r.headers.get('x-joga-rev') || '0', sha: r.headers.get('x-joga-sha') || '', state: r.headers.get('x-joga-state') || 'active' } }; },
  async ki(type, params) { const r = await fetch('/api/joga', { method: 'POST', headers: this.headers(), body: JSON.stringify({ type, params }) }); const d = await r.json(); if (!r.ok) throw new Error(d.error || 'KI-Fehler'); return d.lines; },
};
const httpErr = async (r, what) => { const d = await r.json().catch(() => ({})); return apiErr(r.status === 429 ? 'locked' : r.status === 503 ? 'config' : 'server', (d.error || what + ' (' + r.status + ')') + (d.until ? ' Bis ' + new Date(d.until).toLocaleTimeString('de-DE') + '.' : '')); };
const apiErr = (code, msg, server) => { const e = new Error(msg); e.code = code; e.server = server; return e; };
const syncClient = () => { try { let id = localStorage.getItem('joga_client'); if (!id) { id = Math.random().toString(36).slice(2, 8); localStorage.setItem('joga_client', id); } return SYNC.clientLabel(navigator.userAgent) + ' ' + id; } catch (e) { return SYNC.clientLabel(navigator.userAgent); } };
const emptyState = () => ({ v: 1, goals: GOALS_DEFAULT, reels: BASELINE, reviews: {}, moves: SEED_MOVES, shoots: [], hookNotes: [], oliContent: OLI_SEED, content: [], tests: [], contentMigrated: false });

/* ---------- Oli-Content-Bibliothek ---------- */
const OLI_FORMATS = ['Oli Geht', 'Oli Klärt', 'Typisch Mann', 'Oli Bewegt Hamburg'];
const OLI_STATUS = ['Idee', 'Skript fertig', 'gedreht', 'gepostet'];
// Seed aus JOGA_Oli_Drehscripte_V1_2_Audit.docx (Stand 23.09.2026) — die vier
// priorisierten Oli-Klärt-Folgen und die vier "Kopf sagt 26"-Piloten stehen
// bereits mit fertigem Skript, der Rest als Idee/Reserve.
const OLI_SEED = [
  { id: uid(), format: 'Oli Klärt', title: 'UNTER 10.000 SCHRITTEN ZÄHLT\'S NICHT?', status: 'Skript fertig',
    script: 'Oli: "Zum Glück kann dein Körper nicht zählen."\n\nEinordnung: Große Dosis-Wirkungs-Metaanalyse 2025 (Ding et al., Lancet Public Health, 57 Studien/35 Kohorten): Knickpunkt bei ca. 5.000–7.000 Schritten, 7.000 vs. 2.000 = 47% niedrigeres Sterberisiko. 10.000 bleiben sinnvoll, sind aber keine magische Grenze.\n\nSchluss: "7.842? Dein Körper sagt nicht: schade."\n\nQuelle: Ding D et al., Lancet Public Health 2025;10(8):e668–e681. PMID 40713949.', src: 'V1.2-Audit' },
  { id: uid(), format: 'Oli Klärt', title: 'STEIF? DANN MUSST DU MEHR DEHNEN.', status: 'Skript fertig',
    script: 'Oli: "Oder stärker werden."\n\nEinordnung: Dehnen verbessert ROM. Aber Krafttraining über volle Bewegungsamplitude kann ROM ähnlich gut verbessern (Alizadeh et al. 2023: ES=0,73 Krafttraining, kein signifikanter Unterschied zu Stretching ES=0,08 p=0,79).\n\nDemo: passive Dehnung → gleiche Richtung aktiv unter Kraft.\n\nSchluss: "Beweglichkeit kann man dehnen. Und belasten."\n\nQuelle: Alizadeh S et al., Sports Med 2023;53(3):707–722. PMID 36622555.', src: 'V1.2-Audit' },
  { id: uid(), format: 'Oli Klärt', title: 'BALANCE HAT MAN. ODER EBEN NICHT.', status: 'Skript fertig',
    script: 'Oli steht auf einem Bein, wackelt kurz: "Praktisch. Dann könnte ich jetzt aufhören."\n\nEinordnung: Balance ist trainierbar, gut belegt in der Sturzpräventions-Forschung; WHO empfiehlt älteren Erwachsenen multikomponentes Training mit Balance und Kraft.\n\nDemo: Progression Boden → ein Bein → Kopfbewegung/Reach.\n\nSchluss: "Wackeln ist nicht das Gegenargument. Wackeln ist das Training."', src: 'V1.2-Audit' },
  { id: uid(), format: 'Oli Klärt', title: 'KNIE NIE ÜBER DIE ZEHEN?', status: 'Skript fertig',
    script: 'Oli: "Dann wird eine Kniebeuge ziemlich kompliziert."\n\nDemo: einmal künstlich mit fast senkrechtem Schienbein squatten, dann natürlich.\n\nEinordnung: Fry et al. 2003 (7 krafttrainierte Männer) – künstliche Begrenzung der Knievorverlagerung senkt Kniedrehmoment, erhöht aber Hüftdrehmoment stark. Nicht die 1070%-Zahl verwenden, nur die Richtung.\n\nSchluss: "Nicht die Zehen sind die rote Linie."\n\nQuelle: Fry AC et al., J Strength Cond Res 2003;17(4):629–633. PMID 14636100.', src: 'V1.2-Audit' },
  { id: uid(), format: 'Oli Klärt', title: 'ZU ALT FÜR MUSKELAUFBAU?', status: 'Idee',
    script: 'Reserve für Staffel 2. Oli: "Deine Muskeln haben keinen Rentenbescheid bekommen." Quelle: de Santana DA et al., Experimental Gerontology 2024. PMID 39579806.', src: 'V1.2-Audit' },
  { id: uid(), format: 'Oli Klärt', title: 'VOR SPORT: ERST MAL LANGE DEHNEN?', status: 'Idee',
    script: 'Reserve für Staffel 2. Statisches Dehnen explizit, nicht pauschal "Dehnen". Quelle: Herbert & Gabriel, BMJ 2002;325:468. PMID 12202327.', src: 'V1.2-Audit' },
  { id: uid(), format: 'Oli Klärt', title: 'IST PILATES KRAFTTRAINING?', status: 'Idee',
    script: 'Später/differenziert drehen, nicht als Pilotfolge – Studienlage uneinheitlich. "Die nervige Antwort: kommt drauf an."', src: 'V1.2-Audit' },
  { id: uid(), format: 'Typisch Mann', title: 'KOPF SAGT: SOCKE. 3 SEKUNDEN.', status: 'Skript fertig',
    script: 'Oli versucht Socke im Stehen anzuziehen. Wackler. Fuß runter. Neuer Versuch. Wand.\nBottom erst am Ende: "KÖRPER HAT RÜCKFRAGEN."\nOli trocken: "Geht doch."\n\nKontrollierbar: kein Tier/Kind/Passant nötig.', src: 'V1.2-Audit' },
  { id: uid(), format: 'Typisch Mann', title: 'KOPF SAGT: ICH STEH EINFACH AUF.', status: 'Skript fertig',
    script: 'Oli sitzt auf dem Boden. Beginnt aufzustehen, stoppt, sortiert Beine neu, Hand dazu, kurzer Blick aufs Sofa – entscheidet sich bewusst für saubere Variante, steht auf.\nEnde: "KÖRPER: WIR BESPRECHEN DAS KURZ."\nWichtig: nicht künstlich 90-jährig spielen, Humor aus dem Mikro-Moment des Planens.', src: 'V1.2-Audit' },
  { id: uid(), format: 'Typisch Mann', title: 'KOPF: KANN ICH.', status: 'Skript fertig',
    script: 'Oli sieht eleganten Mobility-Move auf dem eigenen Handy.\nCut: Startposition. Cut: kurzer Versuch. Cut: Oli sitzt/liegt da, schaut in Kamera.\nBottom: "KÖRPER: INTERESSANTE THEORIE."\nKein Sturz nötig, kein Slapstick.', src: 'V1.2-Audit' },
  { id: uid(), format: 'Typisch Mann', title: 'ICH DEHNE MICH NUR KURZ.', status: 'Skript fertig',
    script: 'Oli beginnt simplen Stretch. Sieht, dass noch mehr geht. Nächste Position. Noch eine. Noch eine.\nCut auf Uhr. Bottom: "37 MINUTEN SPÄTER." Oli: "Jetzt kann ich anfangen."', src: 'V1.2-Audit' },
  { id: uid(), format: 'Typisch Mann', title: 'Ich brauche keine Anleitung.', status: 'Idee',
    script: 'Reserve (verständlich/billig, aber noch zu generisch – nicht Oli-eigen genug für Pilot). Falsch zusammenbauen, Schraube übrig, heimlich Anleitung lesen.', src: 'V1.2-Audit' },
  { id: uid(), format: 'Typisch Mann', title: 'Ich mach nur schnell ein Video.', status: 'Idee',
    script: 'Reserve. Kamera/Licht aufbauen, Versprecher, Akku leer, falscher Winkel – alles selbst herstellbar, kein Tier/Kind. Bottom: "2 STUNDEN SPÄTER."', src: 'V1.2-Audit' },
  { id: uid(), format: 'Oli Geht', title: 'Ich hab beruflich jahrelang versucht, Aufmerksamkeit zu erzeugen. Jetzt entscheidet ein Algorithmus, ob ich welche bekomme.', status: 'Skript fertig',
    script: 'Richtung: Werbung vs. Creator-Leben. Selbstironie statt Algorithmus-Jammern. Konkreter Auslöser + eigene Beobachtung + Satz zum Landen nicht vergessen.', src: 'V1.2-Audit' },
  { id: uid(), format: 'Oli Geht', title: 'Warum ich Bewegung Körperpflege nenne.', status: 'Skript fertig',
    script: 'Bleibt – echte Markenhaltung, gehört zu Oli. Vergleich: niemand fragt, wie viele Reps du beim Zähneputzen schaffst.', src: 'V1.2-Audit' },
  { id: uid(), format: 'Oli Geht', title: 'Ein Video braucht 15 Sekunden. Bis es 15 Sekunden lang ist, brauchst du zwei Stunden.', status: 'Skript fertig',
    script: 'Produktionsabsurditäts-Beobachtung, kann als Oli Geht oder Comedy funktionieren.', src: 'V1.2-Audit' },
  { id: uid(), format: 'Oli Geht', title: 'Freier Wochen-Slot', status: 'Idee',
    script: 'Kein vorbereitetes Thema. Nur drehen, wenn in der Woche tatsächlich etwas passiert/auffällt. Regel: erst drehen, wenn konkreter Auslöser + eigene Beobachtung + Satz zum Landen existieren.', src: 'V1.2-Audit' },
  // Route 1 — komplett fertig ausgearbeitet (Shotlists stehen), aber laut
  // Strategie V1/V1.2-Audit bewusst geparkt bis nach Auswertung des
  // 4-Wochen-FB-Tests (12.10.2026). Status "Idee" mit explizitem Parkhinweis,
  // damit hier niemand aus Versehen einen Drehtag ansetzt.
  { id: uid(), format: 'Oli Bewegt Hamburg', title: '1. Elbphilharmonie / Marco-Polo-Terrassen', status: 'Idee',
    script: 'GEPARKT bis nach dem FB-Test (12.10.). Move: großer Sidebend → Rotation → Reach. Charakter: groß, elegant, grafisch — genug Abstand für Hochformat mit Elphi im Bild, nicht der Touristen-Standardshot. Shotlist: Establisher weit → Oli geht Richtung Terrasse ins Bild → Move ×2 Takes → Abgang: Gehen Richtung Kamera, Schuhe/Treppe, Blick zurück zur Elphi.', src: 'Oli-Content-Konzept' },
  { id: uid(), format: 'Oli Bewegt Hamburg', title: '2. Landungsbrücken', status: 'Idee',
    script: 'GEPARKT bis nach dem FB-Test (12.10.). Move: Lunge → Rotation → Reach, dynamisch, passt zu Wasser/Schiffen im Hintergrund. Kamera mit Tiefe. + Oli Geht hier: "Warum ich mit 56 manche Dinge komplett anders sehe als mit 36."', src: 'Oli-Content-Konzept' },
  { id: uid(), format: 'Oli Bewegt Hamburg', title: '3. Alter Elbtunnel', status: 'Idee',
    script: 'GEPARKT bis nach dem FB-Test (12.10.). Move: Wide Squat → Side Shift/Reach, oder eine Balance. Kamera tief und exakt mittig — Symmetrie/Fluchtpunkt ist das Bild. Kein Oli Geht hier (Akustik im Tunnel schwierig).', src: 'Oli-Content-Konzept' },
  { id: uid(), format: 'Oli Bewegt Hamburg', title: '4. Millerntor / St. Pauli', status: 'Idee',
    script: 'GEPARKT bis nach dem FB-Test (12.10.). Move: Deep Squat → Rotation, oder kraftvoller Bodenmove. Charakter: rau, frontal. + Oli Geht hier: "Warum Männer so unglaublich schlecht darin sind zuzugeben, dass sie etwas nicht können." + Comedy-B-Roll (passt zum rauen Look von Typisch Mann).', src: 'Oli-Content-Konzept' },
  { id: uid(), format: 'Oli Bewegt Hamburg', title: '5. Jungfernstieg / Binnenalster', status: 'Idee',
    script: 'GEPARKT bis nach dem FB-Test (12.10.). Move: Standing Figure Four → Rotation/Balance. Charakter: bewusst urban, Passanten dürfen durchs Bild — Kontrast hektischer Ort vs. kontrollierter Oli ist das Bild.', src: 'Oli-Content-Konzept' },
  { id: uid(), format: 'Oli Bewegt Hamburg', title: '6. Außenalster / Alsterpark', status: 'Idee',
    script: 'GEPARKT bis nach dem FB-Test (12.10.). Move: ein Balance-Move — nicht Tree Pose, zu klischeehaft. + Oli Geht hier (beste Location dafür): "Warum ich Bewegung inzwischen nicht mehr als Sport betrachte."', src: 'Oli-Content-Konzept' },
  { id: uid(), format: 'Oli Bewegt Hamburg', title: '7. Stadtpark / Planetarium', status: 'Idee',
    script: 'GEPARKT bis nach dem FB-Test (12.10.). Move: etwas Großes, athletischer. Charakter: Planetarium als klarer Hamburg-Identifier, ohne wieder Hafen zu zeigen.', src: 'Oli-Content-Konzept' },
  { id: uid(), format: 'Oli Bewegt Hamburg', title: '8. Bonus: Winterhude / Uhlenhorst', status: 'Idee',
    script: 'GEPARKT bis nach dem FB-Test (12.10.). Move: bewusst unspektakulär — "Hamburg ist nicht nur Elphi." Ort: Straßenecke, Kanal, Hofweg o. Ä. + Oli Geht hier (bewusst NICHT übers Bewegen): Vorschlag "Ich hab mein halbes Leben Werbung gemacht. Deshalb glaub ich fast nichts mehr, was auf einer Verpackung steht." (austauschbar).', src: 'Oli-Content-Konzept' },
];

/* ---------- UI-Bausteine ---------- */
const Btn = ({ children, onClick, kind = 'ghost', small, disabled, className = '' }) => (
  <button onClick={onClick} disabled={disabled} className={`btn btn-${kind} ${small ? 'btn-sm' : ''} ${className}`}>{children}</button>
);
const Field = ({ label, children, className = '' }) => (
  <label className={`field ${className}`}><span>{label}</span>{children}</label>
);
const Num = ({ value, onChange, placeholder }) => (
  <input type="number" inputMode="numeric" value={value ?? ''} placeholder={placeholder} onChange={e => onChange(e.target.value === '' ? '' : Number(e.target.value))} />
);
const Tag = ({ children, on, onClick }) => <button className={`tag ${on ? 'on' : ''}`} onClick={onClick}>{children}</button>;

/* ---------- Board ---------- */
function ReelForm({ initial, onSave, onCancel, reels }) {
  const [r, setR] = useState(initial);
  const set = (k, v) => setR(x => ({ ...x, [k]: v }));
  return (
    <div className="sheet">
      <div className="grid2">
        <Field label="Datum"><input type="date" value={r.date} onChange={e => set('date', e.target.value)} /></Field>
        <Field label="Typ"><select value={r.type} onChange={e => set('type', e.target.value)}>{TYPES.map(t => <option key={t} value={t}>{t} – {TYPE_INFO[t]}</option>)}</select></Field>
      </div>
      <Field label="Hook / Titel"><input value={r.hook} onChange={e => set('hook', e.target.value)} placeholder="So wie es im Video steht" /></Field>
      <div className="grid2">
        <Field label="Länge (Sek.)"><Num value={r.len} onChange={v => set('len', v)} /></Field>
        <Field label="Recut von"><select value={r.recutOf} onChange={e => set('recutOf', e.target.value)}><option value="">– keins –</option>{reels.filter(x => x.id !== r.id && !x.recutOf).map(x => <option key={x.id} value={x.id}>{fmtD(x.date)} {x.hook.slice(0, 28)}</option>)}</select></Field>
      </div>
      <p className="hint">Zahlen frühestens 48 Stunden nach Veröffentlichung eintragen. Quelle: FB-Beitragsdetails.</p>
      <div className="grid3">
        <Field label="Views"><Num value={r.views} onChange={v => set('views', v)} /></Field>
        <Field label="3-Sek-Views"><Num value={r.v3} onChange={v => set('v3', v)} /></Field>
        <Field label="Saves"><Num value={r.saves} onChange={v => set('saves', v)} /></Field>
        <Field label="Reaktionen"><Num value={r.reacts} onChange={v => set('reacts', v)} /></Field>
        <Field label="Shares"><Num value={r.shares} onChange={v => set('shares', v)} /></Field>
        <Field label="Kommentare"><Num value={r.comments} onChange={v => set('comments', v)} /></Field>
      </div>
      <Field label="Netto-Follower"><Num value={r.followers} onChange={v => set('followers', v)} /></Field>
      <Field label="Was sagen die Leute?"><textarea rows={2} value={r.notes} onChange={e => set('notes', e.target.value)} /></Field>
      <div className="row end">
        <Btn onClick={onCancel}>Abbrechen</Btn>
        <Btn kind="primary" onClick={() => onSave(r)} disabled={!r.date || !r.hook}>Speichern</Btn>
      </div>
    </div>
  );
}

function Board({ state, update }) {
  const [edit, setEdit] = useState(null);
  const [filter, setFilter] = useState('ALLE');
  const g = state.goals;
  const reels = useMemo(() => [...state.reels].sort((a, b) => b.date.localeCompare(a.date)), [state.reels]);
  const shown = reels.filter(r => filter === 'ALLE' || r.type === filter);
  const save = (r) => { update(s => ({ ...s, reels: s.reels.some(x => x.id === r.id) ? s.reels.map(x => x.id === r.id ? r : x) : [...s.reels, r] })); setEdit(null); };
  const del = (id) => { if (confirm('Reel löschen?')) update(s => ({ ...s, reels: s.reels.filter(x => x.id !== id) })); setEdit(null); };
  const blank = () => ({ id: uid(), date: todayISO(), type: 'DO', hook: '', len: '', recutOf: '', views: '', v3: '', saves: '', reacts: '', shares: '', comments: '', followers: '', notes: '' });
  return (
    <section>
      <header className="head">
        <h1>Board</h1>
        <Btn kind="primary" onClick={() => setEdit(blank())}>+ Reel</Btn>
      </header>
      {edit && <ReelForm initial={edit} reels={state.reels} onSave={save} onCancel={() => setEdit(null)} />}
      <div className="row wrap">{['ALLE', ...TYPES].map(t => <Tag key={t} on={filter === t} onClick={() => setFilter(t)}>{t}</Tag>)}</div>
      {shown.length === 0 && <p className="empty">Noch kein Reel. Trag das erste Haupt-Reel ein, sobald die 48-Stunden-Zahlen da sind.</p>}
      <ul className="list">
        {shown.map(r => {
          const sp = pct(r.saves, r.views), fp = pct(r.followers, r.views), q3 = pct(r.v3, r.views), cp = pct(r.comments, r.views);
          const m = TYPE_METRIC[r.type], vd = verdict(r, g);
          const cls = (k) => (m === k && vd) ? vd : '';
          const orig = r.recutOf ? state.reels.find(x => x.id === r.recutOf) : null;
          const recutWarn = orig && orig.views && r.views !== '' && r.views < orig.views / 3;
          return (
            <li key={r.id} className="card" onClick={() => setEdit(r)}>
              <div className="card-top">
                <span className={`type type-${r.type}`} title={TYPE_INFO[r.type]}>{r.type}</span>
                <span className="meta">{fmtD(r.date)} · {weekLabel(weekOf(r.date, g))}{r.len ? ` · ${r.len} s` : ''}{orig ? ' · Recut' : ''}</span>
              </div>
              <div className="hook">{r.hook}</div>
              {r.views !== '' && r.views != null ? (
                <div className="stats">
                  <div><b>{fmtN(r.views)}</b><small>Views</small></div>
                  <div className={cls('saves')}><b>{fmtP(sp)}</b><small>Saves</small></div>
                  <div className={cls('followers')}><b>{fmtP(fp)}</b><small>Follower</small></div>
                  <div className={cls('comments')}><b>{fmtN(r.comments)}</b><small>Komm. {cp != null && <span>{fmtP3(cp)}</span>}</small></div>
                  <div><b>{q3 == null ? '–' : Math.round(q3 * 100) + ' %'}</b><small>3 Sek.</small></div>
                </div>
              ) : <div className="pending">Zahlen fehlen</div>}
              {recutWarn && <div className="warn">Recut unter einem Drittel des Originals – FB erkennt es vermutlich als Duplikat.</div>}
              {r.notes && r.notes !== 'Baseline' && <div className="notes">{r.notes}</div>}
            </li>
          );
        })}
      </ul>
      {edit && state.reels.some(x => x.id === edit.id) && <div className="row end"><Btn small onClick={() => del(edit.id)}>Dieses Reel löschen</Btn></div>}
    </section>
  );
}

/* ---------- Review ---------- */
function Review({ state, update }) {
  const g = state.goals;
  const weeks = [0, ...Array.from({ length: g.weeks }, (_, i) => i + 1)];
  const agg = (w) => {
    const rs = state.reels.filter(r => weekOf(r.date, g) === w && !r.recutOf && r.views !== '' && r.views != null);
    const avg = (f) => { const v = rs.map(f).filter(x => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
    const sum = (k) => rs.reduce((a, r) => a + (Number(r[k]) || 0), 0);
    const by = (t, f) => { const v = rs.filter(r => r.type === t).map(f).filter(x => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
    const best = rs.slice().sort((a, b) => (pct(b.followers, b.views) || 0) - (pct(a.followers, a.views) || 0))[0];
    const ok = rs.filter(r => verdict(r, g) === 'ok').length;
    return { n: rs.length, ok, saves: avg(r => pct(r.saves, r.views)), fol: avg(r => pct(r.followers, r.views)), sumFol: sum('followers'), sumCom: sum('comments'), sumViews: sum('views'), doSaves: by('DO', r => pct(r.saves, r.views)), reachFol: by('REACH', r => pct(r.followers, r.views)), meCom: by('ME', r => pct(r.comments, r.views)), usCom: by('US', r => pct(r.comments, r.views)), best };
  };
  const [open, setOpen] = useState(() => { const w = weekOf(todayISO(), g); return Math.min(Math.max(w, 1), g.weeks); });
  const rev0 = state.reviews[open] || { q: [], decision: '' };
  const rev = { ...rev0, q: REVIEW_Q.map((_, i) => rev0.q[i] || '') };
  const setRev = (patch) => update(s => ({ ...s, reviews: { ...s.reviews, [open]: { ...rev, ...patch } } }));
  return (
    <section>
      <header className="head"><h1>Wochenreview</h1><span className="meta">Test {fmtD(g.start)}–{fmtD(addDays(g.start, g.weeks * 7 - 1))}</span></header>
      <table className="tbl">
        <thead><tr><th>Woche</th><th>Reels</th><th>Ziel erreicht</th><th>Ø Saves</th><th>Ø Follower</th><th>Σ Follower</th><th>Σ Komm.</th></tr></thead>
        <tbody>
          {weeks.map(w => { const a = agg(w); return (
            <tr key={w} className={w === open ? 'sel' : ''} onClick={() => w > 0 && setOpen(w)}>
              <td>{weekLabel(w)}{w > 0 && <small> {fmtD(addDays(g.start, (w - 1) * 7))}</small>}</td>
              <td>{a.n}</td>
              <td className={a.n ? (a.ok / a.n >= 0.5 ? 'ok' : 'bad') : ''}>{a.n ? `${a.ok}/${a.n}` : '–'}</td>
              <td>{fmtP(a.saves)}</td>
              <td>{fmtP(a.fol)}</td>
              <td>{fmtN(a.sumFol)}</td><td>{fmtN(a.sumCom)}</td>
            </tr>); })}
        </tbody>
      </table>
      {(() => { const a = agg(open); return (
        <div className="sheet">
          <h2>Woche {open}</h2>
          <div className="stats">
            <div className={a.doSaves == null ? '' : a.doSaves >= g.saves ? 'ok' : 'bad'}><b>{fmtP(a.doSaves)}</b><small>DO Saves</small></div>
            <div className={a.reachFol == null ? '' : a.reachFol >= g.followers ? 'ok' : 'bad'}><b>{fmtP(a.reachFol)}</b><small>REACH Follower</small></div>
            <div className={a.meCom == null ? '' : a.meCom >= g.comments ? 'ok' : 'bad'}><b>{fmtP3(a.meCom)}</b><small>ME Komm.</small></div>
            <div className={a.usCom == null ? '' : a.usCom >= g.commentsUS ? 'ok' : 'bad'}><b>{fmtP3(a.usCom)}</b><small>US Komm.</small></div>
            <div><b>{fmtN(a.sumViews)}</b><small>Σ Views</small></div>
          </div>
          {a.best && <p className="hint">Bestes Reel nach Follower-Rate: „{a.best.hook}“ ({fmtP(pct(a.best.followers, a.best.views))})</p>}
          {REVIEW_Q.map((q, i) => (
            <Field key={i} label={`${i + 1}. ${q}`}><input value={rev.q[i] || ''} onChange={e => { const qq = [...rev.q]; qq[i] = e.target.value; setRev({ q: qq }); }} placeholder="Ein Satz" /></Field>
          ))}
          <Field label="Entscheidung für nächste Woche"><textarea rows={3} value={rev.decision} onChange={e => setRev({ decision: e.target.value })} placeholder="Was wird wiederholt, was fliegt raus?" /></Field>
        </div>); })()}
      <details className="sheet"><summary>Ziele und Testzeitraum</summary>
        <p className="hint">Jeder Typ wird an seiner eigenen Kennzahl gemessen (in % der Views). Ziele = Baseline halten: DO Saves 1,9 · REACH Follower 0,8 · ME Kommentare 0,035 · US 0,10 (kein Beleg, erster Versuch).</p>
        <div className="grid3">
          <Field label="DO: Saves %"><input type="number" step="0.1" value={(g.saves * 100).toFixed(1)} onChange={e => update(s => ({ ...s, goals: { ...s.goals, saves: Number(e.target.value) / 100 } }))} /></Field>
          <Field label="REACH: Follower %"><input type="number" step="0.1" value={(g.followers * 100).toFixed(1)} onChange={e => update(s => ({ ...s, goals: { ...s.goals, followers: Number(e.target.value) / 100 } }))} /></Field>
          <Field label="ME: Kommentare %"><input type="number" step="0.01" value={(g.comments * 100).toFixed(2)} onChange={e => update(s => ({ ...s, goals: { ...s.goals, comments: Number(e.target.value) / 100 } }))} /></Field>
          <Field label="US: Kommentare %"><input type="number" step="0.01" value={(g.commentsUS * 100).toFixed(2)} onChange={e => update(s => ({ ...s, goals: { ...s.goals, commentsUS: Number(e.target.value) / 100 } }))} /></Field>
          <Field label="Start"><input type="date" value={g.start} onChange={e => update(s => ({ ...s, goals: { ...s.goals, start: e.target.value } }))} /></Field>
        </div>
        <p className="hint">Kill-Regel Hooks: Insta + TikTok unter 5 % der FB-Views nach 4 Wochen → Varianten stoppen. Kill-Regel Frequenz: Follower-Rate fällt unter Baseline (0,53 %) → zurück auf 4/Tag prüfen.</p>
      </details>
    </section>
  );
}

/* ---------- Bibliothek ---------- */
function MoveEditor({ initial, onSave, onCancel, onDelete }) {
  const [m, setM] = useState({ ...initial, stepsText: (initial.steps || []).join('\n') });
  const set = (k, v) => setM(x => ({ ...x, [k]: v }));
  return (
    <div className="sheet">
      <Field label="Name"><input value={m.title} onChange={e => set('title', e.target.value)} /></Field>
      <div className="grid2">
        <Field label="Körperbereich"><select value={m.area} onChange={e => set('area', e.target.value)}>{AREAS.map(a => <option key={a}>{a}</option>)}</select></Field>
        <Field label="Dauer"><input value={m.len} onChange={e => set('len', e.target.value)} placeholder="z. B. 15–20 Sek." /></Field>
      </div>
      <Field label="Nutzen / Situation"><input value={m.benefit} onChange={e => set('benefit', e.target.value)} placeholder="morgens, Schreibtisch, Boden …" /></Field>
      <Field label="Fähigkeit / Alltagsziel"><select value={m.skill || ''} onChange={e => set('skill', e.target.value)}><option value="">– keine –</option>{SKILLS.map(k => <option key={k}>{k}</option>)}</select></Field>
      <Field label="Hook-Idee"><input value={m.hookIdea} onChange={e => set('hookIdea', e.target.value)} /></Field>
      <Field label="Ablauf (eine Zeile pro Schritt)"><textarea rows={3} value={m.stepsText} onChange={e => set('stepsText', e.target.value)} /></Field>
      <div className="row end">
        {onDelete && <Btn small onClick={onDelete}>Löschen</Btn>}
        <Btn onClick={onCancel}>Abbrechen</Btn>
        <Btn kind="primary" disabled={!m.title} onClick={() => { const { stepsText, ...rest } = m; onSave({ ...rest, steps: stepsText.split('\n').map(s => s.trim()).filter(Boolean) }); }}>Speichern</Btn>
      </div>
    </div>
  );
}

function Library({ state, update }) {
  const [area, setArea] = useState('Alle');
  const [skill, setSkill] = useState('Alle');
  const [q, setQ] = useState('');
  const [edit, setEdit] = useState(null);
  const fileRef = useRef();
  const moves = state.moves.filter(m => (area === 'Alle' || m.area === area) && (skill === 'Alle' || m.skill === skill) && (!q || (m.title + m.benefit + m.hookIdea + (m.skill || '')).toLowerCase().includes(q.toLowerCase())));
  const save = (m) => { update(s => ({ ...s, moves: s.moves.some(x => x.id === m.id) ? s.moves.map(x => x.id === m.id ? m : x) : [...s.moves, m] })); setEdit(null); };
  const del = (id) => { if (confirm('Move löschen?')) update(s => ({ ...s, moves: s.moves.filter(x => x.id !== id) })); setEdit(null); };
  const exportJSON = () => { const a = document.createElement('a'); a.href = 'data:application/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(state.moves, null, 1)); a.download = 'joga-moves.json'; a.click(); };
  const importJSON = (f) => { const rd = new FileReader(); rd.onload = () => { try { const arr = JSON.parse(rd.result); if (!Array.isArray(arr)) throw 0; update(s => { const ids = new Set(s.moves.map(m => m.id)); const add = arr.filter(m => m && m.title).map(m => ({ id: m.id && !ids.has(m.id) ? m.id : uid(), title: m.title, area: AREAS.includes(m.area) ? m.area : 'Ganzkörper', skill: SKILLS.includes(m.skill) ? m.skill : '', benefit: m.benefit || '', len: m.len || '', hookIdea: m.hookIdea || '', steps: m.steps || [], src: m.src || 'Import' })); return { ...s, moves: [...s.moves, ...add] }; }); } catch { alert('Datei ist kein JSON-Array mit Moves.'); } }; rd.readAsText(f); };
  return (
    <section>
      <header className="head"><h1>Moves</h1><Btn kind="primary" onClick={() => setEdit({ id: uid(), title: '', area: 'Ganzkörper', benefit: '', len: '', hookIdea: '', steps: [], src: 'eigen' })}>+ Move</Btn></header>
      {edit && <MoveEditor initial={edit} onSave={save} onCancel={() => setEdit(null)} onDelete={state.moves.some(x => x.id === edit.id) ? () => del(edit.id) : null} />}
      <input className="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Suchen" />
      <div className="row wrap">{['Alle', ...SKILLS].map(k => <Tag key={k} on={skill === k} onClick={() => setSkill(k)}>{k}</Tag>)}</div>
      <div className="row wrap dim">{['Alle', ...AREAS].map(a => <Tag key={a} on={area === a} onClick={() => setArea(a)}>{a}</Tag>)}</div>
      <ul className="list">
        {moves.map(m => (
          <li key={m.id} className="card slim" onClick={() => setEdit(m)}>
            <div className="hook">{m.title}</div>
            <div className="meta">{m.skill ? m.skill + ' · ' : ''}{m.area}{m.benefit ? ' · ' + m.benefit : ''}{m.len ? ' · ' + m.len : ''}</div>
            {m.hookIdea && <div className="notes">{m.hookIdea}</div>}
          </li>
        ))}
      </ul>
      <div className="row end">
        <Btn small onClick={() => fileRef.current.click()}>JSON importieren</Btn>
        <Btn small onClick={exportJSON}>JSON exportieren</Btn>
        <input ref={fileRef} type="file" accept="application/json" hidden onChange={e => e.target.files[0] && importJSON(e.target.files[0])} />
      </div>
      <p className="hint">{state.moves.length} Moves. Import: JSON-Array mit title, area, skill, benefit, len, hookIdea, steps.</p>
    </section>
  );
}

/* ---------- Content-System: Datenmodell, Regeln, Migration ---------- */
const WORLDS = ['JOGA', 'OLI'];
const C_STATUS = ['Idee', 'Skript fertig', 'Drehbereit', 'Gedreht', 'Geschnitten', 'Gepostet'];
const PROD_TYPES = ['Neudreh', 'Bestand', 'Recut'];
const ENTRIES = ['Move first', 'Face first', 'Situation first', 'Text first'];
const AUDIOS = ['Silent/Musik', 'On-Cam', 'Voice-over', 'Hybrid'];
const AUDIO_SHORT = { 'Silent/Musik': 'Musik', 'On-Cam': 'On-Cam', 'Voice-over': 'VO', 'Hybrid': 'Hybrid' };
const PLATFORMS = ['Instagram', 'TikTok', 'Facebook', 'YouTube'];
const PIPE = ['IDEE', 'SKRIPT', 'DREH', 'CUTS', 'POST', 'ERGEBNIS'];

// Entscheidungslogik für Bewegungscontent: feste Defaults, jederzeit manuell überschreibbar.
const FORMAT_RULES = [
  { key: 'wow', format: 'WOW / Challenge', entry: 'Move first', audio: 'Silent/Musik', note: 'Kein gesprochenes Intro.' },
  { key: 'routine', format: 'Routine / 1 Minute JOGA', entry: 'Move first', audio: 'Silent/Musik', note: 'Hook als On-Screen-Text. Kein gesprochenes Intro.' },
  { key: 'erklaerung', format: 'Erklärung / Mythos', entry: 'Move first', audio: 'Hybrid', note: 'Move first oder unmittelbare Demonstration. Voice-over oder Hybrid. Kein allgemeines Intro.' },
  { key: 'persoenlich', format: 'Persönlichkeit / Haltung', entry: 'Face first', audio: 'On-Cam', note: 'Face first oder Situation first. On-Cam oder Hybrid.' },
  { key: 'humor', format: 'Typisch Mann / Humor', entry: 'Situation first', audio: 'Silent/Musik', note: 'Situation first. So wenig Sprache wie möglich, Pointe primär visuell.' },
];
const FORMAT_ALIAS = { 'Oli Klärt': 'erklaerung', 'Oli Geht': 'persoenlich', 'Typisch Mann': 'humor', '1 Minute JOGA': 'routine' };
const FORMAT_GROUPS = [
  ['Stimme und Sprüche', ['Statement', 'Typisch Mann', 'Typisch Mann / Humor', 'Spruch']],
  ['Moves und Routinen', ['Routine / 1 Minute JOGA', '1 Minute JOGA', 'WOW / Challenge', 'Freeshot', 'Herbst-Tipp', 'Herbst-Tipp (4 in 1)']],
  ['Erklären und Haltung', ['Erklärung / Mythos', 'Persönlichkeit / Haltung', 'US-Frage']],
  ['Oli-Serien', ['Oli Geht', 'Oli Klärt', 'Oli Bewegt Hamburg']],
  ['Info-Kacheln', ['Kachel']],
  ['Varianten', ['REACH-Version', 'Recut']],
  ['Auswertung', ['IG-Treffer']],
];
const formatGroupOf = (f) => { const g = FORMAT_GROUPS.find(([, l]) => l.includes(f)); return g ? g[0] : (/-Treffer$/.test(f) ? 'Auswertung' : 'Weitere'); };
const FORMAT_PRESETS = [...FORMAT_RULES.map(r => r.format), 'Oli Geht', 'Oli Klärt', 'Typisch Mann', 'Oli Bewegt Hamburg', 'Statement', '1 Minute JOGA', 'REACH-Version', 'US-Frage', 'Recut', 'Herbst-Tipp', 'Herbst-Tipp (4 in 1)', 'Freeshot', 'Kachel', 'Spruch'];
const ruleFor = (format) => { if (!format) return null; return FORMAT_RULES.find(r => r.format === format || r.key === FORMAT_ALIAS[format]) || null; };

const SERIES_DARK = 'Dunkle Jahreszeit';
const SERIES_SEASONAL = 'Saisonale JOGA-Flows'; // Specials zu kalendarischen/astronomischen Anlässen, eigene Aufgaben mit Datum
const SERIES_CHOICES = ['–', SERIES_DARK, SERIES_SEASONAL];
const newPerf = (platform = 'Instagram') => ({ id: uid(), platform, date: '', views: '', reach: '', nonFollower: '', avgWatch: '', completion: '', likes: '', comments: '', shares: '', saves: '', newFollowers: '' });
const newShot = () => ({ id: uid(), camera: '', action: '', speech: '', onscreen: '', onscreenRequired: false, audio: 'On-Cam', dur: '', note: '' });
const newPiece = (over = {}) => ({
  id: uid(), world: 'JOGA', fn: 'DO', format: '', title: '', hook: '', status: 'Idee', prodType: 'Neudreh',
  entry: 'Move first', audio: 'Silent/Musik', entryManual: false, audioManual: false,
  goal: '', speech: '', scriptText: '', shots: [], moveIds: [], material: '', variants: '',
  platforms: [], publishDate: '', perf: [], shootId: '', cutId: '', src: '',
  planPhase: '', preproductionRequired: false, productionDate: '', caption: '',
  tile: {}, // Kachel-Generator: Foto, Hook/Kernsatz/Fakten-Überschreibungen, Hell/Dunkel
  cover: '', publishTime: '', tasks: [], variantOf: '', // Saisonale Flows: Covertext, Uhrzeit, eigene Produktionsaufgaben, Variante von
  series: '', tip: '', evidence: '', // V2.3b: Serien-Kennzeichnung, Tipp/Kernaussage, interne redaktionelle Sicherheit/Quelle (alle optional)
  created: todayISO(), updated: todayISO(), ...over,
});
const normPiece = (p) => {
  const b = newPiece();
  const o = { ...b, ...p };
  ['shots', 'moveIds', 'platforms', 'perf', 'tasks'].forEach(k => { if (!Array.isArray(o[k])) o[k] = []; });
  if (!WORLDS.includes(o.world)) o.world = 'JOGA';
  if (!TYPES.includes(o.fn)) o.fn = 'DO';
  if (!C_STATUS.includes(o.status)) o.status = 'Idee';
  o.shots = o.shots.map(sh => ({ camera: '', onscreenRequired: false, ...sh }));
  // Frühere V2.2-Fassung: `preproduced` war nur eine Planungsabsicht, kein Erledigt-Status → umbenannt.
  if ('preproduced' in o) { o.preproductionRequired = o.preproductionRequired === true || o.preproduced === true; delete o.preproduced; }
  return o;
};
// Master-Test ist der 7-Wochen-Zeitraum (PLAN_START–PLAN_END). Der frühere 14-Tage-Test existiert höchstens noch als Altbestand in state.tests; er wird nirgends mehr angezeigt oder ausgewertet.

// Dauer eines Shots: Zahl (3), Text ("3 s") oder Zeitbereich ("0–2 s" = 2 Sek.). Fürs Summieren zählt die Differenz.
const durSec = (d) => {
  if (d === '' || d == null) return 0;
  if (typeof d === 'number') return d;
  const t = String(d).replace(',', '.');
  const r = t.match(/(\d+(?:\.\d+)?)\s*[–-]\s*(\d+(?:\.\d+)?)/);
  if (r) return Math.max(0, parseFloat(r[2]) - parseFloat(r[1]));
  const n = t.match(/\d+(?:\.\d+)?/);
  return n ? parseFloat(n[0]) : 0;
};
const fmtDur = (d) => (d === '' || d == null) ? '' : (typeof d === 'number' || !/s\s*$/i.test(String(d))) ? d + ' Sek.' : String(d);

// "Drehbereit" ist kein freier Status (V2.2): Nur ein vollständiges Piece darf ihn bekommen.
// Piece-Ebene: Hook, Einstieg, Audio, ≥1 Shot, Piece-Sprechtext sobald Sprache vorkommt (bei On-Cam/Voice-over/Hybrid).
// Shot-Ebene: Bildhandlung, Dauer > 0; On-Cam/Voice-over → Sprechtext; onscreenRequired → On-Screen-Text.
// Silent/Musik braucht keine Sprache; Hybrid wird nicht pauschal je Shot geprüft (die Shots definieren ihre Audioart).
function readinessMissing(p) {
  const m = [];
  const t = (x) => String(x || '').trim();
  if (!t(p.hook)) m.push('Hook');
  if (!p.entry) m.push('Einstieg');
  if (!p.audio) m.push('Audio');
  if (!p.shots.length) m.push('mindestens ein Shot');
  const spoken = p.shots.some(sh => t(sh.speech));
  // Piece-Audio On-Cam / Voice-over: Sprache MUSS vorkommen – als Piece-Sprechtext oder als passend gesprochener Shot.
  // (Sonst könnte ein "On-Cam"-Piece ohne jede Sprache durchrutschen, wenn die Shots nicht ebenfalls als On-Cam markiert sind.)
  const noSpeechAtAll = (p.audio === 'On-Cam' || p.audio === 'Voice-over') && !t(p.speech) && !p.shots.some(sh => sh.audio === p.audio && t(sh.speech));
  // Sobald irgendein Shot spricht, braucht der Gesamt-Sprechtext des Pieces einen Wert (gilt auch für Hybrid; dort prüfen sonst nur die Shots).
  if (noSpeechAtAll) m.push('Sprechtext (' + p.audio + ')');
  else if (['On-Cam', 'Voice-over', 'Hybrid'].includes(p.audio) && spoken && !t(p.speech)) m.push('Sprechtext (Piece)');
  p.shots.forEach((sh, i) => {
    const n = 'Shot ' + (i + 1) + ': ';
    if (!t(sh.action)) m.push(n + 'Bildhandlung');
    if (durSec(sh.dur) <= 0) m.push(n + 'Dauer');
    if ((sh.audio === 'On-Cam' || sh.audio === 'Voice-over') && !t(sh.speech)) m.push(n + 'Sprechtext (' + sh.audio + ')');
    if (sh.onscreenRequired === true && !t(sh.onscreen)) m.push(n + 'On-Screen-Text (Pflicht)');
  });
  return m;
}

/* ---------- V2.1 Produktions-Seeds: 14 Pieces 12.–25.10.2026 (W3/W4, aus dem Referenzbuild) ---------- */
const PRODUCTION_SEED_V21 = [
  {
    id:'prod-oli-anfaenger', world:'OLI', fn:'ME', format:'Persönlichkeit / Haltung', title:'MIT 56 BIN ICH WIEDER ANFÄNGER. ABSICHTLICH.',
    hook:'Mit 56 bin ich wieder Anfänger. Absichtlich.', status:'Drehbereit', prodType:'Neudreh', entry:'Situation first', audio:'Hybrid',
    goal:'Test Haltung/Person: Trägt Oli als Person ohne klassischen Mobility-Tipp? Signal: Follows, Kommentare, Profilinteresse.',
    speech:'Mit 56 bin ich wieder Anfänger. Absichtlich. Ich habe sehr lange Dinge gemacht, die ich ziemlich gut konnte. Und dann habe ich wieder angefangen, Dinge zu lernen, bei denen ich nicht gut bin. Yoga. Pilates. Unterrichten. Content. Das ist manchmal ziemlich unangenehm. Aber vielleicht ist genau das der Punkt. Fertig sein kann ich später.',
    scriptText:'Ort: zuhause/Trainingsraum. 9:16. Ruhig, nicht pathetisch. Kein Motivationscoach-Ton. Harte, saubere Cuts. Ziel 20–25 Sek.',
    shots:[
      {id:'a1',action:'Halbtotale. Matte ausrollen oder Reformer vorbereiten. Blick erst zur Handlung, dann kurz in die Kamera.',speech:'Mit 56 bin ich wieder Anfänger. Absichtlich.',onscreen:'MIT 56 BIN ICH WIEDER ANFÄNGER.',audio:'On-Cam',dur:'0–3 s',note:'Kein Begrüßungsintro.'},
      {id:'a2',action:'Detail Hände/Equipment oder Schuhe. Handlung weiterlaufen lassen.',speech:'Ich habe sehr lange Dinge gemacht, die ich ziemlich gut konnte.',onscreen:'',audio:'Voice-over',dur:'3–6 s',note:'B-Roll.'},
      {id:'a3',action:'Ganzkörper: eine Übung/Bewegung, bei der sichtbar Konzentration nötig ist; kein Show-off.',speech:'Und dann habe ich wieder angefangen, Dinge zu lernen, bei denen ich nicht gut bin.',onscreen:'',audio:'Voice-over',dur:'6–10 s',note:''},
      {id:'a4',action:'3 sehr kurze Cuts: Yoga/Pilates/Unterrichtsvorbereitung/Content-Setup – nur Material, das real verfügbar ist.',speech:'Yoga. Pilates. Unterrichten. Content.',onscreen:'YOGA. PILATES. UNTERRICHTEN. CONTENT.',audio:'Voice-over',dur:'10–14 s',note:'Je 0,7–1 s.'},
      {id:'a5',action:'Halbnah. Kurzer Fehlversuch oder konzentriertes Neuansetzen, ohne künstliches Scheitern.',speech:'Das ist manchmal ziemlich unangenehm. Aber vielleicht ist genau das der Punkt.',onscreen:'',audio:'Voice-over',dur:'14–20 s',note:''},
      {id:'a6',action:'Direkter Blick in die Kamera. Still stehen/sitzen. Keine Bewegung mehr.',speech:'Fertig sein kann ich später.',onscreen:'FERTIG SEIN KANN ICH SPÄTER.',audio:'On-Cam',dur:'20–23 s',note:'Danach sofort Cut.'}
    ], platforms:['Instagram','TikTok'], publishDate:'2026-10-12', variants:'IG: 20–25 s. TikTok: Einstieg identisch, ggf. auf 18–20 s straffen.', material:'Neudreh. Matte/Reformer + Stativ.'
  },
  {
    id:'prod-joga-tornado', world:'JOGA', fn:'REACH', format:'WOW / Challenge', title:'TORNADO-OPENER – MORGENS EINGEROSTET',
    hook:'Du bist morgens nicht alt. Du bist eingerostet.', status:'Drehbereit', prodType:'Bestand', entry:'Move first', audio:'Silent/Musik',
    goal:'Kontrollpost Bewegungscontent: Prüfen, ob ein sofort verständlicher visueller Move ohne Sprache weiterhin Reichweite erzeugt.', speech:'',
    scriptText:'BESTAND/RECUT. Kein neues Intro drehen. 9:16. 10–12 Sek. Bewegung ab Frame 1. Hook ab Frame 1. Musik. Kein VO.',
    shots:[
      {id:'t1',action:'Aus vorhandenem Material: tiefer weiter Stand, Knie gebeugt. Erste Schulterbewegung muss bereits im ersten Frame laufen.',speech:'',onscreen:'DU BIST MORGENS NICHT ALT.',audio:'Silent/Musik',dur:'0–2 s',note:'Kein Setup zeigen.'},
      {id:'t2',action:'Rechte Schulter explosiv hoch, Arme auseinander, Brustkorb komplett öffnen.',speech:'',onscreen:'DU BIST EINGEROSTET.',audio:'Silent/Musik',dur:'2–6 s',note:'Stärksten Take wählen.'},
      {id:'t3',action:'Seitenwechsel im Rhythmus. 2–3 Wiederholungen.',speech:'',onscreen:'30 SEKUNDEN. EINFACH MACHEN.',audio:'Silent/Musik',dur:'6–11 s',note:'Loop-fähig enden.'}
    ], platforms:['Instagram','TikTok','Facebook','YouTube'], publishDate:'2026-10-13', variants:'IG/TikTok: 10–12 s. FB/YT: gleicher Master möglich.', material:'Bestandsmaterial Tornado-Opener / vorhandenen passenden Clip verwenden.'
  },
  {
    id:'prod-oli-kreativteam', world:'OLI', fn:'REACH', format:'Typisch Mann / Humor', title:'FRÜHER KREATIVTEAM. HEUTE STATIV.',
    hook:'FRÜHER HATTE ICH EIN KREATIVTEAM.', status:'Drehbereit', prodType:'Neudreh', entry:'Situation first', audio:'Hybrid',
    goal:'Test Humor + berufliche Identität: Funktioniert Oli außerhalb von Bewegung und ohne Erklärvideo?', speech:'Teamwork.',
    scriptText:'Ort: normaler Content-Drehort. 9:16. 9–12 Sek. Komplett kontrollierbar. Trocken spielen, keine künstliche Genervtheit.',
    shots:[
      {id:'k1',action:'Halbtotale. Du stehst neben dem aufgebauten Stativ, prüfst die Kamera.',speech:'',onscreen:'FRÜHER HATTE ICH EIN KREATIVTEAM.',audio:'Silent/Musik',dur:'0–2 s',note:''},
      {id:'k2',action:'Detail: Hand verstellt Kamera/Stativ.',speech:'',onscreen:'HEUTE HABE ICH EIN STATIV.',audio:'Silent/Musik',dur:'2–3 s',note:''},
      {id:'k3',action:'Totale: vom Stativ schnell auf die Markierung laufen.',speech:'',onscreen:'',audio:'Silent/Musik',dur:'3–4.5 s',note:'Harter Cut.'},
      {id:'k4',action:'Du merkst, dass der Bildausschnitt nicht stimmt. Zurück zur Kamera.',speech:'',onscreen:'',audio:'Silent/Musik',dur:'4.5–6 s',note:''},
      {id:'k5',action:'Kamera minimal neu ausrichten; wieder auf Position; direkt wieder zurück zur Kamera zur Kontrolle.',speech:'',onscreen:'',audio:'Silent/Musik',dur:'6–9 s',note:'2–3 schnelle Cuts.'},
      {id:'k6',action:'Neben dem Stativ stehen bleiben. Trockener Blick direkt in die Linse.',speech:'Teamwork.',onscreen:'',audio:'On-Cam',dur:'9–11 s',note:'Sofort danach Ende.'}
    ], platforms:['Instagram','TikTok'], publishDate:'2026-10-14', variants:'TikTok darf 1–2 Setup-Cuts schneller sein. Kein zusätzlicher Erklärtext.', material:'Neudreh. Kamera + Stativ.'
  },
  {
    id:'prod-joga-1min-richtungen', world:'JOGA', fn:'DO', format:'Routine / 1 Minute JOGA', title:'1 MINUTE IN ALLE RICHTUNGEN – RECUT',
    hook:'Eine Minute in alle Richtungen.', status:'Drehbereit', prodType:'Recut', entry:'Move first', audio:'Silent/Musik',
    goal:'Kontrollpost Nutzwert: Test Saves/Completion mit bekanntem Bewegungsmaterial ohne Sprache.', speech:'',
    scriptText:'RECUT aus vorhandenem Material „Eine Minute in alle Richtungen“. Kein Talking Head. Die stärksten 3 Richtungswechsel zuerst. 15–25 Sek statt zwingend 60 Sek.',
    shots:[
      {id:'r1',action:'Stärkster visuell klarer Richtungswechsel aus dem bestehenden Reel – Bewegung läuft ab Frame 1.',speech:'',onscreen:'EINE MINUTE IN ALLE RICHTUNGEN.',audio:'Silent/Musik',dur:'0–4 s',note:''},
      {id:'r2',action:'Zweiter Move in deutlich anderer Bewegungsebene.',speech:'',onscreen:'NICHT NUR VOR UND ZURÜCK.',audio:'Silent/Musik',dur:'4–10 s',note:''},
      {id:'r3',action:'Dritter Move/Flow, möglichst Rotation oder lateral.',speech:'',onscreen:'EINFACH MITMACHEN.',audio:'Silent/Musik',dur:'10–18 s',note:''},
      {id:'r4',action:'Kurzer sauberer Loop zurück in Startbewegung.',speech:'',onscreen:'SPEICHERN. SPÄTER MACHEN.',audio:'Silent/Musik',dur:'18–22 s',note:'Nur wenn CTA nicht den Flow stört.'}
    ], platforms:['Instagram','TikTok','Facebook','YouTube'], publishDate:'2026-10-15', variants:'IG: Save-orientiert. TikTok: CTA ggf. weglassen und auf 15–18 s kürzen.', material:'Bestandsreel „Eine Minute in alle Richtungen“.'
  },
  {
    id:'prod-oli-marken', world:'OLI', fn:'ME', format:'Oli Klärt', title:'WARUM KLINGT JEDE MARKE GLEICH?',
    hook:'Warum klingt eigentlich inzwischen jede Marke gleich?', status:'Drehbereit', prodType:'Neudreh', entry:'Face first', audio:'On-Cam',
    goal:'Test Kompetenz außerhalb Fitness: Wird Olis Creative-/Marketing-Hintergrund als eigenständiger Follow-Grund interessant?',
    speech:'Warum klingt eigentlich inzwischen jede Marke gleich? Innovativ. Authentisch. Nachhaltig. Nahbar. Wenn das vier Unternehmen über sich sagen, habe ich viermal nichts gelernt. Eine Marke braucht nicht möglichst viele richtige Wörter. Sie braucht etwas, das nur zu ihr passt. Sonst ist es keine Positionierung. Sondern Tapete.',
    scriptText:'9:16, neutraler Hintergrund. 18–22 Sek. Keine B-Roll nötig. Jumpcuts auf die vier Buzzwords. Trocken, nicht dozierend.',
    shots:[
      {id:'m1',action:'Halbnah, direkter Blick in die Kamera.',speech:'Warum klingt eigentlich inzwischen jede Marke gleich?',onscreen:'WARUM KLINGT JEDE MARKE GLEICH?',audio:'On-Cam',dur:'0–3 s',note:''},
      {id:'m2',action:'Vier harte Jumpcuts, gleiche Position minimal verändert.',speech:'Innovativ. Authentisch. Nachhaltig. Nahbar.',onscreen:'INNOVATIV / AUTHENTISCH / NACHHALTIG / NAHBAR',audio:'On-Cam',dur:'3–7 s',note:'Ein Wort pro Cut.'},
      {id:'m3',action:'Halbnah, ruhig.',speech:'Wenn das vier Unternehmen über sich sagen, habe ich viermal nichts gelernt.',onscreen:'',audio:'On-Cam',dur:'7–12 s',note:''},
      {id:'m4',action:'Gleicher Frame, minimal näher oder digitaler Punch-in.',speech:'Eine Marke braucht nicht möglichst viele richtige Wörter. Sie braucht etwas, das nur zu ihr passt.',onscreen:'',audio:'On-Cam',dur:'12–19 s',note:''},
      {id:'m5',action:'Kurze Pause, Blick halten.',speech:'Sonst ist es keine Positionierung. Sondern Tapete.',onscreen:'SONDERN TAPETE.',audio:'On-Cam',dur:'19–22 s',note:'Cut direkt nach Tapete.'}
    ], platforms:['Instagram','TikTok'], publishDate:'2026-10-16', variants:'TikTok: ggf. Einstieg direkt „Innovativ. Authentisch…“ und Frage als Text testen; IG Master wie oben.', material:'Neudreh. Nur Kamera/Stativ.'
  },
  {
    id:'prod-joga-anti-desk', world:'JOGA', fn:'DO', format:'Routine / 1 Minute JOGA', title:'ANTI-SCHREIBTISCH – RÜCKEN',
    hook:'Nach 8 Stunden Sitzen braucht dein Körper genau das hier.', status:'Drehbereit', prodType:'Bestand', entry:'Move first', audio:'Voice-over',
    goal:'Test Bewegung + VO gegen Silent-Kontrollposts: erhöht Erklärung Watchtime/Saves?',
    speech:'Wenn du viel sitzt, brauchst du nicht noch mehr Sitzen mit besserer Haltung. Beweg dich in die Richtungen, die am Schreibtisch fehlen: aufrichten, rotieren, Seite öffnen. Drei Bewegungen. Keine Wissenschaft daraus machen.',
    scriptText:'Bestand verwenden, falls passende Rücken-/Desk-Sequenz vorhanden. Bewegung Frame 1. VO startet sofort. 18–22 Sek.',
    shots:[
      {id:'d1',action:'Stärkster Rücken-/Aufrichtungs-Move aus Bestand, bereits in Bewegung.',speech:'Wenn du viel sitzt, brauchst du nicht noch mehr Sitzen mit besserer Haltung.',onscreen:'8 STUNDEN SITZEN?',audio:'Voice-over',dur:'0–6 s',note:''},
      {id:'d2',action:'Rotationsmove, klarer Perspektivwechsel.',speech:'Beweg dich in die Richtungen, die am Schreibtisch fehlen:',onscreen:'',audio:'Voice-over',dur:'6–10 s',note:''},
      {id:'d3',action:'Drei schnelle Ausschnitte: Aufrichtung, Rotation, Seitöffnung.',speech:'aufrichten, rotieren, Seite öffnen.',onscreen:'AUFRICHTEN · ROTIEREN · ÖFFNEN',audio:'Voice-over',dur:'10–16 s',note:''},
      {id:'d4',action:'Flow sauber auslaufen lassen.',speech:'Drei Bewegungen. Keine Wissenschaft daraus machen.',onscreen:'EINFACH MACHEN.',audio:'Voice-over',dur:'16–21 s',note:''}
    ], platforms:['Instagram','TikTok','Facebook'], publishDate:'2026-10-17', variants:'Silent-Version zusätzlich exportieren, aber im Test primär VO posten.', material:'Bestandsmaterial Rücken/Schreibtisch; falls kein passender Clip vorhanden: nur diesen Bewegungsblock nachdrehen.'
  },
  {
    id:'prod-oli-kannich', world:'OLI', fn:'REACH', format:'Typisch Mann / Humor', title:'KOPF: KANN ICH.',
    hook:'KOPF: KANN ICH.', status:'Drehbereit', prodType:'Neudreh', entry:'Situation first', audio:'Silent/Musik',
    goal:'Test visueller Humor ohne Erklärung: erreicht Oli auch Menschen, die keinen Fitness-Tipp suchen?', speech:'',
    scriptText:'7–10 Sek. Eigenes Handyvideo mit einem tatsächlich anspruchsvollen Move verwenden. Kein Fake-Sturz, kein Slapstick.',
    shots:[
      {id:'c1',action:'Close-up Handy in der Hand: darauf läuft ein eigener eleganter, anspruchsvoller Mobility-Move.',speech:'',onscreen:'KOPF: KANN ICH.',audio:'Silent/Musik',dur:'0–2 s',note:'Display muss lesbar sein.'},
      {id:'c2',action:'Harter Cut zur Startposition des Moves. Du setzt konzentriert an.',speech:'',onscreen:'',audio:'Silent/Musik',dur:'2–4 s',note:''},
      {id:'c3',action:'Kurzer echter Versuch; abbrechen/neu sortieren, sobald klar ist: schwieriger als gedacht.',speech:'',onscreen:'',audio:'Silent/Musik',dur:'4–7 s',note:'Nicht künstlich scheitern.'},
      {id:'c4',action:'Du sitzt oder liegst danach ruhig da und schaust trocken in die Kamera.',speech:'',onscreen:'KÖRPER: INTERESSANTE THEORIE.',audio:'Silent/Musik',dur:'7–10 s',note:'Pointe stehen lassen.'}
    ], platforms:['Instagram','TikTok'], publishDate:'2026-10-18', variants:'Gleicher Master. Kein CTA.', material:'Neudreh + eigenes vorhandenes Handyvideo eines schwierigen Moves.'
  },
  {
    id:'prod-joga-3min', world:'JOGA', fn:'DO', format:'Routine / 1 Minute JOGA', title:'3 MINUTEN AM TAG – RECUT',
    hook:'3 Minuten am Tag.', status:'Drehbereit', prodType:'Recut', entry:'Move first', audio:'Silent/Musik',
    goal:'Kontrollpost: vorhandenes Format mit klarem Zeitversprechen gegen neue OLI-Formate benchmarken.', speech:'',
    scriptText:'RECUT des vorhandenen „3 Minuten am Tag“-Materials. 12–18 Sek. Keine neue Moderation. Drei stärkste Bewegungen, sofort beginnen.',
    shots:[
      {id:'g1',action:'Visuell stärkster Move ab Frame 1.',speech:'',onscreen:'3 MINUTEN AM TAG.',audio:'Silent/Musik',dur:'0–5 s',note:''},
      {id:'g2',action:'Zweiter Move, andere Ebene/Richtung.',speech:'',onscreen:'NICHT PERFEKT. REGELMÄSSIG.',audio:'Silent/Musik',dur:'5–10 s',note:''},
      {id:'g3',action:'Dritter Move mit sauberem Endpunkt/Loop.',speech:'',onscreen:'KÖRPERPFLEGE STATT SPORT.',audio:'Silent/Musik',dur:'10–16 s',note:''}
    ], platforms:['Instagram','TikTok','Facebook','YouTube'], publishDate:'2026-10-19', variants:'TikTok 12–15 s; IG bis 18 s.', material:'Bestandsmaterial „3 Minuten am Tag“.'
  },
  {
    id:'prod-oli-steif', world:'OLI', fn:'DO', format:'Oli Klärt', title:'STEIF? MEHR DEHNEN.',
    hook:'STEIF? MEHR DEHNEN.', status:'Drehbereit', prodType:'Neudreh', entry:'Move first', audio:'Hybrid',
    goal:'Test Kompetenz + Bewegung: funktioniert Erklärung besser, wenn der Move sofort sichtbar ist und Oli erst in Sekunde 1 widerspricht?',
    speech:'Oder stärker werden. Dehnen kann deine Beweglichkeit verbessern. Aber es ist nicht der einzige Weg. Auch Krafttraining über eine große Bewegungsamplitude kann deine Range of Motion verbessern. Beweglichkeit kann man dehnen. Und belasten.',
    scriptText:'15–20 Sek. Gleiche Bewegungsrichtung einmal passiv, einmal aktiv/unter Last zeigen. Kein „Heute erkläre ich…“.',
    shots:[
      {id:'s1',action:'Frame 1: bereits in einer klaren passiven Dehnung. Kamera 45° so, dass Bewegungsamplitude sichtbar ist.',speech:'',onscreen:'STEIF? MEHR DEHNEN.',audio:'Silent/Musik',dur:'0–1.5 s',note:''},
      {id:'s2',action:'Aus der Dehnung kurz in die Kamera schauen oder harter Cut halbnah.',speech:'Oder stärker werden.',onscreen:'ODER STÄRKER WERDEN.',audio:'On-Cam',dur:'1.5–3 s',note:'Trocken.'},
      {id:'s3',action:'Passive Variante weiter zeigen.',speech:'Dehnen kann deine Beweglichkeit verbessern. Aber es ist nicht der einzige Weg.',onscreen:'',audio:'Voice-over',dur:'3–8 s',note:''},
      {id:'s4',action:'Gleiche Bewegungsrichtung aktiv/unter kontrollierter Last zeigen.',speech:'Auch Krafttraining über eine große Bewegungsamplitude kann deine Range of Motion verbessern.',onscreen:'AKTIV + KONTROLLIERT',audio:'Voice-over',dur:'8–15 s',note:''},
      {id:'s5',action:'Kurzer Split/Wechsel passiv → aktiv.',speech:'Beweglichkeit kann man dehnen. Und belasten.',onscreen:'DEHNEN. UND BELASTEN.',audio:'Voice-over',dur:'15–19 s',note:'Quelle nicht ins Video quetschen; in Caption/Notiz.'}
    ], platforms:['Instagram','TikTok','Facebook'], publishDate:'2026-10-20', variants:'IG/TikTok identischer Master; Caption kann Quellenhinweis tragen.', material:'Neudreh. Matte + ggf. leichtes Gewicht/Equipment für dieselbe Bewegungsrichtung.'
  },
  {
    id:'prod-joga-tryit', world:'JOGA', fn:'REACH', format:'WOW / Challenge', title:'TRY IT – CHALLENGE RECUT',
    hook:'TRY IT.', status:'Drehbereit', prodType:'Recut', entry:'Move first', audio:'Silent/Musik',
    goal:'Benchmark gegen einen jüngst stärkeren IG-Mechanismus: extrem direkte Challenge, minimale Erklärung.', speech:'',
    scriptText:'RECUT des vorhandenen „Try it“-Materials. Stärksten Versuch zuerst. 7–10 Sek. Keine Erklärung, kein VO.',
    shots:[
      {id:'y1',action:'Schwierigster/visuell klarster Moment sofort in Frame 1.',speech:'',onscreen:'TRY IT.',audio:'Silent/Musik',dur:'0–4 s',note:''},
      {id:'y2',action:'Zweiter Winkel oder vollständiger Versuch.',speech:'',onscreen:'',audio:'Silent/Musik',dur:'4–8 s',note:''},
      {id:'y3',action:'Kurzer Endhold/Blick.',speech:'',onscreen:'UND?',audio:'Silent/Musik',dur:'8–10 s',note:'Kein weiterer CTA.'}
    ], platforms:['Instagram','TikTok','Facebook','YouTube'], publishDate:'2026-10-21', variants:'Gleicher Master.', material:'Bestandsmaterial „Try it“.'
  },
  {
    id:'prod-oli-koerperpflege', world:'OLI', fn:'ME', format:'Oli Geht', title:'WARUM ICH BEWEGUNG KÖRPERPFLEGE NENNE.',
    hook:'Ich nenne Bewegung inzwischen Körperpflege.', status:'Drehbereit', prodType:'Neudreh', entry:'Face first', audio:'On-Cam',
    goal:'Test Markenhaltung: verbindet Oli-Person mit JOGA, ohne Tutorial zu werden?',
    speech:'Ich nenne Bewegung inzwischen Körperpflege. Beim Zähneputzen fragt ja auch keiner, ob du heute Bestleistung gebracht hast. Du machst es, weil dein Körper Pflege braucht. Genau so sehe ich Bewegung inzwischen auch. Nicht jedes Mal Training. Nicht jedes Mal Leistung. Aber regelmäßig bewegen. Einfach machen.',
    scriptText:'Oli Geht. 20–25 Sek. Im Gehen sprechen, nicht stehen und dozieren. Ein Take bevorzugt; nur 1–2 B-Roll-Cuts, wenn nötig.',
    shots:[
      {id:'p1',action:'Selfie/mitlaufende Kamera, du gehst bereits. Gesicht sichtbar.',speech:'Ich nenne Bewegung inzwischen Körperpflege.',onscreen:'BEWEGUNG = KÖRPERPFLEGE',audio:'On-Cam',dur:'0–3 s',note:''},
      {id:'p2',action:'Weitergehen, natürlicher Blickwechsel.',speech:'Beim Zähneputzen fragt ja auch keiner, ob du heute Bestleistung gebracht hast.',onscreen:'',audio:'On-Cam',dur:'3–8 s',note:''},
      {id:'p3',action:'Optional kurzer B-Roll-Cut auf Schritte/Hände, Ton läuft weiter.',speech:'Du machst es, weil dein Körper Pflege braucht.',onscreen:'',audio:'On-Cam',dur:'8–12 s',note:''},
      {id:'p4',action:'Gesicht wieder klar im Bild.',speech:'Genau so sehe ich Bewegung inzwischen auch. Nicht jedes Mal Training. Nicht jedes Mal Leistung.',onscreen:'NICHT IMMER TRAINING. NICHT IMMER LEISTUNG.',audio:'On-Cam',dur:'12–20 s',note:''},
      {id:'p5',action:'Weitergehen, kleiner natürlicher Abschlussblick.',speech:'Aber regelmäßig bewegen. Einfach machen.',onscreen:'EINFACH MACHEN.',audio:'On-Cam',dur:'20–24 s',note:'Kein künstlicher CTA.'}
    ], platforms:['Instagram','TikTok'], publishDate:'2026-10-22', variants:'TikTok ggf. 18–20 s durch Kürzen von Shot 3/4.', material:'Neudreh beim Gehen. Kein spezieller Ort nötig.'
  },
  {
    id:'prod-joga-mobility', world:'JOGA', fn:'DO', format:'Erklärung / Mythos', title:'MOBILITY IST NICHT NUR DEHNEN – RECUT',
    hook:'Mobility ist nicht nur Dehnen.', status:'Drehbereit', prodType:'Recut', entry:'Move first', audio:'Voice-over',
    goal:'Test, ob bestehender Mobility-Content durch knappen VO mehr Watchtime/Saves erhält als reine Textversion.',
    speech:'Mobility ist nicht nur: möglichst weit ziehen. Entscheidend ist auch, ob du Bewegung aktiv kontrollieren kannst. Deshalb kombiniere ich Range gern mit Kraft und Kontrolle.',
    scriptText:'RECUT vorhandenen Materials. 15–18 Sek. Visuell passive und aktive Bewegung kontrastieren. Kein medizinisches Versprechen.',
    shots:[
      {id:'mo1',action:'Aktiver kontrollierter Move sofort sichtbar.',speech:'Mobility ist nicht nur: möglichst weit ziehen.',onscreen:'MOBILITY IST NICHT NUR DEHNEN.',audio:'Voice-over',dur:'0–5 s',note:''},
      {id:'mo2',action:'Move mit sichtbarer aktiver Kontrolle/Endrange.',speech:'Entscheidend ist auch, ob du Bewegung aktiv kontrollieren kannst.',onscreen:'KONTROLLE',audio:'Voice-over',dur:'5–11 s',note:''},
      {id:'mo3',action:'Kraft-/Range-Move oder kontrollierter Übergang.',speech:'Deshalb kombiniere ich Range gern mit Kraft und Kontrolle.',onscreen:'RANGE + KRAFT + KONTROLLE',audio:'Voice-over',dur:'11–17 s',note:''}
    ], platforms:['Instagram','TikTok','Facebook'], publishDate:'2026-10-23', variants:'IG/TikTok gleicher Test-Master.', material:'Bestandsmaterial „Mobility ist nicht nur Dehnen“ bzw. passende aktive Range-Clips.'
  },
  {
    id:'prod-oli-video15', world:'OLI', fn:'ME', format:'Oli Geht', title:'15 SEKUNDEN VIDEO. ZWEI STUNDEN ARBEIT.',
    hook:'Ein Video braucht 15 Sekunden. Bis es 15 Sekunden lang ist, brauchst du zwei Stunden.', status:'Drehbereit', prodType:'Neudreh', entry:'Situation first', audio:'Voice-over',
    goal:'Test Creator-Alltag/Selbstironie ohne Bewegung: erzeugt die Person Oli Anschluss außerhalb JOGA?',
    speech:'Ein Video braucht 15 Sekunden. Bis es 15 Sekunden lang ist, brauchst du zwei Stunden. Kamera. Licht. Noch ein Take. Schnitt. Text. Musik. Cover. Und dann drückst du auf Posten und 47 Menschen sehen es. Kreativbranche. Nur jetzt mit Stativ.',
    scriptText:'12–18 Sek. Nicht jammern, trocken. Alle Probleme selbst kontrollierbar filmen. Schnelle Montage, VO darüber.',
    shots:[
      {id:'v1',action:'Stativ aufklappen/Kamera einsetzen.',speech:'Ein Video braucht 15 Sekunden. Bis es 15 Sekunden lang ist, brauchst du zwei Stunden.',onscreen:'15 SEKUNDEN VIDEO.',audio:'Voice-over',dur:'0–3 s',note:''},
      {id:'v2',action:'4–5 Mikro-Cuts: Licht, Markierung, Take starten, zurück zur Kamera, Timeline am Rechner/Handy.',speech:'Kamera. Licht. Noch ein Take. Schnitt. Text. Musik. Cover.',onscreen:'',audio:'Voice-over',dur:'3–9 s',note:'Je 0,5–1 s.'},
      {id:'v3',action:'Finger tippt auf „Posten“/symbolisch auf Handy; keine privaten Daten zeigen.',speech:'Und dann drückst du auf Posten und 47 Menschen sehen es.',onscreen:'47 VIEWS.',audio:'Voice-over',dur:'9–13 s',note:'47 ist Pointe, nicht als echte aktuelle Kennzahl behaupten.'},
      {id:'v4',action:'Du sitzt neben dem Stativ, trockener Blick.',speech:'Kreativbranche. Nur jetzt mit Stativ.',onscreen:'',audio:'Voice-over',dur:'13–17 s',note:''}
    ], platforms:['Instagram','TikTok'], publishDate:'2026-10-24', variants:'Wenn „47“ zu konstruiert wirkt, im Dreh zwei Varianten aufnehmen: „47“ und „kaum jemand“; im Schnitt entscheiden.', material:'Neudreh. Stativ, Kamera/Handy, Schnittscreen.'
  },
  {
    id:'prod-joga-balance', world:'JOGA', fn:'REACH', format:'WOW / Challenge', title:'BALANCE-CHECK – WACKELN ERLAUBT',
    hook:'Wie lange hältst du durch?', status:'Drehbereit', prodType:'Bestand', entry:'Move first', audio:'Silent/Musik',
    goal:'Abschluss-Kontrollpost: einfache Mitmach-Challenge. Vergleich mit OLI-Humor und OLI-Haltung.', speech:'',
    scriptText:'Bestand bevorzugt. 10–15 Sek. Einbein-Balance/Reach, sofort starten. Keine Erklärung. Sichtbarer echter Wackler darf drinbleiben.',
    shots:[
      {id:'b1',action:'Einbeinstand/Reach bereits aktiv in Frame 1. Ganzkörper, Fuß vollständig sichtbar.',speech:'',onscreen:'WIE LANGE HÄLTST DU DURCH?',audio:'Silent/Musik',dur:'0–5 s',note:''},
      {id:'b2',action:'Progression: Reach/Kopfbewegung oder schwierigerer Hebel.',speech:'',onscreen:'OHNE ABZUSETZEN.',audio:'Silent/Musik',dur:'5–10 s',note:''},
      {id:'b3',action:'Echter kleiner Wackler/Recovery oder sauberer Hold.',speech:'',onscreen:'WACKELN ZÄHLT.',audio:'Silent/Musik',dur:'10–14 s',note:'Nicht künstlich wackeln.'}
    ], platforms:['Instagram','TikTok','Facebook','YouTube'], publishDate:'2026-10-25', variants:'Gleicher Master; FB kann etwas länger laufen.', material:'Bestandsmaterial Balance; nur nachdrehen, wenn kein sauberer Ganzkörperclip existiert.'
  }
];
const productionSeedV21 = () => PRODUCTION_SEED_V21.map(p => normPiece({ ...p, created: '2026-10-05', updated: '2026-10-05' }));

/* ---------- V2.2 Produktions-Seeds: 28 neue Pieces (05.–11.10. und 26.10.–15.11.2026), geparst aus dem 7-Wochen-Contentplan ---------- */
const PRODUCTION_SEED_V22 = [
 {
  "id": "v22-joga-aufstehen",
  "world": "JOGA",
  "fn": "REACH",
  "format": "WOW / Challenge",
  "title": "OHNE HÄNDE VOM BODEN AUFSTEHEN",
  "hook": "Kommst du ohne Hände vom Boden hoch?",
  "status": "Drehbereit",
  "prodType": "Neudreh",
  "entry": "Move first",
  "audio": "Silent/Musik",
  "goal": "Einfacher funktioneller Challenge-Post; Shares/Kommentare und Mitmachimpuls testen.",
  "speech": "",
  "scriptText": "9:16. Zusätzlich 3–5 Sek. sauberer Start und Ende ohne gesprochenen Text als Rohmaterial für spätere Recuts.",
  "shots": [
   {
    "id": "v22-joga-aufstehen-1",
    "action": "Du sitzt bereits am Boden und beginnst sofort aufzustehen. Keine Vorbereitung zeigen.",
    "speech": "",
    "onscreen": "KOMMST DU OHNE HÄNDE HOCH?",
    "audio": "Silent/Musik",
    "dur": "0–2 s",
    "note": "Hook in Frame 1.",
    "onscreenRequired": true
   },
   {
    "id": "v22-joga-aufstehen-2",
    "action": "Saubere Variante ohne Hände vollständig zeigen.",
    "speech": "",
    "onscreen": "1 VERSUCH.",
    "audio": "Silent/Musik",
    "dur": "2–7 s",
    "note": "Nicht beschleunigen.",
    "onscreenRequired": true
   },
   {
    "id": "v22-joga-aufstehen-3",
    "action": "Noch einmal aus leicht anderem Winkel oder kontrolliert zurück zum Boden.",
    "speech": "",
    "onscreen": "NICHT SCHUMMELN.",
    "audio": "Silent/Musik",
    "dur": "7–11 s",
    "note": "Loop-fähig enden.",
    "onscreenRequired": true
   }
  ],
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook",
   "YouTube"
  ],
  "publishDate": "2026-10-05",
  "variants": "IG/TT 9–11 s; FB/YT gleicher Master.",
  "material": "Matte oder freier Boden, Stativ. 9:16. Ganzkörper inklusive Füße.",
  "planPhase": "transition",
  "preproductionRequired": false,
  "src": "V2.2"
 },
 {
  "id": "v22-oli-socke",
  "world": "OLI",
  "fn": "REACH",
  "format": "Typisch Mann / Humor",
  "title": "KOPF SAGT: SOCKE. 3 SEKUNDEN.",
  "hook": "KOPF: SOCKE. 3 SEKUNDEN.",
  "status": "Drehbereit",
  "prodType": "Neudreh",
  "entry": "Situation first",
  "audio": "Hybrid",
  "goal": "Kontrollierbaren Alltags-Humor testen, der unmittelbar mit Beweglichkeit/Balance verbunden ist, aber nicht wie Training wirkt.",
  "speech": "Geht doch.",
  "scriptText": "9:16. Zusätzlich 3–5 Sek. sauberer Start und Ende ohne gesprochenen Text als Rohmaterial für spätere Recuts.",
  "shots": [
   {
    "id": "v22-oli-socke-1",
    "action": "Im Stehen Socke anziehen wollen. Fuß bereits oben.",
    "speech": "",
    "onscreen": "KOPF: SOCKE. 3 SEKUNDEN.",
    "audio": "Silent/Musik",
    "dur": "0–2 s",
    "note": "Kein Intro.",
    "onscreenRequired": true
   },
   {
    "id": "v22-oli-socke-2",
    "action": "Echter kleiner Wackler, Fuß kurz runter, neu sortieren.",
    "speech": "",
    "onscreen": "KÖRPER HAT RÜCKFRAGEN.",
    "audio": "Silent/Musik",
    "dur": "2–6 s",
    "note": "Nicht künstlich übertreiben.",
    "onscreenRequired": true
   },
   {
    "id": "v22-oli-socke-3",
    "action": "Socke schließlich an. Trockener Blick in Kamera.",
    "speech": "Geht doch.",
    "onscreen": "",
    "audio": "On-Cam",
    "dur": "6–9 s",
    "note": "Sofort Cut.",
    "onscreenRequired": false
   }
  ],
  "platforms": [
   "Instagram",
   "TikTok"
  ],
  "publishDate": "2026-10-06",
  "variants": "Kein CTA. TikTok ggf. 0,5 s schneller schneiden.",
  "material": "Socke, freie Wand in Reichweite, Stativ.",
  "planPhase": "transition",
  "preproductionRequired": false,
  "src": "V2.2"
 },
 {
  "id": "v22-joga-9090",
  "world": "JOGA",
  "fn": "DO",
  "format": "Routine / 1 Minute JOGA",
  "title": "90/90 FÜR DIE HÜFTE",
  "hook": "Wenn deine Hüfte nach Sitzen so tut, als wäre sie aus Beton.",
  "status": "Drehbereit",
  "prodType": "Neudreh",
  "entry": "Move first",
  "audio": "Silent/Musik",
  "goal": "Save-orientierte Mini-Routine mit klarer Alltagssituation.",
  "speech": "",
  "scriptText": "9:16. Zusätzlich 3–5 Sek. sauberer Start und Ende ohne gesprochenen Text als Rohmaterial für spätere Recuts.",
  "shots": [
   {
    "id": "v22-joga-9090-1",
    "action": "90/90 Sitz, Oberkörper wechselt kontrolliert zur anderen Seite.",
    "speech": "",
    "onscreen": "HÜFTE NACH VIEL SITZEN?",
    "audio": "Silent/Musik",
    "dur": "0–4 s",
    "note": "Bewegung Frame 1.",
    "onscreenRequired": true
   },
   {
    "id": "v22-joga-9090-2",
    "action": "90/90 Switches 2–3 Wiederholungen.",
    "speech": "",
    "onscreen": "30 SEKUNDEN.",
    "audio": "Silent/Musik",
    "dur": "4–10 s",
    "note": "Keine Erklärung.",
    "onscreenRequired": true
   },
   {
    "id": "v22-joga-9090-3",
    "action": "Aus 90/90 nach vorn neigen, dann wieder aufrichten.",
    "speech": "",
    "onscreen": "LANGSAM. OHNE ZERREN.",
    "audio": "Silent/Musik",
    "dur": "10–16 s",
    "note": "Sauberer Endpunkt.",
    "onscreenRequired": true
   }
  ],
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook"
  ],
  "publishDate": "2026-10-07",
  "variants": "IG/FB 16 s; TT 12–14 s.",
  "material": "Matte, Stativ. 9:16, Kamera leicht erhöht seitlich.",
  "planPhase": "transition",
  "preproductionRequired": false,
  "src": "V2.2"
 },
 {
  "id": "v22-oli-aufstehen",
  "world": "OLI",
  "fn": "REACH",
  "format": "Typisch Mann / Humor",
  "title": "KOPF SAGT: ICH STEH EINFACH AUF.",
  "hook": "KOPF: ICH STEH EINFACH AUF.",
  "status": "Drehbereit",
  "prodType": "Neudreh",
  "entry": "Situation first",
  "audio": "Silent/Musik",
  "goal": "Zweiter kontrollierbarer Humor-Test: Mikro-Moment statt Slapstick.",
  "speech": "",
  "scriptText": "9:16. Zusätzlich 3–5 Sek. sauberer Start und Ende ohne gesprochenen Text als Rohmaterial für spätere Recuts.",
  "shots": [
   {
    "id": "v22-oli-aufstehen-1",
    "action": "Du sitzt entspannt am Boden und willst spontan aufstehen.",
    "speech": "",
    "onscreen": "KOPF: ICH STEH EINFACH AUF.",
    "audio": "Silent/Musik",
    "dur": "0–2 s",
    "note": "Statischer Frame.",
    "onscreenRequired": true
   },
   {
    "id": "v22-oli-aufstehen-2",
    "action": "Du beginnst, stoppst kurz und sortierst die Beine neu.",
    "speech": "",
    "onscreen": "",
    "audio": "Silent/Musik",
    "dur": "2–6 s",
    "note": "Humor aus echter Planung.",
    "onscreenRequired": false
   },
   {
    "id": "v22-oli-aufstehen-3",
    "action": "Du entscheidest dich für eine saubere Variante und stehst auf.",
    "speech": "",
    "onscreen": "KÖRPER: WIR BESPRECHEN DAS KURZ.",
    "audio": "Silent/Musik",
    "dur": "6–10 s",
    "note": "Nicht alt spielen.",
    "onscreenRequired": true
   }
  ],
  "platforms": [
   "Instagram",
   "TikTok"
  ],
  "publishDate": "2026-10-08",
  "variants": "Gleicher Master IG/TT. Kein CTA.",
  "material": "Freier Boden, optional Sofa im Hintergrund, Stativ.",
  "planPhase": "transition",
  "preproductionRequired": false,
  "src": "V2.2"
 },
 {
  "id": "v22-joga-eagle",
  "world": "JOGA",
  "fn": "DO",
  "format": "Routine / 1 Minute JOGA",
  "title": "SCHULTERN NACH SCHREIBTISCH",
  "hook": "Mach das einmal, bevor du deine Schultern für alt erklärst.",
  "status": "Drehbereit",
  "prodType": "Neudreh",
  "entry": "Move first",
  "audio": "Voice-over",
  "goal": "Test kurzer VO über klarer Bewegung; Nutzwert ohne Talking-Head-Intro.",
  "speech": "Viel Sitzen macht deine Schultern nicht kaputt. Aber oft ziemlich unbewegt. Einmal verschränken, Ellbogen heben, Rücken breit machen und wieder lösen. Kein Gewaltakt. Nur Bewegung.",
  "scriptText": "9:16. Zusätzlich 3–5 Sek. sauberer Start und Ende ohne gesprochenen Text als Rohmaterial für spätere Recuts.",
  "shots": [
   {
    "id": "v22-joga-eagle-1",
    "action": "Eagle Arms bereits verschränkt; Ellbogen langsam heben.",
    "speech": "Viel Sitzen macht deine Schultern nicht kaputt. Aber oft ziemlich unbewegt.",
    "onscreen": "SCHULTERN NACH SCHREIBTISCH?",
    "audio": "Voice-over",
    "dur": "0–5 s",
    "note": "",
    "onscreenRequired": true
   },
   {
    "id": "v22-joga-eagle-2",
    "action": "Rücken leicht runden, Hände vom Gesicht weg, dann aufrichten.",
    "speech": "Einmal verschränken, Ellbogen heben, Rücken breit machen und wieder lösen.",
    "onscreen": "",
    "audio": "Voice-over",
    "dur": "5–11 s",
    "note": "",
    "onscreenRequired": false
   },
   {
    "id": "v22-joga-eagle-3",
    "action": "Arme lösen, große Öffnung nach hinten/oben.",
    "speech": "Kein Gewaltakt. Nur Bewegung.",
    "onscreen": "NUR BEWEGEN.",
    "audio": "Voice-over",
    "dur": "11–16 s",
    "note": "",
    "onscreenRequired": true
   }
  ],
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook"
  ],
  "publishDate": "2026-10-09",
  "variants": "Silent-Version zusätzlich exportieren, primär VO posten.",
  "material": "Stuhl oder Stand, Stativ. Eagle-Arms/Schultersequenz.",
  "planPhase": "transition",
  "preproductionRequired": false,
  "src": "V2.2"
 },
 {
  "id": "v22-oli-knie",
  "world": "OLI",
  "fn": "DO",
  "format": "Oli Klärt",
  "title": "KNIE NIE ÜBER DIE ZEHEN?",
  "hook": "KNIE NIE ÜBER DIE ZEHEN?",
  "status": "Drehbereit",
  "prodType": "Neudreh",
  "entry": "Move first",
  "audio": "Hybrid",
  "goal": "Fachkompetenz über sofort sichtbare Demonstration testen.",
  "speech": "Dann wird eine Kniebeuge ziemlich kompliziert. Wenn du die Knie absichtlich hinten hältst, verschiebst du die Belastung einfach woanders hin. Knie über den Zehen sind deshalb nicht automatisch ein Fehler. Wie weit sie nach vorn kommen, hängt von Körperbau, Beweglichkeit, Squat-Variante und Last ab. Nicht die Zehen sind die rote Linie.",
  "scriptText": "9:16. Zusätzlich 3–5 Sek. sauberer Start und Ende ohne gesprochenen Text als Rohmaterial für spätere Recuts.",
  "shots": [
   {
    "id": "v22-oli-knie-1",
    "action": "Künstlicher Squat mit möglichst senkrechtem Schienbein; sichtbar unnatürlich.",
    "speech": "Dann wird eine Kniebeuge ziemlich kompliziert.",
    "onscreen": "KNIE NIE ÜBER DIE ZEHEN?",
    "audio": "On-Cam",
    "dur": "0–3 s",
    "note": "",
    "onscreenRequired": true
   },
   {
    "id": "v22-oli-knie-2",
    "action": "Natürlich squatten, Knie dürfen vor.",
    "speech": "Wenn du die Knie absichtlich hinten hältst, verschiebst du die Belastung einfach woanders hin.",
    "onscreen": "",
    "audio": "Voice-over",
    "dur": "3–9 s",
    "note": "",
    "onscreenRequired": false
   },
   {
    "id": "v22-oli-knie-3",
    "action": "Seitliche Ansicht natürlicher Squat, kontrolliert.",
    "speech": "Knie über den Zehen sind deshalb nicht automatisch ein Fehler. Wie weit sie nach vorn kommen, hängt von Körperbau, Beweglichkeit, Squat-Variante und Last ab.",
    "onscreen": "",
    "audio": "Voice-over",
    "dur": "9–17 s",
    "note": "",
    "onscreenRequired": false
   },
   {
    "id": "v22-oli-knie-4",
    "action": "Oben stehen, Blick in Kamera.",
    "speech": "Nicht die Zehen sind die rote Linie.",
    "onscreen": "NICHT DIE ZEHEN SIND DIE ROTE LINIE.",
    "audio": "On-Cam",
    "dur": "17–20 s",
    "note": "",
    "onscreenRequired": true
   }
  ],
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook"
  ],
  "publishDate": "2026-10-10",
  "variants": "IG/FB Master 20 s; TT ggf. 17–18 s.",
  "material": "Stativ, Ganzkörper, normale Squat-Position.",
  "planPhase": "transition",
  "preproductionRequired": false,
  "src": "V2.2"
 },
 {
  "id": "v22-joga-koerperwecker",
  "world": "JOGA",
  "fn": "DO",
  "format": "Routine / 1 Minute JOGA",
  "title": "30 SEKUNDEN KÖRPERWECKER",
  "hook": "30 Sekunden gegen das Gefühl, eingerostet zu sein.",
  "status": "Drehbereit",
  "prodType": "Neudreh",
  "entry": "Move first",
  "audio": "Silent/Musik",
  "goal": "Breiter, einfacher JOGA-Nutzwert als Kontrollpost vor Testphase.",
  "speech": "",
  "scriptText": "9:16. Zusätzlich 3–5 Sek. sauberer Start und Ende ohne gesprochenen Text als Rohmaterial für spätere Recuts.",
  "shots": [
   {
    "id": "v22-joga-koerperwecker-1",
    "action": "Weiter Stand, große Armkreise + Brustkorb öffnen.",
    "speech": "",
    "onscreen": "30 SEKUNDEN GEGEN EINGEROSTET.",
    "audio": "Silent/Musik",
    "dur": "0–4 s",
    "note": "",
    "onscreenRequired": true
   },
   {
    "id": "v22-joga-koerperwecker-2",
    "action": "Squat-Seitentap rechts/links.",
    "speech": "",
    "onscreen": "1. SEITE",
    "audio": "Silent/Musik",
    "dur": "4–9 s",
    "note": "",
    "onscreenRequired": true
   },
   {
    "id": "v22-joga-koerperwecker-3",
    "action": "Lunge mit Rotation im Wechsel.",
    "speech": "",
    "onscreen": "2. DREHEN",
    "audio": "Silent/Musik",
    "dur": "9–14 s",
    "note": "",
    "onscreenRequired": true
   },
   {
    "id": "v22-joga-koerperwecker-4",
    "action": "Großer Reach nach oben/seitlich, sauberer Loop.",
    "speech": "",
    "onscreen": "3. LANG MACHEN",
    "audio": "Silent/Musik",
    "dur": "14–18 s",
    "note": "",
    "onscreenRequired": true
   }
  ],
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook",
   "YouTube"
  ],
  "publishDate": "2026-10-11",
  "variants": "Master 18 s. Keine Moderation.",
  "material": "Freier Stand, Stativ, Ganzkörper.",
  "planPhase": "transition",
  "preproductionRequired": false,
  "src": "V2.2"
 },
 {
  "id": "v22-oli-stretch37",
  "world": "OLI",
  "fn": "REACH",
  "format": "Typisch Mann / Humor",
  "title": "ICH DEHNE MICH NUR KURZ.",
  "hook": "Ich dehne mich nur kurz.",
  "status": "Drehbereit",
  "prodType": "Neudreh",
  "entry": "Situation first",
  "audio": "Hybrid",
  "goal": "Humorformat nach Testphase wiederholen: kontrollierbar, körpernah, ohne Erklärvideo.",
  "speech": "Jetzt kann ich anfangen.",
  "scriptText": "9:16. Zusätzlich 3–5 Sek. sauberer Start und Ende ohne gesprochenen Text als Rohmaterial für spätere Recuts.",
  "shots": [
   {
    "id": "v22-oli-stretch37-1",
    "action": "Einfachen Stretch beginnen.",
    "speech": "",
    "onscreen": "ICH DEHNE MICH NUR KURZ.",
    "audio": "Silent/Musik",
    "dur": "0–2 s",
    "note": "",
    "onscreenRequired": true
   },
   {
    "id": "v22-oli-stretch37-2",
    "action": "Drei harte Cuts in immer weitere Stretch-/Mobility-Positionen.",
    "speech": "",
    "onscreen": "",
    "audio": "Silent/Musik",
    "dur": "2–7 s",
    "note": "Keine akrobatische Eskalation.",
    "onscreenRequired": false
   },
   {
    "id": "v22-oli-stretch37-3",
    "action": "Insert Uhr/Timer.",
    "speech": "",
    "onscreen": "37 MINUTEN SPÄTER.",
    "audio": "Silent/Musik",
    "dur": "7–9 s",
    "note": "",
    "onscreenRequired": true
   },
   {
    "id": "v22-oli-stretch37-4",
    "action": "Aufstehen, trockener Blick.",
    "speech": "Jetzt kann ich anfangen.",
    "onscreen": "",
    "audio": "On-Cam",
    "dur": "9–11 s",
    "note": "",
    "onscreenRequired": false
   }
  ],
  "platforms": [
   "Instagram",
   "TikTok"
  ],
  "publishDate": "2026-10-26",
  "variants": "IG/TT 10–11 s.",
  "material": "Matte, Uhr/Handy nur als Insert, Stativ.",
  "planPhase": "deepen",
  "preproductionRequired": false,
  "src": "V2.2"
 },
 {
  "id": "v22-joga-balance-wurf",
  "world": "JOGA",
  "fn": "REACH",
  "format": "WOW / Challenge",
  "title": "BALANCE + WURF",
  "hook": "Stehen ist leicht. Bis deine Hände etwas anderes machen.",
  "status": "Drehbereit",
  "prodType": "Neudreh",
  "entry": "Move first",
  "audio": "Silent/Musik",
  "goal": "Visuell verständliche Dual-Task-Balance als Challenge.",
  "speech": "",
  "scriptText": "9:16. Zusätzlich 3–5 Sek. sauberer Start und Ende ohne gesprochenen Text als Rohmaterial für spätere Recuts.",
  "shots": [
   {
    "id": "v22-joga-balance-wurf-1",
    "action": "Einbeinstand, Ball von Hand zu Hand werfen.",
    "speech": "",
    "onscreen": "STEHEN IST LEICHT.",
    "audio": "Silent/Musik",
    "dur": "0–4 s",
    "note": "",
    "onscreenRequired": true
   },
   {
    "id": "v22-joga-balance-wurf-2",
    "action": "Ball etwas höher/seitlich werfen, Blick folgt.",
    "speech": "",
    "onscreen": "BIS DIE HÄNDE MITMISCHEN.",
    "audio": "Silent/Musik",
    "dur": "4–9 s",
    "note": "",
    "onscreenRequired": true
   },
   {
    "id": "v22-joga-balance-wurf-3",
    "action": "Seitenwechsel, echter kleiner Wackler darf bleiben.",
    "speech": "",
    "onscreen": "30 SEKUNDEN. DANN WECHSELN.",
    "audio": "Silent/Musik",
    "dur": "9–14 s",
    "note": "",
    "onscreenRequired": true
   }
  ],
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook",
   "YouTube"
  ],
  "publishDate": "2026-10-27",
  "variants": "Kein VO. Master 14 s.",
  "material": "Kleiner weicher Ball, freie Wand oder Ball von Hand zu Hand; Stativ.",
  "planPhase": "deepen",
  "preproductionRequired": false,
  "src": "V2.2"
 },
 {
  "id": "v22-oli-algorithmus",
  "world": "OLI",
  "fn": "ME",
  "format": "Oli Geht",
  "title": "WERBUNG VS. ALGORITHMUS",
  "hook": "Ich habe jahrelang Aufmerksamkeit geplant. Jetzt entscheidet ein Algorithmus, ob ich welche bekomme.",
  "status": "Drehbereit",
  "prodType": "Neudreh",
  "entry": "Face first",
  "audio": "On-Cam",
  "goal": "Berufliche Identität + Creator-Selbstironie als Follow-Grund testen.",
  "speech": "Ich habe beruflich jahrelang versucht, Aufmerksamkeit zu erzeugen. Mit Strategie, Idee, Text, Kampagne. Heute stelle ich ein Stativ hin, mache 17 Sekunden Video und ein Algorithmus entscheidet, ob es 200 oder 200.000 Menschen sehen. Das ist nicht tragisch. Nur eine ziemlich gute Pointe auf meine Karriere.",
  "scriptText": "9:16. Zusätzlich 3–5 Sek. sauberer Start und Ende ohne gesprochenen Text als Rohmaterial für spätere Recuts.",
  "shots": [
   {
    "id": "v22-oli-algorithmus-1",
    "action": "Halbnah, direkt in Kamera.",
    "speech": "Ich habe beruflich jahrelang versucht, Aufmerksamkeit zu erzeugen.",
    "onscreen": "ICH HABE AUFMERKSAMKEIT GEPLANT.",
    "audio": "On-Cam",
    "dur": "0–4 s",
    "note": "",
    "onscreenRequired": true
   },
   {
    "id": "v22-oli-algorithmus-2",
    "action": "Jumpcuts, gleiche Position.",
    "speech": "Mit Strategie, Idee, Text, Kampagne. Heute stelle ich ein Stativ hin, mache 17 Sekunden Video und ein Algorithmus entscheidet, ob es 200 oder 200.000 Menschen sehen.",
    "onscreen": "",
    "audio": "On-Cam",
    "dur": "4–11 s",
    "note": "",
    "onscreenRequired": false
   },
   {
    "id": "v22-oli-algorithmus-3",
    "action": "Kurze Pause, Blick halten.",
    "speech": "Das ist nicht tragisch. Nur eine ziemlich gute Pointe auf meine Karriere.",
    "onscreen": "POINTE AUF MEINE KARRIERE.",
    "audio": "On-Cam",
    "dur": "11–17 s",
    "note": "",
    "onscreenRequired": true
   }
  ],
  "platforms": [
   "Instagram",
   "TikTok"
  ],
  "publishDate": "2026-10-28",
  "variants": "Keine Algorithmus-Jammer-Caption. 17–20 s.",
  "material": "Neutraler Hintergrund oder Content-Setup, Stativ.",
  "planPhase": "deepen",
  "preproductionRequired": false,
  "src": "V2.2"
 },
 {
  "id": "v22-joga-lunge-rotation",
  "world": "JOGA",
  "fn": "DO",
  "format": "Routine / 1 Minute JOGA",
  "title": "LUNGE + ROTATION",
  "hook": "Wenn du nur geradeaus trainierst, fehlt dir eine Richtung.",
  "status": "Drehbereit",
  "prodType": "Neudreh",
  "entry": "Move first",
  "audio": "Silent/Musik",
  "goal": "Rotation als einfache Bewegungsdimension; Save-orientiert.",
  "speech": "",
  "scriptText": "9:16. Zusätzlich 3–5 Sek. sauberer Start und Ende ohne gesprochenen Text als Rohmaterial für spätere Recuts.",
  "shots": [
   {
    "id": "v22-joga-lunge-rotation-1",
    "action": "Reverse Lunge rechts, Rotation über vorderes Bein.",
    "speech": "",
    "onscreen": "DIR FEHLT EINE RICHTUNG.",
    "audio": "Silent/Musik",
    "dur": "0–5 s",
    "note": "",
    "onscreenRequired": true
   },
   {
    "id": "v22-joga-lunge-rotation-2",
    "action": "Zurück, Seite wechseln.",
    "speech": "",
    "onscreen": "LUNGE + ROTATION",
    "audio": "Silent/Musik",
    "dur": "5–10 s",
    "note": "",
    "onscreenRequired": true
   },
   {
    "id": "v22-joga-lunge-rotation-3",
    "action": "2 flüssige Wechsel.",
    "speech": "",
    "onscreen": "6 PRO SEITE. LANGSAM.",
    "audio": "Silent/Musik",
    "dur": "10–16 s",
    "note": "",
    "onscreenRequired": true
   }
  ],
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook"
  ],
  "publishDate": "2026-10-29",
  "variants": "Master 16 s.",
  "material": "Matte, Stativ, Ganzkörper.",
  "planPhase": "deepen",
  "preproductionRequired": false,
  "src": "V2.2"
 },
 {
  "id": "v22-oli-balance-trainierbar",
  "world": "OLI",
  "fn": "DO",
  "format": "Oli Klärt",
  "title": "BALANCE HAT MAN. ODER EBEN NICHT.",
  "hook": "Balance hat man. Oder eben nicht.",
  "status": "Drehbereit",
  "prodType": "Neudreh",
  "entry": "Move first",
  "audio": "Hybrid",
  "goal": "Challenge vom 25.10. fachlich vertiefen; testet Follow-up-Serie Challenge → Erklärung.",
  "speech": "Praktisch. Dann könnte ich jetzt aufhören. Balance ist trainierbar. Deshalb ist sie auch Bestandteil von Trainingsprogrammen für funktionelle Fitness und Sturzprävention. Boden. Ein Bein. Dann Reach oder Kopfbewegung. Wackeln ist nicht das Gegenargument. Wackeln ist das Training.",
  "scriptText": "9:16. Zusätzlich 3–5 Sek. sauberer Start und Ende ohne gesprochenen Text als Rohmaterial für spätere Recuts.",
  "shots": [
   {
    "id": "v22-oli-balance-trainierbar-1",
    "action": "Einbeinstand, echter kleiner Wackler.",
    "speech": "Praktisch. Dann könnte ich jetzt aufhören.",
    "onscreen": "BALANCE HAT MAN. ODER EBEN NICHT.",
    "audio": "On-Cam",
    "dur": "0–3 s",
    "note": "",
    "onscreenRequired": true
   },
   {
    "id": "v22-oli-balance-trainierbar-2",
    "action": "Einbeinstand stabil, dann Reach.",
    "speech": "Balance ist trainierbar. Deshalb ist sie auch Bestandteil von Trainingsprogrammen für funktionelle Fitness und Sturzprävention.",
    "onscreen": "",
    "audio": "Voice-over",
    "dur": "3–9 s",
    "note": "",
    "onscreenRequired": false
   },
   {
    "id": "v22-oli-balance-trainierbar-3",
    "action": "Progression mit Kopfbewegung/Reach.",
    "speech": "Boden. Ein Bein. Dann Reach oder Kopfbewegung.",
    "onscreen": "PROGRESSION STATT TALENT.",
    "audio": "Voice-over",
    "dur": "9–15 s",
    "note": "",
    "onscreenRequired": true
   },
   {
    "id": "v22-oli-balance-trainierbar-4",
    "action": "Wackler auffangen.",
    "speech": "Wackeln ist nicht das Gegenargument. Wackeln ist das Training.",
    "onscreen": "WACKELN IST DAS TRAINING.",
    "audio": "On-Cam",
    "dur": "15–18 s",
    "note": "",
    "onscreenRequired": true
   }
  ],
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook"
  ],
  "publishDate": "2026-10-30",
  "variants": "18 s Master.",
  "material": "Stativ, Ganzkörper.",
  "planPhase": "deepen",
  "preproductionRequired": false,
  "src": "V2.2"
 },
 {
  "id": "v22-joga-zombie",
  "world": "JOGA",
  "fn": "REACH",
  "format": "WOW / Challenge",
  "title": "MORGENS ZOMBIE?",
  "hook": "Wenn du morgens läufst wie ein Zombie: 20 Sekunden.",
  "status": "Drehbereit",
  "prodType": "Neudreh",
  "entry": "Move first",
  "audio": "Silent/Musik",
  "goal": "Saisonaler Halloween-Aufhänger ohne Kostümzwang; einfacher Mobility-Loop.",
  "speech": "",
  "scriptText": "9:16. Zusätzlich 3–5 Sek. sauberer Start und Ende ohne gesprochenen Text als Rohmaterial für spätere Recuts.",
  "shots": [
   {
    "id": "v22-joga-zombie-1",
    "action": "Bewusst steifer erster Schritt, sofort Übergang in große Arm-/Brustöffnung.",
    "speech": "",
    "onscreen": "MORGENS ZOMBIE?",
    "audio": "Silent/Musik",
    "dur": "0–3 s",
    "note": "Nicht Schauspiel überziehen.",
    "onscreenRequired": true
   },
   {
    "id": "v22-joga-zombie-2",
    "action": "Weiter Stand, Sidebend rechts/links.",
    "speech": "",
    "onscreen": "20 SEKUNDEN.",
    "audio": "Silent/Musik",
    "dur": "3–9 s",
    "note": "",
    "onscreenRequired": true
   },
   {
    "id": "v22-joga-zombie-3",
    "action": "Squat + Rotation im Wechsel.",
    "speech": "",
    "onscreen": "DANN WIEDER MENSCH.",
    "audio": "Silent/Musik",
    "dur": "9–15 s",
    "note": "",
    "onscreenRequired": true
   }
  ],
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook",
   "YouTube"
  ],
  "publishDate": "2026-10-31",
  "variants": "Nur am 31.10. verwenden; kein Horrorlook nötig.",
  "material": "Normale Kleidung. Kein Halloween-Set nötig.",
  "planPhase": "deepen",
  "preproductionRequired": false,
  "src": "V2.2"
 },
 {
  "id": "v22-oli-schnellvideo",
  "world": "OLI",
  "fn": "REACH",
  "format": "Typisch Mann / Humor",
  "title": "ICH MACH NUR SCHNELL EIN VIDEO.",
  "hook": "Ich mach nur schnell ein Video.",
  "status": "Drehbereit",
  "prodType": "Neudreh",
  "entry": "Situation first",
  "audio": "Silent/Musik",
  "goal": "Creator-Alltag als kontrollierbarer Humor; anschlussfähig an 24.10., aber neue visuelle Pointe.",
  "speech": "",
  "scriptText": "9:16. Zusätzlich 3–5 Sek. sauberer Start und Ende ohne gesprochenen Text als Rohmaterial für spätere Recuts.",
  "shots": [
   {
    "id": "v22-oli-schnellvideo-1",
    "action": "Du stellst nur das Handy/Stativ hin.",
    "speech": "",
    "onscreen": "ICH MACH NUR SCHNELL EIN VIDEO.",
    "audio": "Silent/Musik",
    "dur": "0–2 s",
    "note": "",
    "onscreenRequired": true
   },
   {
    "id": "v22-oli-schnellvideo-2",
    "action": "Schnelle Cuts: Winkel korrigieren, Licht, Position markieren, erneut kontrollieren.",
    "speech": "",
    "onscreen": "",
    "audio": "Silent/Musik",
    "dur": "2–7 s",
    "note": "",
    "onscreenRequired": false
   },
   {
    "id": "v22-oli-schnellvideo-3",
    "action": "Blick auf Uhr/Handy.",
    "speech": "",
    "onscreen": "47 MINUTEN SPÄTER.",
    "audio": "Silent/Musik",
    "dur": "7–10 s",
    "note": "",
    "onscreenRequired": true
   },
   {
    "id": "v22-oli-schnellvideo-4",
    "action": "Du drückst endlich Aufnahme und gehst ins Bild.",
    "speech": "",
    "onscreen": "JETZT ABER.",
    "audio": "Silent/Musik",
    "dur": "10–12 s",
    "note": "",
    "onscreenRequired": true
   }
  ],
  "platforms": [
   "Instagram",
   "TikTok"
  ],
  "publishDate": "2026-11-01",
  "variants": "Kein gesprochener CTA.",
  "material": "Kamera, Stativ, Licht/kleines Setup, Akku/SD optional.",
  "planPhase": "deepen",
  "preproductionRequired": false,
  "src": "V2.2"
 },
 {
  "id": "v22-joga-9090-reach",
  "world": "JOGA",
  "fn": "DO",
  "format": "Routine / 1 Minute JOGA",
  "title": "90/90 + REACH",
  "hook": "Hüfte steif? Beweg sie. Nicht nur ziehen.",
  "status": "Drehbereit",
  "prodType": "Recut",
  "entry": "Move first",
  "audio": "Silent/Musik",
  "goal": "Urlaubsfähiger Recut aus 07.10.; gleiche Basis, anderer Nutzen/anderer Schnitt.",
  "speech": "",
  "scriptText": "RECUT – kein Neudreh. Nur aus vorhandenem Material schneiden (siehe Material). Reihenfolge, On-Screen-Text, Audio und Länge exakt wie in der Shotliste. VORPRODUZIEREN: fertig exportieren.",
  "shots": [
   {
    "id": "v22-joga-9090-reach-1",
    "action": "90/90 Switch aus bestehendem Master.",
    "speech": "",
    "onscreen": "HÜFTE STEIF?",
    "audio": "Silent/Musik",
    "dur": "0–4 s",
    "note": "",
    "onscreenRequired": true
   },
   {
    "id": "v22-joga-9090-reach-2",
    "action": "90/90 mit Reach diagonal nach vorn.",
    "speech": "",
    "onscreen": "BEWEGEN. NICHT NUR ZIEHEN.",
    "audio": "Silent/Musik",
    "dur": "4–9 s",
    "note": "",
    "onscreenRequired": true
   },
   {
    "id": "v22-joga-9090-reach-3",
    "action": "Seitenwechsel + Reach.",
    "speech": "",
    "onscreen": "30 SEKUNDEN.",
    "audio": "Silent/Musik",
    "dur": "9–14 s",
    "note": "",
    "onscreenRequired": true
   }
  ],
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook"
  ],
  "publishDate": "2026-11-02",
  "variants": "Als eigener Cut vorproduzieren.",
  "material": "Material vom 07.10.",
  "planPhase": "preproduced",
  "preproductionRequired": true,
  "src": "V2.2"
 },
 {
  "id": "v22-oli-muskeln",
  "world": "OLI",
  "fn": "DO",
  "format": "Oli Klärt",
  "title": "ZU ALT FÜR MUSKELAUFBAU?",
  "hook": "Deine Muskeln haben keinen Rentenbescheid bekommen.",
  "status": "Drehbereit",
  "prodType": "Neudreh",
  "entry": "Move first",
  "audio": "Hybrid",
  "goal": "Alterskompetenz mit trockenem Satz und sichtbarer Kraftübung.",
  "speech": "Deine Muskeln haben keinen Rentenbescheid bekommen. Auch ältere Erwachsene können mit Krafttraining Muskelmasse und Kraft aufbauen. Die Reaktion wird nicht mit 50 abgeschaltet. Entscheidend sind Training, Belastung, Erholung und genug Zeit. Alt genug zum Trainieren bist du nicht. Höchstens alt genug, es vernünftig zu machen.",
  "scriptText": "9:16. Zusätzlich 3–5 Sek. sauberer Start und Ende ohne gesprochenen Text als Rohmaterial für spätere Recuts. VORPRODUZIEREN: vorab drehen, schneiden und exportieren (mindestens „Geschnitten“).",
  "shots": [
   {
    "id": "v22-oli-muskeln-1",
    "action": "Kraftübung bereits in Bewegung.",
    "speech": "Deine Muskeln haben keinen Rentenbescheid bekommen.",
    "onscreen": "ZU ALT FÜR MUSKELAUFBAU?",
    "audio": "On-Cam",
    "dur": "0–3 s",
    "note": "",
    "onscreenRequired": true
   },
   {
    "id": "v22-oli-muskeln-2",
    "action": "2 kontrollierte Wiederholungen, anderer Winkel.",
    "speech": "Auch ältere Erwachsene können mit Krafttraining Muskelmasse und Kraft aufbauen. Die Reaktion wird nicht mit 50 abgeschaltet.",
    "onscreen": "",
    "audio": "Voice-over",
    "dur": "3–10 s",
    "note": "",
    "onscreenRequired": false
   },
   {
    "id": "v22-oli-muskeln-3",
    "action": "Weitertrainieren, sauberer Range.",
    "speech": "Entscheidend sind Training, Belastung, Erholung und genug Zeit.",
    "onscreen": "TRAINING. BELASTUNG. ERHOLUNG.",
    "audio": "Voice-over",
    "dur": "10–17 s",
    "note": "",
    "onscreenRequired": true
   },
   {
    "id": "v22-oli-muskeln-4",
    "action": "Blick in Kamera.",
    "speech": "Alt genug zum Trainieren bist du nicht. Höchstens alt genug, es vernünftig zu machen.",
    "onscreen": "VERNÜNFTIG MACHEN.",
    "audio": "On-Cam",
    "dur": "17–21 s",
    "note": "",
    "onscreenRequired": true
   }
  ],
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook"
  ],
  "publishDate": "2026-11-03",
  "variants": "Keine medizinischen Versprechen. 20–22 s.",
  "material": "Eine kontrollierte Kraftübung, z. B. Goblet Squat/RDL/Row; Stativ.",
  "planPhase": "preproduced",
  "preproductionRequired": true,
  "src": "V2.2"
 },
 {
  "id": "v22-joga-thread",
  "world": "JOGA",
  "fn": "DO",
  "format": "Routine / 1 Minute JOGA",
  "title": "THREAD THE NEEDLE",
  "hook": "Dein Rücken kann mehr als vor und zurück.",
  "status": "Drehbereit",
  "prodType": "Neudreh",
  "entry": "Move first",
  "audio": "Silent/Musik",
  "goal": "Rotation visuell einfach und speicherbar.",
  "speech": "",
  "scriptText": "9:16. Zusätzlich 3–5 Sek. sauberer Start und Ende ohne gesprochenen Text als Rohmaterial für spätere Recuts. VORPRODUZIEREN: vorab drehen, schneiden und exportieren (mindestens „Geschnitten“).",
  "shots": [
   {
    "id": "v22-joga-thread-1",
    "action": "Thread the Needle rechts, Arm weit durch.",
    "speech": "",
    "onscreen": "DEIN RÜCKEN KANN MEHR ALS VOR UND ZURÜCK.",
    "audio": "Silent/Musik",
    "dur": "0–5 s",
    "note": "",
    "onscreenRequired": true
   },
   {
    "id": "v22-joga-thread-2",
    "action": "Öffnung nach oben.",
    "speech": "",
    "onscreen": "ROTIEREN.",
    "audio": "Silent/Musik",
    "dur": "5–10 s",
    "note": "",
    "onscreenRequired": true
   },
   {
    "id": "v22-joga-thread-3",
    "action": "Seitenwechsel.",
    "speech": "",
    "onscreen": "3–5 PRO SEITE.",
    "audio": "Silent/Musik",
    "dur": "10–16 s",
    "note": "",
    "onscreenRequired": true
   }
  ],
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook",
   "YouTube"
  ],
  "publishDate": "2026-11-04",
  "variants": "16 s Master.",
  "material": "Matte, Vierfüßler, Kamera schräg vorn.",
  "planPhase": "preproduced",
  "preproductionRequired": true,
  "src": "V2.2"
 },
 {
  "id": "v22-oli-nicht-optik",
  "world": "OLI",
  "fn": "ME",
  "format": "Persönlichkeit / Haltung",
  "title": "ICH TRAINIER NICHT MEHR NUR FÜR OPTIK.",
  "hook": "Mit 56 ist mir wichtiger geworden, was mein Körper kann.",
  "status": "Drehbereit",
  "prodType": "Neudreh",
  "entry": "Situation first",
  "audio": "Hybrid",
  "goal": "Bewährtes Alters-/Haltungsfeld vertiefen, ohne Motivationscoach-Ton.",
  "speech": "Mit 56 ist mir wichtiger geworden, was mein Körper kann. Kraft. Beweglichkeit. Balance. Ausdauer. Natürlich darf ich gut aussehen wollen. Aber wenn das der einzige Maßstab ist, wird Training ziemlich klein. Ich will einen Körper, der mitmacht.",
  "scriptText": "9:16. Zusätzlich 3–5 Sek. sauberer Start und Ende ohne gesprochenen Text als Rohmaterial für spätere Recuts. VORPRODUZIEREN: vorab drehen, schneiden und exportieren (mindestens „Geschnitten“).",
  "shots": [
   {
    "id": "v22-oli-nicht-optik-1",
    "action": "Kraft- oder Mobility-Bewegung Frame 1.",
    "speech": "Mit 56 ist mir wichtiger geworden, was mein Körper kann.",
    "onscreen": "MIT 56: WAS KANN MEIN KÖRPER?",
    "audio": "Voice-over",
    "dur": "0–3 s",
    "note": "",
    "onscreenRequired": true
   },
   {
    "id": "v22-oli-nicht-optik-2",
    "action": "Vier kurze Cuts Kraft/Beweglichkeit/Balance/Ausdauer.",
    "speech": "Kraft. Beweglichkeit. Balance. Ausdauer.",
    "onscreen": "KRAFT · MOBILITY · BALANCE · AUSDAUER",
    "audio": "Voice-over",
    "dur": "3–10 s",
    "note": "",
    "onscreenRequired": true
   },
   {
    "id": "v22-oli-nicht-optik-3",
    "action": "Ruhiger Bewegungsclip.",
    "speech": "Natürlich darf ich gut aussehen wollen. Aber wenn das der einzige Maßstab ist, wird Training ziemlich klein.",
    "onscreen": "",
    "audio": "Voice-over",
    "dur": "10–16 s",
    "note": "",
    "onscreenRequired": false
   },
   {
    "id": "v22-oli-nicht-optik-4",
    "action": "Halbnah, Blick in Kamera.",
    "speech": "Ich will einen Körper, der mitmacht.",
    "onscreen": "EIN KÖRPER, DER MITMACHT.",
    "audio": "On-Cam",
    "dur": "16–19 s",
    "note": "",
    "onscreenRequired": true
   }
  ],
  "platforms": [
   "Instagram",
   "TikTok"
  ],
  "publishDate": "2026-11-05",
  "variants": "19–21 s.",
  "material": "Kurze B-Roll aus Kraft + Mobility; 1 On-Cam-Ende.",
  "planPhase": "preproduced",
  "preproductionRequired": true,
  "src": "V2.2"
 },
 {
  "id": "v22-joga-squat-taps",
  "world": "JOGA",
  "fn": "DO",
  "format": "Routine / 1 Minute JOGA",
  "title": "SQUAT → SIDE TAP → ROTATION",
  "hook": "Eine Bewegung. Drei Richtungen.",
  "status": "Drehbereit",
  "prodType": "Neudreh",
  "entry": "Move first",
  "audio": "Silent/Musik",
  "goal": "Kompakter Full-Body-Flow mit klarer Struktur.",
  "speech": "",
  "scriptText": "9:16. Zusätzlich 3–5 Sek. sauberer Start und Ende ohne gesprochenen Text als Rohmaterial für spätere Recuts. VORPRODUZIEREN: vorab drehen, schneiden und exportieren (mindestens „Geschnitten“).",
  "shots": [
   {
    "id": "v22-joga-squat-taps-1",
    "action": "Squat, beim Hochkommen Side Tap rechts.",
    "speech": "",
    "onscreen": "EINE BEWEGUNG. DREI RICHTUNGEN.",
    "audio": "Silent/Musik",
    "dur": "0–5 s",
    "note": "",
    "onscreenRequired": true
   },
   {
    "id": "v22-joga-squat-taps-2",
    "action": "Side Tap links, dann Reverse Lunge rechts.",
    "speech": "",
    "onscreen": "SEITE.",
    "audio": "Silent/Musik",
    "dur": "5–10 s",
    "note": "",
    "onscreenRequired": true
   },
   {
    "id": "v22-joga-squat-taps-3",
    "action": "Lunge + Rotation, dann Wechsel.",
    "speech": "",
    "onscreen": "ZURÜCK. DREHEN.",
    "audio": "Silent/Musik",
    "dur": "10–16 s",
    "note": "",
    "onscreenRequired": true
   }
  ],
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook"
  ],
  "publishDate": "2026-11-06",
  "variants": "16 s, loopfähig.",
  "material": "Freier Stand, Ganzkörper.",
  "planPhase": "preproduced",
  "preproductionRequired": true,
  "src": "V2.2"
 },
 {
  "id": "v22-oli-anleitung",
  "world": "OLI",
  "fn": "REACH",
  "format": "Typisch Mann / Humor",
  "title": "ICH BRAUCHE KEINE ANLEITUNG.",
  "hook": "Ich brauche keine Anleitung.",
  "status": "Drehbereit",
  "prodType": "Neudreh",
  "entry": "Situation first",
  "audio": "Silent/Musik",
  "goal": "Typisch-Mann-Format mit komplett kontrollierbarem Setup; bewusst kurz.",
  "speech": "",
  "scriptText": "9:16. Zusätzlich 3–5 Sek. sauberer Start und Ende ohne gesprochenen Text als Rohmaterial für spätere Recuts. VORPRODUZIEREN: vorab drehen, schneiden und exportieren (mindestens „Geschnitten“). Nur drehen, wenn vorhandenes Equipment eine glaubwürdige Mini-Handlung ermöglicht; sonst eine Reserve-Idee verwenden.",
  "shots": [
   {
    "id": "v22-oli-anleitung-1",
    "action": "Du legst Anleitung demonstrativ zur Seite.",
    "speech": "",
    "onscreen": "ICH BRAUCHE KEINE ANLEITUNG.",
    "audio": "Silent/Musik",
    "dur": "0–2 s",
    "note": "",
    "onscreenRequired": true
   },
   {
    "id": "v22-oli-anleitung-2",
    "action": "Du versuchst etwas offensichtlich in falscher Reihenfolge zusammenzusetzen/einzustellen.",
    "speech": "",
    "onscreen": "",
    "audio": "Silent/Musik",
    "dur": "2–6 s",
    "note": "Nur reales, ungefährliches Objekt.",
    "onscreenRequired": false
   },
   {
    "id": "v22-oli-anleitung-3",
    "action": "Kurzer Blick, dann Anleitung heimlich wieder ins Bild ziehen.",
    "speech": "",
    "onscreen": "ICH SCHAU NUR, OB SIE STIMMT.",
    "audio": "Silent/Musik",
    "dur": "6–9 s",
    "note": "",
    "onscreenRequired": true
   }
  ],
  "platforms": [
   "Instagram",
   "TikTok"
  ],
  "publishDate": "2026-11-07",
  "variants": "",
  "material": "Ein kleines vorhandenes Objekt/Equipment mit Anleitung; nichts kaufen.",
  "planPhase": "preproduced",
  "preproductionRequired": true,
  "src": "V2.2"
 },
 {
  "id": "v22-joga-dolphin",
  "world": "JOGA",
  "fn": "DO",
  "format": "Routine / 1 Minute JOGA",
  "title": "DOLPHIN FÜR SCHULTERN + CORE",
  "hook": "Wenn Plank langweilig wird: geh einen Schritt weiter.",
  "status": "Drehbereit",
  "prodType": "Neudreh",
  "entry": "Move first",
  "audio": "Silent/Musik",
  "goal": "Athletischer JOGA-Post ohne Zirkusmove; Saves und Watchtime.",
  "speech": "",
  "scriptText": "9:16. Zusätzlich 3–5 Sek. sauberer Start und Ende ohne gesprochenen Text als Rohmaterial für spätere Recuts. VORPRODUZIEREN: vorab drehen, schneiden und exportieren (mindestens „Geschnitten“).",
  "shots": [
   {
    "id": "v22-joga-dolphin-1",
    "action": "Dolphin Hold, Schultern über/leicht vor Ellbogen.",
    "speech": "",
    "onscreen": "PLANK LANGWEILIG?",
    "audio": "Silent/Musik",
    "dur": "0–5 s",
    "note": "",
    "onscreenRequired": true
   },
   {
    "id": "v22-joga-dolphin-2",
    "action": "Dolphin Rocks vor/zurück kontrolliert.",
    "speech": "",
    "onscreen": "DOLPHIN ROCKS.",
    "audio": "Silent/Musik",
    "dur": "5–10 s",
    "note": "",
    "onscreenRequired": true
   },
   {
    "id": "v22-joga-dolphin-3",
    "action": "Hüfte etwas höher, sauber zurück.",
    "speech": "",
    "onscreen": "6–10 LANGSAME.",
    "audio": "Silent/Musik",
    "dur": "10–15 s",
    "note": "",
    "onscreenRequired": true
   }
  ],
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook",
   "YouTube"
  ],
  "publishDate": "2026-11-08",
  "variants": "15 s.",
  "material": "Matte, Stativ seitlich.",
  "planPhase": "preproduced",
  "preproductionRequired": true,
  "src": "V2.2"
 },
 {
  "id": "v22-oli-stretch-vor-sport",
  "world": "OLI",
  "fn": "DO",
  "format": "Oli Klärt",
  "title": "VOR SPORT: ERST MAL LANGE DEHNEN?",
  "hook": "Vor Sport erst mal lange statisch dehnen? Kommt drauf an, was du danach vorhast.",
  "status": "Drehbereit",
  "prodType": "Neudreh",
  "entry": "Move first",
  "audio": "Hybrid",
  "goal": "Differenzierte Kompetenz; explizit statisches Dehnen, keine pauschale Dehnkritik.",
  "speech": "Vor Sport erst mal lange statisch dehnen? Kommt drauf an, was du danach vorhast. Statisches Dehnen ist nicht grundsätzlich schlecht. Direkt vor explosiver Leistung ist langes statisches Halten aber nicht automatisch die beste Vorbereitung. Wenn du danach Leistung willst: warm werden, bewegen, spezifisch vorbereiten. Dehnen darf bleiben. Nur nicht als Religion.",
  "scriptText": "9:16. Zusätzlich 3–5 Sek. sauberer Start und Ende ohne gesprochenen Text als Rohmaterial für spätere Recuts. VORPRODUZIEREN: vorab drehen, schneiden und exportieren (mindestens „Geschnitten“).",
  "shots": [
   {
    "id": "v22-oli-stretch-vor-sport-1",
    "action": "Statischer Stretch bereits gehalten.",
    "speech": "Vor Sport erst mal lange statisch dehnen? Kommt drauf an, was du danach vorhast.",
    "onscreen": "VOR SPORT: LANGE DEHNEN?",
    "audio": "On-Cam",
    "dur": "0–4 s",
    "note": "",
    "onscreenRequired": true
   },
   {
    "id": "v22-oli-stretch-vor-sport-2",
    "action": "Dynamische Bewegung/Leg swing oder kontrollierte Mobilisation.",
    "speech": "Statisches Dehnen ist nicht grundsätzlich schlecht. Direkt vor explosiver Leistung ist langes statisches Halten aber nicht automatisch die beste Vorbereitung.",
    "onscreen": "",
    "audio": "Voice-over",
    "dur": "4–10 s",
    "note": "",
    "onscreenRequired": false
   },
   {
    "id": "v22-oli-stretch-vor-sport-3",
    "action": "2 dynamische vorbereitende Moves.",
    "speech": "Wenn du danach Leistung willst: warm werden, bewegen, spezifisch vorbereiten.",
    "onscreen": "WARM · BEWEGEN · SPEZIFISCH",
    "audio": "Voice-over",
    "dur": "10–17 s",
    "note": "",
    "onscreenRequired": true
   },
   {
    "id": "v22-oli-stretch-vor-sport-4",
    "action": "Blick in Kamera.",
    "speech": "Dehnen darf bleiben. Nur nicht als Religion.",
    "onscreen": "NICHT ALS RELIGION.",
    "audio": "On-Cam",
    "dur": "17–20 s",
    "note": "",
    "onscreenRequired": true
   }
  ],
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook"
  ],
  "publishDate": "2026-11-09",
  "variants": "20 s; Caption muss statisches Dehnen präzise benennen.",
  "material": "Matte/Stand, kurzer statischer Stretch + dynamische Vorbereitung.",
  "planPhase": "preproduced",
  "preproductionRequired": true,
  "src": "V2.2"
 },
 {
  "id": "v22-joga-balance-reach",
  "world": "JOGA",
  "fn": "REACH",
  "format": "WOW / Challenge",
  "title": "EIN BEIN. DREI REACHES.",
  "hook": "Ein Bein. Drei Richtungen. Wie ruhig bleibst du?",
  "status": "Drehbereit",
  "prodType": "Recut",
  "entry": "Move first",
  "audio": "Silent/Musik",
  "goal": "Vorproduzierbarer Balance-Recut aus Material 27./30.10.",
  "speech": "",
  "scriptText": "RECUT – kein Neudreh. Nur aus vorhandenem Material schneiden (siehe Material). Reihenfolge, On-Screen-Text, Audio und Länge exakt wie in der Shotliste. VORPRODUZIEREN: fertig exportieren.",
  "shots": [
   {
    "id": "v22-joga-balance-reach-1",
    "action": "Einbeinstand, Reach nach vorn.",
    "speech": "",
    "onscreen": "EIN BEIN.",
    "audio": "Silent/Musik",
    "dur": "0–4 s",
    "note": "",
    "onscreenRequired": true
   },
   {
    "id": "v22-joga-balance-reach-2",
    "action": "Reach seitlich.",
    "speech": "",
    "onscreen": "DREI RICHTUNGEN.",
    "audio": "Silent/Musik",
    "dur": "4–9 s",
    "note": "",
    "onscreenRequired": true
   },
   {
    "id": "v22-joga-balance-reach-3",
    "action": "Reach diagonal/hinten, Recovery.",
    "speech": "",
    "onscreen": "WACKELN ERLAUBT.",
    "audio": "Silent/Musik",
    "dur": "9–14 s",
    "note": "",
    "onscreenRequired": true
   }
  ],
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook",
   "YouTube"
  ],
  "publishDate": "2026-11-10",
  "variants": "14 s.",
  "material": "Bestandsmaterial Balance.",
  "planPhase": "preproduced",
  "preproductionRequired": true,
  "src": "V2.2"
 },
 {
  "id": "v22-oli-anfaenger2",
  "world": "OLI",
  "fn": "ME",
  "format": "Persönlichkeit / Haltung",
  "title": "GUT SEIN IST BEQUEM.",
  "hook": "Gut sein ist bequem. Lernen nicht.",
  "status": "Drehbereit",
  "prodType": "Neudreh",
  "entry": "Face first",
  "audio": "On-Cam",
  "goal": "Nachfolger des Anfänger-Pieces; Haltung ohne Wiederholung derselben Hook.",
  "speech": "Gut sein ist bequem. Lernen nicht. Wenn du etwas lange kannst, weißt du, wie du gut aussiehst. Als Anfänger sieht man Fehler. Man fragt. Man probiert. Man scheitert sichtbar. Genau deshalb versuche ich, mir das zu erhalten. Nicht Anfänger bleiben. Aber immer wieder einer werden.",
  "scriptText": "9:16. Zusätzlich 3–5 Sek. sauberer Start und Ende ohne gesprochenen Text als Rohmaterial für spätere Recuts. VORPRODUZIEREN: vorab drehen, schneiden und exportieren (mindestens „Geschnitten“).",
  "shots": [
   {
    "id": "v22-oli-anfaenger2-1",
    "action": "Halbnah, direkt.",
    "speech": "Gut sein ist bequem. Lernen nicht.",
    "onscreen": "GUT SEIN IST BEQUEM.",
    "audio": "On-Cam",
    "dur": "0–4 s",
    "note": "",
    "onscreenRequired": true
   },
   {
    "id": "v22-oli-anfaenger2-2",
    "action": "Leichte Jumpcuts.",
    "speech": "Wenn du etwas lange kannst, weißt du, wie du gut aussiehst. Als Anfänger sieht man Fehler. Man fragt. Man probiert. Man scheitert sichtbar.",
    "onscreen": "",
    "audio": "On-Cam",
    "dur": "4–12 s",
    "note": "",
    "onscreenRequired": false
   },
   {
    "id": "v22-oli-anfaenger2-3",
    "action": "Minimal näher.",
    "speech": "Genau deshalb versuche ich, mir das zu erhalten. Nicht Anfänger bleiben. Aber immer wieder einer werden.",
    "onscreen": "IMMER WIEDER ANFÄNGER WERDEN.",
    "audio": "On-Cam",
    "dur": "12–19 s",
    "note": "",
    "onscreenRequired": true
   }
  ],
  "platforms": [
   "Instagram",
   "TikTok"
  ],
  "publishDate": "2026-11-11",
  "variants": "19–21 s.",
  "material": "Neutraler Hintergrund, ein Take plus 2 Jumpcuts.",
  "planPhase": "preproduced",
  "preproductionRequired": true,
  "src": "V2.2"
 },
 {
  "id": "v22-joga-afterdesk",
  "world": "JOGA",
  "fn": "DO",
  "format": "Routine / 1 Minute JOGA",
  "title": "NACH 8 STUNDEN SITZEN",
  "hook": "Nach 8 Stunden Sitzen braucht dein Körper nicht noch einen Stuhl.",
  "status": "Drehbereit",
  "prodType": "Recut",
  "entry": "Move first",
  "audio": "Silent/Musik",
  "goal": "Urlaubsfähige Silent-Variante des Anti-Desk-Themas; Vergleich VO vs Silent.",
  "speech": "",
  "scriptText": "RECUT – kein Neudreh. Nur aus vorhandenem Material schneiden (siehe Material). Reihenfolge, On-Screen-Text, Audio und Länge exakt wie in der Shotliste. VORPRODUZIEREN: fertig exportieren.",
  "shots": [
   {
    "id": "v22-joga-afterdesk-1",
    "action": "Aufrichtung/Brustöffnung Frame 1.",
    "speech": "",
    "onscreen": "NACH 8 STUNDEN SITZEN ...",
    "audio": "Silent/Musik",
    "dur": "0–5 s",
    "note": "",
    "onscreenRequired": true
   },
   {
    "id": "v22-joga-afterdesk-2",
    "action": "Rotation.",
    "speech": "",
    "onscreen": "... NICHT NOCH EINEN STUHL.",
    "audio": "Silent/Musik",
    "dur": "5–10 s",
    "note": "",
    "onscreenRequired": true
   },
   {
    "id": "v22-joga-afterdesk-3",
    "action": "Seitöffnung/Reach.",
    "speech": "",
    "onscreen": "AUFRICHTEN · DREHEN · ÖFFNEN",
    "audio": "Silent/Musik",
    "dur": "10–16 s",
    "note": "",
    "onscreenRequired": true
   }
  ],
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook"
  ],
  "publishDate": "2026-11-12",
  "variants": "16 s; expliziter Vergleich zum VO-Piece vom 17.10.",
  "material": "Bestandsmaterial vom 17.10. oder verwandtes Desk-Material.",
  "planPhase": "preproduced",
  "preproductionRequired": true,
  "src": "V2.2"
 },
 {
  "id": "v22-oli-video-urlaub",
  "world": "OLI",
  "fn": "REACH",
  "format": "Typisch Mann / Humor",
  "title": "URLAUB. DER CONTENT ARBEITET TROTZDEM.",
  "hook": "Urlaub. Der Content arbeitet trotzdem.",
  "status": "Drehbereit",
  "prodType": "Neudreh",
  "entry": "Situation first",
  "audio": "Silent/Musik",
  "goal": "Meta-Humor über Vorproduktion; passt zum tatsächlichen 7-Wochen-System und benötigt keinen Urlaubsdreh.",
  "speech": "",
  "scriptText": "9:16. Zusätzlich 3–5 Sek. sauberer Start und Ende ohne gesprochenen Text als Rohmaterial für spätere Recuts. VORPRODUZIEREN: vorab drehen, schneiden und exportieren (mindestens „Geschnitten“).",
  "shots": [
   {
    "id": "v22-oli-video-urlaub-1",
    "action": "Du sitzt vor einer Liste/Timeline mit mehreren fertigen Clips.",
    "speech": "",
    "onscreen": "URLAUB.",
    "audio": "Silent/Musik",
    "dur": "0–3 s",
    "note": "",
    "onscreenRequired": true
   },
   {
    "id": "v22-oli-video-urlaub-2",
    "action": "Du klickst/markierst mehrere fertige Exporte nacheinander.",
    "speech": "",
    "onscreen": "CONTENT: VORPRODUZIERT.",
    "audio": "Silent/Musik",
    "dur": "3–7 s",
    "note": "",
    "onscreenRequired": true
   },
   {
    "id": "v22-oli-video-urlaub-3",
    "action": "Stuhl leer, Kamera läuft noch 1 Sekunde.",
    "speech": "",
    "onscreen": "ICH: WEG.",
    "audio": "Silent/Musik",
    "dur": "7–10 s",
    "note": "",
    "onscreenRequired": true
   }
  ],
  "platforms": [
   "Instagram",
   "TikTok"
  ],
  "publishDate": "2026-11-13",
  "variants": "Vor Urlaub produzieren. Kein Ortsbezug nötig.",
  "material": "Am Schreibtisch/Content-Setup vorab drehen. Kalender/Exportliste auf eigenem Screen möglich.",
  "planPhase": "preproduced",
  "preproductionRequired": true,
  "src": "V2.2"
 },
 {
  "id": "v22-joga-fullbody3",
  "world": "JOGA",
  "fn": "DO",
  "format": "Routine / 1 Minute JOGA",
  "title": "3 MOVES. GANZER KÖRPER.",
  "hook": "Wenn du heute nur drei Bewegungen machst: diese.",
  "status": "Drehbereit",
  "prodType": "Recut",
  "entry": "Move first",
  "audio": "Silent/Musik",
  "goal": "Best-of-Rekombination der sieben Wochen; Save-Post.",
  "speech": "",
  "scriptText": "RECUT – kein Neudreh. Nur aus vorhandenem Material schneiden (siehe Material). Reihenfolge, On-Screen-Text, Audio und Länge exakt wie in der Shotliste. VORPRODUZIEREN: fertig exportieren.",
  "shots": [
   {
    "id": "v22-joga-fullbody3-1",
    "action": "Squat + Rotation.",
    "speech": "",
    "onscreen": "WENN HEUTE NUR 3 MOVES:",
    "audio": "Silent/Musik",
    "dur": "0–5 s",
    "note": "",
    "onscreenRequired": true
   },
   {
    "id": "v22-joga-fullbody3-2",
    "action": "90/90 Switch/Reach.",
    "speech": "",
    "onscreen": "1. DREHEN 2. HÜFTE",
    "audio": "Silent/Musik",
    "dur": "5–10 s",
    "note": "",
    "onscreenRequired": true
   },
   {
    "id": "v22-joga-fullbody3-3",
    "action": "Schulter-/Brustöffnung.",
    "speech": "",
    "onscreen": "3. ÖFFNEN",
    "audio": "Silent/Musik",
    "dur": "10–15 s",
    "note": "",
    "onscreenRequired": true
   },
   {
    "id": "v22-joga-fullbody3-4",
    "action": "Kurzer Loop aus erstem Move.",
    "speech": "",
    "onscreen": "SPEICHERN. MACHEN.",
    "audio": "Silent/Musik",
    "dur": "15–18 s",
    "note": "",
    "onscreenRequired": true
   }
  ],
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook",
   "YouTube"
  ],
  "publishDate": "2026-11-14",
  "variants": "18 s.",
  "material": "Beste vorhandene Takes aus Squat/Rotation, 90/90, Schulteröffnung.",
  "planPhase": "preproduced",
  "preproductionRequired": true,
  "src": "V2.2"
 },
 {
  "id": "v22-oli-7wochen",
  "world": "OLI",
  "fn": "ME",
  "format": "Oli Geht",
  "title": "7 WOCHEN. WAS BLEIBT?",
  "hook": "7 Wochen Content. Die wichtigste Zahl ist nicht die größte.",
  "status": "Drehbereit",
  "prodType": "Neudreh",
  "entry": "Face first",
  "audio": "On-Cam",
  "goal": "Abschluss des Zeitraums; keine vorgetäuschte Erkenntnis, sondern Haltung zur Auswertung.",
  "speech": "Sieben Wochen Content. Natürlich schaue ich auf Views. Aber die größte Zahl ist nicht automatisch der beste Inhalt. Mich interessiert: Was wird gespeichert? Was wird geteilt? Wofür folgen Menschen? Und bei welchem Content bleibe ich selbst gern dran? Danach wird nicht alles neu. Nur klarer.",
  "scriptText": "9:16. Zusätzlich 3–5 Sek. sauberer Start und Ende ohne gesprochenen Text als Rohmaterial für spätere Recuts. VORPRODUZIEREN: vorab drehen, schneiden und exportieren (mindestens „Geschnitten“).",
  "shots": [
   {
    "id": "v22-oli-7wochen-1",
    "action": "Halbnah, direkt.",
    "speech": "Sieben Wochen Content. Natürlich schaue ich auf Views.",
    "onscreen": "7 WOCHEN CONTENT.",
    "audio": "On-Cam",
    "dur": "0–4 s",
    "note": "",
    "onscreenRequired": true
   },
   {
    "id": "v22-oli-7wochen-2",
    "action": "Jumpcuts, ruhig.",
    "speech": "Aber die größte Zahl ist nicht automatisch der beste Inhalt. Mich interessiert: Was wird gespeichert? Was wird geteilt? Wofür folgen Menschen?",
    "onscreen": "VIEWS ≠ ALLES.",
    "audio": "On-Cam",
    "dur": "4–12 s",
    "note": "",
    "onscreenRequired": true
   },
   {
    "id": "v22-oli-7wochen-3",
    "action": "Blick halten, minimal näher.",
    "speech": "Und bei welchem Content bleibe ich selbst gern dran? Danach wird nicht alles neu. Nur klarer.",
    "onscreen": "NICHT ALLES NEU. NUR KLARER.",
    "audio": "On-Cam",
    "dur": "12–19 s",
    "note": "",
    "onscreenRequired": true
   }
  ],
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook"
  ],
  "publishDate": "2026-11-15",
  "variants": "A-Version komplett vorproduzieren. Zahlen nicht sprechen; falls gewünscht am 15.11. nur On-Screen-Daten ergänzen.",
  "material": "Vorproduzierbare A-Version + am 15.11. optional nur Zahlen/Text aktualisieren. Kein neuer Dreh nötig.",
  "planPhase": "preproduced",
  "preproductionRequired": true,
  "src": "V2.2"
 }
];
// Einmalige Datenkorrektur für Bestandsdaten, die mit der ersten V2.2-Fassung geseedet wurden (Importartefakte in variants usw.).
// Ersetzt ein Feld NUR, wenn es noch exakt dem alten, fehlerhaften Wert entspricht; Nutzeränderungen bleiben unberührt.
const V22_SEED_FIXES = {"v22-joga-aufstehen": {"variants": ["IG/TT 9--11 s; FB/YT gleicher Master.", "IG/TT 9–11 s; FB/YT gleicher Master."]}, "v22-joga-9090": {"variants": ["IG/FB 16 s; TT 12--14 s.", "IG/FB 16 s; TT 12–14 s."], "shots": {"v22-joga-9090-2": {"action": ["90/90 Switches 2--3 Wiederholungen.", "90/90 Switches 2–3 Wiederholungen."]}}}, "v22-oli-knie": {"variants": ["IG/FB Master 20 s; TT ggf. 17--18 s.", "IG/FB Master 20 s; TT ggf. 17–18 s."]}, "v22-joga-koerperwecker": {"variants": ["Master 18 s. Keine Moderation. ## W3/W4 --- 12.10.--25.10. --- BEREITS IN V2.1 VOLLSTÄNDIG AUSGEARBEITET Diese 14 Pieces werden **nicht neu erfunden oder überschrieben**. Sie bleiben mit ihren vorhandenen vollständigen Shotlists/Sprechtexten bestehen: - **12.10. · OLI:** MIT 56 BIN ICH WIEDER ANFÄNGER. ABSICHTLICH. - **13.10. · JOGA:** TORNADO-OPENER -- MORGENS EINGEROSTET - **14.10. · OLI:** FRÜHER KREATIVTEAM. HEUTE STATIV. - **15.10. · JOGA:** 1 MINUTE IN ALLE RICHTUNGEN -- RECUT - **16.10. · OLI:** WARUM KLINGT JEDE MARKE GLEICH? - **17.10. · JOGA:** ANTI-SCHREIBTISCH -- RÜCKEN - **18.10. · OLI:** KOPF: KANN ICH. - **19.10. · JOGA:** 3 MINUTEN AM TAG -- RECUT - **20.10. · OLI:** STEIF? MEHR DEHNEN. - **21.10. · JOGA:** TRY IT -- CHALLENGE RECUT - **22.10. · OLI:** WARUM ICH BEWEGUNG KÖRPERPFLEGE NENNE. - **23.10. · JOGA:** MOBILITY IST NICHT NUR DEHNEN -- RECUT - **24.10. · OLI:** 15 SEKUNDEN VIDEO. ZWEI STUNDEN ARBEIT. - **25.10. · JOGA:** BALANCE-CHECK -- WACKELN ERLAUBT ## W5 --- 26.10.--01.11. --- VERTIEFUNG", "Master 18 s. Keine Moderation."]}, "v22-oli-stretch37": {"variants": ["IG/TT 10--11 s.", "IG/TT 10–11 s."]}, "v22-oli-algorithmus": {"variants": ["Keine Algorithmus-Jammer-Caption. 17--20 s.", "Keine Algorithmus-Jammer-Caption. 17–20 s."]}, "v22-oli-schnellvideo": {"variants": ["Kein gesprochener CTA. ## W6 --- 02.11.--08.11. --- VORPRODUZIERT Alle Neudrehs dieser Woche vorab drehen; Recuts fertig exportieren.", "Kein gesprochener CTA."]}, "v22-oli-muskeln": {"variants": ["Keine medizinischen Versprechen. 20--22 s.", "Keine medizinischen Versprechen. 20–22 s."]}, "v22-joga-thread": {"shots": {"v22-joga-thread-3": {"onscreen": ["3--5 PRO SEITE.", "3–5 PRO SEITE."]}}}, "v22-oli-nicht-optik": {"variants": ["19--21 s.", "19–21 s."]}, "v22-oli-anleitung": {"scriptText": ["9:16. Zusätzlich 3–5 Sek. sauberer Start und Ende ohne gesprochenen Text als Rohmaterial für spätere Recuts. VORPRODUZIEREN: vor Beginn von W6 (02.11.) drehen, schneiden und exportieren.", "9:16. Zusätzlich 3–5 Sek. sauberer Start und Ende ohne gesprochenen Text als Rohmaterial für spätere Recuts. VORPRODUZIEREN: vor Beginn von W6 (02.11.) drehen, schneiden und exportieren. Nur drehen, wenn vorhandenes Equipment eine glaubwürdige Mini-Handlung ermöglicht; sonst eine Reserve-Idee verwenden."], "variants": ["Nur drehen, wenn vorhandenes Equipment eine glaubwürdige Mini-Handlung ermöglicht; sonst Reserve `v22-oli-setup-check` verwenden.", ""]}, "v22-joga-dolphin": {"variants": ["15 s. ## W7 --- 09.11.--15.11. --- VORPRODUZIERT Keine spontane Urlaubsproduktion erforderlich. Der 15.11.-Abschluss kann vollständig vorproduziert werden; nur optionale Zahlen als On-Screen-Text nachtragen.", "15 s."], "shots": {"v22-joga-dolphin-3": {"onscreen": ["6--10 LANGSAME.", "6–10 LANGSAME."]}}}, "v22-oli-stretch-vor-sport": {"variants": ["20 s; Caption muss `statisches Dehnen` präzise benennen.", "20 s; Caption muss statisches Dehnen präzise benennen."]}, "v22-oli-anfaenger2": {"variants": ["19--21 s.", "19–21 s."]}, "v22-oli-7wochen": {"variants": ["A-Version komplett vorproduzieren. Zahlen nicht sprechen; falls gewünscht am 15.11. nur On-Screen-Daten ergänzen. ## Qualitätsregeln für alle 28 neuen Seeds 1. Kein gesprochenes „Heute zeige ich...\". 2. Starker Bewegungscontent startet mit Bewegung in Frame 1. 3. Humor benötigt keine unkontrollierbaren Personen/Tiere/Ereignisse. 4. Kein künstliches Scheitern und kein künstliches „alt spielen\". 5. OLI-Haltung kurz, konkret, trocken; kein Motivationscoach-Ton. 6. On-Screen-Hooks ab Frame 1, wenn sie die Idee tragen. 7. Jeder Neudreh erhält 3--5 Sekunden sauberen Start/Ende ohne gesprochenen Text als zusätzliches Rohmaterial für spätere Recuts. 8. Maximal 5 Hashtags in späteren Captions; Hook nicht einfach in der Caption wiederholen. 9. Für W6/W7 sämtliche Dateien vorab exportieren und im Piece als fertig markieren. 10. Die 28 neuen Seeds plus die 14 V2.1-Pieces ergeben für W2--W7 genau 42 tägliche Hauptslots.", "A-Version komplett vorproduzieren. Zahlen nicht sprechen; falls gewünscht am 15.11. nur On-Screen-Daten ergänzen."]}};
const productionSeedV22 = () => PRODUCTION_SEED_V22.map(p => normPiece({ ...p, created: '2026-10-05', updated: '2026-10-05' }));

/* ---------- V2.2b: 14 neue Pieces 16.–29.11.2026 (Woche 6 und 7 des 7-Wochen-Plans 12.10.–29.11.) ---------- */
const PRODUCTION_SEED_V22B = [
 {
  "id": "v22-joga-floor-rise",
  "world": "JOGA",
  "fn": "DO",
  "format": "Challenge",
  "title": "OHNE HÄNDE VOM BODEN HOCHKOMMEN",
  "hook": "Kommst du ohne Hände vom Boden hoch?",
  "status": "Drehbereit",
  "prodType": "Neudreh",
  "entry": "Move first",
  "audio": "Silent/Musik",
  "goal": "Sofort verständlicher funktioneller Bewegungscheck. Kein Alters-Test, keine medizinische Behauptung.",
  "speech": "",
  "scriptText": "9:16. Zusätzlich 3–5 Sekunden cleanes Ausgangsmaterial ohne Text drehen. VORPRODUZIEREN: vorab drehen, schneiden und exportieren (mindestens „Geschnitten“).",
  "shots": [
   {
    "id": "v22-joga-floor-rise-1",
    "camera": "",
    "action": "Oli sitzt am Boden und steht unmittelbar ohne Hände auf.",
    "speech": "",
    "onscreen": "OHNE HÄNDE HOCHKOMMEN?",
    "onscreenRequired": true,
    "audio": "Silent/Musik",
    "dur": "0–3 s",
    "note": ""
   },
   {
    "id": "v22-joga-floor-rise-2",
    "camera": "",
    "action": "Bewegung sauber wiederholen, komplett im Bild.",
    "speech": "",
    "onscreen": "PROBIER'S.",
    "onscreenRequired": true,
    "audio": "Silent/Musik",
    "dur": "3–7 s",
    "note": ""
   },
   {
    "id": "v22-joga-floor-rise-3",
    "camera": "",
    "action": "Kontrolliert wieder hinunter und erneut hoch.",
    "speech": "",
    "onscreen": "KRAFT + MOBILITÄT + KOORDINATION",
    "onscreenRequired": true,
    "audio": "Silent/Musik",
    "dur": "7–11 s",
    "note": ""
   },
   {
    "id": "v22-joga-floor-rise-4",
    "camera": "",
    "action": "Kurzer sauberer Endstand.",
    "speech": "",
    "onscreen": "EINFACH MACHEN.",
    "onscreenRequired": true,
    "audio": "Silent/Musik",
    "dur": "11–13 s",
    "note": ""
   }
  ],
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook",
   "YouTube"
  ],
  "publishDate": "2026-11-16",
  "variants": "",
  "material": "",
  "planPhase": "preproduced",
  "preproductionRequired": true,
  "src": "V2.2b"
 },
 {
  "id": "v22-oli-fertigsein",
  "world": "OLI",
  "fn": "ME",
  "format": "Oli Geht / Haltung",
  "title": "ICH WILL NICHT FERTIG SEIN",
  "hook": "Mit 56 könnte ich langsam wissen, was ich kann.",
  "status": "Drehbereit",
  "prodType": "Neudreh",
  "entry": "Face first",
  "audio": "On-Cam",
  "goal": "",
  "speech": "Mit 56 könnte ich langsam wissen, was ich kann. Das Problem ist: Dann weiß ich auch ziemlich genau, was ich nicht mehr lernen muss. Darauf habe ich keine Lust. Ich lerne gerade Dinge, bei denen andere besser sind als ich. Das ist manchmal unangenehm. Und ziemlich gut. Fertig sein kann ich später.",
  "scriptText": "9:16. VORPRODUZIEREN: vorab drehen, schneiden und exportieren (mindestens „Geschnitten“).",
  "shots": [
   {
    "id": "v22-oli-fertigsein-1",
    "camera": "",
    "action": "Direkt in Kamera.",
    "speech": "Mit 56 könnte ich langsam wissen, was ich kann.",
    "onscreen": "MIT 56 SOLLTE MAN DOCH...",
    "onscreenRequired": true,
    "audio": "On-Cam",
    "dur": "0–4 s",
    "note": ""
   },
   {
    "id": "v22-oli-fertigsein-2",
    "camera": "",
    "action": "Gehen/Umziehen auf zweite Position.",
    "speech": "Das Problem ist: Dann weiß ich auch ziemlich genau, was ich nicht mehr lernen muss. Darauf habe ich keine Lust.",
    "onscreen": "",
    "onscreenRequired": false,
    "audio": "On-Cam",
    "dur": "4–11 s",
    "note": ""
   },
   {
    "id": "v22-oli-fertigsein-3",
    "camera": "",
    "action": "Pilates-/Yoga-/Trainingsumgebung als kontrollierbares B-Roll.",
    "speech": "Ich lerne gerade Dinge, bei denen andere besser sind als ich. Das ist manchmal unangenehm. Und ziemlich gut.",
    "onscreen": "",
    "onscreenRequired": false,
    "audio": "Voice-over",
    "dur": "11–19 s",
    "note": ""
   },
   {
    "id": "v22-oli-fertigsein-4",
    "camera": "",
    "action": "Blick in Kamera.",
    "speech": "Fertig sein kann ich später.",
    "onscreen": "FERTIG SEIN KANN ICH SPÄTER.",
    "onscreenRequired": true,
    "audio": "On-Cam",
    "dur": "19–22 s",
    "note": ""
   }
  ],
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook"
  ],
  "publishDate": "2026-11-17",
  "variants": "",
  "material": "",
  "planPhase": "preproduced",
  "preproductionRequired": true,
  "src": "V2.2b"
 },
 {
  "id": "v22-joga-90-90-flow",
  "world": "JOGA",
  "fn": "DO",
  "format": "Routine",
  "title": "90/90 – NICHT NUR SITZEN",
  "hook": "Deine Hüfte kann mehr als vor und zurück.",
  "status": "Drehbereit",
  "prodType": "Neudreh",
  "entry": "Move first",
  "audio": "Silent/Musik",
  "goal": "",
  "speech": "",
  "scriptText": "9:16. Keine Erklärung vor der Bewegung. VORPRODUZIEREN: vorab drehen, schneiden und exportieren (mindestens „Geschnitten“).",
  "shots": [
   {
    "id": "v22-joga-90-90-flow-1",
    "camera": "",
    "action": "90/90 Switch rechts/links.",
    "speech": "",
    "onscreen": "DEINE HÜFTE KANN MEHR.",
    "onscreenRequired": true,
    "audio": "Silent/Musik",
    "dur": "0–4 s",
    "note": ""
   },
   {
    "id": "v22-joga-90-90-flow-2",
    "camera": "",
    "action": "Switch + Reach.",
    "speech": "",
    "onscreen": "ROTIEREN",
    "onscreenRequired": true,
    "audio": "Silent/Musik",
    "dur": "4–8 s",
    "note": ""
   },
   {
    "id": "v22-joga-90-90-flow-3",
    "camera": "",
    "action": "90/90 Lift bzw. kontrollierte Variante.",
    "speech": "",
    "onscreen": "KONTROLLIEREN",
    "onscreenRequired": true,
    "audio": "Silent/Musik",
    "dur": "8–12 s",
    "note": ""
   },
   {
    "id": "v22-joga-90-90-flow-4",
    "camera": "",
    "action": "Flüssige Kombination.",
    "speech": "",
    "onscreen": "NICHT NUR DEHNEN.",
    "onscreenRequired": true,
    "audio": "Silent/Musik",
    "dur": "12–16 s",
    "note": ""
   }
  ],
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook",
   "YouTube"
  ],
  "publishDate": "2026-11-18",
  "variants": "",
  "material": "",
  "planPhase": "preproduced",
  "preproductionRequired": true,
  "src": "V2.2b"
 },
 {
  "id": "v22-oli-nochmal",
  "world": "OLI",
  "fn": "US",
  "format": "TYPISCH MANN",
  "title": "NUR NOCH EINMAL",
  "hook": "Nur noch einmal.",
  "status": "Drehbereit",
  "prodType": "Neudreh",
  "entry": "Situation first",
  "audio": "Hybrid",
  "goal": "Vollständig kontrollierbarer Running Gag beim Contentdreh.",
  "speech": "Nur noch einmal. Der war's. Einen noch.",
  "scriptText": "9:16. Keine Slapstick-Panne, keine fremden Personen, keine zufälligen Ereignisse. VORPRODUZIEREN: vorab drehen, schneiden und exportieren (mindestens „Geschnitten“). Shot-Dauern vorläufig geschätzt (im Briefing nicht angegeben), beim Dreh anpassen.",
  "shots": [
   {
    "id": "v22-oli-nochmal-1",
    "camera": "",
    "action": "Oli stellt Kamera auf.",
    "speech": "Nur noch einmal.",
    "onscreen": "TAKE 8",
    "onscreenRequired": true,
    "audio": "On-Cam",
    "dur": "0–3 s",
    "note": ""
   },
   {
    "id": "v22-oli-nochmal-2",
    "camera": "",
    "action": "Cut. Neuer Take.",
    "speech": "Der war's.",
    "onscreen": "TAKE 14",
    "onscreenRequired": true,
    "audio": "On-Cam",
    "dur": "3–6 s",
    "note": ""
   },
   {
    "id": "v22-oli-nochmal-3",
    "camera": "",
    "action": "Cut. Oli kontrolliert Aufnahme.",
    "speech": "Einen noch.",
    "onscreen": "TAKE 21",
    "onscreenRequired": true,
    "audio": "On-Cam",
    "dur": "6–9 s",
    "note": ""
   },
   {
    "id": "v22-oli-nochmal-4",
    "camera": "",
    "action": "Oli sitzt trocken neben Stativ.",
    "speech": "",
    "onscreen": "ICH MACH NUR SCHNELL EIN VIDEO.",
    "onscreenRequired": true,
    "audio": "Silent/Musik",
    "dur": "9–13 s",
    "note": ""
   }
  ],
  "platforms": [
   "Instagram",
   "TikTok"
  ],
  "publishDate": "2026-11-19",
  "variants": "",
  "material": "",
  "planPhase": "preproduced",
  "preproductionRequired": true,
  "src": "V2.2b"
 },
 {
  "id": "v22-joga-lunge-rotate",
  "world": "JOGA",
  "fn": "DO",
  "format": "Routine",
  "title": "LUNGE + ROTATION",
  "hook": "Eine Bewegung. Mehrere Richtungen.",
  "status": "Drehbereit",
  "prodType": "Neudreh",
  "entry": "Move first",
  "audio": "Silent/Musik",
  "goal": "",
  "speech": "",
  "scriptText": "9:16. Gesamtlänge ca. 15–18 Sekunden. VORPRODUZIEREN: vorab drehen, schneiden und exportieren (mindestens „Geschnitten“). Shot-Dauern vorläufig geschätzt (im Briefing nicht angegeben), beim Dreh anpassen.",
  "shots": [
   {
    "id": "v22-joga-lunge-rotate-1",
    "camera": "",
    "action": "Reverse Lunge.",
    "speech": "",
    "onscreen": "ZURÜCK.",
    "onscreenRequired": true,
    "audio": "Silent/Musik",
    "dur": "0–3 s",
    "note": ""
   },
   {
    "id": "v22-joga-lunge-rotate-2",
    "camera": "",
    "action": "Rotation über vorderes Bein.",
    "speech": "",
    "onscreen": "DREHEN.",
    "onscreenRequired": true,
    "audio": "Silent/Musik",
    "dur": "3–6 s",
    "note": ""
   },
   {
    "id": "v22-joga-lunge-rotate-3",
    "camera": "",
    "action": "Zurück zur Mitte.",
    "speech": "",
    "onscreen": "AUFRICHTEN.",
    "onscreenRequired": true,
    "audio": "Silent/Musik",
    "dur": "6–9 s",
    "note": ""
   },
   {
    "id": "v22-joga-lunge-rotate-4",
    "camera": "",
    "action": "Seitenwechsel.",
    "speech": "",
    "onscreen": "WECHSEL.",
    "onscreenRequired": true,
    "audio": "Silent/Musik",
    "dur": "9–12 s",
    "note": ""
   },
   {
    "id": "v22-joga-lunge-rotate-5",
    "camera": "",
    "action": "Flüssiger Loop.",
    "speech": "",
    "onscreen": "",
    "onscreenRequired": false,
    "audio": "Silent/Musik",
    "dur": "12–16 s",
    "note": ""
   }
  ],
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook",
   "YouTube"
  ],
  "publishDate": "2026-11-20",
  "variants": "",
  "material": "",
  "planPhase": "preproduced",
  "preproductionRequired": true,
  "src": "V2.2b"
 },
 {
  "id": "v22-oli-kraft-beweglichkeit",
  "world": "OLI",
  "fn": "REACH",
  "format": "Oli Klärt",
  "title": "BEWEGLICHKEIT NUR DURCH DEHNEN?",
  "hook": "Für mehr Beweglichkeit musst du nicht nur dehnen.",
  "status": "Drehbereit",
  "prodType": "Neudreh",
  "entry": "Move first",
  "audio": "Hybrid",
  "goal": "",
  "speech": "Beweglichkeit wird oft mit Dehnen gleichgesetzt. Aber du kannst Bewegungsumfang auch unter Belastung trainieren. Krafttraining über eine große, kontrollierte Bewegungsamplitude kann ebenfalls die Beweglichkeit verbessern. Ich will deshalb nicht nur irgendwo hinkommen. Ich will dort auch Kraft haben.",
  "scriptText": "9:16. Keine Aussage „Dehnen ist unnötig“. VORPRODUZIEREN: vorab drehen, schneiden und exportieren (mindestens „Geschnitten“). Shot-Dauern vorläufig geschätzt (im Briefing nicht angegeben), beim Dreh anpassen.",
  "shots": [
   {
    "id": "v22-oli-kraft-beweglichkeit-1",
    "camera": "",
    "action": "Tiefer kontrollierter Squat in sinnvoller Range.",
    "speech": "Beweglichkeit wird oft mit Dehnen gleichgesetzt. Aber du kannst Bewegungsumfang auch unter Belastung trainieren.",
    "onscreen": "",
    "onscreenRequired": false,
    "audio": "Voice-over",
    "dur": "0–8 s",
    "note": ""
   },
   {
    "id": "v22-oli-kraft-beweglichkeit-2",
    "camera": "",
    "action": "Split Squat in sinnvoller Range.",
    "speech": "Krafttraining über eine große, kontrollierte Bewegungsamplitude kann ebenfalls die Beweglichkeit verbessern.",
    "onscreen": "",
    "onscreenRequired": false,
    "audio": "Voice-over",
    "dur": "8–15 s",
    "note": ""
   },
   {
    "id": "v22-oli-kraft-beweglichkeit-3",
    "camera": "",
    "action": "RDL in sinnvoller Range.",
    "speech": "Ich will deshalb nicht nur irgendwo hinkommen. Ich will dort auch Kraft haben.",
    "onscreen": "RANGE OF MOTION + KRAFT",
    "onscreenRequired": true,
    "audio": "Voice-over",
    "dur": "15–21 s",
    "note": ""
   }
  ],
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook"
  ],
  "publishDate": "2026-11-21",
  "variants": "",
  "material": "",
  "planPhase": "preproduced",
  "preproductionRequired": true,
  "src": "V2.2b"
 },
 {
  "id": "v22-joga-balance-reaction",
  "world": "JOGA",
  "fn": "DO",
  "format": "Challenge",
  "title": "BALANCE WIRD SCHWERER, WENN DU NOCH ETWAS TUST",
  "hook": "Stehen ist einfach. Mach jetzt noch das hier.",
  "status": "Drehbereit",
  "prodType": "Neudreh",
  "entry": "Move first",
  "audio": "Silent/Musik",
  "goal": "",
  "speech": "",
  "scriptText": "9:16. Kein „Balance-Alter“-Score. VORPRODUZIEREN: vorab drehen, schneiden und exportieren (mindestens „Geschnitten“). Shot-Dauern vorläufig geschätzt (im Briefing nicht angegeben), beim Dreh anpassen.",
  "shots": [
   {
    "id": "v22-joga-balance-reaction-1",
    "camera": "",
    "action": "Einbeinstand.",
    "speech": "",
    "onscreen": "1 BEIN.",
    "onscreenRequired": true,
    "audio": "Silent/Musik",
    "dur": "0–3 s",
    "note": ""
   },
   {
    "id": "v22-joga-balance-reaction-2",
    "camera": "",
    "action": "Gegenstand kontrolliert von Hand zu Hand geben/werfen.",
    "speech": "",
    "onscreen": "JETZT ABLENKUNG DAZU.",
    "onscreenRequired": true,
    "audio": "Silent/Musik",
    "dur": "3–7 s",
    "note": ""
   },
   {
    "id": "v22-joga-balance-reaction-3",
    "camera": "",
    "action": "Armposition verändern.",
    "speech": "",
    "onscreen": "",
    "onscreenRequired": false,
    "audio": "Silent/Musik",
    "dur": "7–10 s",
    "note": ""
   },
   {
    "id": "v22-joga-balance-reaction-4",
    "camera": "",
    "action": "Seitenwechsel.",
    "speech": "",
    "onscreen": "SEITENWECHSEL.",
    "onscreenRequired": true,
    "audio": "Silent/Musik",
    "dur": "10–14 s",
    "note": ""
   }
  ],
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook",
   "YouTube"
  ],
  "publishDate": "2026-11-22",
  "variants": "",
  "material": "",
  "planPhase": "preproduced",
  "preproductionRequired": true,
  "src": "V2.2b"
 },
 {
  "id": "v22-oli-koerper-kann",
  "world": "OLI",
  "fn": "ME",
  "format": "Oli Geht / Haltung",
  "title": "ICH WILL WISSEN, WAS MEIN KÖRPER KANN",
  "hook": "Ich trainiere nicht gegen mein Alter.",
  "status": "Drehbereit",
  "prodType": "Neudreh",
  "entry": "Face first",
  "audio": "Hybrid",
  "goal": "",
  "speech": "Ich trainiere nicht gegen mein Alter. Ich bin 56. Das ist keine Krankheit. Mich interessiert auch nicht, ob ich mich wie 36 fühle. Mich interessiert, was mein Körper heute kann. Kraft. Beweglichkeit. Balance. Ausdauer. Und ob ich morgen noch Lust habe, weiterzumachen.",
  "scriptText": "9:16. Nicht Anti-Aging, sondern Fähigkeit/Autonomie. VORPRODUZIEREN: vorab drehen, schneiden und exportieren (mindestens „Geschnitten“). Shot-Dauern vorläufig geschätzt (im Briefing nicht angegeben), beim Dreh anpassen.",
  "shots": [
   {
    "id": "v22-oli-koerper-kann-1",
    "camera": "",
    "action": "Direkt in Kamera.",
    "speech": "Ich trainiere nicht gegen mein Alter. Ich bin 56. Das ist keine Krankheit.",
    "onscreen": "",
    "onscreenRequired": false,
    "audio": "On-Cam",
    "dur": "0–5 s",
    "note": ""
   },
   {
    "id": "v22-oli-koerper-kann-2",
    "camera": "",
    "action": "Direkt in Kamera.",
    "speech": "Mich interessiert auch nicht, ob ich mich wie 36 fühle. Mich interessiert, was mein Körper heute kann.",
    "onscreen": "",
    "onscreenRequired": false,
    "audio": "On-Cam",
    "dur": "5–11 s",
    "note": ""
   },
   {
    "id": "v22-oli-koerper-kann-3",
    "camera": "",
    "action": "Direkt in Kamera.",
    "speech": "Kraft. Beweglichkeit. Balance. Ausdauer. Und ob ich morgen noch Lust habe, weiterzumachen.",
    "onscreen": "NICHT JÜNGER. BEWEGLICHER.",
    "onscreenRequired": true,
    "audio": "On-Cam",
    "dur": "11–17 s",
    "note": ""
   }
  ],
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook"
  ],
  "publishDate": "2026-11-23",
  "variants": "",
  "material": "",
  "planPhase": "preproduced",
  "preproductionRequired": true,
  "src": "V2.2b"
 },
 {
  "id": "v22-joga-squat-rotate",
  "world": "JOGA",
  "fn": "DO",
  "format": "Routine",
  "title": "SQUAT → SIDE TAP → ROTATION",
  "hook": "Drei Richtungen statt zehn Übungen.",
  "status": "Drehbereit",
  "prodType": "Neudreh",
  "entry": "Move first",
  "audio": "Silent/Musik",
  "goal": "",
  "speech": "",
  "scriptText": "9:16. Onscreen nur: RUNTER. SEITE. DREHEN. NOCHMAL. VORPRODUZIEREN: vorab drehen, schneiden und exportieren (mindestens „Geschnitten“). Shot-Dauern vorläufig geschätzt (im Briefing nicht angegeben), beim Dreh anpassen.",
  "shots": [
   {
    "id": "v22-joga-squat-rotate-1",
    "camera": "",
    "action": "Squat.",
    "speech": "",
    "onscreen": "RUNTER.",
    "onscreenRequired": true,
    "audio": "Silent/Musik",
    "dur": "0–3 s",
    "note": ""
   },
   {
    "id": "v22-joga-squat-rotate-2",
    "camera": "",
    "action": "Side Tap rechts.",
    "speech": "",
    "onscreen": "SEITE.",
    "onscreenRequired": true,
    "audio": "Silent/Musik",
    "dur": "3–6 s",
    "note": ""
   },
   {
    "id": "v22-joga-squat-rotate-3",
    "camera": "",
    "action": "Squat.",
    "speech": "",
    "onscreen": "",
    "onscreenRequired": false,
    "audio": "Silent/Musik",
    "dur": "6–9 s",
    "note": ""
   },
   {
    "id": "v22-joga-squat-rotate-4",
    "camera": "",
    "action": "Side Tap links.",
    "speech": "",
    "onscreen": "",
    "onscreenRequired": false,
    "audio": "Silent/Musik",
    "dur": "9–12 s",
    "note": ""
   },
   {
    "id": "v22-joga-squat-rotate-5",
    "camera": "",
    "action": "Rotation.",
    "speech": "",
    "onscreen": "DREHEN.",
    "onscreenRequired": true,
    "audio": "Silent/Musik",
    "dur": "12–15 s",
    "note": ""
   },
   {
    "id": "v22-joga-squat-rotate-6",
    "camera": "",
    "action": "Kompletter Flow als Loop.",
    "speech": "",
    "onscreen": "NOCHMAL.",
    "onscreenRequired": true,
    "audio": "Silent/Musik",
    "dur": "15–19 s",
    "note": ""
   }
  ],
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook",
   "YouTube"
  ],
  "publishDate": "2026-11-24",
  "variants": "",
  "material": "",
  "planPhase": "preproduced",
  "preproductionRequired": true,
  "src": "V2.2b"
 },
 {
  "id": "v22-oli-pause",
  "world": "OLI",
  "fn": "ME",
  "format": "Oli Geht / Haltung",
  "title": "MIT 56 TRAINIERE ICH AUCH PAUSE",
  "hook": "Früher war Pause für mich: nichts tun.",
  "status": "Drehbereit",
  "prodType": "Neudreh",
  "entry": "Face first",
  "audio": "On-Cam",
  "goal": "",
  "speech": "Früher war Pause für mich: nichts tun. Heute gehört Pause für mich zum Training. Nicht weil ich weniger will. Sondern weil ich morgen wieder etwas können will. Training setzt den Reiz. Erholung gehört dazu. Das musste ich tatsächlich erst lernen.",
  "scriptText": "9:16. Keine medizinischen Recovery-Versprechen. VORPRODUZIEREN: vorab drehen, schneiden und exportieren (mindestens „Geschnitten“). Shot-Dauern vorläufig geschätzt (im Briefing nicht angegeben), beim Dreh anpassen.",
  "shots": [
   {
    "id": "v22-oli-pause-1",
    "camera": "",
    "action": "Direkt in Kamera.",
    "speech": "Früher war Pause für mich: nichts tun. Heute gehört Pause für mich zum Training.",
    "onscreen": "",
    "onscreenRequired": false,
    "audio": "On-Cam",
    "dur": "0–5 s",
    "note": ""
   },
   {
    "id": "v22-oli-pause-2",
    "camera": "",
    "action": "Direkt in Kamera.",
    "speech": "Nicht weil ich weniger will. Sondern weil ich morgen wieder etwas können will.",
    "onscreen": "",
    "onscreenRequired": false,
    "audio": "On-Cam",
    "dur": "5–12 s",
    "note": ""
   },
   {
    "id": "v22-oli-pause-3",
    "camera": "",
    "action": "Direkt in Kamera.",
    "speech": "Training setzt den Reiz. Erholung gehört dazu. Das musste ich tatsächlich erst lernen.",
    "onscreen": "PAUSE IST TEIL DES PLANS.",
    "onscreenRequired": true,
    "audio": "On-Cam",
    "dur": "12–19 s",
    "note": ""
   }
  ],
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook"
  ],
  "publishDate": "2026-11-25",
  "variants": "",
  "material": "",
  "planPhase": "preproduced",
  "preproductionRequired": true,
  "src": "V2.2b"
 },
 {
  "id": "v22-joga-dolphin-flow",
  "world": "JOGA",
  "fn": "DO",
  "format": "Challenge/Routine",
  "title": "DOLPHIN – SCHULTERN + CORE",
  "hook": "Plank kennst du. Probier das.",
  "status": "Drehbereit",
  "prodType": "Neudreh",
  "entry": "Move first",
  "audio": "Silent/Musik",
  "goal": "",
  "speech": "",
  "scriptText": "9:16. VORPRODUZIEREN: vorab drehen, schneiden und exportieren (mindestens „Geschnitten“). Shot-Dauern vorläufig geschätzt (im Briefing nicht angegeben), beim Dreh anpassen.",
  "shots": [
   {
    "id": "v22-joga-dolphin-flow-1",
    "camera": "",
    "action": "Unterarmstütz.",
    "speech": "",
    "onscreen": "UNTERARME.",
    "onscreenRequired": true,
    "audio": "Silent/Musik",
    "dur": "0–3 s",
    "note": ""
   },
   {
    "id": "v22-joga-dolphin-flow-2",
    "camera": "",
    "action": "Hüfte nach hinten/oben in Dolphin.",
    "speech": "",
    "onscreen": "HÜFTE HOCH.",
    "onscreenRequired": true,
    "audio": "Silent/Musik",
    "dur": "3–6 s",
    "note": ""
   },
   {
    "id": "v22-joga-dolphin-flow-3",
    "camera": "",
    "action": "Zurück nach vorne.",
    "speech": "",
    "onscreen": "VOR.",
    "onscreenRequired": true,
    "audio": "Silent/Musik",
    "dur": "6–9 s",
    "note": ""
   },
   {
    "id": "v22-joga-dolphin-flow-4",
    "camera": "",
    "action": "3 kontrollierte Wiederholungen.",
    "speech": "",
    "onscreen": "ZURÜCK.",
    "onscreenRequired": true,
    "audio": "Silent/Musik",
    "dur": "9–15 s",
    "note": ""
   },
   {
    "id": "v22-joga-dolphin-flow-5",
    "camera": "",
    "action": "Clean Loop.",
    "speech": "",
    "onscreen": "",
    "onscreenRequired": false,
    "audio": "Silent/Musik",
    "dur": "15–18 s",
    "note": ""
   }
  ],
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook",
   "YouTube"
  ],
  "publishDate": "2026-11-26",
  "variants": "",
  "material": "",
  "planPhase": "preproduced",
  "preproductionRequired": true,
  "src": "V2.2b"
 },
 {
  "id": "v22-oli-drei-sekunden",
  "world": "OLI",
  "fn": "US",
  "format": "TYPISCH MANN",
  "title": "DAS DAUERT DREI SEKUNDEN",
  "hook": "Das dauert drei Sekunden.",
  "status": "Drehbereit",
  "prodType": "Neudreh",
  "entry": "Situation first",
  "audio": "Silent/Musik",
  "goal": "Kontrollierter Gag: Oli versucht eine anspruchsvollere, aber sicher beherrschbare Bewegung für den Dreh.",
  "speech": "",
  "scriptText": "9:16. Kein Fake-Sturz. Kein absichtliches Scheitern. Keine Fremdpersonen. VORPRODUZIEREN: vorab drehen, schneiden und exportieren (mindestens „Geschnitten“). Shot-Dauern vorläufig geschätzt (im Briefing nicht angegeben), beim Dreh anpassen.",
  "shots": [
   {
    "id": "v22-oli-drei-sekunden-1",
    "camera": "",
    "action": "Oli versucht eine anspruchsvollere, aber sicher beherrschbare Bewegung für den Dreh.",
    "speech": "",
    "onscreen": "KOPF: 3 SEKUNDEN.",
    "onscreenRequired": true,
    "audio": "Silent/Musik",
    "dur": "0–3 s",
    "note": ""
   },
   {
    "id": "v22-oli-drei-sekunden-2",
    "camera": "",
    "action": "Cut auf mehrere vorbereitende Versuche/Positionierungen.",
    "speech": "",
    "onscreen": "KÖRPER: WIR BESPRECHEN DAS NOCH.",
    "onscreenRequired": true,
    "audio": "Silent/Musik",
    "dur": "3–9 s",
    "note": ""
   },
   {
    "id": "v22-oli-drei-sekunden-3",
    "camera": "",
    "action": "Bewegung gelingt.",
    "speech": "",
    "onscreen": "GEHT DOCH.",
    "onscreenRequired": true,
    "audio": "Silent/Musik",
    "dur": "9–12 s",
    "note": ""
   }
  ],
  "platforms": [
   "Instagram",
   "TikTok"
  ],
  "publishDate": "2026-11-27",
  "variants": "",
  "material": "",
  "planPhase": "preproduced",
  "preproductionRequired": true,
  "src": "V2.2b"
 },
 {
  "id": "v22-joga-fullbody-loop",
  "world": "JOGA",
  "fn": "DO",
  "format": "Routine",
  "title": "30 SEKUNDEN GANZER KÖRPER",
  "hook": "Wenn du heute nur 30 Sekunden hast.",
  "status": "Drehbereit",
  "prodType": "Neudreh",
  "entry": "Move first",
  "audio": "Silent/Musik",
  "goal": "",
  "speech": "",
  "scriptText": "9:16. Keine Unterbrechung für Erklärung. Der letzte Frame muss in den ersten übergehen können → Loop. VORPRODUZIEREN: vorab drehen, schneiden und exportieren (mindestens „Geschnitten“). Shot-Dauern vorläufig geschätzt (im Briefing nicht angegeben), beim Dreh anpassen.",
  "shots": [
   {
    "id": "v22-joga-fullbody-loop-1",
    "camera": "",
    "action": "Squat.",
    "speech": "",
    "onscreen": "30 SEKUNDEN.",
    "onscreenRequired": true,
    "audio": "Silent/Musik",
    "dur": "0–5 s",
    "note": ""
   },
   {
    "id": "v22-joga-fullbody-loop-2",
    "camera": "",
    "action": "Rotation.",
    "speech": "",
    "onscreen": "",
    "onscreenRequired": false,
    "audio": "Silent/Musik",
    "dur": "5–10 s",
    "note": ""
   },
   {
    "id": "v22-joga-fullbody-loop-3",
    "camera": "",
    "action": "Lunge.",
    "speech": "",
    "onscreen": "GANZER KÖRPER.",
    "onscreenRequired": true,
    "audio": "Silent/Musik",
    "dur": "10–15 s",
    "note": ""
   },
   {
    "id": "v22-joga-fullbody-loop-4",
    "camera": "",
    "action": "Reach.",
    "speech": "",
    "onscreen": "",
    "onscreenRequired": false,
    "audio": "Silent/Musik",
    "dur": "15–20 s",
    "note": ""
   },
   {
    "id": "v22-joga-fullbody-loop-5",
    "camera": "",
    "action": "Boden/90-90.",
    "speech": "",
    "onscreen": "",
    "onscreenRequired": false,
    "audio": "Silent/Musik",
    "dur": "20–25 s",
    "note": ""
   },
   {
    "id": "v22-joga-fullbody-loop-6",
    "camera": "",
    "action": "Zurück zum Stand.",
    "speech": "",
    "onscreen": "KEINE AUSREDE NÖTIG.",
    "onscreenRequired": true,
    "audio": "Silent/Musik",
    "dur": "25–30 s",
    "note": ""
   }
  ],
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook",
   "YouTube"
  ],
  "publishDate": "2026-11-28",
  "variants": "",
  "material": "",
  "planPhase": "preproduced",
  "preproductionRequired": true,
  "src": "V2.2b"
 },
 {
  "id": "v22-oli-testfazit",
  "world": "OLI",
  "fn": "ME",
  "format": "Oli Geht",
  "title": "7 WOCHEN. UND JETZT?",
  "hook": "49 Tage später interessiert mich nicht nur, was die meisten Views hatte.",
  "status": "Drehbereit",
  "prodType": "Neudreh",
  "entry": "Face first",
  "audio": "On-Cam",
  "goal": "",
  "speech": "49 Tage später interessiert mich natürlich, was viele Menschen gesehen haben. Aber noch mehr interessiert mich, was sie gespeichert haben. Was sie geteilt haben. Wofür sie mir gefolgt sind. Und ob JOGA besser funktioniert, wenn man nicht nur die Bewegung sieht, sondern auch den Menschen dahinter. Genau danach entscheide ich, was bleibt.",
  "scriptText": "9:16. Wird in einer vorproduzierbaren A-Version gedreht. Tatsächliche Zahlen werden am 29.11. nur als Text ergänzt, kein neuer Dreh notwendig. Die echten Resultate dürfen am Veröffentlichungstag ausschließlich als zusätzliche Textlayer ergänzt werden. VORPRODUZIEREN: vorab drehen, schneiden und exportieren (mindestens „Geschnitten“).",
  "shots": [
   {
    "id": "v22-oli-testfazit-1",
    "camera": "",
    "action": "Direkt in Kamera.",
    "speech": "49 Tage später interessiert mich natürlich, was viele Menschen gesehen haben.",
    "onscreen": "49 TAGE.",
    "onscreenRequired": true,
    "audio": "On-Cam",
    "dur": "0–5 s",
    "note": ""
   },
   {
    "id": "v22-oli-testfazit-2",
    "camera": "",
    "action": "Direkt in Kamera.",
    "speech": "Aber noch mehr interessiert mich, was sie gespeichert haben. Was sie geteilt haben. Wofür sie mir gefolgt sind.",
    "onscreen": "SAVES · SHARES · FOLLOWS",
    "onscreenRequired": true,
    "audio": "On-Cam",
    "dur": "5–13 s",
    "note": ""
   },
   {
    "id": "v22-oli-testfazit-3",
    "camera": "",
    "action": "Direkt in Kamera.",
    "speech": "Und ob JOGA besser funktioniert, wenn man nicht nur die Bewegung sieht, sondern auch den Menschen dahinter.",
    "onscreen": "JOGA + OLI",
    "onscreenRequired": true,
    "audio": "On-Cam",
    "dur": "13–21 s",
    "note": ""
   },
   {
    "id": "v22-oli-testfazit-4",
    "camera": "",
    "action": "Direkt in Kamera.",
    "speech": "Genau danach entscheide ich, was bleibt.",
    "onscreen": "WAS BLEIBT?",
    "onscreenRequired": true,
    "audio": "On-Cam",
    "dur": "21–25 s",
    "note": ""
   }
  ],
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook"
  ],
  "publishDate": "2026-11-29",
  "variants": "",
  "material": "",
  "planPhase": "preproduced",
  "preproductionRequired": true,
  "src": "V2.2b"
 }
];
const productionSeedV22b = () => PRODUCTION_SEED_V22B.map(p => normPiece({ ...p, created: '2026-10-06', updated: '2026-10-06' }));
// V2.3b: Nur noch der Pilot vom 08.10. Die Einzel-Ideen und die Doppel-/Zeitumstellungs-Platzhalter werden nicht mehr geseedet (Pool kommt separat, siehe DARK_SERIES_SEED).
const PRODUCTION_SEED_V23 = [
 {
  "id": "v23-herbst-4tipps",
  "world": "JOGA",
  "fn": "DO",
  "format": "Herbst-Tipp (4 in 1)",
  "title": "DUNKLE JAHRESZEIT: 4 MORGEN-TIPPS",
  "hook": "Dunkel draußen? So kommst du morgens in Gang.",
  "status": "Gedreht",
  "prodType": "Neudreh",
  "entry": "Situation first",
  "audio": "On-Cam",
  "goal": "Pilot/Auftakt der Serie „Tipps für die Dunkle Jahreszeit“ (1 Tipp = 1 Video). Die vier Tipps in diesem Video werden nicht noch einmal als Einzelvideos angelegt.",
  "speech": "",
  "scriptText": "Bereits am 08.10. gedreht. Inhalt laut Oli: 1) Vorhang auf, trotz Wolken Richtung Himmel schauen. 2) Körper wecken mit kaltem Wasser oder Wechseldusch. 3) Oder 10 Min an die frische Luft. 4) Nach dem Aufstehen gerade hinstellen, Schultern zurück, in die Luft schauen. Arbeitshook und Titel bitte durch den echten Wortlaut aus dem Video ersetzen. Formulierung: „kann wacher machen“, keine Energie-, Immun- oder Gesundheitsversprechen. Datum selbst setzen.",
  "shots": [],
  "moveIds": [],
  "material": "",
  "variants": "",
  "platforms": [
   "Instagram",
   "TikTok"
  ],
  "publishDate": "",
  "perf": [],
  "shootId": "",
  "cutId": "",
  "src": "Herbst-Serie V2.3",
  "planPhase": "",
  "preproductionRequired": false,
  "productionDate": "",
  "caption": "",
  "series": "Dunkle Jahreszeit"
 }
];
// Überholte V2.3-Platzhalter (reine Aufteilung der 4 Pilot-Tipps). Wird nur gelöscht, wenn das Piece noch exakt dem Seed entspricht (keine Nutzereingabe überschrieben).
const V23_OBSOLETE = [
 {
  "id": "v23-herbst-licht",
  "world": "JOGA",
  "fn": "DO",
  "format": "Herbst-Tipp",
  "title": "TIPP: VORHANG AUF",
  "hook": "Draußen grau? Vorhang trotzdem auf.",
  "status": "Idee",
  "prodType": "Neudreh",
  "entry": "Situation first",
  "audio": "Hybrid",
  "goal": "Serie „Herbst-Tipp“: ein konkreter Alltagstipp für die dunkle Jahreszeit, speicherbar, ohne Versprechen.",
  "speech": "Draußen grau? Vorhang trotzdem auf. Auch bei Wolken ist es draußen heller als drinnen. Schau kurz Richtung Himmel. Nicht in die Sonne. Dann startet dein Tag nicht im Halbdunkel.",
  "scriptText": "1 Tipp, 10–15 Sek. Bild: Oli zieht den Vorhang auf, Blick zum Himmel. Onscreen: VORHANG AUF. BLICK HOCH. Formulierung: „kann wacher machen“, keine Energie-, Immun- oder Gesundheitsversprechen. Idee, noch ohne Datum.",
  "shots": [],
  "moveIds": [],
  "material": "",
  "variants": "",
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook",
   "YouTube"
  ],
  "publishDate": "",
  "perf": [],
  "shootId": "",
  "cutId": "",
  "src": "Herbst-Serie V2.3",
  "planPhase": "",
  "preproductionRequired": false,
  "productionDate": "",
  "caption": ""
 },
 {
  "id": "v23-herbst-raus",
  "world": "JOGA",
  "fn": "DO",
  "format": "Herbst-Tipp",
  "title": "TIPP: 10 MINUTEN RAUS",
  "hook": "Zehn Minuten raus. Mehr nicht.",
  "status": "Idee",
  "prodType": "Neudreh",
  "entry": "Situation first",
  "audio": "Hybrid",
  "goal": "Serie „Herbst-Tipp“: ein konkreter Alltagstipp für die dunkle Jahreszeit, speicherbar, ohne Versprechen.",
  "speech": "Zehn Minuten raus. Gehen reicht. Du bekommst Licht und Bewegung gleichzeitig. Auch bei Regen. Jacke an. Tür auf.",
  "scriptText": "1 Tipp, 10–15 Sek. Bild: Jacke, Tür, erste Schritte, Schnitt auf Rückkehr. Onscreen: 10 MINUTEN. RAUS. Formulierung: „kann wacher machen“, keine Energie-, Immun- oder Gesundheitsversprechen. Idee, noch ohne Datum.",
  "shots": [],
  "moveIds": [],
  "material": "",
  "variants": "",
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook",
   "YouTube"
  ],
  "publishDate": "",
  "perf": [],
  "shootId": "",
  "cutId": "",
  "src": "Herbst-Serie V2.3",
  "planPhase": "",
  "preproductionRequired": false,
  "productionDate": "",
  "caption": ""
 },
 {
  "id": "v23-herbst-kalt",
  "world": "JOGA",
  "fn": "DO",
  "format": "Herbst-Tipp",
  "title": "TIPP: 30 SEKUNDEN KALT",
  "hook": "Duschen. Am Ende 30 Sekunden kalt.",
  "status": "Idee",
  "prodType": "Neudreh",
  "entry": "Situation first",
  "audio": "Hybrid",
  "goal": "Serie „Herbst-Tipp“: ein konkreter Alltagstipp für die dunkle Jahreszeit, speicherbar, ohne Versprechen.",
  "speech": "Normal duschen. Am Ende 30 Sekunden kalt. Erst die Beine, dann der Rest. Manche werden davon wacher. Probier es aus. Bei Herz-Kreislauf-Problemen vorher ärztlich klären.",
  "scriptText": "1 Tipp, 10–15 Sek. Bild: Hand am Mischer, Regler auf kalt, Atem. Onscreen: 30 SEKUNDEN KALT. Der Hinweis zu Herz-Kreislauf bleibt im Text oder als Einblendung. Keine Immun-Aussage. Idee, noch ohne Datum.",
  "shots": [],
  "moveIds": [],
  "material": "",
  "variants": "",
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook",
   "YouTube"
  ],
  "publishDate": "",
  "perf": [],
  "shootId": "",
  "cutId": "",
  "src": "Herbst-Serie V2.3",
  "planPhase": "",
  "preproductionRequired": false,
  "productionDate": "",
  "caption": ""
 },
 {
  "id": "v23-herbst-aufrichten",
  "world": "JOGA",
  "fn": "DO",
  "format": "Herbst-Tipp",
  "title": "TIPP: AUFRICHTEN",
  "hook": "Kurz hinstellen. Schultern zurück. Blick hoch.",
  "status": "Idee",
  "prodType": "Neudreh",
  "entry": "Situation first",
  "audio": "Hybrid",
  "goal": "Serie „Herbst-Tipp“: ein konkreter Alltagstipp für die dunkle Jahreszeit, speicherbar, ohne Versprechen.",
  "speech": "Nach dem Aufstehen: gerade hinstellen. Schultern zurück. Blick Richtung Decke oder Himmel. Drei tiefe Atemzüge. Kein Wundermittel. Aber es fühlt sich für viele wacher an.",
  "scriptText": "1 Tipp, 10–15 Sek. Ehrlich bleiben: Mini-Reset, kein Energiebeweis. Onscreen: GERADE. SCHULTERN ZURÜCK. BLICK HOCH. Idee, noch ohne Datum.",
  "shots": [],
  "moveIds": [],
  "material": "",
  "variants": "",
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook",
   "YouTube"
  ],
  "publishDate": "",
  "perf": [],
  "shootId": "",
  "cutId": "",
  "src": "Herbst-Serie V2.3",
  "planPhase": "",
  "preproductionRequired": false,
  "productionDate": "",
  "caption": ""
 }
];
const sameAsSeed = (c, o) => Object.keys(o).every(k => k === 'created' || k === 'updated' || JSON.stringify(c[k]) === JSON.stringify(o[k]));
// Pool „Tipps für die dunkle Jahreszeit“: 1 Tipp = 1 Video, 28 Stück. Die fertigen Briefings hier eintragen, dann DARK_SERIES_SEED_VERSION um 1 erhöhen.
// Feldzuordnung: Titel→title · Hook→hook · Tipp/Kernaussage→tip · Sprechtext→speech · Umsetzung/Shot-Idee→scriptText (oder shots[]) · Audioart→audio · Sicherheit/Quelle→evidence · optional publishDate (Di/Do/Sa, siehe SERIES_SLOTS).
// Pflicht je Eintrag: id (eindeutig, z. B. 'dj-01'). Alles andere hat Defaults (JOGA, DO, Format Herbst-Tipp, Status Idee, Neudreh, ohne Datum).
const DARK_SERIES_SEED_VERSION = 2;
const DARK_SERIES_SEED = [
 {
  "id": "dj-01",
  "title": "10 MINUTEN NACH DEM ESSEN",
  "hook": "NACH DEM ESSEN DIREKT AUFS SOFA?",
  "speech": "Probier mal was anderes. Geh nach dem Essen zehn Minuten spazieren. Das kann helfen, den Blutzuckeranstieg nach der Mahlzeit abzuflachen. Und du hast dich gleich noch bewegt.",
  "shots": [
   {
    "id": "dj-01-s1",
    "camera": "",
    "action": "Im Stehen sprechen, am Ende losgehen.",
    "speech": "Probier mal was anderes. Geh nach dem Essen zehn Minuten spazieren. Das kann helfen, den Blutzuckeranstieg nach der Mahlzeit abzuflachen. Und du hast dich gleich noch bewegt.",
    "onscreen": "NACH DEM ESSEN DIREKT AUFS SOFA?",
    "onscreenRequired": true,
    "audio": "On-Cam",
    "dur": 17,
    "note": "Ein durchgehender Shot, Originalton."
   }
  ],
  "publishDate": "2026-10-13",
  "entry": "Face first",
  "audio": "On-Cam",
  "format": "Freeshot",
  "material": "Aufwand minimal: ein durchgehender Freeshot, Originalton. Nur Anfang/Ende trimmen, Hook als On-Screen-Text. Keine B-Roll, keine zusätzlichen Einstellungen, keine aufwendigen Requisiten.",
  "src": "Herbst-Serie V2.3b",
  "preproductionRequired": false,
  "tip": "Nach dem Essen zehn Minuten gehen statt direkt aufs Sofa.",
  "evidence": "Plausibel bis gut belegt: kurze Spaziergänge nach Mahlzeiten dämpfen Blutzuckerspitzen. Quelle vor Dreh nachtragen. Grenze: nur „kann helfen“, nichts zu Diabetes oder Gewicht.",
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook",
   "YouTube"
  ]
 },
 {
  "id": "dj-02",
  "title": "SITZEN UNTERBRECHEN",
  "hook": "DU SITZT SEIT EINER STUNDE?",
  "speech": "Dann steh auf. Geh zwei bis fünf Minuten durch die Wohnung oder durchs Büro. Regelmäßige Bewegungspausen sind besser, als stundenlang am Stück zu sitzen. So einfach.",
  "shots": [
   {
    "id": "dj-02-s1",
    "camera": "",
    "action": "Im Sitzen beginnen, aufstehen und ein paar Schritte gehen.",
    "speech": "Dann steh auf. Geh zwei bis fünf Minuten durch die Wohnung oder durchs Büro. Regelmäßige Bewegungspausen sind besser, als stundenlang am Stück zu sitzen. So einfach.",
    "onscreen": "DU SITZT SEIT EINER STUNDE?",
    "onscreenRequired": true,
    "audio": "On-Cam",
    "dur": 17,
    "note": "Ein durchgehender Shot, Originalton."
   }
  ],
  "publishDate": "2026-10-15",
  "entry": "Face first",
  "audio": "On-Cam",
  "format": "Freeshot",
  "material": "Aufwand minimal: ein durchgehender Freeshot, Originalton. Nur Anfang/Ende trimmen, Hook als On-Screen-Text. Keine B-Roll, keine zusätzlichen Einstellungen, keine aufwendigen Requisiten.",
  "src": "Herbst-Serie V2.3b",
  "preproductionRequired": false,
  "tip": "Nach etwa einer Stunde Sitzen aufstehen und 2–5 Minuten gehen.",
  "evidence": "Gut belegt: Bewegungspausen unterbrechen langes Sitzen. Die 2–5 Minuten sind eine praktische Richtgröße, kein Studienwert. Grenze: kein Risiko- oder Gesundheitsversprechen.",
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook",
   "YouTube"
  ]
 },
 {
  "id": "dj-03",
  "title": "KALT? LANGSAM STARTEN.",
  "hook": "DRAUSSEN KALT? NICHT GLEICH VOLLGAS.",
  "speech": "Wenn du bei Kälte trainierst, fang langsam an. Erst ein paar Minuten locker bewegen, dann das Tempo steigern. Dein Körper bekommt Zeit, sich auf die Belastung einzustellen.",
  "shots": [
   {
    "id": "dj-03-s1",
    "camera": "",
    "action": "Im Stehen sprechen, locker marschieren/Arme bewegen.",
    "speech": "Wenn du bei Kälte trainierst, fang langsam an. Erst ein paar Minuten locker bewegen, dann das Tempo steigern. Dein Körper bekommt Zeit, sich auf die Belastung einzustellen.",
    "onscreen": "DRAUSSEN KALT? NICHT GLEICH VOLLGAS.",
    "onscreenRequired": true,
    "audio": "On-Cam",
    "dur": 17,
    "note": "Ein durchgehender Shot, Originalton."
   }
  ],
  "publishDate": "2026-10-17",
  "entry": "Face first",
  "audio": "On-Cam",
  "format": "Freeshot",
  "material": "Aufwand minimal: ein durchgehender Freeshot, Originalton. Nur Anfang/Ende trimmen, Hook als On-Screen-Text. Keine B-Roll, keine zusätzlichen Einstellungen, keine aufwendigen Requisiten.",
  "src": "Herbst-Serie V2.3b",
  "preproductionRequired": false,
  "tip": "Bei Kälte erst locker bewegen, dann das Tempo steigern.",
  "evidence": "Standardempfehlung (Aufwärmen), plausibel. Grenze: keine Verletzungs- oder Herz-Kreislauf-Aussagen.",
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook",
   "YouTube"
  ]
 },
 {
  "id": "dj-04",
  "title": "TAGESLICHT BEIM ARBEITEN",
  "hook": "DEIN ARBEITSPLATZ IST ZU DUNKEL?",
  "speech": "Dann nutz tagsüber möglichst viel Tageslicht. Wenn du kannst, arbeite in Fensternähe. Helligkeit am Tag ist ein wichtiger Zeitgeber für deine innere Uhr.",
  "shots": [
   {
    "id": "dj-04-s1",
    "camera": "",
    "action": "Am Arbeitsplatz/Fenster sprechen.",
    "speech": "Dann nutz tagsüber möglichst viel Tageslicht. Wenn du kannst, arbeite in Fensternähe. Helligkeit am Tag ist ein wichtiger Zeitgeber für deine innere Uhr.",
    "onscreen": "DEIN ARBEITSPLATZ IST ZU DUNKEL?",
    "onscreenRequired": true,
    "audio": "On-Cam",
    "dur": 15,
    "note": "Ein durchgehender Shot, Originalton."
   }
  ],
  "publishDate": "2026-10-20",
  "entry": "Face first",
  "audio": "On-Cam",
  "format": "Freeshot",
  "material": "Aufwand minimal: ein durchgehender Freeshot, Originalton. Nur Anfang/Ende trimmen, Hook als On-Screen-Text. Keine B-Roll, keine zusätzlichen Einstellungen, keine aufwendigen Requisiten.",
  "src": "Herbst-Serie V2.3b",
  "preproductionRequired": false,
  "tip": "Tagsüber möglichst viel Tageslicht nutzen, wenn möglich am Fenster arbeiten.",
  "evidence": "Gut belegt: Tageslicht ist ein zentraler Zeitgeber der inneren Uhr; draußen und am Fenster ist es deutlich heller als im Raum. Grenze: nichts zu Stimmung oder Winterdepression.",
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook",
   "YouTube"
  ]
 },
 {
  "id": "dj-05",
  "title": "LICHT RUNTER",
  "hook": "ABENDS HELLWACH?",
  "speech": "Dann schau dir mal deine Beleuchtung an. Helles Licht am späten Abend kann deine innere Uhr beeinflussen. Also: Vor dem Schlafengehen lieber etwas dimmen.",
  "shots": [
   {
    "id": "dj-05-s1",
    "camera": "",
    "action": "Im Raum sprechen, am Ende Licht dimmen.",
    "speech": "Dann schau dir mal deine Beleuchtung an. Helles Licht am späten Abend kann deine innere Uhr beeinflussen. Also: Vor dem Schlafengehen lieber etwas dimmen.",
    "onscreen": "ABENDS HELLWACH?",
    "onscreenRequired": true,
    "audio": "On-Cam",
    "dur": 15,
    "note": "Ein durchgehender Shot, Originalton."
   }
  ],
  "publishDate": "2026-10-22",
  "entry": "Face first",
  "audio": "On-Cam",
  "format": "Freeshot",
  "material": "Aufwand minimal: ein durchgehender Freeshot, Originalton. Nur Anfang/Ende trimmen, Hook als On-Screen-Text. Keine B-Roll, keine zusätzlichen Einstellungen, keine aufwendigen Requisiten.",
  "src": "Herbst-Serie V2.3b",
  "preproductionRequired": false,
  "tip": "Abends vor dem Schlafen das Licht dimmen.",
  "evidence": "Gut bis mittel belegt: helles Licht am späten Abend kann die innere Uhr beeinflussen; individuell verschieden. Grenze: „kann“, kein Schlafversprechen.",
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook",
   "YouTube"
  ]
 },
 {
  "id": "dj-06",
  "title": "ZEITUMSTELLUNG",
  "hook": "MORGEN WERDEN DIE UHREN ZURÜCKGESTELLT.",
  "speech": "Mein Tipp zur Zeitumstellung: Versuch, deinen gewohnten Schlafrhythmus möglichst beizubehalten. Deine innere Uhr mag Regelmäßigkeit. Auch wenn die Uhr morgen etwas anderes behauptet.",
  "shots": [
   {
    "id": "dj-06-s1",
    "camera": "",
    "action": "Direkt in die Kamera.",
    "speech": "Mein Tipp zur Zeitumstellung: Versuch, deinen gewohnten Schlafrhythmus möglichst beizubehalten. Deine innere Uhr mag Regelmäßigkeit. Auch wenn die Uhr morgen etwas anderes behauptet.",
    "onscreen": "MORGEN WERDEN DIE UHREN ZURÜCKGESTELLT.",
    "onscreenRequired": true,
    "audio": "On-Cam",
    "dur": 18,
    "note": "Ein durchgehender Shot, Originalton."
   }
  ],
  "publishDate": "2026-10-24",
  "entry": "Face first",
  "audio": "On-Cam",
  "format": "Freeshot",
  "material": "Aufwand minimal: ein durchgehender Freeshot, Originalton. Nur Anfang/Ende trimmen, Hook als On-Screen-Text. Keine B-Roll, keine zusätzlichen Einstellungen, keine aufwendigen Requisiten.",
  "src": "Herbst-Serie V2.3b",
  "preproductionRequired": false,
  "tip": "Den gewohnten Schlafrhythmus rund um die Zeitumstellung möglichst beibehalten.",
  "evidence": "Plausibel: regelmäßige Schlafzeiten stützen die innere Uhr. Fakt: Uhren gehen am 25.10.2026 zurück, „morgen“ passt zum Post am 24.10. Grenze: keine Aussagen zu Gesundheitsfolgen der Umstellung.",
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook",
   "YouTube"
  ]
 },
 {
  "id": "dj-07",
  "title": "EINE MINUTE ZÄHLT",
  "hook": "EINE MINUTE IST KEIN TRAINING?",
  "speech": "Stimmt. Aber eine Minute Bewegung ist besser als gar keine. Ein paar Kniebeugen, Treppensteigen oder einfach zügig gehen. Bewegung zählt auch ohne Trainingsplan.",
  "shots": [
   {
    "id": "dj-07-s1",
    "camera": "",
    "action": "Sprechen und einige Kniebeugen machen.",
    "speech": "Stimmt. Aber eine Minute Bewegung ist besser als gar keine. Ein paar Kniebeugen, Treppensteigen oder einfach zügig gehen. Bewegung zählt auch ohne Trainingsplan.",
    "onscreen": "EINE MINUTE IST KEIN TRAINING?",
    "onscreenRequired": true,
    "audio": "On-Cam",
    "dur": 16,
    "note": "Ein durchgehender Shot, Originalton."
   }
  ],
  "publishDate": "2026-10-27",
  "entry": "Face first",
  "audio": "On-Cam",
  "format": "Freeshot",
  "material": "Aufwand minimal: ein durchgehender Freeshot, Originalton. Nur Anfang/Ende trimmen, Hook als On-Screen-Text. Keine B-Roll, keine zusätzlichen Einstellungen, keine aufwendigen Requisiten.",
  "src": "Herbst-Serie V2.3b",
  "preproductionRequired": false,
  "tip": "Auch eine Minute Bewegung ist besser als gar keine.",
  "evidence": "Plausibel, deckt sich mit den WHO-Leitlinien („jede Bewegung zählt“). Grenze: nicht behaupten, eine Minute ersetze Training.",
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook",
   "YouTube"
  ]
 },
 {
  "id": "dj-08",
  "title": "NIMM DIE TREPPE",
  "hook": "DAS FITNESSSTUDIO HAT HEUTE TREPPEN.",
  "speech": "Du willst dich im Alltag mehr bewegen? Nimm öfter die Treppe statt den Aufzug. Kostet dich meistens nur ein bisschen mehr Zeit. Und ist ziemlich unkompliziert.",
  "shots": [
   {
    "id": "dj-08-s1",
    "camera": "",
    "action": "An einer Treppe sprechen, anschließend hochgehen.",
    "speech": "Du willst dich im Alltag mehr bewegen? Nimm öfter die Treppe statt den Aufzug. Kostet dich meistens nur ein bisschen mehr Zeit. Und ist ziemlich unkompliziert.",
    "onscreen": "DAS FITNESSSTUDIO HAT HEUTE TREPPEN.",
    "onscreenRequired": true,
    "audio": "On-Cam",
    "dur": 15,
    "note": "Ein durchgehender Shot, Originalton."
   }
  ],
  "publishDate": "2026-10-29",
  "entry": "Face first",
  "audio": "On-Cam",
  "format": "Freeshot",
  "material": "Aufwand minimal: ein durchgehender Freeshot, Originalton. Nur Anfang/Ende trimmen, Hook als On-Screen-Text. Keine B-Roll, keine zusätzlichen Einstellungen, keine aufwendigen Requisiten.",
  "src": "Herbst-Serie V2.3b",
  "preproductionRequired": false,
  "tip": "Öfter die Treppe statt den Aufzug nehmen.",
  "evidence": "Alltagstipp, Treppensteigen zählt als Bewegung. Keine Zahlen im Video. Grenze: keine Kalorien- oder Gewichtsaussagen.",
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook",
   "YouTube"
  ]
 },
 {
  "id": "dj-09",
  "title": "REGEN IST KEINE AUSREDE",
  "hook": "REGEN IST KEIN BEWEGUNGSVERBOT.",
  "speech": "Im Herbst ist das Wetter selten perfekt. Muss es auch nicht sein. Leg dir eine Regenjacke bereit. Dann fällt der Spaziergang nicht jedes Mal aus, nur weil es draußen nass ist.",
  "shots": [
   {
    "id": "dj-09-s1",
    "camera": "",
    "action": "Regenjacke während des Sprechens anziehen.",
    "speech": "Im Herbst ist das Wetter selten perfekt. Muss es auch nicht sein. Leg dir eine Regenjacke bereit. Dann fällt der Spaziergang nicht jedes Mal aus, nur weil es draußen nass ist.",
    "onscreen": "REGEN IST KEIN BEWEGUNGSVERBOT.",
    "onscreenRequired": true,
    "audio": "On-Cam",
    "dur": 18,
    "note": "Ein durchgehender Shot, Originalton."
   }
  ],
  "publishDate": "2026-10-31",
  "entry": "Face first",
  "audio": "On-Cam",
  "format": "Freeshot",
  "material": "Aufwand minimal: ein durchgehender Freeshot, Originalton. Nur Anfang/Ende trimmen, Hook als On-Screen-Text. Keine B-Roll, keine zusätzlichen Einstellungen, keine aufwendigen Requisiten.",
  "src": "Herbst-Serie V2.3b",
  "preproductionRequired": false,
  "tip": "Regenjacke bereitlegen, damit der Spaziergang bei Nässe nicht ausfällt.",
  "evidence": "Alltagstipp (Hürde senken), kein Beleg nötig. Grenze: keine.",
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook",
   "YouTube"
  ]
 },
 {
  "id": "dj-10",
  "title": "NACKEN BEWEGEN",
  "hook": "DEIN NACKEN IST KEIN BETONKLOTZ.",
  "speech": "Wenn du lange am Bildschirm sitzt, beweg deinen Kopf zwischendurch langsam nach rechts und links. Dazu ein paar lockere Schulterkreise. Kein Reißen, kein Zerren. Einfach bewegen.",
  "shots": [
   {
    "id": "dj-10-s1",
    "camera": "",
    "action": "Bewegungen direkt beim Sprechen zeigen.",
    "speech": "Wenn du lange am Bildschirm sitzt, beweg deinen Kopf zwischendurch langsam nach rechts und links. Dazu ein paar lockere Schulterkreise. Kein Reißen, kein Zerren. Einfach bewegen.",
    "onscreen": "DEIN NACKEN IST KEIN BETONKLOTZ.",
    "onscreenRequired": true,
    "audio": "On-Cam",
    "dur": 17,
    "note": "Ein durchgehender Shot, Originalton."
   }
  ],
  "publishDate": "2026-11-03",
  "entry": "Face first",
  "audio": "On-Cam",
  "format": "Freeshot",
  "material": "Aufwand minimal: ein durchgehender Freeshot, Originalton. Nur Anfang/Ende trimmen, Hook als On-Screen-Text. Keine B-Roll, keine zusätzlichen Einstellungen, keine aufwendigen Requisiten.",
  "src": "Herbst-Serie V2.3b",
  "preproductionRequired": false,
  "tip": "Bei langem Bildschirmsitzen Kopf langsam seitlich drehen und Schultern kreisen.",
  "evidence": "Plausibel: sanfte Mobilisation. Grenze: nicht als Behandlung von Nackenschmerzen darstellen; „kein Reißen, kein Zerren“ im Text lassen.",
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook",
   "YouTube"
  ]
 },
 {
  "id": "dj-11",
  "title": "HÜFTE AUS DEM SITZEN HOLEN",
  "hook": "DEINE HÜFTE HAT GENUG GESESSEN.",
  "speech": "Nach einem langen Tag am Schreibtisch mach ein paar kontrollierte Ausfallschritte. Geh nur so tief, wie es angenehm ist. Deine Hüfte darf sich auch mal anders bewegen als im Sitzen.",
  "shots": [
   {
    "id": "dj-11-s1",
    "camera": "",
    "action": "Ausfallschritte beim Sprechen zeigen.",
    "speech": "Nach einem langen Tag am Schreibtisch mach ein paar kontrollierte Ausfallschritte. Geh nur so tief, wie es angenehm ist. Deine Hüfte darf sich auch mal anders bewegen als im Sitzen.",
    "onscreen": "DEINE HÜFTE HAT GENUG GESESSEN.",
    "onscreenRequired": true,
    "audio": "On-Cam",
    "dur": 18,
    "note": "Ein durchgehender Shot, Originalton."
   }
  ],
  "publishDate": "2026-11-05",
  "entry": "Face first",
  "audio": "On-Cam",
  "format": "Freeshot",
  "material": "Aufwand minimal: ein durchgehender Freeshot, Originalton. Nur Anfang/Ende trimmen, Hook als On-Screen-Text. Keine B-Roll, keine zusätzlichen Einstellungen, keine aufwendigen Requisiten.",
  "src": "Herbst-Serie V2.3b",
  "preproductionRequired": false,
  "tip": "Nach langem Sitzen kontrollierte Ausfallschritte machen, nur so tief wie angenehm.",
  "evidence": "Plausibel: Bewegung der Hüfte nach dem Sitzen. Grenze: keine Aussagen zu verkürzten Muskeln oder Haltungsschäden; „angenehme Tiefe“ im Text lassen.",
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook",
   "YouTube"
  ]
 },
 {
  "id": "dj-12",
  "title": "WADEN AKTIVIEREN",
  "hook": "KALTE FÜSSE? BEWEG DEINE WADEN.",
  "speech": "Stell dich hin und heb langsam die Fersen. Fünfzehnmal hoch und wieder runter. Das aktiviert deine Wadenmuskulatur. Ob deine Füße dadurch wärmer werden, probierst du am besten selbst.",
  "shots": [
   {
    "id": "dj-12-s1",
    "camera": "",
    "action": "Wadenheben beim Sprechen.",
    "speech": "Stell dich hin und heb langsam die Fersen. Fünfzehnmal hoch und wieder runter. Das aktiviert deine Wadenmuskulatur. Ob deine Füße dadurch wärmer werden, probierst du am besten selbst.",
    "onscreen": "KALTE FÜSSE? BEWEG DEINE WADEN.",
    "onscreenRequired": true,
    "audio": "On-Cam",
    "dur": 19,
    "note": "Ein durchgehender Shot, Originalton."
   }
  ],
  "publishDate": "2026-11-07",
  "entry": "Face first",
  "audio": "On-Cam",
  "format": "Freeshot",
  "material": "Aufwand minimal: ein durchgehender Freeshot, Originalton. Nur Anfang/Ende trimmen, Hook als On-Screen-Text. Keine B-Roll, keine zusätzlichen Einstellungen, keine aufwendigen Requisiten.",
  "src": "Herbst-Serie V2.3b",
  "preproductionRequired": false,
  "tip": "Fersen langsam heben (15 Wiederholungen), um die Waden zu aktivieren.",
  "evidence": "Fakt: Wadenheben beansprucht die Wadenmuskulatur. Der Wärmeeffekt ist bewusst offen formuliert. Grenze: keine Durchblutungs-, Kreislauf- oder Venenaussagen.",
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook",
   "YouTube"
  ]
 },
 {
  "id": "dj-13",
  "title": "BEWEGUNG STATT SCROLLEN",
  "hook": "NACHMITTAGS MÜDE? HANDY WEG.",
  "speech": "Bevor du dich durch die nächsten zwanzig Videos scrollst: Steh auf und geh ein paar Minuten zügig. Das kann dich wieder etwas wacher machen. Scrollen kannst du danach immer noch.",
  "shots": [
   {
    "id": "dj-13-s1",
    "camera": "",
    "action": "Handy weglegen, aufstehen und sprechen.",
    "speech": "Bevor du dich durch die nächsten zwanzig Videos scrollst: Steh auf und geh ein paar Minuten zügig. Das kann dich wieder etwas wacher machen. Scrollen kannst du danach immer noch.",
    "onscreen": "NACHMITTAGS MÜDE? HANDY WEG.",
    "onscreenRequired": true,
    "audio": "On-Cam",
    "dur": 17,
    "note": "Ein durchgehender Shot, Originalton."
   }
  ],
  "publishDate": "2026-11-10",
  "entry": "Face first",
  "audio": "On-Cam",
  "format": "Freeshot",
  "material": "Aufwand minimal: ein durchgehender Freeshot, Originalton. Nur Anfang/Ende trimmen, Hook als On-Screen-Text. Keine B-Roll, keine zusätzlichen Einstellungen, keine aufwendigen Requisiten.",
  "src": "Herbst-Serie V2.3b",
  "preproductionRequired": false,
  "tip": "Bei Nachmittagsmüdigkeit aufstehen und ein paar Minuten zügig gehen, statt zu scrollen.",
  "evidence": "Plausibel: kurze Gehpausen können kurzfristig wacher machen. Quelle optional nachtragen. Grenze: „kann“, kein Energieversprechen.",
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook",
   "YouTube"
  ]
 },
 {
  "id": "dj-14",
  "title": "MITTAGSSCHLAF",
  "hook": "MITTAGSSCHLAF? NICHT BIS ZUM ABEND.",
  "speech": "Wenn du nachts schlecht einschläfst, schau mal auf deinen Mittagsschlaf. Lange oder späte Nickerchen können deinen Nachtschlaf stören. Lieber kurz und nicht zu spät.",
  "shots": [
   {
    "id": "dj-14-s1",
    "camera": "",
    "action": "Auf Sofa/Stuhl direkt sprechen.",
    "speech": "Wenn du nachts schlecht einschläfst, schau mal auf deinen Mittagsschlaf. Lange oder späte Nickerchen können deinen Nachtschlaf stören. Lieber kurz und nicht zu spät.",
    "onscreen": "MITTAGSSCHLAF? NICHT BIS ZUM ABEND.",
    "onscreenRequired": true,
    "audio": "On-Cam",
    "dur": 16,
    "note": "Ein durchgehender Shot, Originalton."
   }
  ],
  "publishDate": "2026-11-12",
  "entry": "Face first",
  "audio": "On-Cam",
  "format": "Freeshot",
  "material": "Aufwand minimal: ein durchgehender Freeshot, Originalton. Nur Anfang/Ende trimmen, Hook als On-Screen-Text. Keine B-Roll, keine zusätzlichen Einstellungen, keine aufwendigen Requisiten.",
  "src": "Herbst-Serie V2.3b",
  "preproductionRequired": false,
  "tip": "Mittagsschlaf kurz halten und nicht zu spät am Tag.",
  "evidence": "Gängige Schlafempfehlung: lange oder späte Nickerchen können den Nachtschlaf stören. Grenze: kein Rat bei Schlafstörungen.",
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook",
   "YouTube"
  ]
 },
 {
  "id": "dj-15",
  "title": "WOCHENENDE UND SCHLAFRHYTHMUS",
  "hook": "AM WOCHENENDE BIS MITTAGS SCHLAFEN?",
  "speech": "Ausschlafen ist schön. Aber wenn deine Schlafzeiten ständig wechseln, kann das deine innere Uhr durcheinanderbringen. Versuch, auch am Wochenende ungefähr zur gleichen Zeit aufzustehen.",
  "shots": [
   {
    "id": "dj-15-s1",
    "camera": "",
    "action": "Direkt in die Kamera.",
    "speech": "Ausschlafen ist schön. Aber wenn deine Schlafzeiten ständig wechseln, kann das deine innere Uhr durcheinanderbringen. Versuch, auch am Wochenende ungefähr zur gleichen Zeit aufzustehen.",
    "onscreen": "AM WOCHENENDE BIS MITTAGS SCHLAFEN?",
    "onscreenRequired": true,
    "audio": "On-Cam",
    "dur": 18,
    "note": "Ein durchgehender Shot, Originalton."
   }
  ],
  "publishDate": "2026-11-14",
  "entry": "Face first",
  "audio": "On-Cam",
  "format": "Freeshot",
  "material": "Aufwand minimal: ein durchgehender Freeshot, Originalton. Nur Anfang/Ende trimmen, Hook als On-Screen-Text. Keine B-Roll, keine zusätzlichen Einstellungen, keine aufwendigen Requisiten.",
  "src": "Herbst-Serie V2.3b",
  "preproductionRequired": false,
  "tip": "Auch am Wochenende ungefähr zur gleichen Zeit aufstehen.",
  "evidence": "Gut belegt: stark schwankende Schlafzeiten stören den Rhythmus („Social Jetlag“). Grenze: „kann durcheinanderbringen“, keine Gesundheitsfolgen nennen.",
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook",
   "YouTube"
  ]
 },
 {
  "id": "dj-16",
  "title": "WENN-DANN",
  "hook": "DEIN TRAININGSPLAN SCHEITERT AM ALLTAG?",
  "speech": "Dann mach es konkret. Nicht: Ich müsste mich mehr bewegen. Sondern: Wenn ich den Laptop zuklappe, bewege ich mich drei Minuten. Ein fester Auslöser macht es einfacher.",
  "shots": [
   {
    "id": "dj-16-s1",
    "camera": "",
    "action": "Laptop zuklappen, aufstehen, sprechen.",
    "speech": "Dann mach es konkret. Nicht: Ich müsste mich mehr bewegen. Sondern: Wenn ich den Laptop zuklappe, bewege ich mich drei Minuten. Ein fester Auslöser macht es einfacher.",
    "onscreen": "DEIN TRAININGSPLAN SCHEITERT AM ALLTAG?",
    "onscreenRequired": true,
    "audio": "On-Cam",
    "dur": 19,
    "note": "Ein durchgehender Shot, Originalton."
   }
  ],
  "publishDate": "2026-11-17",
  "entry": "Face first",
  "audio": "On-Cam",
  "format": "Freeshot",
  "material": "Aufwand minimal: ein durchgehender Freeshot, Originalton. Nur Anfang/Ende trimmen, Hook als On-Screen-Text. Keine B-Roll, keine zusätzlichen Einstellungen, keine aufwendigen Requisiten.",
  "src": "Herbst-Serie V2.3b",
  "preproductionRequired": false,
  "tip": "Bewegung an einen festen Auslöser koppeln: Wenn ich den Laptop zuklappe, bewege ich mich drei Minuten.",
  "evidence": "Gut belegt: Wenn-Dann-Pläne (Implementation Intentions) helfen bei der Umsetzung von Vorhaben. Grenze: kein Erfolgsversprechen.",
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook",
   "YouTube"
  ]
 },
 {
  "id": "dj-17",
  "title": "MACH NUR FÜNF",
  "hook": "KEINE LUST AUF TRAINING?",
  "speech": "Dann mach fünf Kniebeugen. Nur fünf. Wenn du danach weitermachen willst, gut. Wenn nicht, hast du wenigstens angefangen. Manchmal ist genau das die größte Hürde.",
  "shots": [
   {
    "id": "dj-17-s1",
    "camera": "",
    "action": "Fünf Kniebeugen beim Sprechen.",
    "speech": "Dann mach fünf Kniebeugen. Nur fünf. Wenn du danach weitermachen willst, gut. Wenn nicht, hast du wenigstens angefangen. Manchmal ist genau das die größte Hürde.",
    "onscreen": "KEINE LUST AUF TRAINING?",
    "onscreenRequired": true,
    "audio": "On-Cam",
    "dur": 18,
    "note": "Ein durchgehender Shot, Originalton."
   }
  ],
  "publishDate": "2026-11-19",
  "entry": "Face first",
  "audio": "On-Cam",
  "format": "Freeshot",
  "material": "Aufwand minimal: ein durchgehender Freeshot, Originalton. Nur Anfang/Ende trimmen, Hook als On-Screen-Text. Keine B-Roll, keine zusätzlichen Einstellungen, keine aufwendigen Requisiten.",
  "src": "Herbst-Serie V2.3b",
  "preproductionRequired": false,
  "tip": "Mit fünf Kniebeugen anfangen. Der Start ist die Hürde.",
  "evidence": "Verhaltenstipp (Einstiegshürde senken), plausibel. Grenze: keine.",
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook",
   "YouTube"
  ]
 },
 {
  "id": "dj-18",
  "title": "NICHT AUF MOTIVATION WARTEN",
  "hook": "DU WARTEST AUF MOTIVATION? VIEL SPASS.",
  "speech": "Mach Bewegung lieber zur Gewohnheit. Zum Beispiel immer nach dem ersten Kaffee eine Minute bewegen. Nicht erst überlegen, ob du Lust hast. Einfach machen.",
  "shots": [
   {
    "id": "dj-18-s1",
    "camera": "",
    "action": "Kaffeetasse abstellen und Bewegung beginnen.",
    "speech": "Mach Bewegung lieber zur Gewohnheit. Zum Beispiel immer nach dem ersten Kaffee eine Minute bewegen. Nicht erst überlegen, ob du Lust hast. Einfach machen.",
    "onscreen": "DU WARTEST AUF MOTIVATION? VIEL SPASS.",
    "onscreenRequired": true,
    "audio": "On-Cam",
    "dur": 16,
    "note": "Ein durchgehender Shot, Originalton."
   }
  ],
  "publishDate": "2026-11-21",
  "entry": "Face first",
  "audio": "On-Cam",
  "format": "Freeshot",
  "material": "Aufwand minimal: ein durchgehender Freeshot, Originalton. Nur Anfang/Ende trimmen, Hook als On-Screen-Text. Keine B-Roll, keine zusätzlichen Einstellungen, keine aufwendigen Requisiten.",
  "src": "Herbst-Serie V2.3b",
  "preproductionRequired": false,
  "tip": "Bewegung an eine feste Gewohnheit koppeln, zum Beispiel eine Minute nach dem ersten Kaffee.",
  "evidence": "Plausibel: Auslöser-Kopplung, verwandt mit Nr. 16. Grenze: kein Erfolgsversprechen.",
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook",
   "YouTube"
  ]
 },
 {
  "id": "dj-19",
  "title": "BALANCE",
  "hook": "DEIN GLEICHGEWICHT HAT KEINEN WINTERSCHLAF.",
  "speech": "Stell dich regelmäßig mal auf ein Bein. Am Anfang ruhig neben einer Wand. Wenn du sicher stehst, versuch es etwas länger. Balance kann man trainieren.",
  "shots": [
   {
    "id": "dj-19-s1",
    "camera": "",
    "action": "Einbeinstand beim Sprechen.",
    "speech": "Stell dich regelmäßig mal auf ein Bein. Am Anfang ruhig neben einer Wand. Wenn du sicher stehst, versuch es etwas länger. Balance kann man trainieren.",
    "onscreen": "DEIN GLEICHGEWICHT HAT KEINEN WINTERSCHLAF.",
    "onscreenRequired": true,
    "audio": "On-Cam",
    "dur": 16,
    "note": "Ein durchgehender Shot, Originalton."
   }
  ],
  "publishDate": "2026-11-24",
  "entry": "Face first",
  "audio": "On-Cam",
  "format": "Freeshot",
  "material": "Aufwand minimal: ein durchgehender Freeshot, Originalton. Nur Anfang/Ende trimmen, Hook als On-Screen-Text. Keine B-Roll, keine zusätzlichen Einstellungen, keine aufwendigen Requisiten.",
  "src": "Herbst-Serie V2.3b",
  "preproductionRequired": false,
  "tip": "Regelmäßig auf einem Bein stehen, am Anfang neben einer Wand.",
  "evidence": "Gut belegt: Gleichgewicht ist trainierbar. Im Video die Wand als Halt zeigen. Grenze: keine Aussagen zu Sturzprävention.",
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook",
   "YouTube"
  ]
 },
 {
  "id": "dj-20",
  "title": "KRAFT GEHÖRT DAZU",
  "hook": "BEWEGLICHKEIT ALLEIN REICHT NICHT.",
  "speech": "Dein Körper braucht auch Kraft. Mindestens zweimal pro Woche Muskeltraining ist eine gute Empfehlung. Das geht im Fitnessstudio. Oder mit einfachen Übungen zu Hause.",
  "shots": [
   {
    "id": "dj-20-s1",
    "camera": "",
    "action": "Sprechen und einfache Squats zeigen.",
    "speech": "Dein Körper braucht auch Kraft. Mindestens zweimal pro Woche Muskeltraining ist eine gute Empfehlung. Das geht im Fitnessstudio. Oder mit einfachen Übungen zu Hause.",
    "onscreen": "BEWEGLICHKEIT ALLEIN REICHT NICHT.",
    "onscreenRequired": true,
    "audio": "On-Cam",
    "dur": 17,
    "note": "Ein durchgehender Shot, Originalton."
   }
  ],
  "publishDate": "2026-11-26",
  "entry": "Face first",
  "audio": "On-Cam",
  "format": "Freeshot",
  "material": "Aufwand minimal: ein durchgehender Freeshot, Originalton. Nur Anfang/Ende trimmen, Hook als On-Screen-Text. Keine B-Roll, keine zusätzlichen Einstellungen, keine aufwendigen Requisiten.",
  "src": "Herbst-Serie V2.3b",
  "preproductionRequired": false,
  "tip": "Mindestens zweimal pro Woche Muskeltraining.",
  "evidence": "Gut belegt: entspricht den WHO-Bewegungsempfehlungen (mindestens 2 Tage pro Woche muskelkräftigend). Quelle in Caption oder Notiz, nicht ins Video.",
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook",
   "YouTube"
  ]
 },
 {
  "id": "dj-21",
  "title": "KEINE SAISONPAUSE",
  "hook": "DEIN KÖRPER KENNT KEINE SAISONPAUSE.",
  "speech": "Nur weil es draußen kalt und dunkel ist, muss deine Bewegung nicht ausfallen. Lieber regelmäßig kleine Einheiten als gar nichts. Körperpflege hat schließlich auch keine Saison.",
  "shots": [
   {
    "id": "dj-21-s1",
    "camera": "",
    "action": "Direkt in die Kamera, gern leicht in Bewegung.",
    "speech": "Nur weil es draußen kalt und dunkel ist, muss deine Bewegung nicht ausfallen. Lieber regelmäßig kleine Einheiten als gar nichts. Körperpflege hat schließlich auch keine Saison.",
    "onscreen": "DEIN KÖRPER KENNT KEINE SAISONPAUSE.",
    "onscreenRequired": true,
    "audio": "On-Cam",
    "dur": 17,
    "note": "Ein durchgehender Shot, Originalton."
   }
  ],
  "publishDate": "2026-11-28",
  "entry": "Face first",
  "audio": "On-Cam",
  "format": "Freeshot",
  "material": "Aufwand minimal: ein durchgehender Freeshot, Originalton. Nur Anfang/Ende trimmen, Hook als On-Screen-Text. Keine B-Roll, keine zusätzlichen Einstellungen, keine aufwendigen Requisiten.",
  "src": "Herbst-Serie V2.3b",
  "preproductionRequired": false,
  "tip": "Auch bei Kälte und Dunkelheit in Bewegung bleiben, lieber regelmäßig kleine Einheiten.",
  "evidence": "Haltung der Marke, keine Studienaussage. Grenze: keine.",
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook",
   "YouTube"
  ]
 },
 {
  "id": "dj-22",
  "title": "SCHICHTEN STATT DICKE JACKE",
  "hook": "BEIM SPORT IM WINTER FALSCH ANGEZOGEN?",
  "speech": "Zieh lieber mehrere dünne Schichten an als eine richtig dicke. Dann kannst du unterwegs etwas ausziehen, wenn dir warm wird. Ziemlich praktisch.",
  "shots": [
   {
    "id": "dj-22-s1",
    "camera": "",
    "action": "Mit Jacke/Pullover sprechen.",
    "speech": "Zieh lieber mehrere dünne Schichten an als eine richtig dicke. Dann kannst du unterwegs etwas ausziehen, wenn dir warm wird. Ziemlich praktisch.",
    "onscreen": "BEIM SPORT IM WINTER FALSCH ANGEZOGEN?",
    "onscreenRequired": true,
    "audio": "On-Cam",
    "dur": 14,
    "note": "Ein durchgehender Shot, Originalton."
   }
  ],
  "publishDate": "",
  "entry": "Face first",
  "audio": "On-Cam",
  "format": "Freeshot",
  "material": "Aufwand minimal: ein durchgehender Freeshot, Originalton. Nur Anfang/Ende trimmen, Hook als On-Screen-Text. Keine B-Roll, keine zusätzlichen Einstellungen, keine aufwendigen Requisiten.",
  "src": "Herbst-Serie V2.3b",
  "preproductionRequired": false,
  "tip": "Mehrere dünne Schichten statt einer dicken Jacke anziehen.",
  "evidence": "Alltagswissen (Zwiebelprinzip), kein Beleg nötig. Grenze: keine.",
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook",
   "YouTube"
  ]
 },
 {
  "id": "dj-23",
  "title": "SCHWITZEN BEI KÄLTE",
  "hook": "BEI KÄLTE SCHWITZEN?",
  "speech": "Wenn du draußen trainierst, zieh rechtzeitig eine Schicht aus. Stark verschwitzte Kleidung kann dich später schneller auskühlen lassen. Also nicht erst reagieren, wenn du komplett nass bist.",
  "shots": [
   {
    "id": "dj-23-s1",
    "camera": "",
    "action": "Jacke öffnen/ausziehen und sprechen.",
    "speech": "Wenn du draußen trainierst, zieh rechtzeitig eine Schicht aus. Stark verschwitzte Kleidung kann dich später schneller auskühlen lassen. Also nicht erst reagieren, wenn du komplett nass bist.",
    "onscreen": "BEI KÄLTE SCHWITZEN?",
    "onscreenRequired": true,
    "audio": "On-Cam",
    "dur": 17,
    "note": "Ein durchgehender Shot, Originalton."
   }
  ],
  "publishDate": "",
  "entry": "Face first",
  "audio": "On-Cam",
  "format": "Freeshot",
  "material": "Aufwand minimal: ein durchgehender Freeshot, Originalton. Nur Anfang/Ende trimmen, Hook als On-Screen-Text. Keine B-Roll, keine zusätzlichen Einstellungen, keine aufwendigen Requisiten.",
  "src": "Herbst-Serie V2.3b",
  "preproductionRequired": false,
  "tip": "Rechtzeitig eine Schicht ausziehen, bevor die Kleidung nass geschwitzt ist.",
  "evidence": "Plausibel: nasse Kleidung kühlt schneller aus. Grenze: keine Unterkühlungs- oder Gesundheitsaussagen.",
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook",
   "YouTube"
  ]
 },
 {
  "id": "dj-24",
  "title": "WETTERFENSTER NUTZEN",
  "hook": "DEINE WETTER-APP KANN MEHR ALS REGEN ANZEIGEN.",
  "speech": "Schau morgens, wann das Wetter heute am besten ist. Und leg deinen Spaziergang genau dorthin. Dann musst du nicht ausgerechnet beim nächsten Regenschauer los.",
  "shots": [
   {
    "id": "dj-24-s1",
    "camera": "",
    "action": "Handy/Wetter-App in der Hand.",
    "speech": "Schau morgens, wann das Wetter heute am besten ist. Und leg deinen Spaziergang genau dorthin. Dann musst du nicht ausgerechnet beim nächsten Regenschauer los.",
    "onscreen": "DEINE WETTER-APP KANN MEHR ALS REGEN ANZEIGEN.",
    "onscreenRequired": true,
    "audio": "On-Cam",
    "dur": 17,
    "note": "Ein durchgehender Shot, Originalton."
   }
  ],
  "publishDate": "",
  "entry": "Face first",
  "audio": "On-Cam",
  "format": "Freeshot",
  "material": "Aufwand minimal: ein durchgehender Freeshot, Originalton. Nur Anfang/Ende trimmen, Hook als On-Screen-Text. Keine B-Roll, keine zusätzlichen Einstellungen, keine aufwendigen Requisiten.",
  "src": "Herbst-Serie V2.3b",
  "preproductionRequired": false,
  "tip": "Per Wetter-App das beste Wetterfenster für den Spaziergang nutzen.",
  "evidence": "Alltagstipp, kein Beleg nötig. Grenze: keine.",
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook",
   "YouTube"
  ]
 },
 {
  "id": "dj-25",
  "title": "INDOOR-PLAN",
  "hook": "DRAUSSEN WELTUNTERGANG?",
  "speech": "Dann beweg dich eben drinnen. Eine Minute Kniebeugen, eine Minute Rotation, eine Minute Arme nach oben strecken. Drei Minuten. Kein Wetterbericht notwendig.",
  "shots": [
   {
    "id": "dj-25-s1",
    "camera": "",
    "action": "Drei Bewegungen während des Sprechens zeigen.",
    "speech": "Dann beweg dich eben drinnen. Eine Minute Kniebeugen, eine Minute Rotation, eine Minute Arme nach oben strecken. Drei Minuten. Kein Wetterbericht notwendig.",
    "onscreen": "DRAUSSEN WELTUNTERGANG?",
    "onscreenRequired": true,
    "audio": "On-Cam",
    "dur": 17,
    "note": "Ein durchgehender Shot, Originalton."
   }
  ],
  "publishDate": "",
  "entry": "Face first",
  "audio": "On-Cam",
  "format": "Freeshot",
  "material": "Aufwand minimal: ein durchgehender Freeshot, Originalton. Nur Anfang/Ende trimmen, Hook als On-Screen-Text. Keine B-Roll, keine zusätzlichen Einstellungen, keine aufwendigen Requisiten.",
  "src": "Herbst-Serie V2.3b",
  "preproductionRequired": false,
  "tip": "Bei schlechtem Wetter drei Minuten drinnen bewegen: Kniebeugen, Rotation, Arme nach oben strecken.",
  "evidence": "Beispielroutine, plausibel, kein Studienwert. Grenze: keine.",
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook",
   "YouTube"
  ]
 },
 {
  "id": "dj-26",
  "title": "BEWEGUNG AUFTEILEN",
  "hook": "DU BRAUCHST KEINE 30 MINUTEN AM STÜCK.",
  "speech": "Zehn Minuten morgens, zehn mittags, zehn abends. Du kannst Bewegung über den Tag verteilen. Es muss nicht immer ein großes Workout sein.",
  "shots": [
   {
    "id": "dj-26-s1",
    "camera": "",
    "action": "Beim Gehen direkt in die Kamera sprechen.",
    "speech": "Zehn Minuten morgens, zehn mittags, zehn abends. Du kannst Bewegung über den Tag verteilen. Es muss nicht immer ein großes Workout sein.",
    "onscreen": "DU BRAUCHST KEINE 30 MINUTEN AM STÜCK.",
    "onscreenRequired": true,
    "audio": "On-Cam",
    "dur": 14,
    "note": "Ein durchgehender Shot, Originalton."
   }
  ],
  "publishDate": "",
  "entry": "Face first",
  "audio": "On-Cam",
  "format": "Freeshot",
  "material": "Aufwand minimal: ein durchgehender Freeshot, Originalton. Nur Anfang/Ende trimmen, Hook als On-Screen-Text. Keine B-Roll, keine zusätzlichen Einstellungen, keine aufwendigen Requisiten.",
  "src": "Herbst-Serie V2.3b",
  "preproductionRequired": false,
  "tip": "Bewegung über den Tag verteilen, zum Beispiel dreimal zehn Minuten statt 30 am Stück.",
  "evidence": "Gut belegt: auch kurze Einheiten zählen zur Gesamtbewegung (WHO). Grenze: keine Aussage, dass Verteilen gleichwertig ist.",
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook",
   "YouTube"
  ]
 },
 {
  "id": "dj-27",
  "title": "BEWEGLICHKEIT DURCH KRAFT",
  "hook": "DEHNEN IST NICHT DIE EINZIGE LÖSUNG.",
  "speech": "Du willst beweglicher werden? Auch Krafttraining über einen großen, kontrollierten Bewegungsumfang kann dabei helfen. Beweglichkeit kann man nicht nur dehnen. Sondern auch trainieren.",
  "shots": [
   {
    "id": "dj-27-s1",
    "camera": "",
    "action": "Kontrollierten Squat im eigenen Bewegungsumfang zeigen.",
    "speech": "Du willst beweglicher werden? Auch Krafttraining über einen großen, kontrollierten Bewegungsumfang kann dabei helfen. Beweglichkeit kann man nicht nur dehnen. Sondern auch trainieren.",
    "onscreen": "DEHNEN IST NICHT DIE EINZIGE LÖSUNG.",
    "onscreenRequired": true,
    "audio": "On-Cam",
    "dur": 18,
    "note": "Ein durchgehender Shot, Originalton."
   }
  ],
  "publishDate": "",
  "entry": "Face first",
  "audio": "On-Cam",
  "format": "Freeshot",
  "material": "Aufwand minimal: ein durchgehender Freeshot, Originalton. Nur Anfang/Ende trimmen, Hook als On-Screen-Text. Keine B-Roll, keine zusätzlichen Einstellungen, keine aufwendigen Requisiten.",
  "src": "Herbst-Serie V2.3b",
  "preproductionRequired": false,
  "tip": "Beweglichkeit auch durch Krafttraining über einen großen, kontrollierten Bewegungsumfang trainieren.",
  "evidence": "Mittel bis gut belegt: Krafttraining über große Bewegungsamplitude kann die Beweglichkeit verbessern. Quelle vor Dreh nachtragen. Grenze: „kann helfen“, nicht „besser als Dehnen“.",
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook",
   "YouTube"
  ]
 },
 {
  "id": "dj-28",
  "title": "TERMIN STATT VORSATZ",
  "hook": "DER BESTE TRAININGSTIPP IST ZIEMLICH LANGWEILIG.",
  "speech": "Trag deine Bewegung in den Kalender ein. Ein konkreter Termin ist oft hilfreicher als der Vorsatz, irgendwann mal wieder Sport zu machen. Irgendwann ist nämlich ziemlich unzuverlässig.",
  "shots": [
   {
    "id": "dj-28-s1",
    "camera": "",
    "action": "Handy/Kalender in der Hand.",
    "speech": "Trag deine Bewegung in den Kalender ein. Ein konkreter Termin ist oft hilfreicher als der Vorsatz, irgendwann mal wieder Sport zu machen. Irgendwann ist nämlich ziemlich unzuverlässig.",
    "onscreen": "DER BESTE TRAININGSTIPP IST ZIEMLICH LANGWEILIG.",
    "onscreenRequired": true,
    "audio": "On-Cam",
    "dur": 20,
    "note": "Ein durchgehender Shot, Originalton."
   }
  ],
  "publishDate": "",
  "entry": "Face first",
  "audio": "On-Cam",
  "format": "Freeshot",
  "material": "Aufwand minimal: ein durchgehender Freeshot, Originalton. Nur Anfang/Ende trimmen, Hook als On-Screen-Text. Keine B-Roll, keine zusätzlichen Einstellungen, keine aufwendigen Requisiten.",
  "src": "Herbst-Serie V2.3b",
  "preproductionRequired": false,
  "tip": "Bewegung als festen Termin in den Kalender eintragen.",
  "evidence": "Gut belegt: konkrete Planung erhöht die Umsetzung (Nähe zu Nr. 16). Grenze: kein Erfolgsversprechen.",
  "platforms": [
   "Instagram",
   "TikTok",
   "Facebook",
   "YouTube"
  ]
 }
];
// Korrekturen an bereits ausgelieferten Seed-Werten (wie *_TEXT_FIXES): je Version und Piece {Feld: [alter Seed-Wert, neuer Wert]}.
// Ein Feld wird nur geändert, wenn es noch EXAKT dem alten Seed-Wert entspricht. Nutzeränderungen bleiben immer erhalten.
// V2: tip + evidence ergänzt (vorher leer), Plattformen auf 4 erweitert (vorher Instagram + TikTok).
const DARK_SERIES_FIXES = [{ v: 2, fixes: {"dj-01": {"tip": ["", "Nach dem Essen zehn Minuten gehen statt direkt aufs Sofa."], "evidence": ["", "Plausibel bis gut belegt: kurze Spaziergänge nach Mahlzeiten dämpfen Blutzuckerspitzen. Quelle vor Dreh nachtragen. Grenze: nur „kann helfen“, nichts zu Diabetes oder Gewicht."], "platforms": [["Instagram", "TikTok"], ["Instagram", "TikTok", "Facebook", "YouTube"]]}, "dj-02": {"tip": ["", "Nach etwa einer Stunde Sitzen aufstehen und 2–5 Minuten gehen."], "evidence": ["", "Gut belegt: Bewegungspausen unterbrechen langes Sitzen. Die 2–5 Minuten sind eine praktische Richtgröße, kein Studienwert. Grenze: kein Risiko- oder Gesundheitsversprechen."], "platforms": [["Instagram", "TikTok"], ["Instagram", "TikTok", "Facebook", "YouTube"]]}, "dj-03": {"tip": ["", "Bei Kälte erst locker bewegen, dann das Tempo steigern."], "evidence": ["", "Standardempfehlung (Aufwärmen), plausibel. Grenze: keine Verletzungs- oder Herz-Kreislauf-Aussagen."], "platforms": [["Instagram", "TikTok"], ["Instagram", "TikTok", "Facebook", "YouTube"]]}, "dj-04": {"tip": ["", "Tagsüber möglichst viel Tageslicht nutzen, wenn möglich am Fenster arbeiten."], "evidence": ["", "Gut belegt: Tageslicht ist ein zentraler Zeitgeber der inneren Uhr; draußen und am Fenster ist es deutlich heller als im Raum. Grenze: nichts zu Stimmung oder Winterdepression."], "platforms": [["Instagram", "TikTok"], ["Instagram", "TikTok", "Facebook", "YouTube"]]}, "dj-05": {"tip": ["", "Abends vor dem Schlafen das Licht dimmen."], "evidence": ["", "Gut bis mittel belegt: helles Licht am späten Abend kann die innere Uhr beeinflussen; individuell verschieden. Grenze: „kann“, kein Schlafversprechen."], "platforms": [["Instagram", "TikTok"], ["Instagram", "TikTok", "Facebook", "YouTube"]]}, "dj-06": {"tip": ["", "Den gewohnten Schlafrhythmus rund um die Zeitumstellung möglichst beibehalten."], "evidence": ["", "Plausibel: regelmäßige Schlafzeiten stützen die innere Uhr. Fakt: Uhren gehen am 25.10.2026 zurück, „morgen“ passt zum Post am 24.10. Grenze: keine Aussagen zu Gesundheitsfolgen der Umstellung."], "platforms": [["Instagram", "TikTok"], ["Instagram", "TikTok", "Facebook", "YouTube"]]}, "dj-07": {"tip": ["", "Auch eine Minute Bewegung ist besser als gar keine."], "evidence": ["", "Plausibel, deckt sich mit den WHO-Leitlinien („jede Bewegung zählt“). Grenze: nicht behaupten, eine Minute ersetze Training."], "platforms": [["Instagram", "TikTok"], ["Instagram", "TikTok", "Facebook", "YouTube"]]}, "dj-08": {"tip": ["", "Öfter die Treppe statt den Aufzug nehmen."], "evidence": ["", "Alltagstipp, Treppensteigen zählt als Bewegung. Keine Zahlen im Video. Grenze: keine Kalorien- oder Gewichtsaussagen."], "platforms": [["Instagram", "TikTok"], ["Instagram", "TikTok", "Facebook", "YouTube"]]}, "dj-09": {"tip": ["", "Regenjacke bereitlegen, damit der Spaziergang bei Nässe nicht ausfällt."], "evidence": ["", "Alltagstipp (Hürde senken), kein Beleg nötig. Grenze: keine."], "platforms": [["Instagram", "TikTok"], ["Instagram", "TikTok", "Facebook", "YouTube"]]}, "dj-10": {"tip": ["", "Bei langem Bildschirmsitzen Kopf langsam seitlich drehen und Schultern kreisen."], "evidence": ["", "Plausibel: sanfte Mobilisation. Grenze: nicht als Behandlung von Nackenschmerzen darstellen; „kein Reißen, kein Zerren“ im Text lassen."], "platforms": [["Instagram", "TikTok"], ["Instagram", "TikTok", "Facebook", "YouTube"]]}, "dj-11": {"tip": ["", "Nach langem Sitzen kontrollierte Ausfallschritte machen, nur so tief wie angenehm."], "evidence": ["", "Plausibel: Bewegung der Hüfte nach dem Sitzen. Grenze: keine Aussagen zu verkürzten Muskeln oder Haltungsschäden; „angenehme Tiefe“ im Text lassen."], "platforms": [["Instagram", "TikTok"], ["Instagram", "TikTok", "Facebook", "YouTube"]]}, "dj-12": {"tip": ["", "Fersen langsam heben (15 Wiederholungen), um die Waden zu aktivieren."], "evidence": ["", "Fakt: Wadenheben beansprucht die Wadenmuskulatur. Der Wärmeeffekt ist bewusst offen formuliert. Grenze: keine Durchblutungs-, Kreislauf- oder Venenaussagen."], "platforms": [["Instagram", "TikTok"], ["Instagram", "TikTok", "Facebook", "YouTube"]]}, "dj-13": {"tip": ["", "Bei Nachmittagsmüdigkeit aufstehen und ein paar Minuten zügig gehen, statt zu scrollen."], "evidence": ["", "Plausibel: kurze Gehpausen können kurzfristig wacher machen. Quelle optional nachtragen. Grenze: „kann“, kein Energieversprechen."], "platforms": [["Instagram", "TikTok"], ["Instagram", "TikTok", "Facebook", "YouTube"]]}, "dj-14": {"tip": ["", "Mittagsschlaf kurz halten und nicht zu spät am Tag."], "evidence": ["", "Gängige Schlafempfehlung: lange oder späte Nickerchen können den Nachtschlaf stören. Grenze: kein Rat bei Schlafstörungen."], "platforms": [["Instagram", "TikTok"], ["Instagram", "TikTok", "Facebook", "YouTube"]]}, "dj-15": {"tip": ["", "Auch am Wochenende ungefähr zur gleichen Zeit aufstehen."], "evidence": ["", "Gut belegt: stark schwankende Schlafzeiten stören den Rhythmus („Social Jetlag“). Grenze: „kann durcheinanderbringen“, keine Gesundheitsfolgen nennen."], "platforms": [["Instagram", "TikTok"], ["Instagram", "TikTok", "Facebook", "YouTube"]]}, "dj-16": {"tip": ["", "Bewegung an einen festen Auslöser koppeln: Wenn ich den Laptop zuklappe, bewege ich mich drei Minuten."], "evidence": ["", "Gut belegt: Wenn-Dann-Pläne (Implementation Intentions) helfen bei der Umsetzung von Vorhaben. Grenze: kein Erfolgsversprechen."], "platforms": [["Instagram", "TikTok"], ["Instagram", "TikTok", "Facebook", "YouTube"]]}, "dj-17": {"tip": ["", "Mit fünf Kniebeugen anfangen. Der Start ist die Hürde."], "evidence": ["", "Verhaltenstipp (Einstiegshürde senken), plausibel. Grenze: keine."], "platforms": [["Instagram", "TikTok"], ["Instagram", "TikTok", "Facebook", "YouTube"]]}, "dj-18": {"tip": ["", "Bewegung an eine feste Gewohnheit koppeln, zum Beispiel eine Minute nach dem ersten Kaffee."], "evidence": ["", "Plausibel: Auslöser-Kopplung, verwandt mit Nr. 16. Grenze: kein Erfolgsversprechen."], "platforms": [["Instagram", "TikTok"], ["Instagram", "TikTok", "Facebook", "YouTube"]]}, "dj-19": {"tip": ["", "Regelmäßig auf einem Bein stehen, am Anfang neben einer Wand."], "evidence": ["", "Gut belegt: Gleichgewicht ist trainierbar. Im Video die Wand als Halt zeigen. Grenze: keine Aussagen zu Sturzprävention."], "platforms": [["Instagram", "TikTok"], ["Instagram", "TikTok", "Facebook", "YouTube"]]}, "dj-20": {"tip": ["", "Mindestens zweimal pro Woche Muskeltraining."], "evidence": ["", "Gut belegt: entspricht den WHO-Bewegungsempfehlungen (mindestens 2 Tage pro Woche muskelkräftigend). Quelle in Caption oder Notiz, nicht ins Video."], "platforms": [["Instagram", "TikTok"], ["Instagram", "TikTok", "Facebook", "YouTube"]]}, "dj-21": {"tip": ["", "Auch bei Kälte und Dunkelheit in Bewegung bleiben, lieber regelmäßig kleine Einheiten."], "evidence": ["", "Haltung der Marke, keine Studienaussage. Grenze: keine."], "platforms": [["Instagram", "TikTok"], ["Instagram", "TikTok", "Facebook", "YouTube"]]}, "dj-22": {"tip": ["", "Mehrere dünne Schichten statt einer dicken Jacke anziehen."], "evidence": ["", "Alltagswissen (Zwiebelprinzip), kein Beleg nötig. Grenze: keine."], "platforms": [["Instagram", "TikTok"], ["Instagram", "TikTok", "Facebook", "YouTube"]]}, "dj-23": {"tip": ["", "Rechtzeitig eine Schicht ausziehen, bevor die Kleidung nass geschwitzt ist."], "evidence": ["", "Plausibel: nasse Kleidung kühlt schneller aus. Grenze: keine Unterkühlungs- oder Gesundheitsaussagen."], "platforms": [["Instagram", "TikTok"], ["Instagram", "TikTok", "Facebook", "YouTube"]]}, "dj-24": {"tip": ["", "Per Wetter-App das beste Wetterfenster für den Spaziergang nutzen."], "evidence": ["", "Alltagstipp, kein Beleg nötig. Grenze: keine."], "platforms": [["Instagram", "TikTok"], ["Instagram", "TikTok", "Facebook", "YouTube"]]}, "dj-25": {"tip": ["", "Bei schlechtem Wetter drei Minuten drinnen bewegen: Kniebeugen, Rotation, Arme nach oben strecken."], "evidence": ["", "Beispielroutine, plausibel, kein Studienwert. Grenze: keine."], "platforms": [["Instagram", "TikTok"], ["Instagram", "TikTok", "Facebook", "YouTube"]]}, "dj-26": {"tip": ["", "Bewegung über den Tag verteilen, zum Beispiel dreimal zehn Minuten statt 30 am Stück."], "evidence": ["", "Gut belegt: auch kurze Einheiten zählen zur Gesamtbewegung (WHO). Grenze: keine Aussage, dass Verteilen gleichwertig ist."], "platforms": [["Instagram", "TikTok"], ["Instagram", "TikTok", "Facebook", "YouTube"]]}, "dj-27": {"tip": ["", "Beweglichkeit auch durch Krafttraining über einen großen, kontrollierten Bewegungsumfang trainieren."], "evidence": ["", "Mittel bis gut belegt: Krafttraining über große Bewegungsamplitude kann die Beweglichkeit verbessern. Quelle vor Dreh nachtragen. Grenze: „kann helfen“, nicht „besser als Dehnen“."], "platforms": [["Instagram", "TikTok"], ["Instagram", "TikTok", "Facebook", "YouTube"]]}, "dj-28": {"tip": ["", "Bewegung als festen Termin in den Kalender eintragen."], "evidence": ["", "Gut belegt: konkrete Planung erhöht die Umsetzung (Nähe zu Nr. 16). Grenze: kein Erfolgsversprechen."], "platforms": [["Instagram", "TikTok"], ["Instagram", "TikTok", "Facebook", "YouTube"]]}} }];
const applyDarkFixes = (c, prev) => { let n = c; DARK_SERIES_FIXES.filter(f => f.v > prev).forEach(f => { const fx = f.fixes[c.id]; if (!fx) return; Object.entries(fx).forEach(([k, [o, nw]]) => { if (JSON.stringify(n[k]) === JSON.stringify(o)) n = { ...n, [k]: nw }; }); }); return n; };
const darkSeriesSeed = () => DARK_SERIES_SEED.map(({ seedSince, ...p }) => normPiece({ world: 'JOGA', fn: 'DO', format: 'Freeshot', status: 'Idee', prodType: 'Neudreh', platforms: ['Instagram', 'TikTok', 'Facebook', 'YouTube'], publishDate: '', ...p, series: SERIES_DARK, created: '2026-10-08', updated: '2026-10-08' }));

/* ---------- Statement-Bibliothek (Nov 2026): 28 Statements in Olivers Stimme, eigenes Format „Statement“ ---------- */
// Feldzuordnung: Titel→title · erster Satz→hook · Sprechtext→speech · Dauer/Bildmaterial/Hinweise→scriptText · Einordnung/Quelle→evidence.
// Annahmen: Typ je Gruppe (A/B REACH, C ME, D/E DO), Audio Voice-over, Einstieg Move first. Alles im Piece änderbar.
const STATEMENT_SEED = [
 {
  "id": "st-01",
  "title": "DU BIST NICHT ZU ALT. DU HAST NUR AUFGEHÖRT.",
  "hook": "Du bist nicht zu alt.",
  "speech": "Du bist nicht zu alt. Du hast nur aufgehört. Aufgehört, in die Hocke zu gehen, zu springen, dich auf dem Boden zu bewegen. Irgendwann fühlt sich das fremd an. Klar verändert sich der Körper mit dem Alter. Aber längst nicht alles, was wir aufs Alter schieben, liegt am Alter. Manches haben wir einfach verlernt.",
  "scriptText": "Dauer: ca. 20–25 Sekunden. Bildmaterial: Hocke, Sprünge, Balance, Bodenbewegungen.\n\nALTER-HINWEIS: Alter als Hook oder Verlustangst-nah, kollidiert mit den JOGA_BRAIN-Regeln. Vor Dreh entscheiden.",
  "evidence": "Einordnung: Bewusst provokante Hook. Altersbedingte Einschränkungen sind real; viele Fähigkeiten bleiben jedoch trainierbar.",
  "status": "Skript fertig",
  "fn": "REACH"
 },
 {
  "id": "st-02",
  "title": "DEIN FITNESSSTUDIO KANN DICH NICHT RETTEN.",
  "hook": "Das Studio kann dich nicht retten.",
  "speech": "Das Studio kann dich nicht retten. Du gehst vielleicht zwei, drei Mal die Woche hin, meistens mit Überwindung. Oft lässt man es aus, weil der Schritt dahin einfach zu groß ist. Bau Bewegung in deinen Alltag ein. Stündlich, minütlich. Mach aus jeder Situation deine Bewegungssituation.",
  "scriptText": "Dauer: ca. 20 Sekunden. Bildmaterial: Mobility, Alltag, dynamische Bewegungsfolgen.",
  "evidence": "Einordnung: Regelmäßiges Training ist gesundheitlich wertvoll. Zusätzliche Alltagsbewegung und weniger langes Sitzen sind ebenfalls sinnvoll.",
  "status": "Skript fertig",
  "fn": "REACH"
 },
 {
  "id": "st-03",
  "title": "ICH WILL MIT 70 NICHT JÜNGER AUSSEHEN.",
  "hook": "Ich will mit 70 nicht jünger aussehen.",
  "speech": "Ich will mit 70 nicht jünger aussehen. Ich will mit 70 noch vom Boden aufstehen. Mich bücken, balancieren, vielleicht sogar springen. Mein Leben soll nicht kleiner werden, nur weil mein Körper weniger kann. Deshalb bewege ich mich heute. Für alles, was ich später noch erleben will.",
  "scriptText": "Dauer: ca. 25 Sekunden. Bildmaterial: Bodenaufstehen, Balance, anspruchsvolle Flows.\n\nSELBST SPRECHEN: persönliche Ich-Aussage, frei einsprechen und Platzhalter durch eigenes Beispiel ersetzen.\nALTER-HINWEIS: Alter als Hook oder Verlustangst-nah, kollidiert mit den JOGA_BRAIN-Regeln. Vor Dreh entscheiden.",
  "evidence": "Einordnung: Persönliches Statement über körperliche Selbstständigkeit im Alter.",
  "status": "Idee",
  "fn": "REACH"
 },
 {
  "id": "st-04",
  "title": "DU BRAUCHST KEINEN SIXPACK.",
  "hook": "Du brauchst keinen Sixpack.",
  "speech": "Du brauchst keinen Sixpack. Kannst du haben, keine Frage. Aber der kommt nicht allein vom Training. Wichtig ist, dass du dir Beweglichkeit antrainierst. Beweglichkeit jetzt, im Alter und fürs Alter. Das ist das Entscheidende, um gut durchs Leben zu gehen.",
  "scriptText": "Dauer: ca. 20 Sekunden. Bildmaterial: Kraft, Balance, Körperkontrolle.",
  "evidence": "Einordnung: Funktionelle Fähigkeiten statt rein ästhetischer Fitnessziele.",
  "status": "Skript fertig",
  "fn": "REACH"
 },
 {
  "id": "st-05",
  "title": "BEWEGLICHKEIT IST KEIN TALENT.",
  "hook": "Du musst nicht beweglich sein, um anzufangen.",
  "speech": "Du musst nicht beweglich sein, um anzufangen. Das ist, als würdest du sagen: Ich geh erst schwimmen, wenn ich schwimmen kann. Beweglichkeit kannst du trainieren. Fang da an, wo du bist. Nicht da, wo irgendein Fitness-Influencer schon steht.",
  "scriptText": "Dauer: ca. 20 Sekunden. Bildmaterial: Einfache und anspruchsvolle Varianten einer Bewegung.",
  "evidence": "Einordnung: Beweglichkeit lässt sich trainieren, auch wenn individuelle Voraussetzungen unterschiedlich sind.",
  "status": "Skript fertig",
  "fn": "REACH"
 },
 {
  "id": "st-06",
  "title": "WER HAT EIGENTLICH BESCHLOSSEN, DASS ERWACHSENE NICHT MEHR SPIELEN?",
  "hook": "Wer hat eigentlich beschlossen, dass Erwachsene nicht mehr spielen?",
  "speech": "Wer hat eigentlich beschlossen, dass Erwachsene nicht mehr spielen? Kinder springen, rennen, klettern, probieren was aus. Und wir? Zählen Wiederholungen, Schritte und Kalorien. Spiel doch mal wieder. Ganz ohne Leistungsnachweis.",
  "scriptText": "Dauer: ca. 25 Sekunden. Bildmaterial: Sprünge, spielerische Flows, kreative Übergänge.",
  "evidence": "Einordnung: Markenstatement über Bewegungsfreude.",
  "status": "Skript fertig",
  "fn": "REACH"
 },
 {
  "id": "st-07",
  "title": "1,8 MILLIARDEN MENSCHEN BEWEGEN SICH ZU WENIG.",
  "hook": "1,8 Milliarden Erwachsene.",
  "speech": "1,8 Milliarden Erwachsene. So viele haben sich laut WHO im Jahr 2022 nicht ausreichend bewegt. Fast jeder Dritte. Und da geht es nicht um Marathon oder Extremsport, sondern um ganz normale Bewegung im Alltag. Unser größtes Fitnessproblem ist vielleicht gar nicht, dass wir zu wenig trainieren. Wir bewegen uns insgesamt zu wenig.",
  "scriptText": "Dauer: ca. 25 Sekunden. Bildmaterial: Einfache Mobility-Routine, Spaziergang, Ganzkörperbewegung.",
  "evidence": "Quelle: WHO, 2024. Weltweite Schätzung für 2022: rund 31 % der Erwachsenen erreichten die empfohlenen Aktivitätswerte nicht.",
  "status": "Skript fertig",
  "fn": "REACH"
 },
 {
  "id": "st-08",
  "title": "150 MINUTEN. DAS IST DIE ZAHL.",
  "hook": "150 Minuten.",
  "speech": "150 Minuten. So viel moderate Ausdauerbewegung pro Woche empfiehlt die WHO Erwachsenen mindestens. Klingt viel? Sind im Schnitt gut 21 Minuten am Tag. Dafür musst du nicht ins Studio. Gehen, Radfahren, Tanzen zählt auch. Such dir was aus, das dir Spaß macht.",
  "scriptText": "Dauer: ca. 20 Sekunden. Bildmaterial: Gehen, Mobility, dynamische Alltagsbewegung.",
  "evidence": "Quelle: WHO-Leitlinien 2020. Zusätzlich wird muskelkräftigende Aktivität an mindestens zwei Tagen empfohlen.",
  "status": "Skript fertig",
  "fn": "REACH"
 },
 {
  "id": "st-09",
  "title": "DEIN KÖRPER KENNT KEINE ZEHN-MINUTEN-GRENZE.",
  "hook": "Du hast nur fünf Minuten?",
  "speech": "Du hast nur fünf Minuten? Dann beweg dich fünf Minuten. Früher mussten Einheiten mindestens zehn Minuten dauern, damit sie bei bestimmten Empfehlungen mitzählen. Die aktuellen WHO-Empfehlungen haben diese Mindestdauer nicht mehr. Jede Bewegung zählt. Also warte nicht auf die perfekte Stunde.",
  "scriptText": "Dauer: ca. 20 Sekunden. Bildmaterial: Kurze Bewegungssequenzen, Morning Moves.",
  "evidence": "Quelle: WHO-Leitlinien 2020.",
  "status": "Skript fertig",
  "fn": "REACH"
 },
 {
  "id": "st-10",
  "title": "TRAINIERST DU EIGENTLICH DEIN GLEICHGEWICHT?",
  "hook": "Arme, Beine, vielleicht der Bauch: Das trainierst du.",
  "speech": "Arme, Beine, vielleicht der Bauch: Das trainierst du. Aber wann hast du zuletzt dein Gleichgewicht trainiert? Gerade im höheren Alter wird Balance wichtiger. Nicht für irgendeine Pose, sondern damit du sicher stehst und gehst. Balance ist keine Nebensache.",
  "scriptText": "Dauer: ca. 20 Sekunden. Bildmaterial: Einbeinstand, Balance-Übergänge.",
  "evidence": "Quelle: CDC-Bewegungsempfehlungen für ältere Erwachsene.",
  "status": "Skript fertig",
  "fn": "REACH"
 },
 {
  "id": "st-11",
  "title": "BEWEGUNG KANN MEHR ALS KALORIEN VERBRENNEN.",
  "hook": "Beim Sport reden wir dauernd über Kalorien.",
  "speech": "Beim Sport reden wir dauernd über Kalorien. Dabei kann Bewegung viel mehr. Sie kann den Schlaf verbessern, Ängste verringern und den Blutdruck günstig beeinflussen. Langfristig kann sie außerdem das Risiko für verschiedene chronische Erkrankungen senken. Miss Bewegung nicht nur daran, was sie verbrennt, sondern daran, was sie dir gibt.",
  "scriptText": "Dauer: ca. 25 Sekunden. Bildmaterial: Flow, Spaziergang, ruhigere Bewegung.",
  "evidence": "Quelle: CDC, Health Benefits of Physical Activity.",
  "status": "Skript fertig",
  "fn": "REACH"
 },
 {
  "id": "st-12",
  "title": "KRAFTTRAINING IST NICHT NUR FÜR MUSKELN DA.",
  "hook": "Krafttraining ist nicht nur für den Spiegel.",
  "speech": "Krafttraining ist nicht nur für den Spiegel. Es hilft dir beim Aufstehen, beim Tragen, beim Treppensteigen. Kurz: Du bleibst selbstständig. Die WHO empfiehlt Erwachsenen mindestens zweimal pro Woche muskelkräftige Aktivität. Nicht für den perfekten Bizeps. Für einen Körper, auf den du dich verlassen kannst.",
  "scriptText": "Dauer: ca. 20 Sekunden. Bildmaterial: Bodyweight, Stützpositionen, kontrollierte Übergänge.",
  "evidence": "Quelle: WHO-Leitlinien 2020.",
  "status": "Skript fertig",
  "fn": "REACH"
 },
 {
  "id": "st-13",
  "title": "DEIN GEBURTSDATUM IST KEIN TRAININGSPLAN.",
  "hook": "Dein Geburtsdatum ist kein Trainingsplan.",
  "speech": "Dein Geburtsdatum ist kein Trainingsplan. Nur weil du 40, 50 oder 60 wirst, musst du nicht aufhören, Neues auszuprobieren. Der Körper verändert sich, klar. Aber er bleibt anpassungsfähig. Du musst nicht mehr trainieren wie mit 20. Aber probier weiter was aus.",
  "scriptText": "Dauer: ca. 20 Sekunden. Bildmaterial: Anspruchsvoller Flow, Balance, Kraft.\n\nALTER-HINWEIS: Alter als Hook oder Verlustangst-nah, kollidiert mit den JOGA_BRAIN-Regeln. Vor Dreh entscheiden.",
  "evidence": "",
  "status": "Skript fertig",
  "fn": "ME"
 },
 {
  "id": "st-14",
  "title": "DIE WICHTIGSTE KRAFT SIEHT MAN NICHT IM SPIEGEL.",
  "hook": "Die wichtigste Kraft siehst du nicht im Spiegel.",
  "speech": "Die wichtigste Kraft siehst du nicht im Spiegel. Du merkst sie, wenn du vom Boden aufstehst. Wenn du eine schwere Tasche trägst. Wenn du dich abfangen kannst. Muskeln sehen gut aus. Wichtiger ist, was du mit ihnen kannst.",
  "scriptText": "Dauer: ca. 20 Sekunden. Bildmaterial: Aufstehen vom Boden, tiefe Hocke, Stützbewegungen.",
  "evidence": "",
  "status": "Skript fertig",
  "fn": "ME"
 },
 {
  "id": "st-15",
  "title": "ICH TRAINIERE NICHT FÜR DEN SOMMER.",
  "hook": "Ich trainiere nicht für den Sommer.",
  "speech": "Ich trainiere nicht für den Sommer. Nicht für den Strandurlaub, nicht für ein Vorher-nachher-Foto. Ich trainiere für die nächsten 20 Jahre. Für Reisen, für Bewegung, für Selbstständigkeit.",
  "scriptText": "Dauer: ca. 20 Sekunden. Bildmaterial: Ganzkörperflow, ruhige und kräftige Bewegungen.\n\nSELBST SPRECHEN: persönliche Ich-Aussage, frei einsprechen und Platzhalter durch eigenes Beispiel ersetzen.",
  "evidence": "",
  "status": "Idee",
  "fn": "ME"
 },
 {
  "id": "st-16",
  "title": "ALT WERDEN IST KEIN GRUND, KLEINER ZU DENKEN.",
  "hook": "Beim Älterwerden reden wir ständig darüber, was irgendwann nicht mehr geht.",
  "speech": "Beim Älterwerden reden wir ständig darüber, was irgendwann nicht mehr geht. Warum nicht darüber, was wir noch lernen können? Eine neue Bewegung, eine neue Fähigkeit. Ich muss nicht alles können. Aber ich bleibe neugierig. Auch körperlich.",
  "scriptText": "Dauer: ca. 20 Sekunden. Bildmaterial: Anspruchsvolle Yoga-Skills, Handstand, Balance.\n\nSELBST SPRECHEN: persönliche Ich-Aussage, frei einsprechen und Platzhalter durch eigenes Beispiel ersetzen.\nALTER-HINWEIS: Alter als Hook oder Verlustangst-nah, kollidiert mit den JOGA_BRAIN-Regeln. Vor Dreh entscheiden.",
  "evidence": "",
  "status": "Idee",
  "fn": "ME"
 },
 {
  "id": "st-17",
  "title": "DU MUSST DICH NICHT FERTIG MACHEN.",
  "hook": "Du musst dich beim Sport nicht jedes Mal fertigmachen.",
  "speech": "Du musst dich beim Sport nicht jedes Mal fertigmachen. Nicht jede Bewegung braucht Schweiß, Muskelkater oder einen neuen Rekord. Manchmal reichen ein paar Minuten, und dein Körper ist wieder in Bewegung. Nicht jede Bewegung muss ein Workout werden.",
  "scriptText": "Dauer: ca. 20 Sekunden. Bildmaterial: Sanfte Mobility, entspannter Flow, Morning Moves.",
  "evidence": "",
  "status": "Skript fertig",
  "fn": "DO"
 },
 {
  "id": "st-18",
  "title": "DEIN KOPF HAT FEIERABEND. DEIN KÖRPER NOCH NICHT.",
  "hook": "Acht Stunden gearbeitet, Kopf voll, Akku leer.",
  "speech": "Acht Stunden gearbeitet, Kopf voll, Akku leer. Und jetzt noch Sport? Musst du nicht. Beweg dich einfach ein bisschen. Ein paar Schritte, ein paar Drehungen, bisschen Mobility. Kein Pflichtprogramm. Damit auch dein Körper Feierabend machen kann.",
  "scriptText": "Dauer: ca. 20 Sekunden. Bildmaterial: Abendroutine, Stretching, ruhiger Flow.",
  "evidence": "",
  "status": "Skript fertig",
  "fn": "DO"
 },
 {
  "id": "st-19",
  "title": "MOTIVATION IST ÜBERSCHÄTZT.",
  "hook": "Motivation ist überschätzt?",
  "speech": "Motivation ist überschätzt? Mal so, mal so. Ich bin auch nicht immer motiviert. Aber dann hilft nur: einfach machen. Nicht lange nachdenken. Eine Bewegung nachmachen, die du bei mir gesehen hast, Video raussuchen, bewegen. Überall, jederzeit. Dafür musst du nicht ins Studio.",
  "scriptText": "Dauer: ca. 20 Sekunden. Bildmaterial: Wiederkehrende Morning-Moves-Sequenzen.",
  "evidence": "",
  "status": "Skript fertig",
  "fn": "DO"
 },
 {
  "id": "st-20",
  "title": "DEIN KÖRPER IST KEIN PROJEKT MIT ABGABETERMIN.",
  "hook": "Dein Körper ist kein Projekt mit Abgabetermin.",
  "speech": "Dein Körper ist kein Projekt mit Abgabetermin. Du musst nicht in zwölf Wochen ein neuer Mensch sein. Du darfst langsam besser werden, Pausen machen und Bewegung einfach genießen. Im besten Fall begleitet sie dich ein Leben lang, nicht zwölf Wochen.",
  "scriptText": "Dauer: ca. 25 Sekunden. Bildmaterial: Unterschiedliche Flows, Alltag, kleine Fortschritte.",
  "evidence": "",
  "status": "Skript fertig",
  "fn": "DO"
 },
 {
  "id": "st-21",
  "title": "DIE BESTE BEWEGUNG IST DIE, DIE DU WIRKLICH MACHST.",
  "hook": "Die beste Bewegung ist die, die du wirklich machst.",
  "speech": "Die beste Bewegung ist die, die du wirklich machst. Deshalb gibt es bei mir einfache Einheiten. Klar, hier und da auch mal eine Challenge, man soll sich ja auch herausfordern. Aber im Idealfall bewegst du dich einfach. Wie es dir Spaß macht, wie es dir in den Sinn kommt. Nur nicht dauernd sitzen oder rumliegen. Nimm meine Videos als Inspiration.",
  "scriptText": "Dauer: ca. 20 Sekunden. Bildmaterial: Unterschiedliche JOGA-Flows, einfache Alltagsbewegungen.",
  "evidence": "Einordnung: Regelmäßigkeit und langfristige Umsetzbarkeit sind zentrale Faktoren. Die beste Trainingsform hängt zusätzlich vom jeweiligen Gesundheitsziel ab.",
  "status": "Skript fertig",
  "fn": "DO"
 },
 {
  "id": "st-22",
  "title": "BEWEGUNG KANN DEINE STIMMUNG VERÄNDERN.",
  "hook": "Manchmal ist nicht der Körper das Hindernis, sondern der Kopf.",
  "speech": "Manchmal ist nicht der Körper das Hindernis, sondern der Kopf. Da kann Bewegung helfen. Eine große Auswertung mit über 14.000 Menschen zeigt: Gehen, Joggen, Yoga und Krafttraining können depressive Symptome lindern. Bewegung löst nicht jedes Problem. Aber sie kann mehr verändern als nur deine Fitness.",
  "scriptText": "Dauer: ca. 25 Sekunden. Bildmaterial: Gehen, ruhige Flows, Mobility.",
  "evidence": "Quelle: Noetel et al., BMJ 2024, 218 randomisierte Studien mit 14.170 Teilnehmenden. Die Evidenzsicherheit war überwiegend niedrig bis sehr niedrig.",
  "status": "Skript fertig",
  "fn": "DO"
 },
 {
  "id": "st-23",
  "title": "TANZEN IST ERNSTHAFTE BEWEGUNG.",
  "hook": "Du denkst, Tanzen ist kein richtiges Training?",
  "speech": "Du denkst, Tanzen ist kein richtiges Training? Dann unterschätzt du, was da passiert. Du bewegst dich, koordinierst deinen Körper, reagierst auf Rhythmus. Und hast vielleicht sogar Spaß. In einer großen Analyse zeigte Tanzen vielversprechende Effekte auf depressive Symptome. Wir müssen Bewegung nicht immer so verdammt ernst nehmen.",
  "scriptText": "Dauer: ca. 20 Sekunden. Bildmaterial: Spielerische Flows, rhythmische Bewegungen.",
  "evidence": "Quelle: BMJ 2024. Der besonders große geschätzte Effekt des Tanzens beruht auf einer kleinen Datenbasis und ist entsprechend unsicher.",
  "status": "Skript fertig",
  "fn": "DO"
 },
 {
  "id": "st-24",
  "title": "DEIN GEHIRN WILL AUCH TRAINIEREN.",
  "hook": "Dein Gehirn will auch trainieren.",
  "speech": "Dein Gehirn will auch trainieren. Und dafür brauchst du kein Kreuzworträtsel. Lern eine neue Bewegung. Balance halten, Arme und Beine anders koordinieren, eine Abfolge merken. Dann arbeitet nicht nur dein Körper, sondern auch dein Kopf.",
  "scriptText": "Dauer: ca. 20 Sekunden. Bildmaterial: Koordination, Balance, ungewohnte Bewegungsübergänge.",
  "evidence": "Einordnung: Motorisches Lernen beansprucht neuronale Lernprozesse. Ein allgemeiner kognitiver Nutzen jeder beliebigen Übung ist damit nicht automatisch belegt.",
  "status": "Skript fertig",
  "fn": "DO"
 },
 {
  "id": "st-25",
  "title": "KRAFTTRAINING IST AUCH KOPFSACHE.",
  "hook": "Beim Krafttraining geht es nicht nur um Muskelaufbau.",
  "speech": "Beim Krafttraining geht es nicht nur um Muskelaufbau. Du lernst, Bewegungen zu kontrollieren, Kraft gezielt einzusetzen und deinen Körper besser zu koordinieren. Dazu gibt es wissenschaftliche Hinweise, dass Krafttraining auch depressive Symptome lindern kann. Ein starker Körper ist also nicht die einzige gute Nachricht.",
  "scriptText": "Dauer: ca. 20 Sekunden. Bildmaterial: Stützpositionen, kontrollierte Kraftübungen, Balance.",
  "evidence": "Quelle: BMJ 2024. Die Analyse berichtet positive Effekte von Krafttraining auf depressive Symptome.",
  "status": "Skript fertig",
  "fn": "DO"
 },
 {
  "id": "st-26",
  "title": "DU MUSST NICHT IMMER MEHR MACHEN.",
  "hook": "Schneller.",
  "speech": "Schneller. Härter. Mehr. So klingt ein Großteil von dem, was wir heute Fitness nennen. Aber dein Körper braucht nicht dauernd die nächste Herausforderung. Manchmal braucht er Ruhe, langsame Bewegung und einen Moment, in dem du wieder bewusst atmest. Nicht jede Bewegung muss dich auspowern. Manche darf dich einfach runterbringen.",
  "scriptText": "Dauer: ca. 20 Sekunden. Bildmaterial: Yin-Flow, Atembewegungen, langsame Mobilität.",
  "evidence": "Einordnung: Entspannungsverfahren und langsame Atmung können kurzfristig Stressreaktionen beeinflussen.",
  "status": "Skript fertig",
  "fn": "DO"
 },
 {
  "id": "st-27",
  "title": "DEPRESSION IST KEIN FITNESSPROBLEM.",
  "hook": "Depression ist kein Fitnessproblem.",
  "speech": "Depression ist kein Fitnessproblem. Und niemand muss sich anhören, er solle einfach nur mehr Sport machen. Aber Bewegung kann Teil der Behandlung sein. Studien zeigen, dass verschiedene Bewegungsformen depressive Symptome lindern können. Kein Vorwurf, keine Wunderheilung. Sondern eine zusätzliche Möglichkeit, die helfen kann.",
  "scriptText": "Dauer: ca. 25 Sekunden. Bildmaterial: Ruhiges Talking-Head-Statement, sanfte Bewegung.\n\nERNSTES THEMA: ruhig sprechen, kein Humor, vor Dreh selbst prüfen.",
  "evidence": "Quelle: BMJ 2024. Bewegung kann therapeutisch unterstützen, ersetzt aber nicht pauschal eine individuell notwendige medizinische oder psychotherapeutische Behandlung.",
  "status": "Skript fertig",
  "fn": "DO"
 },
 {
  "id": "st-28",
  "title": "DIE BESTE BEWEGUNG HAT KEINEN NAMEN.",
  "hook": "Die beste Bewegung hat keinen Namen.",
  "speech": "Die beste Bewegung hat keinen Namen. Oder doch? Oliver ist ein Name, Mensch ist keiner, das ist eine Gattung. Bewegung auch. Egal, wie du dich bewegst: Es bleibt Bewegung. Und sie ist genau dann richtig für dich, wenn du sie ausführst.",
  "scriptText": "Dauer: ca. 20 Sekunden. Bildmaterial: Unterschiedliche JOGA-Formate, Yoga, Pilates, freie Bewegung.",
  "evidence": "Einordnung: JOGA-Markenstatement. Unterschiedliche Trainingsformen haben je nach Ziel unterschiedliche Vorteile.",
  "status": "Skript fertig",
  "fn": "DO"
 }
];
const statementSeed = () => STATEMENT_SEED.map(p => normPiece({ world: 'JOGA', format: 'Statement', prodType: 'Neudreh', entry: 'Move first', audio: 'Voice-over', platforms: ['Instagram', 'TikTok', 'YouTube'], publishDate: '', ...p, created: '2026-11-13', updated: '2026-11-13' }));

/* ---- Extras-Ideen (Nov 2026): Ehrlich-Freitag (nur echte Zahlen/Erlebnisse, Gefühl ergänzt Oli selbst) und Unterwegs (immer dieselben 5 Moves, der Ort trägt einen Dreh) ---- */
const UW_MOVES = 'Immer dieselben 5 Moves: 1. Hopps 2. Bodywave 3. Arm-Twist vor der Brust 4. Rotation 5. Qi-Squats. Jeder Move an einem anderen Ort, 3–4 Sek. pro Ort, Text im Bild: Move + Ort + laufende Ortsnummer. Keine erkennbaren Gesichter von Fremden, Abstand zu Bahnsteigkanten und Straßen.';
const EXTRA_SEED = [
  { id: 'xf-01', world: 'OLI', format: 'Ehrlich-Freitag', title: 'ICH SCHAFFE ES NICHT OHNE HAND.', hook: '9 von 10 Punkten. Mehr geht bei mir nicht.', scriptText: 'Echte Grundlage: Aufstehtest vom Boden, eine Hand gebraucht (Reel 19.11.).\n\n0–3 Sek.: Du sitzt im Schneidersitz. Text: „Ich schaffe es nicht ohne Hand.“\n3–12 Sek.: Versuch, Hand geht runter. „Neun Punkte. Seit Wochen.“\n12–25 Sek.: Was du dagegen übst (2 Moves zeigen) und [HIER FEHLT: wie es sich anfühlt, es nicht zu schaffen].\nSchluss: „Nächsten Freitag sag ich dir, ob es geklappt hat.“' },
  { id: 'xf-02', world: 'OLI', format: 'Ehrlich-Freitag', title: '20.000 VIEWS. 4 FOLLOWER.', hook: '20.000 Leute haben es gesehen. Vier sind geblieben.', scriptText: 'Echte Grundlage: TikTok „Longevity Flow“ (11.07.), 3:38 Min. lang, Ø 4,9 Sek. angeschaut, 0,1 % bis zum Ende, 4 neue Follower.\n\n0–3 Sek.: Zahl im Bild „20.000 Views. 4 Follower.“\n3–15 Sek.: „Dreieinhalb Minuten auf der Wiese. Die meisten waren nach fünf Sekunden weg.“\n15–25 Sek.: [HIER FEHLT: was du daraus gelernt hast, in deinen Worten]\nSchluss: „Deshalb sind meine Videos jetzt kurz. Wie dieses.“' },
  { id: 'xf-03', world: 'OLI', format: 'Ehrlich-Freitag', title: '272.000 VIEWS. DANN 55.', hook: 'Dasselbe Video. Zweimal gepostet.', scriptText: 'Echte Grundlage: „Die geilste Bewegungsroutine der Welt“, Facebook 27.08.: 271.966 Views. Im November erneut gepostet: 55 bis 515 Views.\n\n0–3 Sek.: Text „272.000 Views.“ Schnitt: „55.“\n3–15 Sek.: „Ich dachte, was einmal läuft, läuft wieder. Falsch.“\n15–25 Sek.: [HIER FEHLT: wie du dich gefühlt hast]\nSchluss: „Seitdem gibt’s nur noch Neues.“' },
  { id: 'xf-04', world: 'OLI', format: 'Ehrlich-Freitag', title: 'DIE APP HAT DOPPELT GEPOSTET.', hook: 'Ich hab mir Hilfe geholt. Die Hilfe hat alles zweimal gepostet.', scriptText: 'Echte Grundlage: Eine Posting-App hat ein Reel auf Instagram und YouTube doppelt veröffentlicht (18.11.), du hast den Doppelpost gelöscht und die App abgestellt.\n\n0–3 Sek.: Handy in der Hand, ungläubiger Blick. Text „Zweimal gepostet.“\n3–20 Sek.: Kurz erzählen, was passiert ist. [HIER FEHLT: deine Reaktion in einem Satz]\nSchluss: „Manche Sachen macht man besser selbst. Bewegung zum Beispiel.“' },
  { id: 'xf-05', world: 'OLI', format: 'Ehrlich-Freitag', title: 'KOPFSTAND? NUR AN DER WAND.', hook: 'Freihändig schaffe ich ihn nicht.', scriptText: 'Echte Grundlage: Dein Kopfstand klappt nur an der Wand.\n\n0–3 Sek.: Du stehst vor der Wand. Text „Freihändig? Keine Chance.“\n3–15 Sek.: Kopfstand an der Wand, dann Versuch weg von der Wand, Abbruch.\n15–25 Sek.: [HIER FEHLT: seit wann du übst und was dich trotzdem dranbleiben lässt]\nSchluss: „Die Wand bleibt. Vorerst.“' },
  { id: 'xf-06', world: 'OLI', format: 'Ehrlich-Freitag', title: 'SEIT MÄRZ. 1.500 FOLLOWER.', hook: 'Andere haben 30.000. Ich hab 1.500.', scriptText: 'Echte Grundlage: Du postest seit März, Instagram ca. 1.500 Follower, vergleichbare Accounts 30–40k.\n\n0–3 Sek.: Text „Seit März. 1.500 Follower.“\n3–20 Sek.: [HIER FEHLT: was dich frustriert und warum du trotzdem weitermachst, in deinen Worten]\nSchluss: „Wenn du einer von den 1.500 bist: danke. Wenn nicht: Folgen kostet nichts.“' },
  { id: 'xf-07', world: 'OLI', format: 'Ehrlich-Freitag', title: 'EIN KARUSSELL. 81 LEUTE.', hook: 'Auf Facebook 543.000 Views. Auf Instagram 81.', scriptText: 'Echte Grundlage: Aus dem Facebook-Hit (543.180 Views) ein Instagram-Karussell gemacht (18.11.): 81 erreichte Konten, 0 Shares.\n\n0–3 Sek.: Text „543.000“ – Schnitt – „81“.\n3–20 Sek.: „Gleicher Satz, andere Plattform. Instagram wollte es nicht.“ [HIER FEHLT: dein Kommentar]\nSchluss: „Ich probier’s weiter. Hier.“' },
  { id: 'uw-01', world: 'JOGA', format: 'Unterwegs', title: 'UNTERWEGS: HAFEN', hook: '5 Moves. 5 Orte. Hafen.', scriptText: UW_MOVES + '\n\nOrte: Landungsbrücken · Fähranleger · Treppe zur Elbe · Geländer am Wasser · Bank.\nDreh: Schiffe oder Wasser im Hintergrund, Ortsnummern 1–5.' },
  { id: 'uw-02', world: 'JOGA', format: 'Unterwegs', title: 'UNTERWEGS: EINKAUF', hook: 'Einkauf dauert 20 Minuten. Das hier 20 Sekunden.', scriptText: UW_MOVES + '\n\nOrte: Supermarkt-Parkplatz · neben dem Einkaufswagen · am offenen Kofferraum · Fahrradständer · Ampel auf dem Heimweg.\nDreh: Einkaufstüten im Bild, die Pointe ist der Alltag.' },
  { id: 'uw-03', world: 'JOGA', format: 'Unterwegs', title: 'UNTERWEGS: WARTEN', hook: 'Du wartest sowieso.', scriptText: UW_MOVES + '\n\nOrte: Bahnsteig (mit Abstand zur Kante) · Bushaltestelle · U-Bahn-Treppe · Bahnhofsvorplatz · vor der Arztpraxis oder dem Amt (ohne Schild im Bild).\nDreh: eingeblendete Wartezeit pro Ort („Bus kommt in 4 Min.“).' },
  { id: 'uw-04', world: 'JOGA', format: 'Unterwegs', title: 'UNTERWEGS: AUTO', hook: 'Wer fährt, sitzt. Deshalb das.', scriptText: UW_MOVES + '\n\nOrte: Tankstelle beim Tanken · Raststätte · Parkhaus · Parkplatz vor dem Büro · Garageneinfahrt.\nDreh: Autotür offen, Schlüssel in der Hand, dann Moves.' },
  { id: 'uw-05', world: 'JOGA', format: 'Unterwegs', title: 'UNTERWEGS: SCHIETWETTER', hook: 'Hamburg. Regen. Keine Ausrede.', scriptText: UW_MOVES + '\n\nOrte: im Regen auf dem Gehweg · unter einer Brücke · mit Schirm · im Hauseingang · Wind am Wasser.\nDreh: nur bei echtem Regen; rutschige Flächen meiden, Hopps kleiner machen.' },
  { id: 'uw-06', world: 'JOGA', format: 'Unterwegs', title: 'UNTERWEGS: FRÜH UM 7', hook: 'Bevor der Kaffee fertig ist.', scriptText: UW_MOVES + '\n\nOrte: Haustür · leere Straße · vor dem Bäcker · Park · Treppe zurück nach Hause.\nDreh: Morgenlicht, Uhrzeit im Bild (7:02, 7:05 …).' },
];
const extraSeed = () => EXTRA_SEED.map(p => normPiece({ fn: p.format === 'Unterwegs' ? 'REACH' : 'ME', prodType: 'Neudreh', status: 'Idee', entry: p.format === 'Unterwegs' ? 'Move first' : 'Face first', audio: p.format === 'Unterwegs' ? 'Silent/Musik' : 'On-Cam', platforms: ['Instagram', 'TikTok', 'Facebook'], publishDate: '', src: 'Content-Zyklus 1', ...p, created: '2026-11-21', updated: '2026-11-21' }));
// Zyklus 1: vollständige Pieces (Briefing, Shots, Hooks, Caption) für Serie 1, Platzhalter Serie 2/3, Oli geht 56-Themen, Opa-Folgen 1–6. Öffnen aus CONTENT → Tage.
const CZ1_SEED = [{"id": "cz1-s1-1", "world": "JOGA", "fn": "REACH", "format": "Serie: Mit 70 noch können", "series": "Mit 70 noch können", "title": "MIT 70 NOCH KÖNNEN · TEIL 1: OHNE HÄNDE VOM BODEN HOCHKOMMEN", "hook": "Wenn du mit 70 noch ohne Hände vom Boden hochkommen willst. Teil 1 von 7.", "variants": "FB: Wenn du mit 70 noch ohne Hände vom Boden hochkommen willst. Teil 1 von 7. | IG: Kommst du noch ohne Hände vom Boden hoch? Mit 56 trainiere ich das so. Schaffst du alle 3? | TT: Mit 70 noch können. Teil 1 von 7: Vom Boden hochkommen.", "scriptText": "DREH: Wohnzimmer, Matte, gleiches Outfit für alle 7 Teile, eine Einstellung. Nur Musik, keine Sprache. Alle 7 Teile vorab drehen und schneiden, bevor Teil 1 online geht.\n\nAUFBAU (30–45 Sek.): 0–3 Sek. Hook im Bild + „Teil 1 von 7“. Dann die Übungen, jede mit Nummer und Dosis im Bild. Endbild: Ankündigung des nächsten Teils + „Speichern“.\n\nHOOK PRO PLATTFORM (gleicher Schnitt, nur der Text oben wechselt):\n• Facebook: Wenn du mit 70 noch ohne Hände vom Boden hochkommen willst. Teil 1 von 7.\n• Instagram: Kommst du noch ohne Hände vom Boden hoch? Mit 56 trainiere ich das so. Schaffst du alle 3?\n• TikTok: Mit 70 noch können. Teil 1 von 7: Vom Boden hochkommen.\n\n", "shots": [{"id": "cz1-s1-1-s1", "camera": "Handy auf Stativ, hochkant, Ganzkörper", "action": "Fähigkeit zeigen: aus dem Schneidersitz aufstehen", "speech": "", "onscreen": "TEIL 1 VON 7", "onscreenRequired": true, "audio": "Musik", "dur": "3 s", "note": ""}, {"id": "cz1-s1-1-s2", "camera": "Handy auf Stativ, hochkant, Ganzkörper", "action": "Tiefe Hocke", "speech": "", "onscreen": "1. TIEFE HOCKE · 30 SEK.", "onscreenRequired": true, "audio": "Musik", "dur": "5–7 s", "note": ""}, {"id": "cz1-s1-1-s3", "camera": "Handy auf Stativ, hochkant, Ganzkörper", "action": "Aus dem Kniestand aufstehen", "speech": "", "onscreen": "2. AUS DEM KNIESTAND AUFSTEHEN · 5X JE SEITE", "onscreenRequired": true, "audio": "Musik", "dur": "5–7 s", "note": ""}, {"id": "cz1-s1-1-s4", "camera": "Handy auf Stativ, hochkant, Ganzkörper", "action": "Becken heben", "speech": "", "onscreen": "3. BECKEN HEBEN · 10X", "onscreenRequired": true, "audio": "Musik", "dur": "5–7 s", "note": ""}, {"id": "cz1-s1-1-s5", "camera": "Handy auf Stativ, hochkant, Ganzkörper", "action": "Endbild, du stehst, Blick in die Kamera", "speech": "", "onscreen": "MORGEN TEIL 2: BÜCKEN · SPEICHERN", "onscreenRequired": true, "audio": "Musik", "dur": "3 s", "note": ""}], "caption": "Mit 70 noch können, Teil 1 von 7: Ohne Hände vom Boden hochkommen. Jede Übung mit Dosis im Video. Morgen Teil 2: Bücken. Speichern und mitmachen. #joga #mit70 #beweglichkeit #einfachmachen", "entry": "Move first", "audio": "Silent/Musik", "platforms": ["Instagram", "TikTok", "Facebook", "YouTube"], "status": "Skript fertig", "prodType": "Neudreh", "publishDate": ""}, {"id": "cz1-s1-2", "world": "JOGA", "fn": "REACH", "format": "Serie: Mit 70 noch können", "series": "Mit 70 noch können", "title": "MIT 70 NOCH KÖNNEN · TEIL 2: DICH BÜCKEN", "hook": "Wenn du dich mit 70 noch gut bücken können willst. Teil 2 von 7.", "variants": "FB: Wenn du dich mit 70 noch gut bücken können willst. Teil 2 von 7. | IG: Mit 56 mache ich das, damit ich mich mit 70 noch bücken kann. Schaffst du alle 4? | TT: Mit 70 noch können. Teil 2 von 7: Bücken.", "scriptText": "DREH: Wohnzimmer, Matte, gleiches Outfit für alle 7 Teile, eine Einstellung. Nur Musik, keine Sprache. Alle 7 Teile vorab drehen und schneiden, bevor Teil 1 online geht.\n\nAUFBAU (30–45 Sek.): 0–3 Sek. Hook im Bild + „Teil 2 von 7“. Dann die Übungen, jede mit Nummer und Dosis im Bild. Endbild: Ankündigung des nächsten Teils + „Speichern“.\n\nHOOK PRO PLATTFORM (gleicher Schnitt, nur der Text oben wechselt):\n• Facebook: Wenn du dich mit 70 noch gut bücken können willst. Teil 2 von 7.\n• Instagram: Mit 56 mache ich das, damit ich mich mit 70 noch bücken kann. Schaffst du alle 4?\n• TikTok: Mit 70 noch können. Teil 2 von 7: Bücken.\n\n", "shots": [{"id": "cz1-s1-2-s1", "camera": "Handy auf Stativ, hochkant, Ganzkörper", "action": "Hüftbeuge, Hände an der Hüfte", "speech": "", "onscreen": "1. HÜFTBEUGE, HÄNDE AN DER HÜFTE · 10X", "onscreenRequired": true, "audio": "Musik", "dur": "5–7 s", "note": ""}, {"id": "cz1-s1-2-s2", "camera": "Handy auf Stativ, hochkant, Ganzkörper", "action": "Rumpfbeuge mit gebeugten Knien", "speech": "", "onscreen": "2. RUMPFBEUGE MIT GEBEUGTEN KNIEN · 30 SEK.", "onscreenRequired": true, "audio": "Musik", "dur": "5–7 s", "note": ""}, {"id": "cz1-s1-2-s3", "camera": "Handy auf Stativ, hochkant, Ganzkörper", "action": "Windmühle", "speech": "", "onscreen": "3. WINDMÜHLE · 5X JE SEITE", "onscreenRequired": true, "audio": "Musik", "dur": "5–7 s", "note": ""}, {"id": "cz1-s1-2-s4", "camera": "Handy auf Stativ, hochkant, Ganzkörper", "action": "Tiefe Hocke", "speech": "", "onscreen": "4. TIEFE HOCKE · 30 SEK.", "onscreenRequired": true, "audio": "Musik", "dur": "5–7 s", "note": ""}, {"id": "cz1-s1-2-s5", "camera": "Handy auf Stativ, hochkant, Ganzkörper", "action": "Endbild, du stehst, Blick in die Kamera", "speech": "", "onscreen": "MORGEN TEIL 3: SCHUHE IM STEHEN · SPEICHERN", "onscreenRequired": true, "audio": "Musik", "dur": "3 s", "note": ""}], "caption": "Mit 70 noch können, Teil 2 von 7: Dich bücken. Jede Übung mit Dosis im Video. Morgen Teil 3: Schuhe im Stehen. Speichern und mitmachen. #joga #mit70 #beweglichkeit #einfachmachen", "entry": "Move first", "audio": "Silent/Musik", "platforms": ["Instagram", "TikTok", "Facebook", "YouTube"], "status": "Skript fertig", "prodType": "Neudreh", "publishDate": ""}, {"id": "cz1-s1-3", "world": "JOGA", "fn": "REACH", "format": "Serie: Mit 70 noch können", "series": "Mit 70 noch können", "title": "MIT 70 NOCH KÖNNEN · TEIL 3: SCHUHE IM STEHEN ZUBINDEN", "hook": "Wenn du dir mit 70 noch die Schuhe im Stehen zubinden willst. Teil 3 von 7.", "variants": "FB: Wenn du dir mit 70 noch die Schuhe im Stehen zubinden willst. Teil 3 von 7. | IG: Schuhe im Stehen zubinden: Mit 56 übe ich das so. Schaffst du alle 3? | TT: Mit 70 noch können. Teil 3 von 7: Schuhe im Stehen.", "scriptText": "DREH: Wohnzimmer, Matte, gleiches Outfit für alle 7 Teile, eine Einstellung. Nur Musik, keine Sprache. Alle 7 Teile vorab drehen und schneiden, bevor Teil 1 online geht.\n\nAUFBAU (30–45 Sek.): 0–3 Sek. Hook im Bild + „Teil 3 von 7“. Dann die Übungen, jede mit Nummer und Dosis im Bild. Endbild: Ankündigung des nächsten Teils + „Speichern“.\n\nHOOK PRO PLATTFORM (gleicher Schnitt, nur der Text oben wechselt):\n• Facebook: Wenn du dir mit 70 noch die Schuhe im Stehen zubinden willst. Teil 3 von 7.\n• Instagram: Schuhe im Stehen zubinden: Mit 56 übe ich das so. Schaffst du alle 3?\n• TikTok: Mit 70 noch können. Teil 3 von 7: Schuhe im Stehen.\n\nSICHERHEIT: Wand oder Stuhl in Reichweite zeigen.", "shots": [{"id": "cz1-s1-3-s1", "camera": "Handy auf Stativ, hochkant, Ganzkörper", "action": "Einbeinstand", "speech": "", "onscreen": "1. EINBEINSTAND · 30 SEK. JE SEITE", "onscreenRequired": true, "audio": "Musik", "dur": "5–7 s", "note": ""}, {"id": "cz1-s1-3-s2", "camera": "Handy auf Stativ, hochkant, Ganzkörper", "action": "Knie zur Brust im Stand", "speech": "", "onscreen": "2. KNIE ZUR BRUST IM STAND · 5X JE SEITE", "onscreenRequired": true, "audio": "Musik", "dur": "5–7 s", "note": ""}, {"id": "cz1-s1-3-s3", "camera": "Handy auf Stativ, hochkant, Ganzkörper", "action": "Figur 4 im Stand", "speech": "", "onscreen": "3. FIGUR 4 IM STAND · 20 SEK. JE SEITE", "onscreenRequired": true, "audio": "Musik", "dur": "5–7 s", "note": ""}, {"id": "cz1-s1-3-s4", "camera": "Handy auf Stativ, hochkant, Ganzkörper", "action": "Endbild, du stehst, Blick in die Kamera", "speech": "", "onscreen": "MORGEN TEIL 4: TREPPE OHNE GELÄNDER · SPEICHERN", "onscreenRequired": true, "audio": "Musik", "dur": "3 s", "note": ""}], "caption": "Mit 70 noch können, Teil 3 von 7: Schuhe im Stehen zubinden. Jede Übung mit Dosis im Video. Morgen Teil 4: Treppe ohne Geländer. Speichern und mitmachen. #joga #mit70 #beweglichkeit #einfachmachen", "entry": "Move first", "audio": "Silent/Musik", "platforms": ["Instagram", "TikTok", "Facebook", "YouTube"], "status": "Skript fertig", "prodType": "Neudreh", "publishDate": ""}, {"id": "cz1-s1-4", "world": "JOGA", "fn": "REACH", "format": "Serie: Mit 70 noch können", "series": "Mit 70 noch können", "title": "MIT 70 NOCH KÖNNEN · TEIL 4: TREPPE OHNE GELÄNDER", "hook": "Wenn du mit 70 noch ohne Geländer die Treppe hochwillst. Teil 4 von 7.", "variants": "FB: Wenn du mit 70 noch ohne Geländer die Treppe hochwillst. Teil 4 von 7. | IG: Treppe ohne Geländer: Mit 56 trainiere ich das so. Schaffst du alle 3? | TT: Mit 70 noch können. Teil 4 von 7: Treppe.", "scriptText": "DREH: Wohnzimmer, Matte, gleiches Outfit für alle 7 Teile, eine Einstellung. Nur Musik, keine Sprache. Alle 7 Teile vorab drehen und schneiden, bevor Teil 1 online geht.\n\nAUFBAU (30–45 Sek.): 0–3 Sek. Hook im Bild + „Teil 4 von 7“. Dann die Übungen, jede mit Nummer und Dosis im Bild. Endbild: Ankündigung des nächsten Teils + „Speichern“.\n\nHOOK PRO PLATTFORM (gleicher Schnitt, nur der Text oben wechselt):\n• Facebook: Wenn du mit 70 noch ohne Geländer die Treppe hochwillst. Teil 4 von 7.\n• Instagram: Treppe ohne Geländer: Mit 56 trainiere ich das so. Schaffst du alle 3?\n• TikTok: Mit 70 noch können. Teil 4 von 7: Treppe.\n\nSICHERHEIT: Stabile Stufe, Geländer in Reichweite zeigen.", "shots": [{"id": "cz1-s1-4-s1", "camera": "Handy auf Stativ, hochkant, Ganzkörper", "action": "Aufsteigen auf eine Stufe", "speech": "", "onscreen": "1. AUFSTEIGEN AUF EINE STUFE · 10X JE SEITE", "onscreenRequired": true, "audio": "Musik", "dur": "5–7 s", "note": ""}, {"id": "cz1-s1-4-s2", "camera": "Handy auf Stativ, hochkant, Ganzkörper", "action": "Wadenheben", "speech": "", "onscreen": "2. WADENHEBEN · 15X", "onscreenRequired": true, "audio": "Musik", "dur": "5–7 s", "note": ""}, {"id": "cz1-s1-4-s3", "camera": "Handy auf Stativ, hochkant, Ganzkörper", "action": "Ausfallschritt am Platz", "speech": "", "onscreen": "3. AUSFALLSCHRITT AM PLATZ · 8X JE SEITE", "onscreenRequired": true, "audio": "Musik", "dur": "5–7 s", "note": ""}, {"id": "cz1-s1-4-s4", "camera": "Handy auf Stativ, hochkant, Ganzkörper", "action": "Endbild, du stehst, Blick in die Kamera", "speech": "", "onscreen": "MORGEN TEIL 5: KOFFER INS GEPÄCKFACH · SPEICHERN", "onscreenRequired": true, "audio": "Musik", "dur": "3 s", "note": ""}], "caption": "Mit 70 noch können, Teil 4 von 7: Treppe ohne Geländer. Jede Übung mit Dosis im Video. Morgen Teil 5: Koffer ins Gepäckfach. Speichern und mitmachen. #joga #mit70 #beweglichkeit #einfachmachen", "entry": "Move first", "audio": "Silent/Musik", "platforms": ["Instagram", "TikTok", "Facebook", "YouTube"], "status": "Skript fertig", "prodType": "Neudreh", "publishDate": ""}, {"id": "cz1-s1-5", "world": "JOGA", "fn": "REACH", "format": "Serie: Mit 70 noch können", "series": "Mit 70 noch können", "title": "MIT 70 NOCH KÖNNEN · TEIL 5: DEN KOFFER INS GEPÄCKFACH HEBEN", "hook": "Wenn du mit 70 noch selbst deinen Koffer ins Gepäckfach heben willst. Teil 5 von 7.", "variants": "FB: Wenn du mit 70 noch selbst deinen Koffer ins Gepäckfach heben willst. Teil 5 von 7. | IG: Koffer hoch ins Gepäckfach: Mit 56 trainiere ich das so. Schaffst du alle 3? | TT: Mit 70 noch können. Teil 5 von 7: Koffer heben.", "scriptText": "DREH: Wohnzimmer, Matte, gleiches Outfit für alle 7 Teile, eine Einstellung. Nur Musik, keine Sprache. Alle 7 Teile vorab drehen und schneiden, bevor Teil 1 online geht.\n\nAUFBAU (30–45 Sek.): 0–3 Sek. Hook im Bild + „Teil 5 von 7“. Dann die Übungen, jede mit Nummer und Dosis im Bild. Endbild: Ankündigung des nächsten Teils + „Speichern“.\n\nHOOK PRO PLATTFORM (gleicher Schnitt, nur der Text oben wechselt):\n• Facebook: Wenn du mit 70 noch selbst deinen Koffer ins Gepäckfach heben willst. Teil 5 von 7.\n• Instagram: Koffer hoch ins Gepäckfach: Mit 56 trainiere ich das so. Schaffst du alle 3?\n• TikTok: Mit 70 noch können. Teil 5 von 7: Koffer heben.\n\n", "shots": [{"id": "cz1-s1-5-s1", "camera": "Handy auf Stativ, hochkant, Ganzkörper", "action": "Wasserflasche über Kopf drücken", "speech": "", "onscreen": "1. WASSERFLASCHE ÜBER KOPF DRÜCKEN · 10X", "onscreenRequired": true, "audio": "Musik", "dur": "5–7 s", "note": ""}, {"id": "cz1-s1-5-s2", "camera": "Handy auf Stativ, hochkant, Ganzkörper", "action": "Liegestütz an der Wand", "speech": "", "onscreen": "2. LIEGESTÜTZ AN DER WAND · 10X", "onscreenRequired": true, "audio": "Musik", "dur": "5–7 s", "note": ""}, {"id": "cz1-s1-5-s3", "camera": "Handy auf Stativ, hochkant, Ganzkörper", "action": "Rotation mit gestreckten Armen", "speech": "", "onscreen": "3. ROTATION MIT GESTRECKTEN ARMEN · 8X JE SEITE", "onscreenRequired": true, "audio": "Musik", "dur": "5–7 s", "note": ""}, {"id": "cz1-s1-5-s4", "camera": "Handy auf Stativ, hochkant, Ganzkörper", "action": "Endbild, du stehst, Blick in die Kamera", "speech": "", "onscreen": "MORGEN TEIL 6: SCHULTERBLICK · SPEICHERN", "onscreenRequired": true, "audio": "Musik", "dur": "3 s", "note": ""}], "caption": "Mit 70 noch können, Teil 5 von 7: Den Koffer ins Gepäckfach heben. Jede Übung mit Dosis im Video. Morgen Teil 6: Schulterblick. Speichern und mitmachen. #joga #mit70 #beweglichkeit #einfachmachen", "entry": "Move first", "audio": "Silent/Musik", "platforms": ["Instagram", "TikTok", "Facebook", "YouTube"], "status": "Skript fertig", "prodType": "Neudreh", "publishDate": ""}, {"id": "cz1-s1-6", "world": "JOGA", "fn": "REACH", "format": "Serie: Mit 70 noch können", "series": "Mit 70 noch können", "title": "MIT 70 NOCH KÖNNEN · TEIL 6: SCHULTERBLICK BEIM EINPARKEN", "hook": "Wenn du dich mit 70 beim Einparken noch umdrehen können willst. Teil 6 von 7.", "variants": "FB: Wenn du dich mit 70 beim Einparken noch umdrehen können willst. Teil 6 von 7. | IG: Schulterblick beim Einparken: Mit 56 übe ich das so. Schaffst du alle 3? | TT: Mit 70 noch können. Teil 6 von 7: Schulterblick.", "scriptText": "DREH: Wohnzimmer, Matte, gleiches Outfit für alle 7 Teile, eine Einstellung. Nur Musik, keine Sprache. Alle 7 Teile vorab drehen und schneiden, bevor Teil 1 online geht.\n\nAUFBAU (30–45 Sek.): 0–3 Sek. Hook im Bild + „Teil 6 von 7“. Dann die Übungen, jede mit Nummer und Dosis im Bild. Endbild: Ankündigung des nächsten Teils + „Speichern“.\n\nHOOK PRO PLATTFORM (gleicher Schnitt, nur der Text oben wechselt):\n• Facebook: Wenn du dich mit 70 beim Einparken noch umdrehen können willst. Teil 6 von 7.\n• Instagram: Schulterblick beim Einparken: Mit 56 übe ich das so. Schaffst du alle 3?\n• TikTok: Mit 70 noch können. Teil 6 von 7: Schulterblick.\n\n", "shots": [{"id": "cz1-s1-6-s1", "camera": "Handy auf Stativ, hochkant, Ganzkörper", "action": "Kopfdrehung im Sitzen", "speech": "", "onscreen": "1. KOPFDREHUNG IM SITZEN · 5X JE SEITE", "onscreenRequired": true, "audio": "Musik", "dur": "5–7 s", "note": ""}, {"id": "cz1-s1-6-s2", "camera": "Handy auf Stativ, hochkant, Ganzkörper", "action": "Brustwirbel-Rotation im Vierfüßler", "speech": "", "onscreen": "2. BRUSTWIRBEL-ROTATION IM VIERFÜSSLER · 6X JE SEITE", "onscreenRequired": true, "audio": "Musik", "dur": "5–7 s", "note": ""}, {"id": "cz1-s1-6-s3", "camera": "Handy auf Stativ, hochkant, Ganzkörper", "action": "Arm-Twist vor der Brust", "speech": "", "onscreen": "3. ARM-TWIST VOR DER BRUST · 30 SEK.", "onscreenRequired": true, "audio": "Musik", "dur": "5–7 s", "note": ""}, {"id": "cz1-s1-6-s4", "camera": "Handy auf Stativ, hochkant, Ganzkörper", "action": "Endbild, du stehst, Blick in die Kamera", "speech": "", "onscreen": "MORGEN TEIL 7: AUF EINEM BEIN STEHEN · SPEICHERN", "onscreenRequired": true, "audio": "Musik", "dur": "3 s", "note": ""}], "caption": "Mit 70 noch können, Teil 6 von 7: Schulterblick beim Einparken. Jede Übung mit Dosis im Video. Morgen Teil 7: Auf einem Bein stehen. Speichern und mitmachen. #joga #mit70 #beweglichkeit #einfachmachen", "entry": "Move first", "audio": "Silent/Musik", "platforms": ["Instagram", "TikTok", "Facebook", "YouTube"], "status": "Skript fertig", "prodType": "Neudreh", "publishDate": ""}, {"id": "cz1-s1-7", "world": "JOGA", "fn": "REACH", "format": "Serie: Mit 70 noch können", "series": "Mit 70 noch können", "title": "MIT 70 NOCH KÖNNEN · TEIL 7: SICHER AUF EINEM BEIN STEHEN", "hook": "Wenn du mit 70 noch sicher auf einem Bein stehen willst. Teil 7 von 7.", "variants": "FB: Wenn du mit 70 noch sicher auf einem Bein stehen willst. Teil 7 von 7. | IG: Auf einem Bein, Augen zu: Mit 56 übe ich das so. Schaffst du alle 3? | TT: Mit 70 noch können. Teil 7 von 7: Balance.", "scriptText": "DREH: Wohnzimmer, Matte, gleiches Outfit für alle 7 Teile, eine Einstellung. Nur Musik, keine Sprache. Alle 7 Teile vorab drehen und schneiden, bevor Teil 1 online geht.\n\nAUFBAU (30–45 Sek.): 0–3 Sek. Hook im Bild + „Teil 7 von 7“. Dann die Übungen, jede mit Nummer und Dosis im Bild. Endbild: Ankündigung des nächsten Teils + „Speichern“.\n\nHOOK PRO PLATTFORM (gleicher Schnitt, nur der Text oben wechselt):\n• Facebook: Wenn du mit 70 noch sicher auf einem Bein stehen willst. Teil 7 von 7.\n• Instagram: Auf einem Bein, Augen zu: Mit 56 übe ich das so. Schaffst du alle 3?\n• TikTok: Mit 70 noch können. Teil 7 von 7: Balance.\n\nSICHERHEIT: Wand oder Stuhl in Reichweite zeigen.", "shots": [{"id": "cz1-s1-7-s1", "camera": "Handy auf Stativ, hochkant, Ganzkörper", "action": "Einbeinstand, Augen zu", "speech": "", "onscreen": "1. EINBEINSTAND, AUGEN ZU · 20 SEK. JE SEITE", "onscreenRequired": true, "audio": "Musik", "dur": "5–7 s", "note": ""}, {"id": "cz1-s1-7-s2", "camera": "Handy auf Stativ, hochkant, Ganzkörper", "action": "Tandemstand", "speech": "", "onscreen": "2. TANDEMSTAND · 30 SEK.", "onscreenRequired": true, "audio": "Musik", "dur": "5–7 s", "note": ""}, {"id": "cz1-s1-7-s3", "camera": "Handy auf Stativ, hochkant, Ganzkörper", "action": "10 Schritte auf einer Linie", "speech": "", "onscreen": "3. 10 SCHRITTE AUF EINER LINIE", "onscreenRequired": true, "audio": "Musik", "dur": "5–7 s", "note": ""}, {"id": "cz1-s1-7-s4", "camera": "Handy auf Stativ, hochkant, Ganzkörper", "action": "Endbild, du stehst, Blick in die Kamera", "speech": "", "onscreen": "SPEICHERN · SERIE KOMPLETT", "onscreenRequired": true, "audio": "Musik", "dur": "3 s", "note": ""}], "caption": "Mit 70 noch können, Teil 7 von 7: Sicher auf einem Bein stehen. Jede Übung mit Dosis im Video. Das war die Serie. Speichern und mitmachen. #joga #mit70 #beweglichkeit #einfachmachen", "entry": "Move first", "audio": "Silent/Musik", "platforms": ["Instagram", "TikTok", "Facebook", "YouTube"], "status": "Skript fertig", "prodType": "Neudreh", "publishDate": ""}, {"id": "cz1-s2-1", "world": "JOGA", "fn": "REACH", "format": "Serie", "title": "SERIE 2 · TEIL 1", "hook": "", "scriptText": "Thema wird am Tag 7 nach den Zahlen festgelegt (Optionen: zweite Staffel „Mit 70 noch können“ mit neuen Fähigkeiten oder „Neuro JOGA“ neu gedreht). Gleicher Aufbau wie Serie 1: Hook + „Teil 1 von 7“, nummerierte Übungen mit Dosis, Endbild mit nächstem Teil.", "status": "Idee", "entry": "Move first", "audio": "Silent/Musik", "platforms": ["Instagram", "TikTok", "Facebook", "YouTube"], "prodType": "Neudreh", "publishDate": ""}, {"id": "cz1-s2-2", "world": "JOGA", "fn": "REACH", "format": "Serie", "title": "SERIE 2 · TEIL 2", "hook": "", "scriptText": "Thema wird am Tag 7 nach den Zahlen festgelegt (Optionen: zweite Staffel „Mit 70 noch können“ mit neuen Fähigkeiten oder „Neuro JOGA“ neu gedreht). Gleicher Aufbau wie Serie 1: Hook + „Teil 2 von 7“, nummerierte Übungen mit Dosis, Endbild mit nächstem Teil.", "status": "Idee", "entry": "Move first", "audio": "Silent/Musik", "platforms": ["Instagram", "TikTok", "Facebook", "YouTube"], "prodType": "Neudreh", "publishDate": ""}, {"id": "cz1-s2-3", "world": "JOGA", "fn": "REACH", "format": "Serie", "title": "SERIE 2 · TEIL 3", "hook": "", "scriptText": "Thema wird am Tag 7 nach den Zahlen festgelegt (Optionen: zweite Staffel „Mit 70 noch können“ mit neuen Fähigkeiten oder „Neuro JOGA“ neu gedreht). Gleicher Aufbau wie Serie 1: Hook + „Teil 3 von 7“, nummerierte Übungen mit Dosis, Endbild mit nächstem Teil.", "status": "Idee", "entry": "Move first", "audio": "Silent/Musik", "platforms": ["Instagram", "TikTok", "Facebook", "YouTube"], "prodType": "Neudreh", "publishDate": ""}, {"id": "cz1-s2-4", "world": "JOGA", "fn": "REACH", "format": "Serie", "title": "SERIE 2 · TEIL 4", "hook": "", "scriptText": "Thema wird am Tag 7 nach den Zahlen festgelegt (Optionen: zweite Staffel „Mit 70 noch können“ mit neuen Fähigkeiten oder „Neuro JOGA“ neu gedreht). Gleicher Aufbau wie Serie 1: Hook + „Teil 4 von 7“, nummerierte Übungen mit Dosis, Endbild mit nächstem Teil.", "status": "Idee", "entry": "Move first", "audio": "Silent/Musik", "platforms": ["Instagram", "TikTok", "Facebook", "YouTube"], "prodType": "Neudreh", "publishDate": ""}, {"id": "cz1-s2-5", "world": "JOGA", "fn": "REACH", "format": "Serie", "title": "SERIE 2 · TEIL 5", "hook": "", "scriptText": "Thema wird am Tag 7 nach den Zahlen festgelegt (Optionen: zweite Staffel „Mit 70 noch können“ mit neuen Fähigkeiten oder „Neuro JOGA“ neu gedreht). Gleicher Aufbau wie Serie 1: Hook + „Teil 5 von 7“, nummerierte Übungen mit Dosis, Endbild mit nächstem Teil.", "status": "Idee", "entry": "Move first", "audio": "Silent/Musik", "platforms": ["Instagram", "TikTok", "Facebook", "YouTube"], "prodType": "Neudreh", "publishDate": ""}, {"id": "cz1-s2-6", "world": "JOGA", "fn": "REACH", "format": "Serie", "title": "SERIE 2 · TEIL 6", "hook": "", "scriptText": "Thema wird am Tag 7 nach den Zahlen festgelegt (Optionen: zweite Staffel „Mit 70 noch können“ mit neuen Fähigkeiten oder „Neuro JOGA“ neu gedreht). Gleicher Aufbau wie Serie 1: Hook + „Teil 6 von 7“, nummerierte Übungen mit Dosis, Endbild mit nächstem Teil.", "status": "Idee", "entry": "Move first", "audio": "Silent/Musik", "platforms": ["Instagram", "TikTok", "Facebook", "YouTube"], "prodType": "Neudreh", "publishDate": ""}, {"id": "cz1-s2-7", "world": "JOGA", "fn": "REACH", "format": "Serie", "title": "SERIE 2 · TEIL 7", "hook": "", "scriptText": "Thema wird am Tag 7 nach den Zahlen festgelegt (Optionen: zweite Staffel „Mit 70 noch können“ mit neuen Fähigkeiten oder „Neuro JOGA“ neu gedreht). Gleicher Aufbau wie Serie 1: Hook + „Teil 7 von 7“, nummerierte Übungen mit Dosis, Endbild mit nächstem Teil.", "status": "Idee", "entry": "Move first", "audio": "Silent/Musik", "platforms": ["Instagram", "TikTok", "Facebook", "YouTube"], "prodType": "Neudreh", "publishDate": ""}, {"id": "cz1-s3-1", "world": "JOGA", "fn": "REACH", "format": "Serie", "title": "SERIE 3 · TEIL 1", "hook": "", "scriptText": "Thema wird am Tag 14 nach den Zahlen festgelegt (Optionen: zweite Staffel „Mit 70 noch können“ mit neuen Fähigkeiten oder „Neuro JOGA“ neu gedreht). Gleicher Aufbau wie Serie 1: Hook + „Teil 1 von 7“, nummerierte Übungen mit Dosis, Endbild mit nächstem Teil.", "status": "Idee", "entry": "Move first", "audio": "Silent/Musik", "platforms": ["Instagram", "TikTok", "Facebook", "YouTube"], "prodType": "Neudreh", "publishDate": ""}, {"id": "cz1-s3-2", "world": "JOGA", "fn": "REACH", "format": "Serie", "title": "SERIE 3 · TEIL 2", "hook": "", "scriptText": "Thema wird am Tag 14 nach den Zahlen festgelegt (Optionen: zweite Staffel „Mit 70 noch können“ mit neuen Fähigkeiten oder „Neuro JOGA“ neu gedreht). Gleicher Aufbau wie Serie 1: Hook + „Teil 2 von 7“, nummerierte Übungen mit Dosis, Endbild mit nächstem Teil.", "status": "Idee", "entry": "Move first", "audio": "Silent/Musik", "platforms": ["Instagram", "TikTok", "Facebook", "YouTube"], "prodType": "Neudreh", "publishDate": ""}, {"id": "cz1-s3-3", "world": "JOGA", "fn": "REACH", "format": "Serie", "title": "SERIE 3 · TEIL 3", "hook": "", "scriptText": "Thema wird am Tag 14 nach den Zahlen festgelegt (Optionen: zweite Staffel „Mit 70 noch können“ mit neuen Fähigkeiten oder „Neuro JOGA“ neu gedreht). Gleicher Aufbau wie Serie 1: Hook + „Teil 3 von 7“, nummerierte Übungen mit Dosis, Endbild mit nächstem Teil.", "status": "Idee", "entry": "Move first", "audio": "Silent/Musik", "platforms": ["Instagram", "TikTok", "Facebook", "YouTube"], "prodType": "Neudreh", "publishDate": ""}, {"id": "cz1-s3-4", "world": "JOGA", "fn": "REACH", "format": "Serie", "title": "SERIE 3 · TEIL 4", "hook": "", "scriptText": "Thema wird am Tag 14 nach den Zahlen festgelegt (Optionen: zweite Staffel „Mit 70 noch können“ mit neuen Fähigkeiten oder „Neuro JOGA“ neu gedreht). Gleicher Aufbau wie Serie 1: Hook + „Teil 4 von 7“, nummerierte Übungen mit Dosis, Endbild mit nächstem Teil.", "status": "Idee", "entry": "Move first", "audio": "Silent/Musik", "platforms": ["Instagram", "TikTok", "Facebook", "YouTube"], "prodType": "Neudreh", "publishDate": ""}, {"id": "cz1-s3-5", "world": "JOGA", "fn": "REACH", "format": "Serie", "title": "SERIE 3 · TEIL 5", "hook": "", "scriptText": "Thema wird am Tag 14 nach den Zahlen festgelegt (Optionen: zweite Staffel „Mit 70 noch können“ mit neuen Fähigkeiten oder „Neuro JOGA“ neu gedreht). Gleicher Aufbau wie Serie 1: Hook + „Teil 5 von 7“, nummerierte Übungen mit Dosis, Endbild mit nächstem Teil.", "status": "Idee", "entry": "Move first", "audio": "Silent/Musik", "platforms": ["Instagram", "TikTok", "Facebook", "YouTube"], "prodType": "Neudreh", "publishDate": ""}, {"id": "cz1-s3-6", "world": "JOGA", "fn": "REACH", "format": "Serie", "title": "SERIE 3 · TEIL 6", "hook": "", "scriptText": "Thema wird am Tag 14 nach den Zahlen festgelegt (Optionen: zweite Staffel „Mit 70 noch können“ mit neuen Fähigkeiten oder „Neuro JOGA“ neu gedreht). Gleicher Aufbau wie Serie 1: Hook + „Teil 6 von 7“, nummerierte Übungen mit Dosis, Endbild mit nächstem Teil.", "status": "Idee", "entry": "Move first", "audio": "Silent/Musik", "platforms": ["Instagram", "TikTok", "Facebook", "YouTube"], "prodType": "Neudreh", "publishDate": ""}, {"id": "cz1-s3-7", "world": "JOGA", "fn": "REACH", "format": "Serie", "title": "SERIE 3 · TEIL 7", "hook": "", "scriptText": "Thema wird am Tag 14 nach den Zahlen festgelegt (Optionen: zweite Staffel „Mit 70 noch können“ mit neuen Fähigkeiten oder „Neuro JOGA“ neu gedreht). Gleicher Aufbau wie Serie 1: Hook + „Teil 7 von 7“, nummerierte Übungen mit Dosis, Endbild mit nächstem Teil.", "status": "Idee", "entry": "Move first", "audio": "Silent/Musik", "platforms": ["Instagram", "TikTok", "Facebook", "YouTube"], "prodType": "Neudreh", "publishDate": ""}, {"id": "cz1-og-d", "world": "OLI", "fn": "ME", "format": "Oli Geht", "title": "56 UND DER MORGEN", "hook": "56 und der morgen", "scriptText": "OLI GEHT: im Gehen in die Kamera sprechen, 20–25 Sek., ein Take, ein Gedanke. Erste Sekunde ist ein Satz, kein „Moin, Leute“. Schluss mit einer Handlung.\n\nLINIE: Kaffee läuft durch, du bewegst dich in der Küche.\nLEITFRAGE AN DICH: Wie sieht dein echter Morgen aus, und was machst du, während der Kaffee läuft?\n\nSPRECHTEXT: [HIER FEHLT: deine Antwort in deinen Worten, 3–5 Sätze]\n\nORT: Küche, Kaffeemaschine läuft, du gehst durch die Wohnung.", "caption": "[HIER FEHLT: 1–2 Sätze aus deinem Sprechtext] #joga #56 #einfachmachen", "entry": "Face first", "audio": "On-Cam", "platforms": ["Instagram", "TikTok", "Facebook"], "status": "Idee", "prodType": "Neudreh", "publishDate": ""}, {"id": "cz1-og-b", "world": "OLI", "fn": "ME", "format": "Oli Geht", "title": "56 UND YOGALEHRER, DER KEIN YOGA VERKAUFT", "hook": "56 und yogalehrer, der kein yoga verkauft", "scriptText": "OLI GEHT: im Gehen in die Kamera sprechen, 20–25 Sek., ein Take, ein Gedanke. Erste Sekunde ist ein Satz, kein „Moin, Leute“. Schluss mit einer Handlung.\n\nLINIE: Du liebst Yoga, machst aber JOGA für die, die nie Yoga wollten.\nLEITFRAGE AN DICH: Wem willst du damit helfen, und wen kennst du, der nie auf eine Matte gehen würde?\n\nSPRECHTEXT: [HIER FEHLT: deine Antwort in deinen Worten, 3–5 Sätze]\n\nORT: Draußen gehen, Matte unterm Arm.", "caption": "[HIER FEHLT: 1–2 Sätze aus deinem Sprechtext] #joga #56 #einfachmachen", "entry": "Face first", "audio": "On-Cam", "platforms": ["Instagram", "TikTok", "Facebook"], "status": "Idee", "prodType": "Neudreh", "publishDate": ""}, {"id": "cz1-og-c", "world": "OLI", "fn": "ME", "format": "Oli Geht", "title": "56 UND DIE ZAHLEN", "hook": "56 und die zahlen", "scriptText": "OLI GEHT: im Gehen in die Kamera sprechen, 20–25 Sek., ein Take, ein Gedanke. Erste Sekunde ist ein Satz, kein „Moin, Leute“. Schluss mit einer Handlung.\n\nLINIE: Du kämpfst seit März um Follower und sagst es offen.\nLEITFRAGE AN DICH: Was frustriert dich, und warum machst du trotzdem weiter?\n\nSPRECHTEXT: [HIER FEHLT: deine Antwort in deinen Worten, 3–5 Sätze]\n\nORT: Draußen gehen, Handy in der Hand.", "caption": "[HIER FEHLT: 1–2 Sätze aus deinem Sprechtext] #joga #56 #einfachmachen", "entry": "Face first", "audio": "On-Cam", "platforms": ["Instagram", "TikTok", "Facebook"], "status": "Idee", "prodType": "Neudreh", "publishDate": ""}, {"id": "cz1-og-e", "world": "OLI", "fn": "ME", "format": "Oli Geht", "title": "56 UND DAS ERSTE MAL", "hook": "56 und das erste mal", "scriptText": "OLI GEHT: im Gehen in die Kamera sprechen, 20–25 Sek., ein Take, ein Gedanke. Erste Sekunde ist ein Satz, kein „Moin, Leute“. Schluss mit einer Handlung.\n\nLINIE: Etwas, das du mit 56 zum ersten Mal versucht oder geschafft hast.\nLEITFRAGE AN DICH: Was war es, und wie oft bist du vorher gescheitert?\n\nSPRECHTEXT: [HIER FEHLT: deine Antwort in deinen Worten, 3–5 Sätze]\n\nORT: Gehen, am Ende kurz zeigen, worum es geht.", "caption": "[HIER FEHLT: 1–2 Sätze aus deinem Sprechtext] #joga #56 #einfachmachen", "entry": "Face first", "audio": "On-Cam", "platforms": ["Instagram", "TikTok", "Facebook"], "status": "Idee", "prodType": "Neudreh", "publishDate": ""}, {"id": "cz1-og-f", "world": "OLI", "fn": "ME", "format": "Oli Geht", "title": "56 UND MIT 70", "hook": "56 und mit 70", "scriptText": "OLI GEHT: im Gehen in die Kamera sprechen, 20–25 Sek., ein Take, ein Gedanke. Erste Sekunde ist ein Satz, kein „Moin, Leute“. Schluss mit einer Handlung.\n\nLINIE: Warum dich 70 beschäftigt.\nLEITFRAGE AN DICH: Kennst du einen Menschen um die 70, der dir zeigt, wie du mit 70 sein willst oder nicht? (Ohne Namen, nur wenn du willst.)\n\nSPRECHTEXT: [HIER FEHLT: deine Antwort in deinen Worten, 3–5 Sätze]\n\nORT: Gehen, ruhiger Ort.", "caption": "[HIER FEHLT: 1–2 Sätze aus deinem Sprechtext] #joga #56 #einfachmachen", "entry": "Face first", "audio": "On-Cam", "platforms": ["Instagram", "TikTok", "Facebook"], "status": "Idee", "prodType": "Neudreh", "publishDate": ""}, {"id": "cz1-og-x", "world": "OLI", "fn": "ME", "format": "Oli Geht", "title": "56 UND … FORTSETZUNG", "hook": "56 und … fortsetzung", "scriptText": "OLI GEHT: im Gehen in die Kamera sprechen, 20–25 Sek., ein Take, ein Gedanke. Erste Sekunde ist ein Satz, kein „Moin, Leute“. Schluss mit einer Handlung.\n\nLINIE: Das stärkste Oli-geht-Thema aus Woche 1 und 2 vertiefen.\nLEITFRAGE AN DICH: Welches Thema hatte die meisten Kommentare? Was wolltest du dort noch sagen?\n\nSPRECHTEXT: [HIER FEHLT: deine Antwort in deinen Worten, 3–5 Sätze]\n\nORT: Wie beim Original.", "caption": "[HIER FEHLT: 1–2 Sätze aus deinem Sprechtext] #joga #56 #einfachmachen", "entry": "Face first", "audio": "On-Cam", "platforms": ["Instagram", "TikTok", "Facebook"], "status": "Idee", "prodType": "Neudreh", "publishDate": ""}, {"id": "cz1-opa-1", "world": "JOGA", "fn": "REACH", "format": "Opa-Oliver", "series": "Opa-Oliver", "title": "OPA-OLIVER · FOLGE 1: KOMMT NICHT AUS DEM SESSEL", "hook": "Ich bin du. 2051.", "scriptText": "OPA-OLIVER: Maske, Strickjacke, Sessel, Decke. Text danach als Voice-over einsprechen (Maske dämpft). Einstieg max. 5 Sek., dann Maske runter, zwei Übungen, Endbild. Ca. 20–22 Sek.\n\nHALTUNG: Opa ist nicht lächerlich, weil er alt ist, sondern sauer auf dich, weil du jetzt sitzt. Die Pointe trifft das Sitzen, nicht das Alter.", "shots": [{"id": "cz1-opa-1-s1", "camera": "Handy auf Stativ, hochkant, Ganzkörper", "action": "Opa (Maske, Strickjacke) im Sessel unter der Decke, Blick in die Kamera", "speech": "(heiser) Ich bin du. 2051.", "onscreen": "ICH BIN DU. 2051.", "onscreenRequired": true, "audio": "On-Cam", "dur": "0–2 s", "note": ""}, {"id": "cz1-opa-1-s2", "camera": "Handy auf Stativ, hochkant, Ganzkörper", "action": "Opa stützt sich auf, kommt nicht hoch, fällt zurück. Dann reißt er die Maske runter.", "speech": "Dreißig Jahre Sitzen.", "onscreen": "DREISSIG JAHRE SITZEN.", "onscreenRequired": true, "audio": "On-Cam", "dur": "2–5 s", "note": ""}, {"id": "cz1-opa-1-s3", "camera": "Handy auf Stativ, hochkant, Ganzkörper", "action": "Du zu Hause ohne Maske: Tiefe Hocke", "speech": "", "onscreen": "1. TIEFE HOCKE · 1 MIN.", "onscreenRequired": true, "audio": "Musik", "dur": "7 s", "note": ""}, {"id": "cz1-opa-1-s4", "camera": "Handy auf Stativ, hochkant, Ganzkörper", "action": "Du zu Hause ohne Maske: Ausfallschritt", "speech": "", "onscreen": "2. AUSFALLSCHRITT · 1 MIN.", "onscreenRequired": true, "audio": "Musik", "dur": "7 s", "note": ""}, {"id": "cz1-opa-1-s5", "camera": "Handy auf Stativ, hochkant, Ganzkörper", "action": "Endbild, Maske in der Hand, du grinst", "speech": "Damit du nie so endest. Schick das dem, der mit 85 noch fit sein will.", "onscreen": "SPEICHERN. UND SCHICK DAS WEITER.", "onscreenRequired": true, "audio": "On-Cam", "dur": "3 s", "note": ""}], "caption": "Opa-Oliver aus 2051 hat ein Problem: Kommt nicht aus dem sessel. Damit es nicht so weit kommt: zwei Übungen. Speichern und weiterschicken. #joga #mit70 #einfachmachen", "entry": "Situation first", "audio": "Voice-over", "platforms": ["Instagram", "TikTok", "Facebook"], "status": "Skript fertig", "prodType": "Neudreh", "publishDate": ""}, {"id": "cz1-opa-2", "world": "JOGA", "fn": "REACH", "format": "Opa-Oliver", "series": "Opa-Oliver", "title": "OPA-OLIVER · FOLGE 2: SCHLÜSSEL FÄLLT RUNTER", "hook": "Ich bin du. 2051.", "scriptText": "OPA-OLIVER: Maske, Strickjacke, Sessel, Decke. Text danach als Voice-over einsprechen (Maske dämpft). Einstieg max. 5 Sek., dann Maske runter, zwei Übungen, Endbild. Ca. 20–22 Sek.\n\nHALTUNG: Opa ist nicht lächerlich, weil er alt ist, sondern sauer auf dich, weil du jetzt sitzt. Die Pointe trifft das Sitzen, nicht das Alter.", "shots": [{"id": "cz1-opa-2-s1", "camera": "Handy auf Stativ, hochkant, Ganzkörper", "action": "Opa (Maske, Strickjacke) im Sessel unter der Decke, Blick in die Kamera", "speech": "(heiser) Ich bin du. 2051.", "onscreen": "ICH BIN DU. 2051.", "onscreenRequired": true, "audio": "On-Cam", "dur": "0–2 s", "note": ""}, {"id": "cz1-opa-2-s2", "camera": "Handy auf Stativ, hochkant, Ganzkörper", "action": "Schlüssel fällt runter, Opa beugt sich, kommt nicht ran, gibt auf. Dann reißt er die Maske runter.", "speech": "Bücken? Hab ich 2026 aufgehört.", "onscreen": "BÜCKEN? HAB ICH 2026 AUFGEHÖRT.", "onscreenRequired": true, "audio": "On-Cam", "dur": "2–5 s", "note": ""}, {"id": "cz1-opa-2-s3", "camera": "Handy auf Stativ, hochkant, Ganzkörper", "action": "Du zu Hause ohne Maske: Hüftbeuge", "speech": "", "onscreen": "1. HÜFTBEUGE · 10X", "onscreenRequired": true, "audio": "Musik", "dur": "7 s", "note": ""}, {"id": "cz1-opa-2-s4", "camera": "Handy auf Stativ, hochkant, Ganzkörper", "action": "Du zu Hause ohne Maske: Tiefe Hocke", "speech": "", "onscreen": "2. TIEFE HOCKE · 30 SEK.", "onscreenRequired": true, "audio": "Musik", "dur": "7 s", "note": ""}, {"id": "cz1-opa-2-s5", "camera": "Handy auf Stativ, hochkant, Ganzkörper", "action": "Endbild, Maske in der Hand, du grinst", "speech": "Damit du nie so endest. Schick das dem, der mit 85 noch fit sein will.", "onscreen": "SPEICHERN. UND SCHICK DAS WEITER.", "onscreenRequired": true, "audio": "On-Cam", "dur": "3 s", "note": ""}], "caption": "Opa-Oliver aus 2051 hat ein Problem: Schlüssel fällt runter. Damit es nicht so weit kommt: zwei Übungen. Speichern und weiterschicken. #joga #mit70 #einfachmachen", "entry": "Situation first", "audio": "Voice-over", "platforms": ["Instagram", "TikTok", "Facebook"], "status": "Skript fertig", "prodType": "Neudreh", "publishDate": ""}, {"id": "cz1-opa-3", "world": "JOGA", "fn": "REACH", "format": "Opa-Oliver", "series": "Opa-Oliver", "title": "OPA-OLIVER · FOLGE 3: SCHUHE NUR NOCH IM SITZEN", "hook": "Ich bin du. 2051.", "scriptText": "OPA-OLIVER: Maske, Strickjacke, Sessel, Decke. Text danach als Voice-over einsprechen (Maske dämpft). Einstieg max. 5 Sek., dann Maske runter, zwei Übungen, Endbild. Ca. 20–22 Sek.\n\nHALTUNG: Opa ist nicht lächerlich, weil er alt ist, sondern sauer auf dich, weil du jetzt sitzt. Die Pointe trifft das Sitzen, nicht das Alter.", "shots": [{"id": "cz1-opa-3-s1", "camera": "Handy auf Stativ, hochkant, Ganzkörper", "action": "Opa (Maske, Strickjacke) im Sessel unter der Decke, Blick in die Kamera", "speech": "(heiser) Ich bin du. 2051.", "onscreen": "ICH BIN DU. 2051.", "onscreenRequired": true, "audio": "On-Cam", "dur": "0–2 s", "note": ""}, {"id": "cz1-opa-3-s2", "camera": "Handy auf Stativ, hochkant, Ganzkörper", "action": "Opa sitzt, zieht mühsam mit dem Schuhlöffel den Schuh an. Dann reißt er die Maske runter.", "speech": "Im Stehen? Seit Jahren nicht mehr.", "onscreen": "IM STEHEN? SEIT JAHREN NICHT MEHR.", "onscreenRequired": true, "audio": "On-Cam", "dur": "2–5 s", "note": ""}, {"id": "cz1-opa-3-s3", "camera": "Handy auf Stativ, hochkant, Ganzkörper", "action": "Du zu Hause ohne Maske: Einbeinstand", "speech": "", "onscreen": "1. EINBEINSTAND · 30 SEK. JE SEITE", "onscreenRequired": true, "audio": "Musik", "dur": "7 s", "note": ""}, {"id": "cz1-opa-3-s4", "camera": "Handy auf Stativ, hochkant, Ganzkörper", "action": "Du zu Hause ohne Maske: Knie zur Brust im Stand", "speech": "", "onscreen": "2. KNIE ZUR BRUST IM STAND · 5X JE SEITE", "onscreenRequired": true, "audio": "Musik", "dur": "7 s", "note": ""}, {"id": "cz1-opa-3-s5", "camera": "Handy auf Stativ, hochkant, Ganzkörper", "action": "Endbild, Maske in der Hand, du grinst", "speech": "Damit du nie so endest. Schick das dem, der mit 85 noch fit sein will.", "onscreen": "SPEICHERN. UND SCHICK DAS WEITER.", "onscreenRequired": true, "audio": "On-Cam", "dur": "3 s", "note": ""}], "caption": "Opa-Oliver aus 2051 hat ein Problem: Schuhe nur noch im sitzen. Damit es nicht so weit kommt: zwei Übungen. Speichern und weiterschicken. #joga #mit70 #einfachmachen", "entry": "Situation first", "audio": "Voice-over", "platforms": ["Instagram", "TikTok", "Facebook"], "status": "Skript fertig", "prodType": "Neudreh", "publishDate": ""}, {"id": "cz1-opa-4", "world": "JOGA", "fn": "REACH", "format": "Opa-Oliver", "series": "Opa-Oliver", "title": "OPA-OLIVER · FOLGE 4: AUSSER ATEM NACH DER TREPPE", "hook": "Ich bin du. 2051.", "scriptText": "OPA-OLIVER: Maske, Strickjacke, Sessel, Decke. Text danach als Voice-over einsprechen (Maske dämpft). Einstieg max. 5 Sek., dann Maske runter, zwei Übungen, Endbild. Ca. 20–22 Sek.\n\nHALTUNG: Opa ist nicht lächerlich, weil er alt ist, sondern sauer auf dich, weil du jetzt sitzt. Die Pointe trifft das Sitzen, nicht das Alter.", "shots": [{"id": "cz1-opa-4-s1", "camera": "Handy auf Stativ, hochkant, Ganzkörper", "action": "Opa (Maske, Strickjacke) im Sessel unter der Decke, Blick in die Kamera", "speech": "(heiser) Ich bin du. 2051.", "onscreen": "ICH BIN DU. 2051.", "onscreenRequired": true, "audio": "On-Cam", "dur": "0–2 s", "note": ""}, {"id": "cz1-opa-4-s2", "camera": "Handy auf Stativ, hochkant, Ganzkörper", "action": "Opa am Treppenabsatz, schnauft, hält sich am Geländer. Dann reißt er die Maske runter.", "speech": "Eine Treppe. Eine.", "onscreen": "EINE TREPPE. EINE.", "onscreenRequired": true, "audio": "On-Cam", "dur": "2–5 s", "note": ""}, {"id": "cz1-opa-4-s3", "camera": "Handy auf Stativ, hochkant, Ganzkörper", "action": "Du zu Hause ohne Maske: Aufsteigen auf eine Stufe", "speech": "", "onscreen": "1. AUFSTEIGEN AUF EINE STUFE · 10X JE SEITE", "onscreenRequired": true, "audio": "Musik", "dur": "7 s", "note": ""}, {"id": "cz1-opa-4-s4", "camera": "Handy auf Stativ, hochkant, Ganzkörper", "action": "Du zu Hause ohne Maske: Wadenheben", "speech": "", "onscreen": "2. WADENHEBEN · 15X", "onscreenRequired": true, "audio": "Musik", "dur": "7 s", "note": ""}, {"id": "cz1-opa-4-s5", "camera": "Handy auf Stativ, hochkant, Ganzkörper", "action": "Endbild, Maske in der Hand, du grinst", "speech": "Damit du nie so endest. Schick das dem, der mit 85 noch fit sein will.", "onscreen": "SPEICHERN. UND SCHICK DAS WEITER.", "onscreenRequired": true, "audio": "On-Cam", "dur": "3 s", "note": ""}], "caption": "Opa-Oliver aus 2051 hat ein Problem: Ausser atem nach der treppe. Damit es nicht so weit kommt: zwei Übungen. Speichern und weiterschicken. #joga #mit70 #einfachmachen", "entry": "Situation first", "audio": "Voice-over", "platforms": ["Instagram", "TikTok", "Facebook"], "status": "Skript fertig", "prodType": "Neudreh", "publishDate": ""}, {"id": "cz1-opa-5", "world": "JOGA", "fn": "REACH", "format": "Opa-Oliver", "series": "Opa-Oliver", "title": "OPA-OLIVER · FOLGE 5: EINPARKEN MIT DEM GANZEN KÖRPER", "hook": "Ich bin du. 2051.", "scriptText": "OPA-OLIVER: Maske, Strickjacke, Sessel, Decke. Text danach als Voice-over einsprechen (Maske dämpft). Einstieg max. 5 Sek., dann Maske runter, zwei Übungen, Endbild. Ca. 20–22 Sek.\n\nHALTUNG: Opa ist nicht lächerlich, weil er alt ist, sondern sauer auf dich, weil du jetzt sitzt. Die Pointe trifft das Sitzen, nicht das Alter.", "shots": [{"id": "cz1-opa-5-s1", "camera": "Handy auf Stativ, hochkant, Ganzkörper", "action": "Opa (Maske, Strickjacke) im Sessel unter der Decke, Blick in die Kamera", "speech": "(heiser) Ich bin du. 2051.", "onscreen": "ICH BIN DU. 2051.", "onscreenRequired": true, "audio": "On-Cam", "dur": "0–2 s", "note": ""}, {"id": "cz1-opa-5-s2", "camera": "Handy auf Stativ, hochkant, Ganzkörper", "action": "Opa im Sessel als Autositz, dreht sich mit dem ganzen Körper statt mit dem Kopf. Dann reißt er die Maske runter.", "speech": "Schulterblick? Ich hab ’nen Rückspiegel.", "onscreen": "SCHULTERBLICK? ICH HAB ’NEN RÜCKSPIEGEL.", "onscreenRequired": true, "audio": "On-Cam", "dur": "2–5 s", "note": ""}, {"id": "cz1-opa-5-s3", "camera": "Handy auf Stativ, hochkant, Ganzkörper", "action": "Du zu Hause ohne Maske: Brustwirbel-Rotation im Vierfüßler", "speech": "", "onscreen": "1. BRUSTWIRBEL-ROTATION IM VIERFÜSSLER · 6X JE SEITE", "onscreenRequired": true, "audio": "Musik", "dur": "7 s", "note": ""}, {"id": "cz1-opa-5-s4", "camera": "Handy auf Stativ, hochkant, Ganzkörper", "action": "Du zu Hause ohne Maske: Arm-Twist vor der Brust", "speech": "", "onscreen": "2. ARM-TWIST VOR DER BRUST · 30 SEK.", "onscreenRequired": true, "audio": "Musik", "dur": "7 s", "note": ""}, {"id": "cz1-opa-5-s5", "camera": "Handy auf Stativ, hochkant, Ganzkörper", "action": "Endbild, Maske in der Hand, du grinst", "speech": "Damit du nie so endest. Schick das dem, der mit 85 noch fit sein will.", "onscreen": "SPEICHERN. UND SCHICK DAS WEITER.", "onscreenRequired": true, "audio": "On-Cam", "dur": "3 s", "note": ""}], "caption": "Opa-Oliver aus 2051 hat ein Problem: Einparken mit dem ganzen körper. Damit es nicht so weit kommt: zwei Übungen. Speichern und weiterschicken. #joga #mit70 #einfachmachen", "entry": "Situation first", "audio": "Voice-over", "platforms": ["Instagram", "TikTok", "Facebook"], "status": "Skript fertig", "prodType": "Neudreh", "publishDate": ""}, {"id": "cz1-opa-6", "world": "JOGA", "fn": "REACH", "format": "Opa-Oliver", "series": "Opa-Oliver", "title": "OPA-OLIVER · FOLGE 6: WACKELT BEIM SOCKENANZIEHEN", "hook": "Ich bin du. 2051.", "scriptText": "OPA-OLIVER: Maske, Strickjacke, Sessel, Decke. Text danach als Voice-over einsprechen (Maske dämpft). Einstieg max. 5 Sek., dann Maske runter, zwei Übungen, Endbild. Ca. 20–22 Sek.\n\nHALTUNG: Opa ist nicht lächerlich, weil er alt ist, sondern sauer auf dich, weil du jetzt sitzt. Die Pointe trifft das Sitzen, nicht das Alter.", "shots": [{"id": "cz1-opa-6-s1", "camera": "Handy auf Stativ, hochkant, Ganzkörper", "action": "Opa (Maske, Strickjacke) im Sessel unter der Decke, Blick in die Kamera", "speech": "(heiser) Ich bin du. 2051.", "onscreen": "ICH BIN DU. 2051.", "onscreenRequired": true, "audio": "On-Cam", "dur": "0–2 s", "note": ""}, {"id": "cz1-opa-6-s2", "camera": "Handy auf Stativ, hochkant, Ganzkörper", "action": "Opa versucht im Stehen eine Socke anzuziehen, wackelt, setzt sich hin. Dann reißt er die Maske runter.", "speech": "Hinsetzen. Immer hinsetzen.", "onscreen": "HINSETZEN. IMMER HINSETZEN.", "onscreenRequired": true, "audio": "On-Cam", "dur": "2–5 s", "note": ""}, {"id": "cz1-opa-6-s3", "camera": "Handy auf Stativ, hochkant, Ganzkörper", "action": "Du zu Hause ohne Maske: Einbeinstand, Augen zu", "speech": "", "onscreen": "1. EINBEINSTAND, AUGEN ZU · 20 SEK. JE SEITE", "onscreenRequired": true, "audio": "Musik", "dur": "7 s", "note": ""}, {"id": "cz1-opa-6-s4", "camera": "Handy auf Stativ, hochkant, Ganzkörper", "action": "Du zu Hause ohne Maske: Tandemstand", "speech": "", "onscreen": "2. TANDEMSTAND · 30 SEK.", "onscreenRequired": true, "audio": "Musik", "dur": "7 s", "note": ""}, {"id": "cz1-opa-6-s5", "camera": "Handy auf Stativ, hochkant, Ganzkörper", "action": "Endbild, Maske in der Hand, du grinst", "speech": "Damit du nie so endest. Schick das dem, der mit 85 noch fit sein will.", "onscreen": "SPEICHERN. UND SCHICK DAS WEITER.", "onscreenRequired": true, "audio": "On-Cam", "dur": "3 s", "note": ""}], "caption": "Opa-Oliver aus 2051 hat ein Problem: Wackelt beim sockenanziehen. Damit es nicht so weit kommt: zwei Übungen. Speichern und weiterschicken. #joga #mit70 #einfachmachen", "entry": "Situation first", "audio": "Voice-over", "platforms": ["Instagram", "TikTok", "Facebook"], "status": "Skript fertig", "prodType": "Neudreh", "publishDate": ""}];
const cz1Seed = () => CZ1_SEED.map(p => normPiece({ ...p, created: '2026-11-21', updated: '2026-11-21' }));
// Woche 2–3: „56 gegen 26“ (7 Tests) im Wechsel mit „Mit 70 noch können“, Staffel 2.
const CZ2_SEED = [{"id": "cz1-vs-1", "world": "JOGA", "fn": "REACH", "format": "Serie: 56 gegen 26", "series": "56 gegen 26", "title": "56 GEGEN 26 · TEST 1: TIEFE HOCKE", "hook": "56 gegen 26 · Test 1 von 7: Tiefe Hocke", "variants": "FB: Wie gut ist deine Tiefe Hocke mit 70? Test 1 von 7. | IG: 56 gegen 26, Test 1: Tiefe Hocke. Meine Zahl steht im Video. Deine? | TT: 56 gegen 26. Test 1 von 7: Tiefe Hocke.", "scriptText": "56 GEGEN 26 · TEST 1 VON 7: Tiefe Hocke\n\nDREH: Wohnzimmer, gleiche Einstellung wie bei 56 vs. 26 vom 21.11. Hoodie für den Gag-Take „26“. Nur kurze Sätze, sonst Musik.\n\nTEST: Füße hüftbreit, Fersen bleiben am Boden, so lange halten wie es geht.\nMESSUNG: Sekunden. Deine Zahl muss echt sein, vorher einmal ohne Kamera messen.\n\nAUFBAU (ca. 25 Sek.): Gag-Take 26 scheitert → Schnitt „56“ → echter Test mit Zahl im Bild → 2 Übungen, mit denen man besser wird → Endbild mit nächstem Test.\n\nHOOK PRO PLATTFORM:\n• Facebook: Wie gut ist deine Tiefe Hocke mit 70? Test 1 von 7.\n• Instagram: 56 gegen 26, Test 1: Tiefe Hocke. Meine Zahl steht im Video. Deine?\n• TikTok: 56 gegen 26. Test 1 von 7: Tiefe Hocke.\n\nHINWEIS: „26“ ist ein Gag mit dir im Hoodie, kein Vergleich mit einer echten Person. Wand oder Stuhl in Reichweite, wo es um Balance geht.", "shots": [{"id": "cz1-vs-1-s1", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Gag-Take „26“: Hoodie, Kapuze auf, du versuchst den Test und scheiterst übertrieben", "speech": "26.", "onscreen": "56 GEGEN 26 · TEST 1: TIEFE HOCKE", "onscreenRequired": true, "audio": "On-Cam", "dur": "0–3 s", "note": ""}, {"id": "cz1-vs-1-s2", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Harter Schnitt, ohne Hoodie, gleiche Position", "speech": "56.", "onscreen": "56", "onscreenRequired": true, "audio": "On-Cam", "dur": "3–4 s", "note": ""}, {"id": "cz1-vs-1-s3", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Der echte Test, ehrlich: Füße hüftbreit, Fersen bleiben am Boden, so lange halten wie es geht.", "speech": "", "onscreen": "MEIN ERGEBNIS: [HIER FEHLT: deine echte Zahl] SEKUNDEN", "onscreenRequired": true, "audio": "Musik", "dur": "4–12 s", "note": ""}, {"id": "cz1-vs-1-s4", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "So wirst du besser: Hocke mit Halt am Türrahmen", "speech": "", "onscreen": "SO WIRST DU BESSER 1/2: HOCKE MIT HALT AM TÜRRAHMEN · 30 SEK.", "onscreenRequired": true, "audio": "Musik", "dur": "5 s", "note": ""}, {"id": "cz1-vs-1-s5", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "So wirst du besser: Wade an der Wand dehnen", "speech": "", "onscreen": "SO WIRST DU BESSER 2/2: WADE AN DER WAND DEHNEN · 30 SEK. JE SEITE", "onscreenRequired": true, "audio": "Musik", "dur": "5 s", "note": ""}, {"id": "cz1-vs-1-s6", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Endbild, du stehst, Blick in die Kamera", "speech": "Und deine Zahl? Ab in die Kommentare.", "onscreen": "NÄCHSTER TEST: MITTWOCH · SPEICHERN", "onscreenRequired": true, "audio": "On-Cam", "dur": "3 s", "note": ""}], "caption": "56 gegen 26, Test 1 von 7: Tiefe Hocke. Meine Zahl steht im Video. Mach den Test und schreib deine drunter. Und speichern, die zwei Übungen machen dich besser. #joga #56gegen26 #beweglichkeit #einfachmachen", "entry": "Situation first", "audio": "Musik + kurze Sätze", "platforms": ["Instagram", "TikTok", "Facebook", "YouTube"], "status": "Skript fertig", "prodType": "Neudreh", "publishDate": ""}, {"id": "cz1-vs-2", "world": "JOGA", "fn": "REACH", "format": "Serie: 56 gegen 26", "series": "56 gegen 26", "title": "56 GEGEN 26 · TEST 2: OHNE HÄNDE VOM BODEN", "hook": "56 gegen 26 · Test 2 von 7: Ohne Hände vom Boden", "variants": "FB: Wie gut ist deine Ohne Hände vom Boden mit 70? Test 2 von 7. | IG: 56 gegen 26, Test 2: Ohne Hände vom Boden. Meine Zahl steht im Video. Deine? | TT: 56 gegen 26. Test 2 von 7: Ohne Hände vom Boden.", "scriptText": "56 GEGEN 26 · TEST 2 VON 7: Ohne Hände vom Boden\n\nDREH: Wohnzimmer, gleiche Einstellung wie bei 56 vs. 26 vom 21.11. Hoodie für den Gag-Take „26“. Nur kurze Sätze, sonst Musik.\n\nTEST: Aus dem Schneidersitz aufstehen. Start mit 10 Punkten, jede Stütze (Hand, Knie, Unterarm) kostet einen.\nMESSUNG: Punkte von 10. Deine Zahl muss echt sein, vorher einmal ohne Kamera messen.\n\nAUFBAU (ca. 25 Sek.): Gag-Take 26 scheitert → Schnitt „56“ → echter Test mit Zahl im Bild → 2 Übungen, mit denen man besser wird → Endbild mit nächstem Test.\n\nHOOK PRO PLATTFORM:\n• Facebook: Wie gut ist deine Ohne Hände vom Boden mit 70? Test 2 von 7.\n• Instagram: 56 gegen 26, Test 2: Ohne Hände vom Boden. Meine Zahl steht im Video. Deine?\n• TikTok: 56 gegen 26. Test 2 von 7: Ohne Hände vom Boden.\n\nHINWEIS: „26“ ist ein Gag mit dir im Hoodie, kein Vergleich mit einer echten Person. Wand oder Stuhl in Reichweite, wo es um Balance geht.", "shots": [{"id": "cz1-vs-2-s1", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Gag-Take „26“: Hoodie, Kapuze auf, du versuchst den Test und scheiterst übertrieben", "speech": "26.", "onscreen": "56 GEGEN 26 · TEST 2: OHNE HÄNDE VOM BODEN", "onscreenRequired": true, "audio": "On-Cam", "dur": "0–3 s", "note": ""}, {"id": "cz1-vs-2-s2", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Harter Schnitt, ohne Hoodie, gleiche Position", "speech": "56.", "onscreen": "56", "onscreenRequired": true, "audio": "On-Cam", "dur": "3–4 s", "note": ""}, {"id": "cz1-vs-2-s3", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Der echte Test, ehrlich: Aus dem Schneidersitz aufstehen. Start mit 10 Punkten, jede Stütze (Hand, Knie, Unterarm) kostet einen.", "speech": "", "onscreen": "MEIN ERGEBNIS: [HIER FEHLT: deine echte Zahl] PUNKTE VON 10", "onscreenRequired": true, "audio": "Musik", "dur": "4–12 s", "note": ""}, {"id": "cz1-vs-2-s4", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "So wirst du besser: Aus dem Kniestand aufstehen", "speech": "", "onscreen": "SO WIRST DU BESSER 1/2: AUS DEM KNIESTAND AUFSTEHEN · 5X JE SEITE", "onscreenRequired": true, "audio": "Musik", "dur": "5 s", "note": ""}, {"id": "cz1-vs-2-s5", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "So wirst du besser: Becken heben", "speech": "", "onscreen": "SO WIRST DU BESSER 2/2: BECKEN HEBEN · 10X", "onscreenRequired": true, "audio": "Musik", "dur": "5 s", "note": ""}, {"id": "cz1-vs-2-s6", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Endbild, du stehst, Blick in die Kamera", "speech": "Und deine Zahl? Ab in die Kommentare.", "onscreen": "NÄCHSTER TEST: FREITAG · SPEICHERN", "onscreenRequired": true, "audio": "On-Cam", "dur": "3 s", "note": ""}], "caption": "56 gegen 26, Test 2 von 7: Ohne Hände vom Boden. Meine Zahl steht im Video. Mach den Test und schreib deine drunter. Und speichern, die zwei Übungen machen dich besser. #joga #56gegen26 #beweglichkeit #einfachmachen", "entry": "Situation first", "audio": "Musik + kurze Sätze", "platforms": ["Instagram", "TikTok", "Facebook", "YouTube"], "status": "Skript fertig", "prodType": "Neudreh", "publishDate": ""}, {"id": "cz1-vs-3", "world": "JOGA", "fn": "REACH", "format": "Serie: 56 gegen 26", "series": "56 gegen 26", "title": "56 GEGEN 26 · TEST 3: EINBEINSTAND, AUGEN ZU", "hook": "56 gegen 26 · Test 3 von 7: Einbeinstand, Augen zu", "variants": "FB: Wie gut ist deine Einbeinstand, Augen zu mit 70? Test 3 von 7. | IG: 56 gegen 26, Test 3: Einbeinstand, Augen zu. Meine Zahl steht im Video. Deine? | TT: 56 gegen 26. Test 3 von 7: Einbeinstand, Augen zu.", "scriptText": "56 GEGEN 26 · TEST 3 VON 7: Einbeinstand, Augen zu\n\nDREH: Wohnzimmer, gleiche Einstellung wie bei 56 vs. 26 vom 21.11. Hoodie für den Gag-Take „26“. Nur kurze Sätze, sonst Musik.\n\nTEST: Ein Bein heben, Augen schließen, Zeit stoppen, bis der Fuß runtergeht. Wand oder Stuhl in Reichweite.\nMESSUNG: Sekunden. Deine Zahl muss echt sein, vorher einmal ohne Kamera messen.\n\nAUFBAU (ca. 25 Sek.): Gag-Take 26 scheitert → Schnitt „56“ → echter Test mit Zahl im Bild → 2 Übungen, mit denen man besser wird → Endbild mit nächstem Test.\n\nHOOK PRO PLATTFORM:\n• Facebook: Wie gut ist deine Einbeinstand, Augen zu mit 70? Test 3 von 7.\n• Instagram: 56 gegen 26, Test 3: Einbeinstand, Augen zu. Meine Zahl steht im Video. Deine?\n• TikTok: 56 gegen 26. Test 3 von 7: Einbeinstand, Augen zu.\n\nHINWEIS: „26“ ist ein Gag mit dir im Hoodie, kein Vergleich mit einer echten Person. Wand oder Stuhl in Reichweite, wo es um Balance geht.", "shots": [{"id": "cz1-vs-3-s1", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Gag-Take „26“: Hoodie, Kapuze auf, du versuchst den Test und scheiterst übertrieben", "speech": "26.", "onscreen": "56 GEGEN 26 · TEST 3: EINBEINSTAND, AUGEN ZU", "onscreenRequired": true, "audio": "On-Cam", "dur": "0–3 s", "note": ""}, {"id": "cz1-vs-3-s2", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Harter Schnitt, ohne Hoodie, gleiche Position", "speech": "56.", "onscreen": "56", "onscreenRequired": true, "audio": "On-Cam", "dur": "3–4 s", "note": ""}, {"id": "cz1-vs-3-s3", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Der echte Test, ehrlich: Ein Bein heben, Augen schließen, Zeit stoppen, bis der Fuß runtergeht. Wand oder Stuhl in Reichweite.", "speech": "", "onscreen": "MEIN ERGEBNIS: [HIER FEHLT: deine echte Zahl] SEKUNDEN", "onscreenRequired": true, "audio": "Musik", "dur": "4–12 s", "note": ""}, {"id": "cz1-vs-3-s4", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "So wirst du besser: Einbeinstand, Kopf langsam drehen", "speech": "", "onscreen": "SO WIRST DU BESSER 1/2: EINBEINSTAND, KOPF LANGSAM DREHEN · 30 SEK. JE SEITE", "onscreenRequired": true, "audio": "Musik", "dur": "5 s", "note": ""}, {"id": "cz1-vs-3-s5", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "So wirst du besser: Tandemstand", "speech": "", "onscreen": "SO WIRST DU BESSER 2/2: TANDEMSTAND · 30 SEK.", "onscreenRequired": true, "audio": "Musik", "dur": "5 s", "note": ""}, {"id": "cz1-vs-3-s6", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Endbild, du stehst, Blick in die Kamera", "speech": "Und deine Zahl? Ab in die Kommentare.", "onscreen": "NÄCHSTER TEST: SONNTAG · SPEICHERN", "onscreenRequired": true, "audio": "On-Cam", "dur": "3 s", "note": ""}], "caption": "56 gegen 26, Test 3 von 7: Einbeinstand, Augen zu. Meine Zahl steht im Video. Mach den Test und schreib deine drunter. Und speichern, die zwei Übungen machen dich besser. #joga #56gegen26 #beweglichkeit #einfachmachen", "entry": "Situation first", "audio": "Musik + kurze Sätze", "platforms": ["Instagram", "TikTok", "Facebook", "YouTube"], "status": "Skript fertig", "prodType": "Neudreh", "publishDate": ""}, {"id": "cz1-vs-4", "world": "JOGA", "fn": "REACH", "format": "Serie: 56 gegen 26", "series": "56 gegen 26", "title": "56 GEGEN 26 · TEST 4: VORBEUGE", "hook": "56 gegen 26 · Test 4 von 7: Vorbeuge", "variants": "FB: Wie gut ist deine Vorbeuge mit 70? Test 4 von 7. | IG: 56 gegen 26, Test 4: Vorbeuge. Meine Zahl steht im Video. Deine? | TT: 56 gegen 26. Test 4 von 7: Vorbeuge.", "scriptText": "56 GEGEN 26 · TEST 4 VON 7: Vorbeuge\n\nDREH: Wohnzimmer, gleiche Einstellung wie bei 56 vs. 26 vom 21.11. Hoodie für den Gag-Take „26“. Nur kurze Sätze, sonst Musik.\n\nTEST: Beine gestreckt, langsam vorbeugen. Gemessen wird, wo die Fingerspitzen ankommen: Knie, Schienbein, Zehen, Boden.\nMESSUNG: Wie weit runter. Deine Zahl muss echt sein, vorher einmal ohne Kamera messen.\n\nAUFBAU (ca. 25 Sek.): Gag-Take 26 scheitert → Schnitt „56“ → echter Test mit Zahl im Bild → 2 Übungen, mit denen man besser wird → Endbild mit nächstem Test.\n\nHOOK PRO PLATTFORM:\n• Facebook: Wie gut ist deine Vorbeuge mit 70? Test 4 von 7.\n• Instagram: 56 gegen 26, Test 4: Vorbeuge. Meine Zahl steht im Video. Deine?\n• TikTok: 56 gegen 26. Test 4 von 7: Vorbeuge.\n\nHINWEIS: „26“ ist ein Gag mit dir im Hoodie, kein Vergleich mit einer echten Person. Wand oder Stuhl in Reichweite, wo es um Balance geht.", "shots": [{"id": "cz1-vs-4-s1", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Gag-Take „26“: Hoodie, Kapuze auf, du versuchst den Test und scheiterst übertrieben", "speech": "26.", "onscreen": "56 GEGEN 26 · TEST 4: VORBEUGE", "onscreenRequired": true, "audio": "On-Cam", "dur": "0–3 s", "note": ""}, {"id": "cz1-vs-4-s2", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Harter Schnitt, ohne Hoodie, gleiche Position", "speech": "56.", "onscreen": "56", "onscreenRequired": true, "audio": "On-Cam", "dur": "3–4 s", "note": ""}, {"id": "cz1-vs-4-s3", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Der echte Test, ehrlich: Beine gestreckt, langsam vorbeugen. Gemessen wird, wo die Fingerspitzen ankommen: Knie, Schienbein, Zehen, Boden.", "speech": "", "onscreen": "MEIN ERGEBNIS: [HIER FEHLT: deine echte Zahl] WIE WEIT RUNTER", "onscreenRequired": true, "audio": "Musik", "dur": "4–12 s", "note": ""}, {"id": "cz1-vs-4-s4", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "So wirst du besser: Rumänisches Kreuzheben mit 2 Wasserflaschen", "speech": "", "onscreen": "SO WIRST DU BESSER 1/2: RUMÄNISCHES KREUZHEBEN MIT 2 WASSERFLASCHEN · 10X", "onscreenRequired": true, "audio": "Musik", "dur": "5 s", "note": ""}, {"id": "cz1-vs-4-s5", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "So wirst du besser: Rumpfbeuge mit gebeugten Knien", "speech": "", "onscreen": "SO WIRST DU BESSER 2/2: RUMPFBEUGE MIT GEBEUGTEN KNIEN · 30 SEK.", "onscreenRequired": true, "audio": "Musik", "dur": "5 s", "note": ""}, {"id": "cz1-vs-4-s6", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Endbild, du stehst, Blick in die Kamera", "speech": "Und deine Zahl? Ab in die Kommentare.", "onscreen": "NÄCHSTER TEST: DIENSTAG · SPEICHERN", "onscreenRequired": true, "audio": "On-Cam", "dur": "3 s", "note": ""}], "caption": "56 gegen 26, Test 4 von 7: Vorbeuge. Meine Zahl steht im Video. Mach den Test und schreib deine drunter. Und speichern, die zwei Übungen machen dich besser. #joga #56gegen26 #beweglichkeit #einfachmachen", "entry": "Situation first", "audio": "Musik + kurze Sätze", "platforms": ["Instagram", "TikTok", "Facebook", "YouTube"], "status": "Skript fertig", "prodType": "Neudreh", "publishDate": ""}, {"id": "cz1-vs-5", "world": "JOGA", "fn": "REACH", "format": "Serie: 56 gegen 26", "series": "56 gegen 26", "title": "56 GEGEN 26 · TEST 5: LIEGESTÜTZE AM STÜCK", "hook": "56 gegen 26 · Test 5 von 7: Liegestütze am Stück", "variants": "FB: Wie gut ist deine Liegestütze am Stück mit 70? Test 5 von 7. | IG: 56 gegen 26, Test 5: Liegestütze am Stück. Meine Zahl steht im Video. Deine? | TT: 56 gegen 26. Test 5 von 7: Liegestütze am Stück.", "scriptText": "56 GEGEN 26 · TEST 5 VON 7: Liegestütze am Stück\n\nDREH: Wohnzimmer, gleiche Einstellung wie bei 56 vs. 26 vom 21.11. Hoodie für den Gag-Take „26“. Nur kurze Sätze, sonst Musik.\n\nTEST: Saubere Liegestütze am Stück, Körper bleibt gerade. Abbruch, wenn die Hüfte durchhängt.\nMESSUNG: Anzahl. Deine Zahl muss echt sein, vorher einmal ohne Kamera messen.\n\nAUFBAU (ca. 25 Sek.): Gag-Take 26 scheitert → Schnitt „56“ → echter Test mit Zahl im Bild → 2 Übungen, mit denen man besser wird → Endbild mit nächstem Test.\n\nHOOK PRO PLATTFORM:\n• Facebook: Wie gut ist deine Liegestütze am Stück mit 70? Test 5 von 7.\n• Instagram: 56 gegen 26, Test 5: Liegestütze am Stück. Meine Zahl steht im Video. Deine?\n• TikTok: 56 gegen 26. Test 5 von 7: Liegestütze am Stück.\n\nHINWEIS: „26“ ist ein Gag mit dir im Hoodie, kein Vergleich mit einer echten Person. Wand oder Stuhl in Reichweite, wo es um Balance geht.", "shots": [{"id": "cz1-vs-5-s1", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Gag-Take „26“: Hoodie, Kapuze auf, du versuchst den Test und scheiterst übertrieben", "speech": "26.", "onscreen": "56 GEGEN 26 · TEST 5: LIEGESTÜTZE AM STÜCK", "onscreenRequired": true, "audio": "On-Cam", "dur": "0–3 s", "note": ""}, {"id": "cz1-vs-5-s2", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Harter Schnitt, ohne Hoodie, gleiche Position", "speech": "56.", "onscreen": "56", "onscreenRequired": true, "audio": "On-Cam", "dur": "3–4 s", "note": ""}, {"id": "cz1-vs-5-s3", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Der echte Test, ehrlich: Saubere Liegestütze am Stück, Körper bleibt gerade. Abbruch, wenn die Hüfte durchhängt.", "speech": "", "onscreen": "MEIN ERGEBNIS: [HIER FEHLT: deine echte Zahl] ANZAHL", "onscreenRequired": true, "audio": "Musik", "dur": "4–12 s", "note": ""}, {"id": "cz1-vs-5-s4", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "So wirst du besser: Liegestütz mit Händen auf dem Sofa", "speech": "", "onscreen": "SO WIRST DU BESSER 1/2: LIEGESTÜTZ MIT HÄNDEN AUF DEM SOFA · 3X 8", "onscreenRequired": true, "audio": "Musik", "dur": "5 s", "note": ""}, {"id": "cz1-vs-5-s5", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "So wirst du besser: Unterarmstütz", "speech": "", "onscreen": "SO WIRST DU BESSER 2/2: UNTERARMSTÜTZ · 30 SEK.", "onscreenRequired": true, "audio": "Musik", "dur": "5 s", "note": ""}, {"id": "cz1-vs-5-s6", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Endbild, du stehst, Blick in die Kamera", "speech": "Und deine Zahl? Ab in die Kommentare.", "onscreen": "NÄCHSTER TEST: DONNERSTAG · SPEICHERN", "onscreenRequired": true, "audio": "On-Cam", "dur": "3 s", "note": ""}], "caption": "56 gegen 26, Test 5 von 7: Liegestütze am Stück. Meine Zahl steht im Video. Mach den Test und schreib deine drunter. Und speichern, die zwei Übungen machen dich besser. #joga #56gegen26 #beweglichkeit #einfachmachen", "entry": "Situation first", "audio": "Musik + kurze Sätze", "platforms": ["Instagram", "TikTok", "Facebook", "YouTube"], "status": "Skript fertig", "prodType": "Neudreh", "publishDate": ""}, {"id": "cz1-vs-6", "world": "JOGA", "fn": "REACH", "format": "Serie: 56 gegen 26", "series": "56 gegen 26", "title": "56 GEGEN 26 · TEST 6: STUHLTEST: 30 SEKUNDEN", "hook": "56 gegen 26 · Test 6 von 7: Stuhltest: 30 Sekunden", "variants": "FB: Wie gut ist deine Stuhltest: 30 Sekunden mit 70? Test 6 von 7. | IG: 56 gegen 26, Test 6: Stuhltest: 30 Sekunden. Meine Zahl steht im Video. Deine? | TT: 56 gegen 26. Test 6 von 7: Stuhltest: 30 Sekunden.", "scriptText": "56 GEGEN 26 · TEST 6 VON 7: Stuhltest: 30 Sekunden\n\nDREH: Wohnzimmer, gleiche Einstellung wie bei 56 vs. 26 vom 21.11. Hoodie für den Gag-Take „26“. Nur kurze Sätze, sonst Musik.\n\nTEST: 30 Sekunden lang so oft wie möglich vom Stuhl aufstehen und wieder hinsetzen, Arme vor der Brust verschränkt.\nMESSUNG: Anzahl. Deine Zahl muss echt sein, vorher einmal ohne Kamera messen.\n\nAUFBAU (ca. 25 Sek.): Gag-Take 26 scheitert → Schnitt „56“ → echter Test mit Zahl im Bild → 2 Übungen, mit denen man besser wird → Endbild mit nächstem Test.\n\nHOOK PRO PLATTFORM:\n• Facebook: Wie gut ist deine Stuhltest: 30 Sekunden mit 70? Test 6 von 7.\n• Instagram: 56 gegen 26, Test 6: Stuhltest: 30 Sekunden. Meine Zahl steht im Video. Deine?\n• TikTok: 56 gegen 26. Test 6 von 7: Stuhltest: 30 Sekunden.\n\nHINWEIS: „26“ ist ein Gag mit dir im Hoodie, kein Vergleich mit einer echten Person. Wand oder Stuhl in Reichweite, wo es um Balance geht.", "shots": [{"id": "cz1-vs-6-s1", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Gag-Take „26“: Hoodie, Kapuze auf, du versuchst den Test und scheiterst übertrieben", "speech": "26.", "onscreen": "56 GEGEN 26 · TEST 6: STUHLTEST: 30 SEKUNDEN", "onscreenRequired": true, "audio": "On-Cam", "dur": "0–3 s", "note": ""}, {"id": "cz1-vs-6-s2", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Harter Schnitt, ohne Hoodie, gleiche Position", "speech": "56.", "onscreen": "56", "onscreenRequired": true, "audio": "On-Cam", "dur": "3–4 s", "note": ""}, {"id": "cz1-vs-6-s3", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Der echte Test, ehrlich: 30 Sekunden lang so oft wie möglich vom Stuhl aufstehen und wieder hinsetzen, Arme vor der Brust verschränkt.", "speech": "", "onscreen": "MEIN ERGEBNIS: [HIER FEHLT: deine echte Zahl] ANZAHL", "onscreenRequired": true, "audio": "Musik", "dur": "4–12 s", "note": ""}, {"id": "cz1-vs-6-s4", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "So wirst du besser: Langsam hinsetzen, 5 Sek. runter", "speech": "", "onscreen": "SO WIRST DU BESSER 1/2: LANGSAM HINSETZEN, 5 SEK. RUNTER · 8X", "onscreenRequired": true, "audio": "Musik", "dur": "5 s", "note": ""}, {"id": "cz1-vs-6-s5", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "So wirst du besser: Wadenheben", "speech": "", "onscreen": "SO WIRST DU BESSER 2/2: WADENHEBEN · 15X", "onscreenRequired": true, "audio": "Musik", "dur": "5 s", "note": ""}, {"id": "cz1-vs-6-s6", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Endbild, du stehst, Blick in die Kamera", "speech": "Und deine Zahl? Ab in die Kommentare.", "onscreen": "NÄCHSTER TEST: SAMSTAG · SPEICHERN", "onscreenRequired": true, "audio": "On-Cam", "dur": "3 s", "note": ""}], "caption": "56 gegen 26, Test 6 von 7: Stuhltest: 30 Sekunden. Meine Zahl steht im Video. Mach den Test und schreib deine drunter. Und speichern, die zwei Übungen machen dich besser. #joga #56gegen26 #beweglichkeit #einfachmachen", "entry": "Situation first", "audio": "Musik + kurze Sätze", "platforms": ["Instagram", "TikTok", "Facebook", "YouTube"], "status": "Skript fertig", "prodType": "Neudreh", "publishDate": ""}, {"id": "cz1-vs-7", "world": "JOGA", "fn": "REACH", "format": "Serie: 56 gegen 26", "series": "56 gegen 26", "title": "56 GEGEN 26 · TEST 7: WANDSITZEN", "hook": "56 gegen 26 · Test 7 von 7: Wandsitzen", "variants": "FB: Wie gut ist deine Wandsitzen mit 70? Test 7 von 7. | IG: 56 gegen 26, Test 7: Wandsitzen. Meine Zahl steht im Video. Deine? | TT: 56 gegen 26. Test 7 von 7: Wandsitzen.", "scriptText": "56 GEGEN 26 · TEST 7 VON 7: Wandsitzen\n\nDREH: Wohnzimmer, gleiche Einstellung wie bei 56 vs. 26 vom 21.11. Hoodie für den Gag-Take „26“. Nur kurze Sätze, sonst Musik.\n\nTEST: Rücken an die Wand, Knie im rechten Winkel, so lange halten wie es geht.\nMESSUNG: Sekunden. Deine Zahl muss echt sein, vorher einmal ohne Kamera messen.\n\nAUFBAU (ca. 25 Sek.): Gag-Take 26 scheitert → Schnitt „56“ → echter Test mit Zahl im Bild → 2 Übungen, mit denen man besser wird → Endbild mit nächstem Test.\n\nHOOK PRO PLATTFORM:\n• Facebook: Wie gut ist deine Wandsitzen mit 70? Test 7 von 7.\n• Instagram: 56 gegen 26, Test 7: Wandsitzen. Meine Zahl steht im Video. Deine?\n• TikTok: 56 gegen 26. Test 7 von 7: Wandsitzen.\n\nHINWEIS: „26“ ist ein Gag mit dir im Hoodie, kein Vergleich mit einer echten Person. Wand oder Stuhl in Reichweite, wo es um Balance geht.", "shots": [{"id": "cz1-vs-7-s1", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Gag-Take „26“: Hoodie, Kapuze auf, du versuchst den Test und scheiterst übertrieben", "speech": "26.", "onscreen": "56 GEGEN 26 · TEST 7: WANDSITZEN", "onscreenRequired": true, "audio": "On-Cam", "dur": "0–3 s", "note": ""}, {"id": "cz1-vs-7-s2", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Harter Schnitt, ohne Hoodie, gleiche Position", "speech": "56.", "onscreen": "56", "onscreenRequired": true, "audio": "On-Cam", "dur": "3–4 s", "note": ""}, {"id": "cz1-vs-7-s3", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Der echte Test, ehrlich: Rücken an die Wand, Knie im rechten Winkel, so lange halten wie es geht.", "speech": "", "onscreen": "MEIN ERGEBNIS: [HIER FEHLT: deine echte Zahl] SEKUNDEN", "onscreenRequired": true, "audio": "Musik", "dur": "4–12 s", "note": ""}, {"id": "cz1-vs-7-s4", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "So wirst du besser: Wandsitzen", "speech": "", "onscreen": "SO WIRST DU BESSER 1/2: WANDSITZEN · 3X 20 SEK.", "onscreenRequired": true, "audio": "Musik", "dur": "5 s", "note": ""}, {"id": "cz1-vs-7-s5", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "So wirst du besser: Ausfallschritt am Platz", "speech": "", "onscreen": "SO WIRST DU BESSER 2/2: AUSFALLSCHRITT AM PLATZ · 8X JE SEITE", "onscreenRequired": true, "audio": "Musik", "dur": "5 s", "note": ""}, {"id": "cz1-vs-7-s6", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Endbild, du stehst, Blick in die Kamera", "speech": "Und deine Zahl? Ab in die Kommentare.", "onscreen": "SERIE KOMPLETT · SPEICHERN", "onscreenRequired": true, "audio": "On-Cam", "dur": "3 s", "note": ""}], "caption": "56 gegen 26, Test 7 von 7: Wandsitzen. Meine Zahl steht im Video. Mach den Test und schreib deine drunter. Und speichern, die zwei Übungen machen dich besser. #joga #56gegen26 #beweglichkeit #einfachmachen", "entry": "Situation first", "audio": "Musik + kurze Sätze", "platforms": ["Instagram", "TikTok", "Facebook", "YouTube"], "status": "Skript fertig", "prodType": "Neudreh", "publishDate": ""}, {"id": "cz1-m70b-1", "world": "JOGA", "fn": "REACH", "format": "Serie: Mit 70 noch können", "series": "Mit 70 noch können", "title": "MIT 70 NOCH KÖNNEN · STAFFEL 2 · TEIL 1: EINKAUFSTÜTEN TRAGEN", "hook": "Wenn du mit 70 noch einkaufstüten tragen willst. Teil 1 von 7.", "variants": "", "scriptText": "MIT 70 NOCH KÖNNEN · STAFFEL 2 · TEIL 1 VON 7: Einkaufstüten tragen\n\nDREH: wie Staffel 1, Wohnzimmer, gleiches Outfit, nur Musik. Kann aus Rohmaterial geschnitten werden (dann Produktionsart „Bestand“).\n\nHOOK PRO PLATTFORM:\n• Facebook: Wenn du mit 70 noch einkaufstüten tragen willst. Teil 1 von 7.\n• Instagram: Mit 56 trainiere ich das, damit ich mit 70 noch einkaufstüten tragen kann. Schaffst du alle 3?\n• TikTok: Mit 70 noch können, Staffel 2. Teil 1 von 7: Einkaufstüten tragen.\n\nStaffel 2 läuft im Wechsel mit „56 gegen 26“, deshalb heißt es im Endbild „Teil X am [Tag]“ statt „Morgen“.", "shots": [{"id": "cz1-m70b-1-s1", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Hook im Bild, du stehst bereit", "speech": "", "onscreen": "MIT 70 NOCH KÖNNEN · STAFFEL 2 · TEIL 1", "onscreenRequired": true, "audio": "Musik", "dur": "0–3 s", "note": ""}, {"id": "cz1-m70b-1-s2", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Kreuzheben mit gefüllter Tasche", "speech": "", "onscreen": "1. KREUZHEBEN MIT GEFÜLLTER TASCHE · 10X", "onscreenRequired": true, "audio": "Musik", "dur": "5–7 s", "note": ""}, {"id": "cz1-m70b-1-s3", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Taschen tragen, aufrecht gehen", "speech": "", "onscreen": "2. TASCHEN TRAGEN, AUFRECHT GEHEN · 30 SEK.", "onscreenRequired": true, "audio": "Musik", "dur": "5–7 s", "note": ""}, {"id": "cz1-m70b-1-s4", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Unterarmstütz", "speech": "", "onscreen": "3. UNTERARMSTÜTZ · 30 SEK.", "onscreenRequired": true, "audio": "Musik", "dur": "5–7 s", "note": ""}, {"id": "cz1-m70b-1-s5", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Endbild", "speech": "", "onscreen": "TEIL 2 AM DONNERSTAG: INS AUTO EIN- UND AUSSTEIGEN · SPEICHERN", "onscreenRequired": true, "audio": "Musik", "dur": "3 s", "note": ""}], "caption": "Mit 70 noch können, Staffel 2, Teil 1 von 7: Einkaufstüten tragen. Jede Übung mit Dosis im Video. Speichern und mitmachen. #joga #mit70 #beweglichkeit #einfachmachen", "entry": "Move first", "audio": "Silent/Musik", "platforms": ["Instagram", "TikTok", "Facebook", "YouTube"], "status": "Skript fertig", "prodType": "Neudreh", "publishDate": ""}, {"id": "cz1-m70b-2", "world": "JOGA", "fn": "REACH", "format": "Serie: Mit 70 noch können", "series": "Mit 70 noch können", "title": "MIT 70 NOCH KÖNNEN · STAFFEL 2 · TEIL 2: INS AUTO EIN- UND AUSSTEIGEN", "hook": "Wenn du mit 70 noch ins Auto ein- und aussteigen willst. Teil 2 von 7.", "variants": "", "scriptText": "MIT 70 NOCH KÖNNEN · STAFFEL 2 · TEIL 2 VON 7: Ins Auto ein- und aussteigen\n\nDREH: wie Staffel 1, Wohnzimmer, gleiches Outfit, nur Musik. Kann aus Rohmaterial geschnitten werden (dann Produktionsart „Bestand“).\n\nHOOK PRO PLATTFORM:\n• Facebook: Wenn du mit 70 noch ins Auto ein- und aussteigen willst. Teil 2 von 7.\n• Instagram: Mit 56 trainiere ich das, damit ich mit 70 noch ins Auto ein- und aussteigen kann. Schaffst du alle 3?\n• TikTok: Mit 70 noch können, Staffel 2. Teil 2 von 7: Ins Auto ein- und aussteigen.\n\nStaffel 2 läuft im Wechsel mit „56 gegen 26“, deshalb heißt es im Endbild „Teil X am [Tag]“ statt „Morgen“.", "shots": [{"id": "cz1-m70b-2-s1", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Hook im Bild, du stehst bereit", "speech": "", "onscreen": "MIT 70 NOCH KÖNNEN · STAFFEL 2 · TEIL 2", "onscreenRequired": true, "audio": "Musik", "dur": "0–3 s", "note": ""}, {"id": "cz1-m70b-2-s2", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Seitlicher Ausfallschritt", "speech": "", "onscreen": "1. SEITLICHER AUSFALLSCHRITT · 5X JE SEITE", "onscreenRequired": true, "audio": "Musik", "dur": "5–7 s", "note": ""}, {"id": "cz1-m70b-2-s3", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Rumpfdrehung im Sitzen", "speech": "", "onscreen": "2. RUMPFDREHUNG IM SITZEN · 8X JE SEITE", "onscreenRequired": true, "audio": "Musik", "dur": "5–7 s", "note": ""}, {"id": "cz1-m70b-2-s4", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Vom Stuhl aufstehen ohne Hände", "speech": "", "onscreen": "3. VOM STUHL AUFSTEHEN OHNE HÄNDE · 10X", "onscreenRequired": true, "audio": "Musik", "dur": "5–7 s", "note": ""}, {"id": "cz1-m70b-2-s5", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Endbild", "speech": "", "onscreen": "TEIL 3 AM SAMSTAG: AUFS FAHRRAD STEIGEN · SPEICHERN", "onscreenRequired": true, "audio": "Musik", "dur": "3 s", "note": ""}], "caption": "Mit 70 noch können, Staffel 2, Teil 2 von 7: Ins Auto ein- und aussteigen. Jede Übung mit Dosis im Video. Speichern und mitmachen. #joga #mit70 #beweglichkeit #einfachmachen", "entry": "Move first", "audio": "Silent/Musik", "platforms": ["Instagram", "TikTok", "Facebook", "YouTube"], "status": "Skript fertig", "prodType": "Neudreh", "publishDate": ""}, {"id": "cz1-m70b-3", "world": "JOGA", "fn": "REACH", "format": "Serie: Mit 70 noch können", "series": "Mit 70 noch können", "title": "MIT 70 NOCH KÖNNEN · STAFFEL 2 · TEIL 3: AUFS FAHRRAD STEIGEN", "hook": "Wenn du mit 70 noch aufs Fahrrad steigen willst. Teil 3 von 7.", "variants": "", "scriptText": "MIT 70 NOCH KÖNNEN · STAFFEL 2 · TEIL 3 VON 7: Aufs Fahrrad steigen\n\nDREH: wie Staffel 1, Wohnzimmer, gleiches Outfit, nur Musik. Kann aus Rohmaterial geschnitten werden (dann Produktionsart „Bestand“).\n\nHOOK PRO PLATTFORM:\n• Facebook: Wenn du mit 70 noch aufs Fahrrad steigen willst. Teil 3 von 7.\n• Instagram: Mit 56 trainiere ich das, damit ich mit 70 noch aufs Fahrrad steigen kann. Schaffst du alle 3?\n• TikTok: Mit 70 noch können, Staffel 2. Teil 3 von 7: Aufs Fahrrad steigen.\n\nStaffel 2 läuft im Wechsel mit „56 gegen 26“, deshalb heißt es im Endbild „Teil X am [Tag]“ statt „Morgen“.", "shots": [{"id": "cz1-m70b-3-s1", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Hook im Bild, du stehst bereit", "speech": "", "onscreen": "MIT 70 NOCH KÖNNEN · STAFFEL 2 · TEIL 3", "onscreenRequired": true, "audio": "Musik", "dur": "0–3 s", "note": ""}, {"id": "cz1-m70b-3-s2", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Bein seitlich heben im Stand", "speech": "", "onscreen": "1. BEIN SEITLICH HEBEN IM STAND · 10X JE SEITE", "onscreenRequired": true, "audio": "Musik", "dur": "5–7 s", "note": ""}, {"id": "cz1-m70b-3-s3", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Knie hoch über ein Hindernis", "speech": "", "onscreen": "2. KNIE HOCH ÜBER EIN HINDERNIS · 8X JE SEITE", "onscreenRequired": true, "audio": "Musik", "dur": "5–7 s", "note": ""}, {"id": "cz1-m70b-3-s4", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Einbeinstand", "speech": "", "onscreen": "3. EINBEINSTAND · 30 SEK. JE SEITE", "onscreenRequired": true, "audio": "Musik", "dur": "5–7 s", "note": ""}, {"id": "cz1-m70b-3-s5", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Endbild", "speech": "", "onscreen": "TEIL 4 AM MONTAG: ETWAS AUS DEM OBEREN REGAL HOLEN · SPEICHERN", "onscreenRequired": true, "audio": "Musik", "dur": "3 s", "note": ""}], "caption": "Mit 70 noch können, Staffel 2, Teil 3 von 7: Aufs Fahrrad steigen. Jede Übung mit Dosis im Video. Speichern und mitmachen. #joga #mit70 #beweglichkeit #einfachmachen", "entry": "Move first", "audio": "Silent/Musik", "platforms": ["Instagram", "TikTok", "Facebook", "YouTube"], "status": "Skript fertig", "prodType": "Neudreh", "publishDate": ""}, {"id": "cz1-m70b-4", "world": "JOGA", "fn": "REACH", "format": "Serie: Mit 70 noch können", "series": "Mit 70 noch können", "title": "MIT 70 NOCH KÖNNEN · STAFFEL 2 · TEIL 4: ETWAS AUS DEM OBEREN REGAL HOLEN", "hook": "Wenn du mit 70 noch etwas aus dem oberen Regal holen willst. Teil 4 von 7.", "variants": "", "scriptText": "MIT 70 NOCH KÖNNEN · STAFFEL 2 · TEIL 4 VON 7: Etwas aus dem oberen Regal holen\n\nDREH: wie Staffel 1, Wohnzimmer, gleiches Outfit, nur Musik. Kann aus Rohmaterial geschnitten werden (dann Produktionsart „Bestand“).\n\nHOOK PRO PLATTFORM:\n• Facebook: Wenn du mit 70 noch etwas aus dem oberen Regal holen willst. Teil 4 von 7.\n• Instagram: Mit 56 trainiere ich das, damit ich mit 70 noch etwas aus dem oberen Regal holen kann. Schaffst du alle 3?\n• TikTok: Mit 70 noch können, Staffel 2. Teil 4 von 7: Etwas aus dem oberen Regal holen.\n\nStaffel 2 läuft im Wechsel mit „56 gegen 26“, deshalb heißt es im Endbild „Teil X am [Tag]“ statt „Morgen“.", "shots": [{"id": "cz1-m70b-4-s1", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Hook im Bild, du stehst bereit", "speech": "", "onscreen": "MIT 70 NOCH KÖNNEN · STAFFEL 2 · TEIL 4", "onscreenRequired": true, "audio": "Musik", "dur": "0–3 s", "note": ""}, {"id": "cz1-m70b-4-s2", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Arme an der Wand hochschieben", "speech": "", "onscreen": "1. ARME AN DER WAND HOCHSCHIEBEN · 10X", "onscreenRequired": true, "audio": "Musik", "dur": "5–7 s", "note": ""}, {"id": "cz1-m70b-4-s3", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Flasche über Kopf drücken", "speech": "", "onscreen": "2. FLASCHE ÜBER KOPF DRÜCKEN · 10X", "onscreenRequired": true, "audio": "Musik", "dur": "5–7 s", "note": ""}, {"id": "cz1-m70b-4-s4", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Zehenstand", "speech": "", "onscreen": "3. ZEHENSTAND · 15X", "onscreenRequired": true, "audio": "Musik", "dur": "5–7 s", "note": ""}, {"id": "cz1-m70b-4-s5", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Endbild", "speech": "", "onscreen": "TEIL 5 AM MITTWOCH: DIE ZEHENNÄGEL SELBST SCHNEIDEN · SPEICHERN", "onscreenRequired": true, "audio": "Musik", "dur": "3 s", "note": ""}], "caption": "Mit 70 noch können, Staffel 2, Teil 4 von 7: Etwas aus dem oberen Regal holen. Jede Übung mit Dosis im Video. Speichern und mitmachen. #joga #mit70 #beweglichkeit #einfachmachen", "entry": "Move first", "audio": "Silent/Musik", "platforms": ["Instagram", "TikTok", "Facebook", "YouTube"], "status": "Skript fertig", "prodType": "Neudreh", "publishDate": ""}, {"id": "cz1-m70b-5", "world": "JOGA", "fn": "REACH", "format": "Serie: Mit 70 noch können", "series": "Mit 70 noch können", "title": "MIT 70 NOCH KÖNNEN · STAFFEL 2 · TEIL 5: DIE ZEHENNÄGEL SELBST SCHNEIDEN", "hook": "Wenn du mit 70 noch die Zehennägel selbst schneiden willst. Teil 5 von 7.", "variants": "", "scriptText": "MIT 70 NOCH KÖNNEN · STAFFEL 2 · TEIL 5 VON 7: Die Zehennägel selbst schneiden\n\nDREH: wie Staffel 1, Wohnzimmer, gleiches Outfit, nur Musik. Kann aus Rohmaterial geschnitten werden (dann Produktionsart „Bestand“).\n\nHOOK PRO PLATTFORM:\n• Facebook: Wenn du mit 70 noch die Zehennägel selbst schneiden willst. Teil 5 von 7.\n• Instagram: Mit 56 trainiere ich das, damit ich mit 70 noch die Zehennägel selbst schneiden kann. Schaffst du alle 3?\n• TikTok: Mit 70 noch können, Staffel 2. Teil 5 von 7: Die Zehennägel selbst schneiden.\n\nStaffel 2 läuft im Wechsel mit „56 gegen 26“, deshalb heißt es im Endbild „Teil X am [Tag]“ statt „Morgen“.", "shots": [{"id": "cz1-m70b-5-s1", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Hook im Bild, du stehst bereit", "speech": "", "onscreen": "MIT 70 NOCH KÖNNEN · STAFFEL 2 · TEIL 5", "onscreenRequired": true, "audio": "Musik", "dur": "0–3 s", "note": ""}, {"id": "cz1-m70b-5-s2", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Figur 4 im Sitzen", "speech": "", "onscreen": "1. FIGUR 4 IM SITZEN · 30 SEK. JE SEITE", "onscreenRequired": true, "audio": "Musik", "dur": "5–7 s", "note": ""}, {"id": "cz1-m70b-5-s3", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Knie zur Brust im Liegen", "speech": "", "onscreen": "2. KNIE ZUR BRUST IM LIEGEN · 30 SEK. JE SEITE", "onscreenRequired": true, "audio": "Musik", "dur": "5–7 s", "note": ""}, {"id": "cz1-m70b-5-s4", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Tiefe Hocke", "speech": "", "onscreen": "3. TIEFE HOCKE · 30 SEK.", "onscreenRequired": true, "audio": "Musik", "dur": "5–7 s", "note": ""}, {"id": "cz1-m70b-5-s5", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Endbild", "speech": "", "onscreen": "TEIL 6 AM FREITAG: MIT KINDERN AUF DEM BODEN SPIELEN · SPEICHERN", "onscreenRequired": true, "audio": "Musik", "dur": "3 s", "note": ""}], "caption": "Mit 70 noch können, Staffel 2, Teil 5 von 7: Die Zehennägel selbst schneiden. Jede Übung mit Dosis im Video. Speichern und mitmachen. #joga #mit70 #beweglichkeit #einfachmachen", "entry": "Move first", "audio": "Silent/Musik", "platforms": ["Instagram", "TikTok", "Facebook", "YouTube"], "status": "Skript fertig", "prodType": "Neudreh", "publishDate": ""}, {"id": "cz1-m70b-6", "world": "JOGA", "fn": "REACH", "format": "Serie: Mit 70 noch können", "series": "Mit 70 noch können", "title": "MIT 70 NOCH KÖNNEN · STAFFEL 2 · TEIL 6: MIT KINDERN AUF DEM BODEN SPIELEN", "hook": "Wenn du mit 70 noch mit Kindern auf dem Boden spielen willst. Teil 6 von 7.", "variants": "", "scriptText": "MIT 70 NOCH KÖNNEN · STAFFEL 2 · TEIL 6 VON 7: Mit Kindern auf dem Boden spielen\n\nDREH: wie Staffel 1, Wohnzimmer, gleiches Outfit, nur Musik. Kann aus Rohmaterial geschnitten werden (dann Produktionsart „Bestand“).\n\nHOOK PRO PLATTFORM:\n• Facebook: Wenn du mit 70 noch mit Kindern auf dem Boden spielen willst. Teil 6 von 7.\n• Instagram: Mit 56 trainiere ich das, damit ich mit 70 noch mit Kindern auf dem Boden spielen kann. Schaffst du alle 3?\n• TikTok: Mit 70 noch können, Staffel 2. Teil 6 von 7: Mit Kindern auf dem Boden spielen.\n\nStaffel 2 läuft im Wechsel mit „56 gegen 26“, deshalb heißt es im Endbild „Teil X am [Tag]“ statt „Morgen“.", "shots": [{"id": "cz1-m70b-6-s1", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Hook im Bild, du stehst bereit", "speech": "", "onscreen": "MIT 70 NOCH KÖNNEN · STAFFEL 2 · TEIL 6", "onscreenRequired": true, "audio": "Musik", "dur": "0–3 s", "note": ""}, {"id": "cz1-m70b-6-s2", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Vom Kniestand in den Halbkniestand", "speech": "", "onscreen": "1. VOM KNIESTAND IN DEN HALBKNIESTAND · 5X JE SEITE", "onscreenRequired": true, "audio": "Musik", "dur": "5–7 s", "note": ""}, {"id": "cz1-m70b-6-s3", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Krabbeln im Vierfüßler", "speech": "", "onscreen": "2. KRABBELN IM VIERFÜSSLER · 20 SEK.", "onscreenRequired": true, "audio": "Musik", "dur": "5–7 s", "note": ""}, {"id": "cz1-m70b-6-s4", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Ohne Hände aufstehen", "speech": "", "onscreen": "3. OHNE HÄNDE AUFSTEHEN · 5X", "onscreenRequired": true, "audio": "Musik", "dur": "5–7 s", "note": ""}, {"id": "cz1-m70b-6-s5", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Endbild", "speech": "", "onscreen": "TEIL 7 AM SONNTAG: NICHT HINFALLEN, WENN DU STOLPERST · SPEICHERN", "onscreenRequired": true, "audio": "Musik", "dur": "3 s", "note": ""}], "caption": "Mit 70 noch können, Staffel 2, Teil 6 von 7: Mit Kindern auf dem Boden spielen. Jede Übung mit Dosis im Video. Speichern und mitmachen. #joga #mit70 #beweglichkeit #einfachmachen", "entry": "Move first", "audio": "Silent/Musik", "platforms": ["Instagram", "TikTok", "Facebook", "YouTube"], "status": "Skript fertig", "prodType": "Neudreh", "publishDate": ""}, {"id": "cz1-m70b-7", "world": "JOGA", "fn": "REACH", "format": "Serie: Mit 70 noch können", "series": "Mit 70 noch können", "title": "MIT 70 NOCH KÖNNEN · STAFFEL 2 · TEIL 7: NICHT HINFALLEN, WENN DU STOLPERST", "hook": "Wenn du mit 70 noch nicht hinfallen, wenn du stolperst willst. Teil 7 von 7.", "variants": "", "scriptText": "MIT 70 NOCH KÖNNEN · STAFFEL 2 · TEIL 7 VON 7: Nicht hinfallen, wenn du stolperst\n\nDREH: wie Staffel 1, Wohnzimmer, gleiches Outfit, nur Musik. Kann aus Rohmaterial geschnitten werden (dann Produktionsart „Bestand“).\n\nHOOK PRO PLATTFORM:\n• Facebook: Wenn du mit 70 noch nicht hinfallen, wenn du stolperst willst. Teil 7 von 7.\n• Instagram: Mit 56 trainiere ich das, damit ich mit 70 noch nicht hinfallen, wenn du stolperst kann. Schaffst du alle 3?\n• TikTok: Mit 70 noch können, Staffel 2. Teil 7 von 7: Nicht hinfallen, wenn du stolperst.\n\nStaffel 2 läuft im Wechsel mit „56 gegen 26“, deshalb heißt es im Endbild „Teil X am [Tag]“ statt „Morgen“.", "shots": [{"id": "cz1-m70b-7-s1", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Hook im Bild, du stehst bereit", "speech": "", "onscreen": "MIT 70 NOCH KÖNNEN · STAFFEL 2 · TEIL 7", "onscreenRequired": true, "audio": "Musik", "dur": "0–3 s", "note": ""}, {"id": "cz1-m70b-7-s2", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Schneller Ausfallschritt nach vorn", "speech": "", "onscreen": "1. SCHNELLER AUSFALLSCHRITT NACH VORN · 8X JE SEITE", "onscreenRequired": true, "audio": "Musik", "dur": "5–7 s", "note": ""}, {"id": "cz1-m70b-7-s3", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Einbeinstand, Kopf drehen", "speech": "", "onscreen": "2. EINBEINSTAND, KOPF DREHEN · 20 SEK. JE SEITE", "onscreenRequired": true, "audio": "Musik", "dur": "5–7 s", "note": ""}, {"id": "cz1-m70b-7-s4", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Kleine Sprünge auf der Stelle", "speech": "", "onscreen": "3. KLEINE SPRÜNGE AUF DER STELLE · 20X", "onscreenRequired": true, "audio": "Musik", "dur": "5–7 s", "note": ""}, {"id": "cz1-m70b-7-s5", "camera": "Handy auf Stativ, hochkant, Ganzkörper, Wohnzimmer", "action": "Endbild", "speech": "", "onscreen": "STAFFEL 2 KOMPLETT · SPEICHERN", "onscreenRequired": true, "audio": "Musik", "dur": "3 s", "note": ""}], "caption": "Mit 70 noch können, Staffel 2, Teil 7 von 7: Nicht hinfallen, wenn du stolperst. Jede Übung mit Dosis im Video. Speichern und mitmachen. #joga #mit70 #beweglichkeit #einfachmachen", "entry": "Move first", "audio": "Silent/Musik", "platforms": ["Instagram", "TikTok", "Facebook", "YouTube"], "status": "Skript fertig", "prodType": "Neudreh", "publishDate": ""}];
// Saisonale JOGA-Flows: Wintersonnenwende (21.12.) und 365 (31.12.) mit optionalen Testreel-Varianten. Choreografien unverändert aus dem Briefing.
const SEASONAL_SEED = [{"world": "JOGA", "fn": "REACH", "format": "Special Flow", "series": "Saisonale JOGA-Flows", "entry": "Move first", "audio": "Silent/Musik", "entryManual": true, "audioManual": true, "platforms": ["Instagram", "TikTok", "Facebook"], "status": "Idee", "prodType": "Neudreh", "speech": "", "moveIds": [], "material": "", "perf": [], "shootId": "", "cutId": "", "src": "Briefing Saisonale JOGA-Flows (01.12.2026)", "planPhase": "", "preproductionRequired": true, "productionDate": "", "tile": {}, "tip": "", "variantOf": "", "id": "sf-wintersonnenwende", "title": "JOGA. WINTERSONNENWENDE. (TURNING POINT)", "hook": "Kürzester Tag des Jahres.", "cover": "JOGA.\nWINTERSONNENWENDE.\nAB JETZT GEHT'S WIEDER AUFWÄRTS.", "goal": "Anlass: Wintersonnenwende. Ca. 90 Sek., Special Flow, ruhig, kraftvoll, fließend. Fokus Wirbelsäule, Mobilität, Ganzkörper. Briefing-Status: Konzept erstellt · Priorität hoch · Referenz: Sonnenfinsternis-Gruß vom 12.08.2026.", "evidence": "Choreografie praktisch noch nicht validiert. Erst nach dem Praxistest auf „Drehbereit“ setzen.", "variants": "Optionale Testreel-Variante (kürzer), 21.12. 18:30 → eigenes Piece „Testreel-Variante“.", "shots": [{"id": "sf-wintersonnenwende-s0", "camera": "Seitlich, statisch, gesamter Körper sichtbar, möglichst One-Take", "action": "Phase 2, Schritt 7: zwei Sekunden völlige Ruhe in der Child's Pose, als Vorschau vor den Anfang geschnitten", "speech": "", "onscreen": "KÜRZESTER TAG DES JAHRES.", "onscreenRequired": true, "audio": "Musik", "dur": "0–2 s (Einstieg, vor Phase 1)", "note": "Schnitt, keine Änderung der Choreografie"}, {"id": "sf-wintersonnenwende-s1", "camera": "Seitlich, statisch, gesamter Körper sichtbar, möglichst One-Take", "action": "Phase 1 – DESCEND: 1. Tadasana. · 2. Große Armkreise über die Seiten nach oben. · 3. Leichte Rückbeuge. · 4. Chair, Arme nach vorne führen. · 5. Aufrichten und öffnen. · 6. Erneut Chair. · 7. Forward Fold. · 8. Half Lift. · 9. Hände zum Boden.", "speech": "", "onscreen": "RUNTER.", "onscreenRequired": true, "audio": "Musik", "dur": "0–20 Sek.", "note": ""}, {"id": "sf-wintersonnenwende-s2", "camera": "Seitlich, statisch, gesamter Körper sichtbar, möglichst One-Take", "action": "Phase 2 – THE LOWEST POINT: 1. Sprung oder Schritt zurück ins Plank. · 2. Langsames Chaturanga bis zur Bauchlage. · 3. Low Cobra. · 4. Über den Vierfüßler in die Child's Pose. · 5. Arme neben dem Körper nach hinten legen. · 6. Kopf ablegen. · 7. Zwei Sekunden völlige Ruhe.", "speech": "", "onscreen": "GANZ UNTEN.", "onscreenRequired": true, "audio": "Musik", "dur": "20–40 Sek.", "note": ""}, {"id": "sf-wintersonnenwende-s3", "camera": "Seitlich, statisch, gesamter Körper sichtbar, möglichst One-Take", "action": "Phase 3 – THE TURN: 1. Arme knapp über dem Boden seitlich nach vorne kreisen. · 2. Hände aufsetzen. · 3. Über eine runde Wirbelsäule nach vorne in den Vierfüßler rollen. · 4. Kontrolliert in die Bauchlage wechseln. · 5. In die Cobra öffnen. · 6. Über den Vierfüßler zurück in den Down Dog.", "speech": "", "onscreen": "DIE WENDE.", "onscreenRequired": true, "audio": "Musik", "dur": "40–55 Sek.", "note": ""}, {"id": "sf-wintersonnenwende-s4", "camera": "Seitlich, statisch, gesamter Körper sichtbar, möglichst One-Take", "action": "Phase 4 – THE RISE: 1. Three-Legged Dog rechts. · 2. Rechter Fuß nach vorne. · 3. Low Lunge. · 4. Großer Armkreis nach oben. · 5. Leichte Rückbeuge. · 6. Hände zum Boden. · 7. Down Dog. · 8. Sequenz links wiederholen.", "speech": "", "onscreen": "WIEDER HOCH.", "onscreenRequired": true, "audio": "Musik", "dur": "55–80 Sek.", "note": ""}, {"id": "sf-wintersonnenwende-s5", "camera": "Seitlich, statisch, gesamter Körper sichtbar, möglichst One-Take", "action": "Phase 5 – BACK TO THE LIGHT: 1. Hände zum Boden. · 2. Hinteren Fuß nach vorne setzen. · 3. Forward Fold. · 4. Kontrolliert aufrollen. · 5. Großer Armkreis über die Seiten. · 6. Brust öffnen. · 7. Blick nach oben. · 8. Hände zum Herzen führen.", "speech": "", "onscreen": "AB JETZT AUFWÄRTS.", "onscreenRequired": true, "audio": "Musik", "dur": "80–90 Sek.", "note": ""}, {"id": "sf-wintersonnenwende-s9", "camera": "Seitlich, statisch, gesamter Körper sichtbar, möglichst One-Take", "action": "Endbild: Schlussposition stehen lassen", "speech": "", "onscreen": "MORGEN FRÜH MITMACHEN. SPEICHERN.", "onscreenRequired": true, "audio": "Musik", "dur": "letzte 2 s", "note": ""}], "scriptText": "JOGA. WINTERSONNENWENDE. · Arbeitstitel TURNING POINT · ca. 90 Sek. · Choreografie: Abwärtsbewegung – tiefster Punkt – Aufwärtsbewegung\n\nSTATUS: Choreografie praktisch noch nicht validiert. Erst nach dem Praxistest auf „Drehbereit“ setzen.\n\nEINSTIEG (Schnitt, 0–2 Sek.): Phase 2, Schritt 7: zwei Sekunden völlige Ruhe in der Child's Pose, als Vorschau vor den Anfang geschnitten · Text im Bild: KÜRZESTER TAG DES JAHRES.\n\nIDEE\nDer Körper wird zunehmend kleiner, tiefer und geschlossener. Am tiefsten Punkt kommt die Bewegung kurz zum Stillstand. Anschließend wächst der Körper wieder nach oben. Die Bewegungsdramaturgie greift die Wintersonnenwende auf.\n\nBEWEGUNGSMANUSKRIPT (Yoga-Begriffe nur intern, nicht in Bild oder Caption)\nPhase 1 – DESCEND | 0–20 Sek. | Text im Bild: RUNTER.\n1. Tadasana.\n2. Große Armkreise über die Seiten nach oben.\n3. Leichte Rückbeuge.\n4. Chair, Arme nach vorne führen.\n5. Aufrichten und öffnen.\n6. Erneut Chair.\n7. Forward Fold.\n8. Half Lift.\n9. Hände zum Boden.\n\nPhase 2 – THE LOWEST POINT | 20–40 Sek. | Text im Bild: GANZ UNTEN.\n1. Sprung oder Schritt zurück ins Plank.\n2. Langsames Chaturanga bis zur Bauchlage.\n3. Low Cobra.\n4. Über den Vierfüßler in die Child's Pose.\n5. Arme neben dem Körper nach hinten legen.\n6. Kopf ablegen.\n7. Zwei Sekunden völlige Ruhe.\n\nPhase 3 – THE TURN | 40–55 Sek. | Text im Bild: DIE WENDE.\n1. Arme knapp über dem Boden seitlich nach vorne kreisen.\n2. Hände aufsetzen.\n3. Über eine runde Wirbelsäule nach vorne in den Vierfüßler rollen.\n4. Kontrolliert in die Bauchlage wechseln.\n5. In die Cobra öffnen.\n6. Über den Vierfüßler zurück in den Down Dog.\n\nPhase 4 – THE RISE | 55–80 Sek. | Text im Bild: WIEDER HOCH.\n1. Three-Legged Dog rechts.\n2. Rechter Fuß nach vorne.\n3. Low Lunge.\n4. Großer Armkreis nach oben.\n5. Leichte Rückbeuge.\n6. Hände zum Boden.\n7. Down Dog.\n8. Sequenz links wiederholen.\n\nPhase 5 – BACK TO THE LIGHT | 80–90 Sek. | Text im Bild: AB JETZT AUFWÄRTS.\n1. Hände zum Boden.\n2. Hinteren Fuß nach vorne setzen.\n3. Forward Fold.\n4. Kontrolliert aufrollen.\n5. Großer Armkreis über die Seiten.\n6. Brust öffnen.\n7. Blick nach oben.\n8. Hände zum Herzen führen.\n\nENDBILD: Text im Bild: MORGEN FRÜH MITMACHEN. SPEICHERN.\n\nSIGNATURE MOVEMENT\nTHE RISE: Aus der vollkommenen Ruhe in der Child's Pose entsteht über einen bodennahen Armkreis und eine Wirbelsäulenwelle eine neue Aufwärtsbewegung.\n\nDREH UND SCHNITT\n• Seitlich, statisch, gesamter Körper sichtbar, möglichst One-Take\n• Musik mit langsamem Aufbau\n• Musikalischer Wendepunkt in Phase 3\n• Keine unnötigen Effekte\n• Optional: kürzere Testreel-Variante\n\nVERÖFFENTLICHUNG: Mo 21.12.2026, 07:00 · Instagram, TikTok, Facebook · 9:16", "caption": "Heute ist der kürzeste Tag des Jahres. Ab jetzt geht's wieder aufwärts.\n\nMein ganz eigener JOGA-Flow zur Wintersonnenwende.\n\nErst runter. Dann wieder hoch.\n\nSpeichern und morgen früh mitmachen.\n\n#JOGA #Wintersonnenwende #Bewegung #Mobility #nichtyoga", "publishDate": "2026-12-21", "publishTime": "07:00", "tasks": [{"id": "sf-wintersonnenwende-t1", "date": "2026-12-14", "time": "", "label": "Choreografie praktisch testen", "done": false}, {"id": "sf-wintersonnenwende-t2", "date": "2026-12-15", "time": "", "label": "Übergänge und Timing optimieren", "done": false}, {"id": "sf-wintersonnenwende-t3", "date": "2026-12-16", "time": "", "label": "Musik auswählen", "done": false}, {"id": "sf-wintersonnenwende-t4", "date": "2026-12-17", "time": "", "label": "Video drehen", "done": false}, {"id": "sf-wintersonnenwende-t5", "date": "2026-12-18", "time": "", "label": "Schnitt und Cover erstellen", "done": false}, {"id": "sf-wintersonnenwende-t6", "date": "2026-12-19", "time": "", "label": "Finale Abnahme", "done": false}, {"id": "sf-wintersonnenwende-t7", "date": "2026-12-21", "time": "07:00", "label": "Veröffentlichung", "done": false}, {"id": "sf-wintersonnenwende-t8", "date": "2026-12-21", "time": "18:30", "label": "Optionale Testreel-Variante", "done": false}, {"id": "sf-wintersonnenwende-t9", "date": "2026-12-22", "time": "", "label": "Erste Performance-Auswertung", "done": false}, {"id": "sf-wintersonnenwende-t10", "date": "2026-12-28", "time": "", "label": "Sieben-Tage-Auswertung", "done": false}]}, {"world": "JOGA", "fn": "REACH", "format": "Special Flow", "series": "Saisonale JOGA-Flows", "entry": "Move first", "audio": "Silent/Musik", "entryManual": true, "audioManual": true, "platforms": ["Instagram", "TikTok", "Facebook"], "status": "Idee", "prodType": "Recut", "speech": "", "moveIds": [], "material": "", "perf": [], "shootId": "", "cutId": "", "src": "Briefing Saisonale JOGA-Flows (01.12.2026)", "planPhase": "", "preproductionRequired": false, "productionDate": "", "tile": {}, "tip": "", "variantOf": "sf-wintersonnenwende", "id": "sf-wintersonnenwende-test", "title": "JOGA. WINTERSONNENWENDE. · TESTREEL-VARIANTE (OPTIONAL)", "hook": "Kürzester Tag des Jahres.", "cover": "JOGA.\nWINTERSONNENWENDE.\nAB JETZT GEHT'S WIEDER AUFWÄRTS.", "caption": "Heute ist der kürzeste Tag des Jahres. Ab jetzt geht's wieder aufwärts.\n\nMein ganz eigener JOGA-Flow zur Wintersonnenwende.\n\nErst runter. Dann wieder hoch.\n\nSpeichern und morgen früh mitmachen.\n\n#JOGA #Wintersonnenwende #Bewegung #Mobility #nichtyoga", "goal": "Optionale kürzere Testreel-Variante von „JOGA. Wintersonnenwende.“. Schnitt aus dem Hauptdreh, kein eigener Dreh.", "evidence": "Choreografie praktisch noch nicht validiert. Erst nach dem Praxistest auf „Drehbereit“ setzen.", "variants": "", "shots": [], "scriptText": "Variante von: JOGA. WINTERSONNENWENDE. (TURNING POINT)\nKürzere Fassung aus demselben Dreh. Länge und Schnitt: [HIER FEHLT: Länge der Testreel-Variante]\nVeröffentlichung optional: Mo 21.12.2026, 18:30", "publishDate": "2026-12-21", "publishTime": "18:30", "tasks": []}, {"world": "JOGA", "fn": "REACH", "format": "Special Flow", "series": "Saisonale JOGA-Flows", "entry": "Move first", "audio": "Silent/Musik", "entryManual": true, "audioManual": true, "platforms": ["Instagram", "TikTok", "Facebook"], "status": "Idee", "prodType": "Neudreh", "speech": "", "moveIds": [], "material": "", "perf": [], "shootId": "", "cutId": "", "src": "Briefing Saisonale JOGA-Flows (01.12.2026)", "planPhase": "", "preproductionRequired": true, "productionDate": "", "tile": {}, "tip": "", "variantOf": "", "id": "sf-365", "title": "JOGA. 365. (FULL CIRCLE)", "hook": "JOGA. 365. Das Jahr endet. Die Bewegung nicht.", "cover": "JOGA.\n365.\nDAS JAHR ENDET.\nDIE BEWEGUNG NICHT.", "goal": "Anlass: Jahreswechsel. Ca. 60 Sek., Special Flow / Markenstatement, dynamisch, kontrolliert, fließend. Fokus Hüfte, Rotation, Ganzkörper. 360-Grad-Flow als Endlosloop, Evergreen-Potenzial hoch. Briefing-Status: Konzept erstellt · Priorität hoch.", "evidence": "Choreografie praktisch noch nicht validiert. Erst nach dem Praxistest auf „Drehbereit“ setzen.", "variants": "Optionale Neujahrs-Testreel-Variante, 01.01.2027 07:00 → eigenes Piece „Neujahrs-Variante“. Optional: zweite Hook für Neujahr.", "shots": [{"id": "sf-365-s0", "camera": "Frontal, statisch, gesamter Bewegungsradius sichtbar, keine Perspektivwechsel, möglichst One-Take", "action": "Ausschnitt mitten aus der ersten Drehung (Phase 2), als Vorschau vor den Anfang geschnitten", "speech": "", "onscreen": "DAS JAHR ENDET. DIE BEWEGUNG NICHT.", "onscreenRequired": true, "audio": "Musik", "dur": "0–2 s (Einstieg, vor Phase 1)", "note": "Schnitt, keine Änderung der Choreografie"}, {"id": "sf-365-s1", "camera": "Frontal, statisch, gesamter Bewegungsradius sichtbar, keine Perspektivwechsel, möglichst One-Take", "action": "Phase 1 – START: 1. Tadasana, Blick zur Kamera. · 2. Großer Armkreis über die Seiten. · 3. Rechten Fuß zur Seite setzen. · 4. Tiefer Squat. · 5. Arme nach vorne führen. · 6. Hände zum Herzen.", "speech": "", "onscreen": "0°", "onscreenRequired": true, "audio": "Musik", "dur": "0–10 Sek. · 0 Grad", "note": ""}, {"id": "sf-365-s2", "camera": "Frontal, statisch, gesamter Bewegungsradius sichtbar, keine Perspektivwechsel, möglichst One-Take", "action": "Phase 2 – FIRST TURN: 1. Gewicht nach rechts verlagern. · 2. Seitlicher Ausfallschritt rechts. · 3. Füße nach rechts umsetzen. · 4. High Lunge, rechtes Bein vorne. · 5. Arme nach oben führen. · 6. Oberkörper nach rechts öffnen. · 7. Arme weit auseinanderführen. · 8. Zurück zur Mitte. · 9. Hände zum Boden.", "speech": "", "onscreen": "90°", "onscreenRequired": true, "audio": "Musik", "dur": "10–22 Sek. · 90 Grad", "note": ""}, {"id": "sf-365-s3", "camera": "Frontal, statisch, gesamter Bewegungsradius sichtbar, keine Perspektivwechsel, möglichst One-Take", "action": "Phase 3 – HALFWAY: 1. Hinteren Fuß nach vorne setzen. · 2. Über kleine Schritte um weitere 90 Grad drehen. · 3. Breiter Stand, Rücken zur Kamera. · 4. Goddess. · 5. Arme in Cactus-Position. · 6. Seitbeuge rechts. · 7. Seitbeuge links. · 8. Beine strecken. · 9. Großer Armkreis.", "speech": "", "onscreen": "180°", "onscreenRequired": true, "audio": "Musik", "dur": "22–35 Sek. · 180 Grad", "note": ""}, {"id": "sf-365-s4", "camera": "Frontal, statisch, gesamter Bewegungsradius sichtbar, keine Perspektivwechsel, möglichst One-Take", "action": "Phase 4 – SECOND TURN: 1. Breiter Squat. · 2. Gewicht in Richtung der nächsten Vierteldrehung verlagern. · 3. Seitlicher Ausfallschritt. · 4. Füße umsetzen. · 5. High Lunge, linkes Bein vorne. · 6. Arme nach oben führen. · 7. Oberkörper nach links öffnen. · 8. Arme weit auseinanderführen. · 9. Zurück zur Mitte. · 10. Hände zum Boden.", "speech": "", "onscreen": "270°", "onscreenRequired": true, "audio": "Musik", "dur": "35–48 Sek. · 270 Grad", "note": ""}, {"id": "sf-365-s5", "camera": "Frontal, statisch, gesamter Bewegungsradius sichtbar, keine Perspektivwechsel, möglichst One-Take", "action": "Phase 5 – FULL CIRCLE: 1. Hinteren Fuß nach vorne setzen. · 2. Über kleine Schritte zur Kamera zurückdrehen. · 3. Tiefer Squat. · 4. Hände zum Herzen. · 5. Kontrolliert aufrichten. · 6. Füße zusammenführen. · 7. Arme über die Seiten absenken. · 8. Tadasana.", "speech": "", "onscreen": "360°", "onscreenRequired": true, "audio": "Musik", "dur": "48–60 Sek. · 360 Grad", "note": ""}, {"id": "sf-365-s9", "camera": "Frontal, statisch, gesamter Bewegungsradius sichtbar, keine Perspektivwechsel, möglichst One-Take", "action": "Endbild: Schlussposition stehen lassen", "speech": "", "onscreen": "IM NEUEN JAHR MITMACHEN. SPEICHERN.", "onscreenRequired": true, "audio": "Musik", "dur": "letzte 2 s", "note": ""}], "scriptText": "JOGA. 365. · Arbeitstitel 365 – Full Circle · ca. 60 Sek. · Choreografie: 360-Grad-Flow · Endlosloop\n\nSTATUS: Choreografie praktisch noch nicht validiert. Erst nach dem Praxistest auf „Drehbereit“ setzen.\n\nEINSTIEG (Schnitt, 0–2 Sek.): Ausschnitt mitten aus der ersten Drehung (Phase 2), als Vorschau vor den Anfang geschnitten · Text im Bild: DAS JAHR ENDET. DIE BEWEGUNG NICHT.\n\nIDEE\nEin vollständiger Bewegungskreis über vier Richtungen. Der Körper bewegt sich kontinuierlich um die eigene Achse und endet exakt dort, wo er begonnen hat. Das Jahr endet. Die Bewegung nicht.\n\nBEWEGUNGSMANUSKRIPT (Yoga-Begriffe nur intern, nicht in Bild oder Caption)\nPhase 1 – START | 0–10 Sek. · 0 Grad | Text im Bild: 0°\n1. Tadasana, Blick zur Kamera.\n2. Großer Armkreis über die Seiten.\n3. Rechten Fuß zur Seite setzen.\n4. Tiefer Squat.\n5. Arme nach vorne führen.\n6. Hände zum Herzen.\n\nPhase 2 – FIRST TURN | 10–22 Sek. · 90 Grad | Text im Bild: 90°\n1. Gewicht nach rechts verlagern.\n2. Seitlicher Ausfallschritt rechts.\n3. Füße nach rechts umsetzen.\n4. High Lunge, rechtes Bein vorne.\n5. Arme nach oben führen.\n6. Oberkörper nach rechts öffnen.\n7. Arme weit auseinanderführen.\n8. Zurück zur Mitte.\n9. Hände zum Boden.\n\nPhase 3 – HALFWAY | 22–35 Sek. · 180 Grad | Text im Bild: 180°\n1. Hinteren Fuß nach vorne setzen.\n2. Über kleine Schritte um weitere 90 Grad drehen.\n3. Breiter Stand, Rücken zur Kamera.\n4. Goddess.\n5. Arme in Cactus-Position.\n6. Seitbeuge rechts.\n7. Seitbeuge links.\n8. Beine strecken.\n9. Großer Armkreis.\n\nPhase 4 – SECOND TURN | 35–48 Sek. · 270 Grad | Text im Bild: 270°\n1. Breiter Squat.\n2. Gewicht in Richtung der nächsten Vierteldrehung verlagern.\n3. Seitlicher Ausfallschritt.\n4. Füße umsetzen.\n5. High Lunge, linkes Bein vorne.\n6. Arme nach oben führen.\n7. Oberkörper nach links öffnen.\n8. Arme weit auseinanderführen.\n9. Zurück zur Mitte.\n10. Hände zum Boden.\n\nPhase 5 – FULL CIRCLE | 48–60 Sek. · 360 Grad | Text im Bild: 360°\n1. Hinteren Fuß nach vorne setzen.\n2. Über kleine Schritte zur Kamera zurückdrehen.\n3. Tiefer Squat.\n4. Hände zum Herzen.\n5. Kontrolliert aufrichten.\n6. Füße zusammenführen.\n7. Arme über die Seiten absenken.\n8. Tadasana.\n\nENDBILD: Text im Bild: IM NEUEN JAHR MITMACHEN. SPEICHERN.\n\nSIGNATURE MOVEMENT\nFULL CIRCLE: Kontinuierliche Bewegung in derselben Drehrichtung über alle vier Raumrichtungen. Anfangs- und Schlussposition sind identisch.\n\nDREH UND SCHNITT\n• Frontal, statisch, gesamter Bewegungsradius sichtbar, keine Perspektivwechsel, möglichst One-Take\n• Rhythmische, treibende Musik\n• Exakter Übergang zwischen letztem und erstem Frame\n• Endlosloop\n• Optional: zweite Hook für Neujahr\n\nVERÖFFENTLICHUNG: Do 31.12.2026, 12:30 · Instagram, TikTok, Facebook · 9:16", "caption": "Das Jahr endet. Die Bewegung nicht.\n\nDu brauchst kein neues Jahr, um anzufangen.\n\nEs gibt genau zwei Optionen: Irgendwann anfangen. Oder irgendwann bereuen.\n\nSpeichern und im neuen Jahr mitmachen.\n\n#JOGA #Jahreswechsel #Bewegung #Mobility #nichtyoga", "publishDate": "2026-12-31", "publishTime": "12:30", "tasks": [{"id": "sf-365-t1", "date": "2026-12-22", "time": "", "label": "Choreografie praktisch testen", "done": false}, {"id": "sf-365-t2", "date": "2026-12-23", "time": "", "label": "Drehrichtungen und Fußstellungen optimieren", "done": false}, {"id": "sf-365-t3", "date": "2026-12-27", "time": "", "label": "Musik auswählen", "done": false}, {"id": "sf-365-t4", "date": "2026-12-28", "time": "", "label": "Video drehen", "done": false}, {"id": "sf-365-t5", "date": "2026-12-29", "time": "", "label": "Schnitt, Endlosloop und Cover erstellen", "done": false}, {"id": "sf-365-t6", "date": "2026-12-30", "time": "", "label": "Finale Abnahme", "done": false}, {"id": "sf-365-t7", "date": "2026-12-31", "time": "12:30", "label": "Veröffentlichung", "done": false}, {"id": "sf-365-t8", "date": "2027-01-01", "time": "07:00", "label": "Optionale Neujahrs-Testreel-Variante", "done": false}, {"id": "sf-365-t9", "date": "2027-01-02", "time": "", "label": "Erste Performance-Auswertung", "done": false}, {"id": "sf-365-t10", "date": "2027-01-07", "time": "", "label": "Sieben-Tage-Auswertung", "done": false}]}, {"world": "JOGA", "fn": "REACH", "format": "Special Flow", "series": "Saisonale JOGA-Flows", "entry": "Move first", "audio": "Silent/Musik", "entryManual": true, "audioManual": true, "platforms": ["Instagram", "TikTok", "Facebook"], "status": "Idee", "prodType": "Recut", "speech": "", "moveIds": [], "material": "", "perf": [], "shootId": "", "cutId": "", "src": "Briefing Saisonale JOGA-Flows (01.12.2026)", "planPhase": "", "preproductionRequired": false, "productionDate": "", "tile": {}, "tip": "", "variantOf": "sf-365", "id": "sf-365-neujahr", "title": "JOGA. 365. · NEUJAHRS-VARIANTE (OPTIONAL)", "hook": "[HIER FEHLT: zweite Hook für Neujahr]", "cover": "JOGA.\n365.\nDAS JAHR ENDET.\nDIE BEWEGUNG NICHT.", "caption": "Das Jahr endet. Die Bewegung nicht.\n\nDu brauchst kein neues Jahr, um anzufangen.\n\nEs gibt genau zwei Optionen: Irgendwann anfangen. Oder irgendwann bereuen.\n\nSpeichern und heute mitmachen.\n\n#JOGA #Jahreswechsel #Bewegung #Mobility #nichtyoga", "goal": "Optionale Neujahrs-Testreel-Variante von „JOGA. 365.“ mit zweiter Hook. Schnitt aus dem Hauptdreh, kein eigener Dreh.", "evidence": "Choreografie praktisch noch nicht validiert. Erst nach dem Praxistest auf „Drehbereit“ setzen.", "variants": "", "shots": [], "scriptText": "Variante von: JOGA. 365. (FULL CIRCLE)\nGleicher Loop, zweite Hook für Neujahr.\nVeröffentlichung optional: Fr 01.01.2027, 07:00", "publishDate": "2027-01-01", "publishTime": "07:00", "tasks": []}];
const seasonalSeed = () => SEASONAL_SEED.map(p => normPiece({ ...p, created: '2026-12-01', updated: '2026-12-01' }));
const cz2Seed = () => CZ2_SEED.map(p => normPiece({ ...p, created: '2026-11-23', updated: '2026-11-23' }));
const productionSeedV23 = () => PRODUCTION_SEED_V23.map(p => normPiece({ ...p, created: '2026-10-08', updated: '2026-10-08' }));
// Die Notiz „vor Beginn von W6 (02.11.)“ stammt aus der Zählung 28.09.–15.11. und ist mit dem Plan 12.10.–29.11. falsch. Ersetzt wird nur der exakte alte Seed-Text.
const V22B_TEXT_FIXES = {"v22-oli-muskeln": ["9:16. Zusätzlich 3–5 Sek. sauberer Start und Ende ohne gesprochenen Text als Rohmaterial für spätere Recuts. VORPRODUZIEREN: vor Beginn von W6 (02.11.) drehen, schneiden und exportieren.", "9:16. Zusätzlich 3–5 Sek. sauberer Start und Ende ohne gesprochenen Text als Rohmaterial für spätere Recuts. VORPRODUZIEREN: vorab drehen, schneiden und exportieren (mindestens „Geschnitten“)."], "v22-joga-thread": ["9:16. Zusätzlich 3–5 Sek. sauberer Start und Ende ohne gesprochenen Text als Rohmaterial für spätere Recuts. VORPRODUZIEREN: vor Beginn von W6 (02.11.) drehen, schneiden und exportieren.", "9:16. Zusätzlich 3–5 Sek. sauberer Start und Ende ohne gesprochenen Text als Rohmaterial für spätere Recuts. VORPRODUZIEREN: vorab drehen, schneiden und exportieren (mindestens „Geschnitten“)."], "v22-oli-nicht-optik": ["9:16. Zusätzlich 3–5 Sek. sauberer Start und Ende ohne gesprochenen Text als Rohmaterial für spätere Recuts. VORPRODUZIEREN: vor Beginn von W6 (02.11.) drehen, schneiden und exportieren.", "9:16. Zusätzlich 3–5 Sek. sauberer Start und Ende ohne gesprochenen Text als Rohmaterial für spätere Recuts. VORPRODUZIEREN: vorab drehen, schneiden und exportieren (mindestens „Geschnitten“)."], "v22-joga-squat-taps": ["9:16. Zusätzlich 3–5 Sek. sauberer Start und Ende ohne gesprochenen Text als Rohmaterial für spätere Recuts. VORPRODUZIEREN: vor Beginn von W6 (02.11.) drehen, schneiden und exportieren.", "9:16. Zusätzlich 3–5 Sek. sauberer Start und Ende ohne gesprochenen Text als Rohmaterial für spätere Recuts. VORPRODUZIEREN: vorab drehen, schneiden und exportieren (mindestens „Geschnitten“)."], "v22-oli-anleitung": ["9:16. Zusätzlich 3–5 Sek. sauberer Start und Ende ohne gesprochenen Text als Rohmaterial für spätere Recuts. VORPRODUZIEREN: vor Beginn von W6 (02.11.) drehen, schneiden und exportieren. Nur drehen, wenn vorhandenes Equipment eine glaubwürdige Mini-Handlung ermöglicht; sonst eine Reserve-Idee verwenden.", "9:16. Zusätzlich 3–5 Sek. sauberer Start und Ende ohne gesprochenen Text als Rohmaterial für spätere Recuts. VORPRODUZIEREN: vorab drehen, schneiden und exportieren (mindestens „Geschnitten“). Nur drehen, wenn vorhandenes Equipment eine glaubwürdige Mini-Handlung ermöglicht; sonst eine Reserve-Idee verwenden."], "v22-joga-dolphin": ["9:16. Zusätzlich 3–5 Sek. sauberer Start und Ende ohne gesprochenen Text als Rohmaterial für spätere Recuts. VORPRODUZIEREN: vor Beginn von W6 (02.11.) drehen, schneiden und exportieren.", "9:16. Zusätzlich 3–5 Sek. sauberer Start und Ende ohne gesprochenen Text als Rohmaterial für spätere Recuts. VORPRODUZIEREN: vorab drehen, schneiden und exportieren (mindestens „Geschnitten“)."], "v22-oli-stretch-vor-sport": ["9:16. Zusätzlich 3–5 Sek. sauberer Start und Ende ohne gesprochenen Text als Rohmaterial für spätere Recuts. VORPRODUZIEREN: vor Beginn von W6 (02.11.) drehen, schneiden und exportieren.", "9:16. Zusätzlich 3–5 Sek. sauberer Start und Ende ohne gesprochenen Text als Rohmaterial für spätere Recuts. VORPRODUZIEREN: vorab drehen, schneiden und exportieren (mindestens „Geschnitten“)."], "v22-oli-anfaenger2": ["9:16. Zusätzlich 3–5 Sek. sauberer Start und Ende ohne gesprochenen Text als Rohmaterial für spätere Recuts. VORPRODUZIEREN: vor Beginn von W6 (02.11.) drehen, schneiden und exportieren.", "9:16. Zusätzlich 3–5 Sek. sauberer Start und Ende ohne gesprochenen Text als Rohmaterial für spätere Recuts. VORPRODUZIEREN: vorab drehen, schneiden und exportieren (mindestens „Geschnitten“)."], "v22-oli-video-urlaub": ["9:16. Zusätzlich 3–5 Sek. sauberer Start und Ende ohne gesprochenen Text als Rohmaterial für spätere Recuts. VORPRODUZIEREN: vor Beginn von W6 (02.11.) drehen, schneiden und exportieren.", "9:16. Zusätzlich 3–5 Sek. sauberer Start und Ende ohne gesprochenen Text als Rohmaterial für spätere Recuts. VORPRODUZIEREN: vorab drehen, schneiden und exportieren (mindestens „Geschnitten“)."], "v22-oli-7wochen": ["9:16. Zusätzlich 3–5 Sek. sauberer Start und Ende ohne gesprochenen Text als Rohmaterial für spätere Recuts. VORPRODUZIEREN: vor Beginn von W6 (02.11.) drehen, schneiden und exportieren.", "9:16. Zusätzlich 3–5 Sek. sauberer Start und Ende ohne gesprochenen Text als Rohmaterial für spätere Recuts. VORPRODUZIEREN: vorab drehen, schneiden und exportieren (mindestens „Geschnitten“)."]};


// Alt-Daten (Oli-Bibliothek) → Content-Modell. Deterministische IDs: mehrfaches Migrieren ist idempotent.
const OLI_FN = { 'Oli Geht': 'ME', 'Oli Klärt': 'DO', 'Typisch Mann': 'REACH', 'Oli Bewegt Hamburg': 'REACH' };
const OLI_STATUS_MAP = { 'Idee': 'Idee', 'Skript fertig': 'Skript fertig', 'gedreht': 'Gedreht', 'gepostet': 'Gepostet' };
function migrateOliItem(m, forceId) {
  const r = ruleFor(m.format);
  const talk = m.format === 'Oli Geht' || m.format === 'Oli Klärt';
  return normPiece({
    id: forceId || ('oli-' + m.id), world: 'OLI', fn: OLI_FN[m.format] || 'ME', format: m.format || '',
    title: m.title || '', hook: m.title || '', status: OLI_STATUS_MAP[m.status] || 'Idee', prodType: 'Neudreh',
    entry: r ? r.entry : 'Situation first', audio: r ? r.audio : 'Silent/Musik',
    speech: talk ? (m.script || '') : '', scriptText: talk ? '' : (m.script || ''), src: m.src || 'Oli-Bibliothek',
    created: '', updated: '',
  });
}
function migrateState(s) {
  const out = { ...s };
  out.dailyMoves = DM.normalizeState(out.dailyMoves); // DAILY MOVES: Produktionsstatus und ergänzte Routinen; fehlt oder beschädigt -> leer, sonst bleibt alles wie gespeichert
  out.werkstatt = WK.normalize(out.werkstatt); // Stundenwerkstatt: fehlt oder ist beschädigt -> Seed; sonst bleibt alles wie gespeichert
  if (!Array.isArray(out.content)) out.content = [];
  if (!Array.isArray(out.tests)) out.tests = []; // Altbestand (14-Tage-Test) bleibt unangetastet im State, ohne Funktion
  if (!out.contentMigrated) {
    const have = new Set(out.content.map(c => c.id));
    const src = Array.isArray(out.oliContent) ? out.oliContent : [];
    out.content = [...out.content, ...src.map(m => migrateOliItem(m)).filter(c => !have.has(c.id))];
    out.contentMigrated = true; // oliContent bleibt unverändert als Sicherung im State
  }
  out.content = out.content.map(normPiece);
  // V2.1: Produktions-Seeds einmalig ergänzen. Idempotent (IDs), überschreibt nichts, der Marker verhindert
  // das Wiederauftauchen gelöschter Seeds. Das Testfenster wird nur gesetzt, wenn der Nutzer keins eingetragen hat.
  if (!out.productionSeedV21) {
    const have = new Set(out.content.map(c => c.id));
    out.content = [...out.content, ...productionSeedV21().filter(c => !have.has(c.id))];
    out.productionSeedV21 = true;
  }
  // V2.2: 28 neue Pieces fuer den 7-Wochen-Plan. Eigener Marker; nur fehlende IDs; nichts wird ueberschrieben.
  if (!out.productionSeedV22SevenWeek) {
    const have = new Set(out.content.map(c => c.id));
    out.content = [...out.content, ...productionSeedV22().filter(c => !have.has(c.id))];
    out.productionSeedV22SevenWeek = true;
  }
  // V2.2-Datenbereinigung (einmalig): Die erste V2.2-Fassung hat Markdown-Reste (Wochenüberschriften, Qualitätsregeln) in `variants`
  // einzelner Seeds mitgeseedet. Korrigiert wird ein Feld nur, wenn es noch exakt dem alten Fehlerwert entspricht.
  if (!out.seedCleanV22a) {
    out.content = out.content.map(c => {
      const fx = V22_SEED_FIXES[c.id]; if (!fx) return c;
      const n = { ...c };
      Object.entries(fx).forEach(([k, v]) => { if (k !== 'shots' && n[k] === v[0]) n[k] = v[1]; });
      if (fx.shots) n.shots = n.shots.map(sh => { const f = fx.shots[sh.id]; if (!f) return sh; const m = { ...sh }; Object.entries(f).forEach(([k, v]) => { if (m[k] === v[0]) m[k] = v[1]; }); return m; });
      return n;
    });
    out.seedCleanV22a = true;
  }
  // sevenWeekPlanFixV22b: Der 7-Wochen-Plan läuft 12.10.–29.11.2026 (49 Tage). Ergänzt werden nur die 14 fehlenden Pieces 16.–29.11.
  // Nichts Bestehendes wird gelöscht oder überschrieben; die Pieces 05.–11.10. bleiben als Content erhalten und liegen schlicht außerhalb von Plan und Test.
  // Alte Marker bleiben unberührt, V2.1/V2.2-Seeding läuft nicht erneut.
  if (!out.sevenWeekPlanFixV22b) {
    const have = new Set(out.content.map(c => c.id));
    out.content = [...out.content, ...productionSeedV22b().filter(c => !have.has(c.id))];
    out.content = out.content.map(c => { const fx = V22B_TEXT_FIXES[c.id]; return fx && c.scriptText === fx[0] ? { ...c, scriptText: fx[1] } : c; });
    out.sevenWeekPlanFixV22b = true;
  }
  // V2.3: Serie „Herbst-Tipp“ (Test-Piece 08.10. + 6 Ideen, alle ohne Datum, außerhalb des Plans). Eigener Marker, nur fehlende IDs.
  if (!out.autumnSeriesV23) {
    const have = new Set(out.content.map(c => c.id));
    out.content = [...out.content, ...productionSeedV23().filter(c => !have.has(c.id))];
    out.autumnSeriesV23 = true;
  }
  // V2.3b (einmalig): Pilot als Serie kennzeichnen; die 4 überholten Platzhalter nur löschen, wenn sie noch unverändert sind.
  // Alle anderen Pieces (inkl. der 49 Plan-Pieces) bleiben unberührt.
  if (!out.autumnSeriesV23b) {
    out.content = out.content.filter(c => { const o = V23_OBSOLETE.find(x => x.id === c.id); return !(o && sameAsSeed(c, o)); });
    out.content = out.content.map(c => c.id === 'v23-herbst-4tipps' && !c.series ? { ...c, series: SERIES_DARK } : c);
    out.autumnSeriesV23b = true;
  }
  // Serien-Pool: erst aktiv, sobald DARK_SERIES_SEED gefüllt ist. Versionsgebunden und idempotent (nur fehlende IDs, nichts überschrieben).
  // Neue Seed-Pieces kommen nur einmal je ID dazu (darkSeriesSeededIds): ein von dir gelöschtes dj-Piece taucht bei Versionssprüngen nicht wieder auf.
  // Vorhandene Pieces werden nie pauschal ersetzt; Seed-Korrekturen laufen über DARK_SERIES_FIXES (nur bei unverändertem Altwert).
  if (DARK_SERIES_SEED.length && out.darkSeriesSeedVer !== DARK_SERIES_SEED_VERSION) {
    const prev = out.darkSeriesSeedVer || 0;
    const have = new Set(out.content.map(c => c.id));
    const seeded = new Set(out.darkSeriesSeededIds || (prev >= 1 ? DARK_SERIES_SEED.filter(p => (p.seedSince || 1) <= prev).map(p => p.id) : []));
    const add = darkSeriesSeed().filter(c => !seeded.has(c.id) && !have.has(c.id));
    out.content = [...out.content, ...add].map(c => /^dj-\d+$/.test(c.id) ? applyDarkFixes(c, prev) : c);
    out.darkSeriesSeededIds = [...new Set([...seeded, ...add.map(c => c.id)])];
    out.darkSeriesSeedVer = DARK_SERIES_SEED_VERSION;
  }
  // Statement-Bibliothek: einmalig, nur fehlende IDs (st-01…st-28). Bestehende oder von dir geänderte Pieces werden nie überschrieben,
  // gelöschte kommen nicht wieder.
  if (!out.cz1SeedV1) {
    const have = new Set(out.content.map(c => c.id));
    out.content = [...out.content, ...cz1Seed().filter(c => !have.has(c.id))];
    out.cz1SeedV1 = true;
  }
  if (!out.cycle1DatesV1) {
    Object.assign(out, applyCycleDates(out));
    out.cycle1DatesV1 = true;
  }
  if (!out.cz2SeedV1) {
    const have = new Set(out.content.map(c => c.id));
    // Platzhalter Serie 2/3 entfernen, solange sie unverändert sind
    out.content = out.content.filter(c => !(/^cz1-s[23]-/.test(c.id) && c.status === 'Idee' && /^SERIE [23] · TEIL/.test(c.title || '') && !(c.shots || []).length));
    out.content = [...out.content, ...cz2Seed().filter(c => !have.has(c.id))];
    if (out.cycle1DatesV1) Object.assign(out, applyCycleDates(out));
    out.cz2SeedV1 = true;
  }
  if (!out.extrasSeedV1) {
    const have = new Set(out.content.map(c => c.id));
    out.content = [...out.content, ...extraSeed().filter(c => !have.has(c.id))];
    out.extrasSeedV1 = true;
  }
  if (!out.seasonalSeedV1) {
    const have = new Set(out.content.map(c => c.id));
    out.content = [...out.content, ...seasonalSeed().filter(c => !have.has(c.id))];
    out.seasonalSeedV1 = true;
  }
  // JOGA LAB: Olivers erste fachliche Prüfung (01.12.2026), 25 Prio-1-Bewegungen freigegeben. Übernommen werden nur Datensätze,
  // die seitdem unverändert sind (Version 1) und für die noch keine eigene Entscheidung in der App vorliegt. Geänderte liegen erneut zur Prüfung vor.
  if (!out.labPre25V1) {
    const r = { ...(out.labReview || {}) };
    ["r001-1", "r001-2", "r001-3", "r001-4", "r001-5", "ya1", "ya2", "ya6", "ya7", "ya11", "ya12", "ya14", "st1", "st2", "st4", "st7", "st8", "st9", "kr5", "kr10", "af2", "al1", "al3", "al6", "st3"].forEach(id => { const m = LAB.BY_ID[id]; if (m && (m.v || 1) === 1 && !r[id]) r[id] = { status: 'frei', v: m.v || 1, at: '2026-12-01', via: 'Prüfung 01.12.' }; });
    out.labReview = r; out.labPre25V1 = true;
  }
  if (!out.statementLibV1) {
    const have = new Set(out.content.map(c => c.id));
    out.content = [...out.content, ...statementSeed().filter(c => !have.has(c.id))];
    out.statementLibV1 = true;
  }
  return out;
}

// Pipeline: IDEE → SKRIPT → DREH → CUTS → POST → ERGEBNIS. Zeigt für jedes Piece, wo es steht.
const hasPerf = (p) => p.perf.some(x => Number(x.views) > 0);
function pipeState(p) {
  const st = C_STATUS.indexOf(p.status);
  const doneThrough = [-1, 1, 1, 2, 3, hasPerf(p) ? 5 : 4][st];
  const active = doneThrough >= 5 ? -1 : doneThrough + 1;
  return PIPE.map((_, i) => i <= doneThrough ? 'done' : i === active ? 'active' : 'todo');
}
const pipeNow = (p) => { const s = pipeState(p), i = s.indexOf('active'); return i < 0 ? 'abgeschlossen' : PIPE[i]; };

/* ---------- Content-System: UI ---------- */
const lblStyle = { fontSize: 11, color: 'var(--muted)', fontWeight: 700, letterSpacing: '.06em', textTransform: 'uppercase', margin: '14px 0 6px' };
const NumD = ({ value, onChange, placeholder }) => (
  <input type="number" inputMode="decimal" step="any" value={value ?? ''} placeholder={placeholder} onChange={e => onChange(e.target.value === '' ? '' : Number(e.target.value))} />
);
const WorldBadge = ({ w }) => (
  <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.06em', padding: '2px 7px', borderRadius: 4, background: w === 'OLI' ? 'var(--accent)' : 'var(--panel2)', color: w === 'OLI' ? 'var(--accent-ink)' : 'var(--text)' }}>{w}</span>
);

function PipeBar({ p, compact, onJump }) {
  const st = pipeState(p);
  return (
    <div style={{ display: 'flex', gap: compact ? 3 : 5 }}>
      {PIPE.map((l, i) => (
        <div key={l} data-pipe={l} data-state={st[i]} onClick={onJump ? () => onJump(i) : undefined} style={{ flex: 1, cursor: onJump ? 'pointer' : 'default', textAlign: 'center' }}>
          <div style={{ height: compact ? 4 : 7, borderRadius: 3, background: st[i] === 'done' ? 'var(--accent)' : 'var(--panel2)', border: st[i] === 'active' ? '1px solid var(--accent)' : '1px solid transparent' }} />
          {!compact && <div style={{ fontSize: 9, marginTop: 5, letterSpacing: '.04em', color: st[i] === 'todo' ? 'var(--muted)' : 'var(--accent)', fontWeight: st[i] === 'active' ? 800 : 600 }}>{l}</div>}
        </div>
      ))}
    </div>
  );
}

// Sortierbare Shotliste. Drag & Drop per Pointer-Events (funktioniert auch auf dem Handy), zusätzlich ▲▼.
function ShotList({ shots, onChange, defaultAudio }) {
  const [open, setOpen] = useState(null);
  const [drag, setDrag] = useState(null);
  const refs = useRef({});
  const setShot = (id, patch) => onChange(shots.map(s => s.id === id ? { ...s, ...patch } : s));
  const move = (from, to) => { if (to < 0 || to >= shots.length || from === to) return; const a = shots.slice(); const [x] = a.splice(from, 1); a.splice(to, 0, x); onChange(a); };
  const startDrag = (ev, idx) => {
    ev.preventDefault();
    const startY = ev.clientY, id = shots[idx].id;
    const rects = shots.map(s => refs.current[s.id].getBoundingClientRect());
    setDrag({ id, dy: 0 });
    const onMove = (e) => setDrag({ id, dy: e.clientY - startY });
    const onUp = (e) => {
      window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp);
      const y = rects[idx].top + rects[idx].height / 2 + (e.clientY - startY);
      const pos = rects.filter((r, i) => i !== idx && (r.top + r.height / 2) < y).length;
      setDrag(null);
      move(idx, pos);
    };
    window.addEventListener('pointermove', onMove); window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', onUp);
  };
  const total = Math.round(shots.reduce((a, s) => a + durSec(s.dur), 0) * 10) / 10;
  return (
    <div>
      <div className="meta">{shots.length} Shots · Σ {total} Sek.</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, margin: '8px 0' }}>
        {shots.map((s, i) => (
          <div key={s.id} data-shot={i + 1} ref={el => { refs.current[s.id] = el; }}
            style={{ background: 'var(--panel2)', border: '1px solid var(--line)', borderRadius: 4, padding: '8px 10px', position: 'relative', transform: drag && drag.id === s.id ? `translateY(${drag.dy}px)` : 'none', zIndex: drag && drag.id === s.id ? 3 : 1, boxShadow: drag && drag.id === s.id ? '0 0 0 2px var(--text)' : 'none' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span data-handle onPointerDown={ev => startDrag(ev, i)} title="Ziehen zum Sortieren" style={{ touchAction: 'none', cursor: 'grab', padding: '6px 8px', color: 'var(--muted)', fontSize: 18, lineHeight: 1, userSelect: 'none' }}>⠿</span>
              <div style={{ flex: 1, minWidth: 0 }} onClick={() => setOpen(open === s.id ? null : s.id)}>
                <div style={{ fontSize: 14, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>SHOT {i + 1}{s.action ? ' | ' + s.action : ''}</div>
                <div className="meta" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{[s.speech && '„' + s.speech + '“', AUDIO_SHORT[s.audio] || s.audio, fmtDur(s.dur)].filter(Boolean).join(' | ')}</div>
              </div>
              <button className="x" aria-label="nach oben" onClick={() => move(i, i - 1)}>▲</button>
              <button className="x" aria-label="nach unten" onClick={() => move(i, i + 1)}>▼</button>
            </div>
            {open === s.id && (
              <div style={{ marginTop: 8 }}>
                <Field label="Kamera / Bildausschnitt"><input value={s.camera || ''} onChange={e => setShot(s.id, { camera: e.target.value })} placeholder="z. B. Halbtotale, Detail Hände" /></Field>
                <Field label="Bild / Aktion"><input value={s.action} onChange={e => setShot(s.id, { action: e.target.value })} /></Field>
                <Field label="Gesprochener Text"><textarea rows={2} value={s.speech} onChange={e => setShot(s.id, { speech: e.target.value })} /></Field>
                <Field label="On-Screen-Text"><input value={s.onscreen} onChange={e => setShot(s.id, { onscreen: e.target.value })} /></Field>
                <label data-onscreen-required style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '0 0 8px', fontSize: 13, color: 'var(--muted)' }}><input type="checkbox" checked={!!s.onscreenRequired} onChange={e => setShot(s.id, { onscreenRequired: e.target.checked })} style={{ width: 20, height: 20, flex: 'none' }} />On-Screen-Text ist Pflicht (trägt Hook oder Pointe)</label>
                <div className="grid2">
                  <Field label="Audioart"><select value={s.audio} onChange={e => setShot(s.id, { audio: e.target.value })}>{AUDIOS.map(a => <option key={a}>{a}</option>)}</select></Field>
                  <Field label="Geschätzte Dauer (Sek. oder Bereich)"><input value={s.dur ?? ''} onChange={e => setShot(s.id, { dur: e.target.value })} placeholder="3 oder 0–3 s" /></Field>
                </div>
                <Field label="Notiz"><input value={s.note} onChange={e => setShot(s.id, { note: e.target.value })} /></Field>
                <div className="row end"><Btn small onClick={() => onChange(shots.filter(x => x.id !== s.id))}>Shot löschen</Btn></div>
              </div>
            )}
          </div>
        ))}
      </div>
      <Btn small onClick={() => { const n = { ...newShot(), audio: defaultAudio || 'On-Cam' }; onChange([...shots, n]); setOpen(n.id); }}>+ Shot</Btn>
    </div>
  );
}


/* ---------- Kachel-Generator: Daten, Fotos, Oberfläche ---------- */
// Vorbelegung der Kacheln 01 bis 40 (Schlüssel: Titel in Kleinbuchstaben). Eigene Änderungen werden im Piece unter `tile` gespeichert und haben Vorrang.
const TILE_DATA = {"aufstehen vom boden ist ein test.":{"hook":"Aufstehen vom Boden|ist ein Test.","kern":"Niedriger Wert: deutlich höheres Sterberisiko.","theme":"dunkel","head2":"So geht der Test.","mode":"facts","facts":["Barfuß im Schneidersitz hinsetzen.","Aufstehen ohne Hände, Knie oder Unterarme.","Jede Stütze kostet einen Punkt. Start sind 10.","Studie mit 2.002 Menschen (51 bis 80): niedriger Wert, deutlich höheres Sterberisiko."],"caption":"Barfuß im Schneidersitz hinsetzen, ohne Hände, Knie und Unterarme wieder aufstehen. Jede Stütze kostet einen Punkt, Start sind 10. Ich komme auf [HIER FEHLT: dein Wert]. Und du? Schreib deine Punkte in die Kommentare. Der Test sagt, wo du stehst, nicht, was aus dir wird. Kraft und Beweglichkeit lassen sich trainieren."},"10 sekunden. ein bein. schaffst du das?":{"hook":"10 Sekunden. Ein Bein.|Schaffst du das?","kern":"Wer es nicht schafft, hat ein fast doppelt so hohes Sterberisiko.","theme":"dunkel","head2":"So viele schaffen es nicht.","mode":"bars","rows":[["51–55 Jahre",5,"5 %"],["56–60 Jahre",8,"8 %"],["61–65 Jahre",18,"18 %"],["66–70 Jahre",37,"37 %"],["71–75 Jahre",54,"54 %"]],"sub":"Studie mit 1.702 Menschen. Nicht geschafft haben es ungefähr:","caption":"Zehn Sekunden auf einem Bein, ohne Abstützen. Klingt leicht. Bei mir waren es [HIER FEHLT: dein Ergebnis]. In der Studie schaffte es mit 51 bis 55 etwa jeder Zwanzigste nicht, mit 71 bis 75 mehr als die Hälfte. Das ist ein Test, kein Urteil: Balance lässt sich üben. Probier es gleich und schreib mir, wie es lief."},"dein händedruck verrät mehr, als du denkst.":{"hook":"Dein Händedruck|verrät mehr, als du denkst.","kern":"Je 5 kg weniger Griffkraft: 16 % mehr Sterberisiko.","theme":"dunkel","head2":"Griffkraft ist Gesamtkraft.","mode":"facts","facts":["PURE-Studie: 139.691 Erwachsene in 17 Ländern.","Mit jedem Verlust von 5 kg Griffkraft stieg das Sterberisiko um 16 %.","Griffkraft sagte Sterblichkeit besser voraus als der systolische Blutdruck.","Sie steht für deine Muskelkraft insgesamt, nicht für die Hände allein."],"caption":"Griffkraft sagte in einer großen Studie die Sterblichkeit besser voraus als der Blutdruck. Dahinter steckt deine Muskelkraft insgesamt, nicht die Hand allein. Ob Handtraining Leben verlängert, ist damit nicht bewiesen. Die Autoren sagen selbst, das muss noch geprüft werden. Kraft trainieren ist trotzdem eine gute Idee. Wann zuletzt?"},"3 tests. 3 minuten. kein equipment.":{"hook":"3 Tests. 3 Minuten.|Kein Equipment.","kern":"Notiere, was nicht klappt. Das ist dein Trainingsplan.","theme":"hell","head2":"Deine 3 Tests.","mode":"facts","facts":["1. Aufstehen vom Boden ohne Hände.","2. 10 Sekunden auf einem Bein.","3. Beim Sitzen auf dem Stuhl 5 Mal aufstehen, ohne Schwung."],"caption":"Drei Tests, drei Minuten, nur Fußboden und Stuhl. Vom Boden aufstehen ohne Hände. Zehn Sekunden auf einem Bein. Fünfmal vom Stuhl aufstehen, ohne Schwung. Was nicht klappt, ist dein Trainingsplan. Speichern und heute noch testen. Das ist kein medizinischer Test. Bei Schwindel, Schmerzen oder Vorerkrankungen vorher mit dem Arzt sprechen."},"muskeln verschwinden leise. ab 30.":{"hook":"Muskeln verschwinden leise.|Ab 30.","kern":"Krafttraining an mindestens 2 Tagen pro Woche.","theme":"dunkel","head2":"Der Abbau beginnt früh.","mode":"facts","facts":["Ab etwa 30 gehen je nach Quelle grob 3 bis 8 % pro Jahrzehnt verloren.","Die WHO empfiehlt Krafttraining an mindestens 2 Tagen pro Woche.","Muskeln bleiben bis ins hohe Alter trainierbar."],"caption":"Ab etwa 30 bauen wir Muskeln ab, leise und ohne Ansage. Wie schnell, hängt von Quelle und Mensch ab, merk dir die Richtung, nicht die Zahl. Die WHO empfiehlt Krafttraining an mindestens zwei Tagen pro Woche. Muskeln bleiben bis ins hohe Alter trainierbar. Welche zwei Tage sind deine?"},"knochen wollen druck.":{"hook":"Knochen|wollen Druck.","kern":"Gehen, Kraft und Sprünge setzen Reize. Schwimmen deutlich weniger.","theme":"dunkel","head2":"Ab 40 überwiegt der Abbau.","mode":"facts","facts":["Bis etwa 40 bleibt die Knochenmasse ungefähr stabil, danach gehen grob 0,5 bis 1 % pro Jahr verloren.","Belastung wie Krafttraining, Gehen oder Sprünge setzt Reize.","Schwimmen belastet die Knochen deutlich weniger.","Auch die DVO-Leitlinie nennt Training zur Frakturvorbeugung."],"caption":"Knochen reagieren auf Druck. Krafttraining, Gehen und Sprünge setzen Reize, Schwimmen belastet die Knochen deutlich weniger. Bis etwa 40 bleibt die Knochenmasse ungefähr stabil, danach überwiegt der Abbau. Bei bekannter Osteoporose, Schmerzen oder einem Bruch erst mit Arzt oder Physio klären, was für dich passt."},"jeder vierte über 65 stürzt mindestens einmal im jahr.":{"hook":"Jeder Vierte über 65|stürzt mindestens einmal im Jahr.","kern":"Übungen senken die Sturzrate im Mittel um etwa 23 %.","theme":"dunkel","head2":"Was dagegen hilft.","mode":"facts","facts":["Das meldet das Robert Koch-Institut für Deutschland.","Bei den über 80-Jährigen ist es etwa jeder Dritte.","Übungen für Gleichgewicht, Gang und Kraft senken die Sturzrate im Mittel um etwa 23 % (Cochrane-Review)."],"caption":"Jeder Vierte über 65 stürzt mindestens einmal im Jahr, bei den über 80-Jährigen etwa jeder Dritte. Übungen für Gleichgewicht, Gang und Kraft senken die Sturzrate im Mittel um etwa 23 Prozent. Das ist ein Durchschnitt aus vielen Studien, bei dir hängt es vom Programm ab. Fang heute an: Ein Bein, eine Minute."},"zahnputzzeit ist balance-zeit.":{"hook":"Zahnputzzeit|ist Balance-Zeit.","kern":"1 Minute auf einem Bein, dann wechseln.","theme":"hell","head2":"Ein Trick für den Alltag.","mode":"facts","facts":["Beim Zahnputzen auf einem Bein stehen, 1 Minute, dann wechseln.","Gleichgewichtstraining zählt zu den wichtigsten Maßnahmen gegen Stürze.","Die WHO empfiehlt Älteren ab 65 Gleichgewichts- und Krafttraining an mindestens 3 Tagen pro Woche."],"caption":"Zähneputzen dauert zwei Minuten. Eine Minute auf dem linken Bein, eine auf dem rechten. Das ist ein Alltagstrick, keine Studie. Gleichgewichtstraining gehört aber zu den wichtigsten Maßnahmen gegen Stürze. Wenn du unsicher bist, halt dich an der Wand fest. Wer macht heute Abend mit?"},"mit 90 noch 174 % mehr kraft.":{"hook":"Mit 90 noch|174 % mehr Kraft.","kern":"8 Wochen Beintraining im Pflegeheim, Studie von 1990.","theme":"hell","head2":"8 Wochen. Mit 90.","mode":"facts","facts":["Pflegeheimbewohner, im Schnitt 90 Jahre alt, trainierten 8 Wochen lang die Beinkraft.","Die Kraft stieg im Mittel um 174 %, die Muskelfläche am Oberschenkel um 9 %.","Die Studie hat das Bild vom Krafttraining im Alter verändert."],"caption":"Pflegeheimbewohner, im Schnitt 90 Jahre alt, acht Wochen Beintraining: Die Kraft stieg im Mittel um 174 Prozent. Die Studie ist von 1990 und sehr klein, nur 9 Leute haben das Training zu Ende gemacht. Sie zeigt, was möglich ist, nicht, was jedem gelingt. Wann hast du zuletzt Kraft trainiert?"},"7 bis 9 stunden. oder 7 bis 8.":{"hook":"7 bis 9 Stunden.|Oder 7 bis 8.","kern":"Erwachsene 7 bis 9 Stunden, ab 65 etwa 7 bis 8.","theme":"hell","head2":"Schlaf: Richtwerte.","mode":"facts","facts":["Zu kurzer und sehr langer Schlaf hängen in Beobachtungsstudien mit höherem Sterberisiko zusammen.","Langer Schlaf kann auch ein Zeichen einer Erkrankung sein.","Auch regelmäßige Schlafzeiten spielen eine Rolle."],"caption":"Für Erwachsene gelten sieben bis neun Stunden Schlaf als Richtwert, ab 65 eher sieben bis acht. Das sind Orientierungswerte, keine Grenzen. Zu kurzer und sehr langer Schlaf hängen in Beobachtungsstudien mit höherem Sterberisiko zusammen. Auch regelmäßige Schlafzeiten spielen eine Rolle. Wie viele Stunden schläfst du im Schnitt? Ehrlich antworten."},"wie viel eiweiß brauchst du wirklich?":{"hook":"Wie viel Eiweiß|brauchst du wirklich?","kern":"DGE: 0,8 g pro kg. Viele Fachgesellschaften nennen für Ältere 1,0 bis 1,2 g.","theme":"hell","head2":"Beispiel: 70 kg.","mode":"facts","facts":["DGE für 19 bis 64 Jahre: 0,8 g pro kg Körpergewicht. Ab 65: Schätzwert 1,0 g.","Viele Fachgesellschaften nennen für gesunde Ältere eher 1,0 bis 1,2 g.","Bei 70 kg sind das 56 g (0,8) bis 84 g (1,2) pro Tag.","Die Verteilung auf die Mahlzeiten zählt, nicht nur die Tagessumme."],"caption":"Die DGE nennt 0,8 Gramm Eiweiß pro Kilo Körpergewicht, ab 65 einen Schätzwert von 1,0. Viele Fachgesellschaften empfehlen für gesunde Ältere eher 1,0 bis 1,2. Bei 70 Kilo sind das 56 bis 84 Gramm am Tag. Rechne mal nach, wo du landest. Bei Nierenerkrankung oder anderen Diagnosen gelten andere Werte, da bitte erst zum Arzt."},"von oktober bis märz reicht die sonne nicht.":{"hook":"Von Oktober bis März|reicht die Sonne nicht.","kern":"Der Körper zehrt im Winter vom Vorrat. Ein Bluttest zeigt, wo du stehst.","theme":"hell","head2":"Vitamin D im Winter.","mode":"facts","facts":["In Deutschland bildet die Haut in diesen Monaten nicht genug Vitamin D.","Der Körper speichert es im Fett- und Muskelgewebe.","Die DGE empfiehlt Gesunden keine generelle Ergänzung. Mehr Risiko haben Ältere und Menschen, die kaum draußen sind.","Ein Bluttest (25-OH-Vitamin D) zeigt, wo du stehst."],"caption":"Von Oktober bis März bildet die Haut in Deutschland nicht genug Vitamin D. Im Winter zehrst du vom Vorrat im Fett- und Muskelgewebe. Die DGE empfiehlt Gesunden keine generelle Ergänzung, mehr Risiko haben Ältere und Menschen, die kaum draußen sind. Ein Bluttest zeigt, wo du stehst. Erst messen, dann mit dem Arzt besprechen."},"b12: wer ein risiko hat.":{"hook":"B12:|Wer ein Risiko hat.","kern":"Veganer sind klare Risikogruppe. Im Alter wird die Aufnahme schwerer.","theme":"hell","head2":"Wer betroffen ist.","mode":"facts","facts":["B12 steckt fast nur in tierischen Lebensmitteln.","Im Alter bildet der Magen weniger Säure und Intrinsic Factor, das erschwert die Aufnahme.","Säurehemmer und Metformin können es ebenfalls erschweren.","Bei Mischkost ist ein Mangel laut Verbraucherzentrale eher selten. DGE-Richtwert: 4 µg pro Tag."],"caption":"B12 steckt fast nur in tierischen Lebensmitteln, Veganer sind klare Risikogruppe. Im Alter nimmt der Magen es schlechter auf, auch Säurehemmer und Metformin können das erschweren. Bei Mischkost ist ein Mangel laut Verbraucherzentrale eher selten. Müdigkeit hat viele Ursachen. Lass den Wert beim Arzt prüfen, bevor du etwas kaufst."},"du brauchst keine 10.000 schritte.":{"hook":"Du brauchst keine|10.000 Schritte.","kern":"7.000 Schritte: 47 % weniger Sterberisiko als bei 2.000.","theme":"hell","head2":"Weniger Risiko mit mehr Schritten.","mode":"bars","rows":[["4.000 · Sterberisiko",36,"−36 %"],["7.000 · Sterberisiko",47,"−47 %"],["7.000 · Demenz",38,"−38 %"],["7.000 · Depression",22,"−22 %"],["7.000 · Diabetes",14,"−14 %"]],"sub":"Im Vergleich zu 2.000 Schritten am Tag. Meta-Analyse, Lancet Public Health 2025.","caption":"7.000 Schritte reichen. Eine Meta-Analyse im Lancet Public Health sieht bei 7.000 statt 2.000 Schritten am Tag ein um 47 Prozent niedrigeres Sterberisiko, schon bei 4.000 sind es 36 Prozent. Das sind Beobachtungsdaten: Wer viel geht, ist oft auch sonst gesund. Eine gute Richtung, kein Wundermittel. Wie viele Schritte hast du heute schon?"},"drei minuten, die zählen.":{"hook":"Drei Minuten,|die zählen.","kern":"3 Mal 1 Minute aus der Puste: etwa 38 bis 40 % weniger Sterberisiko.","theme":"hell","head2":"VILPA: kurz und kräftig.","mode":"facts","facts":["Gemeint: im Alltag etwa dreimal täglich eine Minute lang kräftig aus der Puste kommen, zum Beispiel schnell Treppen steigen.","Untersucht bei Menschen, die sonst nicht trainieren.","Das gilt für die Gesamt- und die Krebssterblichkeit.","Der Fachbegriff: VILPA, Vigorous Intermittent Lifestyle Physical Activity."],"caption":"Dreimal am Tag eine Minute kräftig aus der Puste kommen, zum Beispiel schnell die Treppe hoch. Wer sonst nicht trainiert, hatte in einer Studie ein um etwa 38 bis 40 Prozent niedrigeres Sterberisiko. Das ist ein Zusammenhang, keine Garantie. Wer lange nichts gemacht hat, steigert langsam. Kommst du heute auf drei Minuten?"},"das empfiehlt die who. und das ist machbar.":{"hook":"Das empfiehlt die WHO.|Und das ist machbar.","kern":"150 bis 300 Minuten Bewegung pro Woche. Kraft an mindestens 2 Tagen.","theme":"hell","head2":"Die Empfehlung.","mode":"facts","facts":["150 bis 300 Minuten moderate Bewegung pro Woche.","Kraft an mindestens 2 Tagen pro Woche.","Ab 65: zusätzlich Gleichgewicht und Kraft an mindestens 3 Tagen.","Weniger sitzen, wo es geht."],"caption":"Die WHO empfiehlt Erwachsenen 150 bis 300 Minuten moderate Bewegung pro Woche und Kraft an mindestens zwei Tagen. 150 Minuten sind rund 20 Minuten am Tag. Ab 65 kommen Gleichgewicht und Kraft an mindestens drei Tagen dazu. Und: weniger sitzen, wo es geht. Speicher dir das. Was fehlt dir gerade, Bewegung oder Kraft?"},"5 minuten gehen, alle halbe stunde.":{"hook":"5 Minuten gehen,|alle halbe Stunde.","kern":"Blutzuckerspitzen nach großen Mahlzeiten: 58 % niedriger.","theme":"hell","head2":"Eine kleine Studie.","mode":"facts","facts":["11 Erwachsene, meist 40 bis 70 Jahre.","5 Minuten Gehen alle 30 Minuten senkten die Blutzuckerspitzen nach großen Mahlzeiten um 58 %.","Auch 1 Minute alle 30 Minuten half dem Blutzucker, alle 60 Minuten nicht."],"caption":"Alle 30 Minuten fünf Minuten gehen. In einer kleinen Studie mit 11 Erwachsenen sanken dadurch die Blutzuckerspitzen nach großen Mahlzeiten um 58 Prozent. Auch eine Minute alle 30 Minuten half, alle 60 Minuten nicht. Elf Leute sind ein Hinweis, kein Beweis. Stell dir heute mal einen Timer."},"nach dem essen: erst mal raus.":{"hook":"Nach dem Essen:|Erst mal raus.","kern":"Bei Typ-2-Diabetes wirkten 3 Mal 10 Minuten Gehen besser als 1 Mal 30.","theme":"hell","head2":"Kurz gehen nach dem Essen.","mode":"facts","facts":["Bei Typ-2-Diabetes senkten drei 10-Minuten-Gänge nach den Mahlzeiten den Blutzucker stärker als ein einzelner 30-Minuten-Gang.","Meta-Analyse (2022): Schon 2 bis 5 Minuten Gehen oder Stehen können den Blutzucker nach dem Essen dämpfen, Gehen mehr als Stehen.","Ob 15 oder 30 Minuten nach dem Essen besser ist, ist nicht abschließend geklärt."],"caption":"Nach dem Essen kurz raus. Bei Typ-2-Diabetes senkten drei Zehn-Minuten-Gänge nach den Mahlzeiten den Blutzucker stärker als ein einziger langer. Eine Meta-Analyse sagt: Schon zwei bis fünf Minuten Gehen oder Stehen können helfen, Gehen mehr als Stehen. Die Studien sind oft klein. Bei Diabetes bitte mit dem Arzt absprechen. Probier es eine Woche."},"zweimal pro woche reicht zum start.":{"hook":"Zweimal pro Woche|reicht zum Start.","kern":"Kraft an mindestens 2 Tagen. Ein Studio brauchst du nicht.","theme":"hell","head2":"Ohne Studio.","mode":"facts","facts":["WHO: muskelkräftigende Aktivität an mindestens 2 Tagen pro Woche für alle Erwachsenen.","Kraft schützt vor Stürzen und hängt in Studien mit längerem Leben zusammen.","Kniebeugen, Liegestütze, Aufstehen vom Boden."],"caption":"Zweimal pro Woche Kraft reicht zum Start. Das ist die Mindestempfehlung der WHO für alle Erwachsenen. Mehr bringt bei vielen mehr. Du brauchst kein Studio: Kniebeugen, Liegestütze, Aufstehen vom Boden. Bei Beschwerden vorher abklären. Wann sind deine zwei Tage?"},"5 zahlen für deinen körper.":{"hook":"5 Zahlen|für deinen Körper.","kern":"Fünf Richtwerte aus Studien und WHO-Empfehlungen.","theme":"hell","head2":"Merk dir diese fünf.","mode":"items","rows":[["10 Sekunden","auf einem Bein"],["7.000 Schritte","am Tag"],["2 Mal Kraft","pro Woche"],["3 Mal 1 Minute","kräftig aus der Puste"],["Alle 30 Minuten","aufstehen"]],"caption":"Fünf Zahlen für deinen Körper: 10 Sekunden auf einem Bein, 7.000 Schritte am Tag, 2 Mal Kraft pro Woche, 3 Mal eine Minute kräftig aus der Puste, alle 30 Minuten aufstehen. Das sind Richtwerte aus Studien und WHO-Empfehlungen, keine individuelle Beratung. Speichern. Welche Zahl fällt dir am schwersten?"},"rückenschmerzen? bleib in bewegung.":{"hook":"Rückenschmerzen?|Bleib in Bewegung.","kern":"Bei akuten Kreuzschmerzen rät die Leitlinie zu Bewegung statt Bettruhe.","theme":"hell","head2":"Das sagt die Leitlinie.","mode":"facts","facts":["Die Nationale Versorgungsleitlinie rät bei akuten Kreuzschmerzen zu Bewegung statt Bettruhe.","Meist bessern sich akute Kreuzschmerzen von allein.","Bettruhe kann die Schmerzen verstärken und die Heilung verzögern.","Behalte deine normalen Alltagstätigkeiten bei, so gut es geht."],"caption":"Bei akuten Kreuzschmerzen rät die Nationale Versorgungsleitlinie zu Bewegung statt Bettruhe. Meist bessern sie sich von allein, Bettruhe kann sie verstärken. Behalte deine normalen Alltagstätigkeiten bei, so gut es geht. Das gilt für nicht-spezifische Kreuzschmerzen. Bei Taubheit, Lähmung, Fieber oder Schmerzen nach einem Unfall sofort zum Arzt."},"rücken: was die leitlinie nicht empfiehlt.":{"hook":"Rücken: Was die Leitlinie|nicht empfiehlt.","kern":"Paracetamol und Bettruhe bei akutem Kreuzschmerz.","theme":"dunkel","head2":"Bewegung bleibt der Kern.","mode":"facts","facts":["Paracetamol: Laut Studienlage half es bei akutem Kreuzschmerz nicht.","Bettruhe erhöht zudem die Gefahr von Blutgerinnseln.","Medikamente können kurz helfen, wieder in Bewegung zu kommen."],"caption":"Bei akutem Kreuzschmerz rät die Leitlinie von Paracetamol ab, laut Studienlage half es nicht. Bettruhe erhöht außerdem die Gefahr von Blutgerinnseln. Bewegung bleibt der Kern der Behandlung. Das ist keine Anleitung zur Selbstmedikation. Schmerzmittel immer mit Arzt oder Apotheke besprechen."},"1,5 liter. nicht 2, nicht 3.":{"hook":"1,5 Liter.|Nicht 2, nicht 3.","kern":"Die DGE empfiehlt gesunden Erwachsenen etwa 1,5 Liter am Tag.","theme":"hell","head2":"Wann du mehr brauchst.","mode":"facts","facts":["Mehr brauchst du bei Hitze, Fieber, Durchfall und Sport.","Für die oft genannten 2 Liter gibt es keinen Beleg.","Am besten Wasser oder ungesüßte Tees."],"caption":"Die DGE empfiehlt gesunden Erwachsenen etwa 1,5 Liter Flüssigkeit am Tag. Für die oft genannten 2 Liter gibt es keinen Beleg. Bei Hitze, Fieber, Durchfall und Sport brauchst du mehr. Am besten Wasser oder ungesüßte Tees. Bei Herz- oder Nierenerkrankungen gelten andere Mengen. Wie viel trinkst du am Tag?"},"mit dem alter wird durst leiser.":{"hook":"Mit dem Alter|wird Durst leiser.","kern":"Ab 65: mindestens 1,3 Liter am Tag, bei Hitze mehr.","theme":"hell","head2":"Trinken im Alter.","mode":"facts","facts":["Das Durstgefühl lässt im Alter nach.","Zu wenig Flüssigkeit kann bei Älteren zu Verwirrtheit führen.","Hilfreich: feste Trinkzeiten oder ein volles Glas in Sichtweite."],"caption":"Mit dem Alter wird das Durstgefühl leiser. Die DGE nennt ab 65 mindestens 1,3 Liter am Tag, bei Hitze mehr. Zu wenig Flüssigkeit kann bei Älteren zu Verwirrtheit führen. Feste Trinkzeiten oder ein volles Glas in Sichtweite helfen. Stell dir jetzt eins hin."},"für alkohol gibt es keinen sicheren wert.":{"hook":"Für Alkohol gibt es|keinen sicheren Wert.","kern":"Das Risiko beginnt beim ersten Tropfen und wächst mit der Menge.","theme":"dunkel","head2":"Die Haltung der WHO.","mode":"facts","facts":["Die WHO sagt: Ein gesundheitlich unbedenkliches Maß an Alkohol gibt es nicht.","Das Risiko beginnt beim ersten Tropfen, es wächst mit der Menge.","Je weniger du trinkst, desto geringer das Risiko."],"caption":"Ein gesundheitlich unbedenkliches Maß an Alkohol gibt es laut WHO nicht. Das Risiko beginnt beim ersten Tropfen und wächst mit der Menge. Das ist die Haltung von WHO und Deutscher Hauptstelle für Suchtfragen, kein Verbot. Wie du damit umgehst, entscheidest du."},"alkohol und krebs.":{"hook":"Alkohol|und Krebs.","kern":"Mindestens sieben Krebsarten, darunter Brust- und Darmkrebs.","theme":"dunkel","head2":"Warum.","mode":"facts","facts":["Alkohol ist für mindestens sieben Krebsarten verantwortlich.","Darunter Brustkrebs bei Frauen und Darmkrebs.","Der Körper baut Alkohol zu Stoffen ab, die Krebs auslösen können."],"caption":"Alkohol ist für mindestens sieben Krebsarten verantwortlich, darunter Brustkrebs bei Frauen und Darmkrebs. Der Körper baut ihn zu Stoffen ab, die Krebs auslösen können. Das Risiko steigt mit der Menge. Über dein persönliches Risiko sagt das nichts. Bei Fragen hilft der Hausarzt."},"dein gehtempo ist ein gesundheitswert.":{"hook":"Dein Gehtempo ist|ein Gesundheitswert.","kern":"Jede 0,1 m/s schneller: 12 % niedrigeres Sterberisiko.","theme":"hell","head2":"Mit Stoppuhr und 4 Metern.","mode":"facts","facts":["Auswertung von 34.485 Menschen ab 65.","Bei etwa 0,8 m/s lag die Lebenserwartung im Mittel dessen, was für Alter und Geschlecht zu erwarten ist.","Messen kannst du es mit Stoppuhr und 4 Metern."],"caption":"Messen kannst du es mit Stoppuhr und vier Metern. In einer Auswertung von 34.485 Menschen ab 65 hing jedes 0,1 Meter pro Sekunde schnelleres Gehen mit einem 12 Prozent niedrigeren Sterberisiko zusammen. Bei mir: [HIER FEHLT: dein Wert]. Das Tempo ist ein Hinweis auf die Gesundheit, kein Trainingsziel. Wie schnell bist du?"},"treppe statt aufzug.":{"hook":"Treppe|statt Aufzug.","kern":"Regelmäßig Treppen: 24 % niedrigeres Risiko für frühen Tod.","theme":"hell","head2":"9 Studien, 480.479 Menschen.","mode":"facts","facts":["Wer regelmäßig Treppen stieg, hatte ein 24 % niedrigeres Risiko für frühen Tod.","Das Risiko, an einer Herz-Kreislauf-Erkrankung zu sterben, war um 39 % niedriger.","Wie viel Treppensteigen nötig ist, ist offen."],"caption":"Treppe statt Aufzug. In einer Meta-Analyse aus 9 Studien mit 480.479 Menschen hatten die, die regelmäßig Treppen stiegen, ein 24 Prozent niedrigeres Risiko für einen frühen Tod. Wer Treppen nimmt, bewegt sich vermutlich auch sonst mehr. Bei Gelenkproblemen oder Herzerkrankung vorher abklären. Nimmst du heute die Treppe?"},"60 stufen in einer minute.":{"hook":"60 Stufen|in einer Minute.","kern":"Wer es schafft, hat mit hoher Wahrscheinlichkeit auch ein gutes Herz.","theme":"dunkel","head2":"Der Treppentest.","mode":"facts","facts":["4 Stockwerke mit 60 Stufen steigen.","Eine Minute oder weniger: mit hoher Wahrscheinlichkeit gute Herzgesundheit.","Mehr als anderthalb Minuten: eher schlechte.","Bei Brustschmerz, starker Atemnot, Schwindel oder Herzstolpern sofort abbrechen."],"caption":"Vier Stockwerke, 60 Stufen. Wer das in einer Minute oder weniger schaffte, hatte in einer Studie mit hoher Wahrscheinlichkeit eine gute Herzgesundheit. Das ersetzt keine Untersuchung. Bei Brustschmerz, starker Atemnot, Schwindel oder Herzstolpern sofort abbrechen. Wenn du lange nichts gemacht hast: langsam anfangen."},"fisch: ein- bis zweimal pro woche.":{"hook":"Fisch: ein- bis|zweimal pro Woche.","kern":"1 bis 2 Portionen, je etwa 120 g. Fetter Fisch liefert Omega-3.","theme":"hell","head2":"Welcher Fisch.","mode":"facts","facts":["Die DGE empfiehlt 1 bis 2 Portionen Fisch pro Woche, je etwa 120 g.","Fetter Fisch wie Lachs, Hering oder Makrele liefert Omega-3-Fettsäuren.","Seefisch wie Kabeljau liefert Jod."],"caption":"Die DGE empfiehlt ein bis zwei Portionen Fisch pro Woche, je etwa 120 Gramm. Fetter Fisch wie Lachs, Hering oder Makrele liefert Omega-3, Seefisch wie Kabeljau Jod. Das ist ein Richtwert für Erwachsene. Bei Allergie, Schwangerschaft oder besonderen Erkrankungen gelten andere Hinweise. Was kommt diese Woche auf den Tisch?"},"30 gramm ballaststoffe.":{"hook":"30 Gramm|Ballaststoffe.","kern":"Erwachsene essen im Schnitt nur 18 bis 19 g am Tag.","theme":"hell","head2":"Wo du sie findest.","mode":"facts","facts":["Die DGE empfiehlt mindestens 30 g pro Tag.","Erwachsene essen im Schnitt nur 18 bis 19 g.","Zwei Scheiben Vollkornbrot liefern etwa 7,5 g."],"caption":"Die DGE empfiehlt mindestens 30 Gramm Ballaststoffe am Tag, Erwachsene essen im Schnitt nur 18 bis 19. Zwei Scheiben Vollkornbrot bringen etwa 7,5 Gramm. Langsam steigern und genug trinken, sonst gibt es Blähungen. Bei Darmerkrankungen vorher mit dem Arzt sprechen. Wie viel schaffst du?"},"hülsenfrüchte und weniger fleisch.":{"hook":"Hülsenfrüchte|und weniger Fleisch.","kern":"Mindestens 1 Portion Hülsenfrüchte, höchstens 300 g Fleisch pro Woche.","theme":"hell","head2":"Die DGE-Empfehlung.","mode":"facts","facts":["Mindestens 1 Portion Hülsenfrüchte pro Woche, etwa 125 g gegart.","Fleisch und Wurst: höchstens 300 g pro Woche.","Hülsenfrüchte liefern viel Eiweiß, Vitamine, Mineralstoffe und Ballaststoffe."],"caption":"Die DGE empfiehlt mindestens eine Portion Hülsenfrüchte pro Woche, etwa 125 Gramm gegart, und höchstens 300 Gramm Fleisch und Wurst. Hülsenfrüchte liefern viel Eiweiß, Vitamine, Mineralstoffe und Ballaststoffe. Das sind die DGE-Empfehlungen von 2024, andere Fachgesellschaften setzen andere Schwerpunkte. Gibt es diese Woche Linsen?"},"kaffee: wann ist schluss?":{"hook":"Kaffee:|Wann ist Schluss?","kern":"Bei 107 mg Koffein: etwa 8,8 Stunden vor dem Schlafen aufhören.","theme":"hell","head2":"Das Modell.","mode":"facts","facts":["Ein Getränk mit etwa 107 mg Koffein sollte rund 8,8 Stunden vor dem Schlafen enden.","Bei etwa 217 mg waren es rund 13 Stunden.","Koffein kann die Schlafzeit verkürzen und den Tiefschlaf reduzieren."],"caption":"Eine Meta-Analyse hat modelliert: Ein Getränk mit etwa 107 Milligramm Koffein sollte rund 8,8 Stunden vor dem Schlafen enden, bei etwa 217 Milligramm sind es rund 13 Stunden. Das sind Schätzungen für alle, nicht für dich. Du reagierst vielleicht empfindlicher oder weniger. Wann trinkst du deinen letzten Kaffee?"},"abends trainieren? muss kein problem sein.":{"hook":"Abends trainieren?|Muss kein Problem sein.","kern":"Training 2 bis 4 Stunden vor dem Schlaf beendet: im Mittel kein Problem.","theme":"hell","head2":"Entscheidend ist deine Reaktion.","mode":"facts","facts":["Meta-Analysen bei gesunden Erwachsenen: Hochintensives Training, das 2 bis 4 Stunden vor dem Zubettgehen endet, verschlechtert den Schlaf im Mittel nicht relevant.","Abendliches Training ist nicht grundsätzlich schlecht für den Schlaf.","Wichtig ist, wie du darauf reagierst."],"caption":"Abends trainieren muss kein Problem sein. Bei gesunden Erwachsenen verschlechtert hochintensives Training, das zwei bis vier Stunden vor dem Schlafen endet, den Schlaf im Mittel nicht relevant. Im Mittel heißt: nicht für jeden. Beobachte, wie du schläfst, und passe die Zeit an. Wann trainierst du?"},"die gleiche aufstehzeit.":{"hook":"Die gleiche|Aufstehzeit.","kern":"Regelmäßigerer Schlaf ging mit niedrigerer Sterblichkeit einher.","theme":"hell","head2":"Die Schlafregeln.","mode":"facts","facts":["Möglichst konstante Aufstehzeit ist Teil der Schlafregeln.","Morgens und tagsüber Tageslicht nutzen, abends sehr helles Licht und aktivierende Medien reduzieren.","In einer großen Kohortenstudie ging regelmäßigerer Schlaf mit niedrigerer Sterblichkeit einher, unabhängig von der Dauer."],"caption":"Möglichst jeden Tag zur gleichen Zeit aufstehen gehört zu den Schlafregeln. In einer großen Kohortenstudie ging regelmäßigerer Schlaf mit niedrigerer Sterblichkeit einher, unabhängig von der Dauer. Das sind Beobachtungsdaten. Bei chronischer Schlaflosigkeit reicht das allein nicht, da hilft der Arzt. Wann stehst du auf?"},"sonne: wie viel braucht die haut?":{"hook":"Sonne:|Wie viel braucht die Haut?","kern":"5 bis 25 Minuten, 2 bis 3 Mal pro Woche.","theme":"hell","head2":"So nennt es die DGE.","mode":"facts","facts":["Gesicht, Hände und Arme unbedeckt.","Je nach Hauttyp und Jahreszeit.","Die Sonne liefert den Großteil des Vitamin D."],"caption":"Die DGE nennt 5 bis 25 Minuten Sonne, zwei- bis dreimal pro Woche, Gesicht, Hände und Arme unbedeckt. Je nach Hauttyp und Jahreszeit. Sonnenbrand unbedingt vermeiden. Im Winter reicht die Sonne in Deutschland nicht, siehe die Kachel zu Vitamin D."},"augen prüfen, stürze vermeiden.":{"hook":"Augen prüfen,|Stürze vermeiden.","kern":"Ab 65: Sehstärke einmal im Jahr prüfen lassen.","theme":"dunkel","head2":"Warum das zählt.","mode":"facts","facts":["Etwa jeder Vierte über 65 stürzt mindestens einmal im Jahr.","Sehschwächen gehören zu den Ursachen.","Auch ein Medikationscheck zählt zu den Maßnahmen."],"caption":"Etwa jeder Vierte über 65 stürzt mindestens einmal im Jahr, Sehschwächen gehören zu den Ursachen. Ab 65 gilt: Sehstärke einmal im Jahr prüfen lassen. Auch ein Medikationscheck zählt zu den Maßnahmen. Für deine Situation sind Augenarzt und Hausarzt die richtigen Ansprechpartner. Wann warst du zuletzt beim Augenarzt?"},"knochendichtemessung: wann?":{"hook":"Knochendichtemessung:|Wann?","kern":"Empfohlen für Frauen ab 70 und Männer ab 80. Bei Risikofaktoren früher.","theme":"dunkel","head2":"Was sie kostet.","mode":"facts","facts":["Der Dachverband Osteologie empfahl eine Basisdiagnostik für Frauen ab 70 und Männer ab 80.","Die Messung kostet laut Zeitungsartikel etwa 40 bis 60 Euro, wenn du sie selbst zahlst.","Bei Risikofaktoren früher."],"caption":"Der Dachverband Osteologie empfahl eine Basisdiagnostik für Frauen ab 70 und Männer ab 80, bei Risikofaktoren früher. Selbst gezahlt kostet die Messung laut Zeitungsartikel etwa 40 bis 60 Euro. Empfehlungen ändern sich. Frag deinen Arzt, was für dich gilt."},"protein und hüftbruch.":{"hook":"Protein|und Hüftbruch.","kern":"Möglicherweise weniger Hüftbrüche bei mehr als 1 g Protein pro kg.","theme":"dunkel","head2":"Ein Hinweis, kein Beweis.","mode":"facts","facts":["Die DGE-Leitlinie zu Protein und Knochengesundheit: Bei über 65-Jährigen ist das Risiko für Hüftfrakturen bei mehr als 1 g Protein pro kg Körpergewicht möglicherweise verringert.","Das ist ein Hinweis, kein Beweis.","Heißt: nicht Mangel essen, sondern eher an der oberen Grenze."],"caption":"Bei über 65-Jährigen ist das Risiko für Hüftfrakturen bei mehr als 1 Gramm Protein pro Kilo Körpergewicht möglicherweise verringert. Möglicherweise: Das ist ein Hinweis, kein Beweis, größere Studien stehen aus. Rechne mal nach, wie viel Eiweiß du am Tag isst."},"3 dinge, die du dir sparen kannst.":{"hook":"3 Dinge,|die du dir sparen kannst.","kern":"10.000 Schritte. 2 Liter Wasser. Bettruhe bei Rücken.","theme":"dunkel","head2":"Was stattdessen gilt.","mode":"items","rows":[["10.000 Schritte","7.000 bringen laut Meta-Analyse schon viel (Kachel 14)."],["2 Liter Wasser","Die DGE nennt 1,5 Liter für Gesunde."],["Bettruhe bei Rücken","Die Leitlinie rät ab, Bewegung ist besser."]],"caption":"Drei Dinge, die du dir sparen kannst. 10.000 Schritte: 7.000 bringen laut Meta-Analyse schon viel. 2 Liter Wasser: Die DGE nennt 1,5 Liter für Gesunde. Bettruhe bei Rückenschmerzen: Die Leitlinie rät ab, Bewegung ist besser. Das ist eine Einordnung, kein Verbot. Wenn dir die alte Regel hilft, bleib dabei. Welchen Mythos glaubst du noch?"}};
// Alte Caption-Entwürfe (vor dem 14.11.2026). Der Sammel-Button ersetzt nur Captions, die noch genau so lauten oder leer sind.
const OLD_TILE_CAPTIONS = {"aufstehen vom boden ist ein test.":"Aufstehen können wir alle. Die Frage ist wie. Probier es heute, zähl deine Punkte.","10 sekunden. ein bein. schaffst du das?":"Zehn Sekunden kosten dich nichts. Teste dich und schreib in die Kommentare, wie es lief.","dein händedruck verrät mehr, als du denkst.":"Kraft ist ein Gesundheitswert. Misst dein Arzt ihn? Eher nicht. Du kannst ihn trotzdem trainieren.","3 tests. 3 minuten. kein equipment.":"Speichern, testen, in vier Wochen wiederholen. Ich bin gespannt auf eure Ergebnisse.","muskeln verschwinden leise. ab 30.":"Mit 56 trainiere ich Kraft nicht für den Spiegel. Sondern, damit ich morgen noch alles kann.","knochen wollen druck.":"Dein Skelett merkt sich, was du ihm zumutest. Gib ihm etwas zu tun.","jeder vierte über 65 stürzt mindestens einmal im jahr.":"Sturzprophylaxe beginnt nicht mit 80. Sie beginnt, wenn du heute auf einem Bein stehst.","zahnputzzeit ist balance-zeit.":"Zwei Minuten am Tag, keine Ausrede. Wer macht mit?","mit 90 noch 174 % mehr kraft.":"Wenn das mit 90 geht, was ist dann deine Ausrede?","7 bis 9 stunden. oder 7 bis 8.":"Training ohne Schlaf ist wie Gießen ohne Erde. Wie viele Stunden schläfst du im Schnitt?","wie viel eiweiß brauchst du wirklich?":"Nicht jeder braucht Shakes. Aber viele essen weniger Eiweiß, als sie denken. Rechne nach.","von oktober bis märz reicht die sonne nicht.":"Erst messen, dann supplementieren. Nicht andersrum.","b12: wer ein risiko hat.":"Nicht jede Pille ist nötig. Aber manchmal fehlt wirklich was. Der Bluttest klärt es.","du brauchst keine 10.000 schritte.":"Hast du heute schon 4.000? Dann sind 3.000 mehr ein Spaziergang.","drei minuten, die zählen.":"Eine Minute. Mehr will ich gar nicht von dir. Heute dreimal.","das empfiehlt die who. und das ist machbar.":"150 Minuten sind etwa 20 Minuten am Tag. Speicher dir das.","5 minuten gehen, alle halbe stunde.":"Timer auf 30 Minuten. Aufstehen. Zwei Minuten reichen zum Anfangen.","nach dem essen: erst mal raus.":"Zehn Minuten nach dem Essen. Mehr nicht. Probier es eine Woche.","zweimal pro woche reicht zum start.":"Zweimal pro Woche. 20 Minuten. Nimm dir heute den Kalender.","5 zahlen für deinen körper.":"Speichern und in der Küche aufhängen. Welche Zahl fällt dir am schwersten?","rückenschmerzen? bleib in bewegung.":"Schonen fühlt sich richtig an. Meistens ist es das nicht. Kleine Wege, Gehen, locker bleiben.","rücken: was die leitlinie nicht empfiehlt.":"Gut gemeint ist nicht gut gemacht. Frag nach, bevor du zur Tablette greifst.","1,5 liter. nicht 2, nicht 3.":"Der Becher ist nicht der Gradmesser. Trink über den Tag verteilt, nicht in einem Zug.","mit dem alter wird durst leiser.":"Stell dir ein Glas auf den Tisch. Das ist das ganze Programm.","für alkohol gibt es keinen sicheren wert.":"Kein Zeigefinger. Nur eine Zahl, die man kennen sollte.","alkohol und krebs.":"Weniger ist besser. Das reicht als Botschaft.","dein gehtempo ist ein gesundheitswert.":"Wie schnell gehst du? Miss es. Es kostet eine Minute.","treppe statt aufzug.":"Heute die Treppe. Einmal. Mehr will ich nicht.","60 stufen in einer minute.":"Mach den Test nicht allein im 6. Stock, wenn du lange nichts getan hast. Starte in kleinen Schritten.","fisch: ein- bis zweimal pro woche.":"Zweimal pro Woche Fisch. Das ist die ganze Regel.","30 gramm ballaststoffe.":"Dein Frühstück entscheidet viel. Was isst du morgens?","hülsenfrüchte und weniger fleisch.":"Linsen sind nicht langweilig. Du hast nur die falschen Rezepte.","kaffee: wann ist schluss?":"Der letzte Kaffee ist früher, als du denkst. Rechne mal zurück.","abends trainieren? muss kein problem sein.":"Du schläfst nach dem Training schlecht? Dann früher trainieren. Sonst nicht.","die gleiche aufstehzeit.":"Aufstehzeit festlegen. Auch am Wochenende. Eine Woche testen.","sonne: wie viel braucht die haut?":"Raus an die Luft. Das ist gesund. Mit Sonnenschutz, wenn es lang wird.","augen prüfen, stürze vermeiden.":"Der Weg zum Augenarzt ist kürzer als der Weg zur Reha.","knochendichtemessung: wann?":"Du musst nicht warten, bis es knackt. Frag nach.","protein und hüftbruch.":"Erst das Frühstück prüfen. Meist fehlt dort das Eiweiß.","3 dinge, die du dir sparen kannst.":"Welchen Mythos glaubst du noch? Schreib es in die Kommentare."};
const STILLS = [
  { label: 'Stand auf einem Bein', off: 0.18 }, { label: 'Rocker-Hocke', off: 0.25 }, { label: 'Knien, Hände', off: 0.25 },
  { label: 'Unterarmstand Wohnzimmer', off: 0.15 }, { label: 'Seitwinkel', off: 0.1 }, { label: 'Unterarmstand Mandala', off: 0.3, warn: true },
  { label: 'Drehung', off: 0.15 }, { label: 'Arme hoch Studio', off: 0.2, warn: true }, { label: 'Unterarmstand Kamin', off: 0.3 }, { label: 'Schwebe Schwarz-Weiß', off: 0.2 },
  { label: 'Terrasse Düne (Oberkörper frei)', off: 0.1, warn: true, pos: 'oben' }, { label: 'Kopfstand Düne', off: 0.25, pos: 'oben' }, { label: 'Kopfstand Düne Spagat', off: 0.25, pos: 'oben' }, { label: 'Seitwinkel Düne', off: 0.25, pos: 'oben' },
  { label: 'Brücke s/w', off: 0.2, pos: 'oben' }, { label: 'Unterarmstand s/w', off: 0.2, pos: 'oben' }, { label: 'Pflug Hocke s/w', off: 0.2, pos: 'oben' }, { label: 'Pflug Seite s/w (unscharf)', off: 0.2, warn: true, pos: 'oben' },
  { label: 'Seitstütz s/w', off: 0.15, pos: 'oben' }, { label: 'Kopfstand s/w', off: 0.15, pos: 'oben' }, { label: 'Bogen s/w', off: 0.2, pos: 'oben' }, { label: 'Drehung Bein hoch s/w', off: 0.15, pos: 'oben' },
  { label: 'Kopfstand Teppich', off: 0.2, pos: 'oben' }, { label: 'Kopfstand Teppich 2', off: 0.2, pos: 'oben' }, { label: 'Liegestütz', off: 0.25, pos: 'oben' }, { label: 'Hocke Gebet', off: 0.25, pos: 'oben' },
  { label: 'Pflug Sonnenlicht', off: 0.25, pos: 'oben' }, { label: 'Schmetterling Sonnenlicht', off: 0.25, pos: 'oben' }, { label: 'Bein hoch', off: 0.15, pos: 'oben' }, { label: 'Bein hoch Variation', off: 0.15, pos: 'oben' },
  { label: 'Krähe', off: 0.3, pos: 'oben' }, { label: 'Heuschrecke', off: 0.3, pos: 'oben' }, { label: 'Knien Rückbeuge', off: 0.25, pos: 'oben' }, { label: 'Rücken Beine verschränkt', off: 0.3, pos: 'oben' },
  { label: 'Frosch-Hocke', off: 0.3, pos: 'oben' }, { label: 'Kopfstand Sonne', off: 0.3, pos: 'oben' }, { label: 'Kopfstand Lotus', off: 0.3, pos: 'oben' }, { label: 'Kopfstand Spagat Sonne', off: 0.3, pos: 'oben' },
  { label: 'Dreieck Sonne', off: 0.3, pos: 'oben' }, { label: 'Rücken Hände Gesicht', off: 0.3, pos: 'oben' }, { label: 'Kopfstand Bein schief', off: 0.3, pos: 'oben' }, { label: 'Drehung Bein', off: 0.3, pos: 'oben' },
  { label: 'Seitstütz Bein weg', off: 0.3, pos: 'oben' }, { label: 'Baum Hände Herz', off: 0.3, pos: 'oben' }, { label: 'Dreieck Lampe', off: 0.2, pos: 'oben' }, { label: 'Dreieck Variation', off: 0.2, pos: 'oben' },
  { label: 'Knien Drehung s/w (Oberkörper frei)', off: 0.25, warn: true, pos: 'oben' }, { label: 'Ausfallschritt s/w (Oberkörper frei)', off: 0.25, warn: true, pos: 'oben' },
];
const stillNo = (n) => String(n).padStart(2, '0');
const stillCache = {};
const loadStill = (n) => stillCache[n] || (stillCache[n] = new Promise((res, rej) => {
  const im = new Image();
  im.onload = () => res(im);
  im.onerror = () => { delete stillCache[n]; rej(new Error('Foto nicht gefunden (stills/still-' + stillNo(n) + '.jpg)')); };
  im.src = 'stills/still-' + stillNo(n) + '.jpg';
}));
const tileReady = () => JogaTile.ready(typeof CAROUSEL_ASSETS !== 'undefined' ? CAROUSEL_ASSETS.wordmark : null);
// Eigene Fotos vom Gerät (Kachel und Spruch): nur im Arbeitsspeicher, nicht im App-Zustand; gelten bis die App geschlossen wird
const ownPhotos = {};
async function loadOwnPhoto(file) {
  const { blob } = await carouselPreparePhoto(file), url = URL.createObjectURL(blob);
  return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('Foto nicht lesbar')); im.src = url; });
}
function OwnPhoto({ id, own, bump }) {
  const [msg, setMsg] = useState('');
  const pick = async (f) => { if (!f) return; setMsg('Foto wird vorbereitet …'); try { ownPhotos[id] = await loadOwnPhoto(f); setMsg(''); bump(); } catch (e) { setMsg(e.message || 'Foto nicht lesbar'); } };
  return (
    <div data-own-photo style={{ margin: '8px 0' }}>
      <Field label="Eigenes Foto vom Gerät"><input type="file" accept="image/*" data-own-photo-input onChange={e => { pick(e.target.files[0]); e.target.value = ''; }} /></Field>
      <div className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>Gilt nur, solange die App offen ist, und wird nicht gespeichert. Lade die fertigen Bilder direkt herunter.</div>
      {own && <div className="row" style={{ marginTop: 6 }}><Btn small onClick={() => { delete ownPhotos[id]; bump(); }}>Eigenes Foto entfernen</Btn></div>}
      {msg && <div className="warn" data-own-photo-msg>{msg}</div>}
    </div>
  );
}
// Gestaltungsregler für Kachel (Folie 1) und Spruch des Tages; alles wird pro Stück in p.tile gespeichert
function DesignControls({ t, upd, defV, split }) {
  const ts = t.tscale != null ? t.tscale : 0.8, v = t.vpos != null ? t.vpos : defV;
  const sl = (key, label, val, attr, min = 0, max = 1, step = 0.01) => <Field label={label}><input type="range" min={min} max={max} step={step} {...{ [attr]: true }} value={val} onChange={e => upd({ [key]: parseFloat(e.target.value) })} /></Field>;
  const pct = (x) => ' · ' + Math.round(x * 100) + ' %';
  const hs = t.hscale != null ? t.hscale : ts, ks = t.kscale != null ? t.kscale : ts, joined = t.link === 'gemeinsam';
  return (
    <div data-design>
      {split ? <>
        <div className="row wrap" style={{ margin: '6px 0' }}>
          <span className="meta">Position</span>
          {[['getrennt', 'Getrennt'], ['gemeinsam', 'Gemeinsam']].map(([k, l]) => <Tag key={k} on={(t.link || 'getrennt') === k} onClick={() => upd({ link: k })}>{l}</Tag>)}
        </div>
        {sl('hscale', 'Textgröße Hook' + pct(hs), hs, 'data-hscale', 0.5, 1, 0.05)}
        {sl('kscale', 'Textgröße Kernsatz' + pct(ks), ks, 'data-kscale', 0.5, 1, 0.05)}
        {joined
          ? sl('vpos', 'Position Hook und Kernsatz (oben / unten)', v, 'data-vpos')
          : <>{sl('hvpos', 'Position Hook (oben / unten)', t.hvpos != null ? t.hvpos : 0, 'data-hvpos')}{sl('kvpos', 'Position Kernsatz (oben / unten)', t.kvpos != null ? t.kvpos : 1, 'data-kvpos')}</>}
      </> : <>
        {sl('tscale', 'Textgröße in den Kästen' + pct(ts), ts, 'data-tscale', 0.5, 1, 0.05)}
        {sl('vpos', 'Position der Textkästen (oben / unten)', v, 'data-vpos')}
      </>}
      <div className="row wrap" style={{ margin: '6px 0' }}>
        <span className="meta">Seite</span>
        {[['links', 'Links'], ['rechts', 'Rechts']].map(([k, l]) => <Tag key={k} on={(t.side || 'links') === k} onClick={() => upd({ side: k })}>{l}</Tag>)}
        <span className="meta">Kästen</span>
        {[['dk', 'Anthrazit / Offwhite'], ['lt', 'Offwhite / Anthrazit']].map(([k, l]) => <Tag key={k} on={(t.order || 'dk') === k} onClick={() => upd({ order: k })}>{l}</Tag>)}
        <span className="meta">Foto</span>
        {[[false, 'Original'], [true, 'Schwarz-Weiß']].map(([k, l]) => <Tag key={l} on={!!t.bw === k} onClick={() => upd({ bw: k })}>{l}</Tag>)}
      </div>
    </div>
  );
}
function resolveTile(p) {
  const d = TILE_DATA[(p.title || '').trim().toLowerCase()] || {}, o = p.tile || {};
  const t = { hook: p.hook || p.title || '', kern: '', theme: 'dunkel', head2: '', mode: 'facts', facts: [], rows: [], sub: '', ...d, ...o };
  if (!(o.facts && o.facts.length) && !(d.facts && d.facts.length) && !(t.rows && t.rows.length)) t.facts = (p.speech || '').split('\n').filter(Boolean);
  return t;
}
function TileStudio({ p, set }) {
  const t = resolveTile(p);
  const still = t.still || 1;
  const [ver, setVer] = useState(0), own = ownPhotos[p.id], bump = () => setVer(v => v + 1);
  const off = t.off != null ? t.off : own ? 0.5 : (STILLS[still - 1] || {}).off;
  const pickStill = (n) => { delete ownPhotos[p.id]; bump(); upd({ still: n, off: undefined }); };
  const c1 = useRef(null), c2 = useRef(null);
  const [fmt, setFmt] = useState('feed');
  const [info, setInfo] = useState({ o1: false, o2: false });
  const [err, setErr] = useState('');
  const ev = JogaTile.parseEvidence(p.evidence);
  const upd = (patch) => set({ tile: { ...(p.tile || {}), ...patch } });
  const sig = JSON.stringify([t, still, off, ev, fmt, own ? ver : 0]);
  useEffect(() => {
    let dead = false;
    (async () => {
      try {
        await tileReady();
        const img = own || await loadStill(still);
        if (dead) return;
        const r1 = JogaTile.render(c1.current, 1, t, img, off, ev, fmt);
        const r2 = JogaTile.render(c2.current, 2, t, img, off, ev, fmt);
        setInfo({ o1: r1.overflow, o2: r2.overflow }); setErr('');
      } catch (e) { if (!dead) setErr(e.message || 'Fehler beim Zeichnen'); }
    })();
    return () => { dead = true; };
  }, [sig]);
  const base = 'joga-kachel-' + ((p.title || 'kachel').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'kachel') + (fmt === 'yt' ? '-yt' : '');
  const blobs = async () => [await JogaTile.toBlob(c1.current), await JogaTile.toBlob(c2.current)];
  const download = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
  const saveOne = async (i) => { if (blocked) return; const b = (await blobs())[i]; download(b, base + '-' + (i + 1) + '.png'); };
  const chk = JogaTile.check(t, ev), blocked = chk.block.length > 0;
  const shareBoth = async () => {
    if (blocked) return;
    const [b1, b2] = await blobs();
    const files = [new File([b1], base + '-1.png', { type: 'image/png' }), new File([b2], base + '-2.png', { type: 'image/png' })];
    if (navigator.canShare && navigator.canShare({ files })) { try { await navigator.share({ files }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    download(b1, base + '-1.png'); setTimeout(() => download(b2, base + '-2.png'), 400);
  };
  const cv = { width: '100%', display: 'block', borderRadius: 4, border: '1px solid var(--line)', background: 'var(--sunk)' };
  return (
    <div data-tile-studio className="sheet" style={{ background: 'var(--panel2)', marginBottom: 12 }}>
      <h2 style={{ marginBottom: 4 }}>Kachel erzeugen</h2>
      <div className="hint">Zwei Folien, {fmt === 'yt' ? '1080 × 1920' : '1080 × 1350'}: Folie 1 mit deinem Foto, dem Hook in Textboxen und dem Kernsatz, Folie 2 mit Fakten, Einordnung und Quelle. Hook und Titel erscheinen in Versalien.</div>
      <div style={lblStyle}>Format</div>
      <div className="row wrap" data-tile-format>{[['feed', 'Feed 4:5'], ['yt', 'YouTube 9:16']].map(([v, l]) => <Tag key={v} on={fmt === v} onClick={() => setFmt(v)}>{l}</Tag>)}</div>
      {fmt === 'yt' && <div className="hint" data-tile-yt-hint>YouTube Shorts: Text und Markenleiste bleiben im Bereich ohne Oberfläche (oben 288, unten 672, links 48, rechts 192 px frei). Dafür ist weniger Platz, lange Texte zeigen „Zu viel Text“.</div>}
      <div style={lblStyle}>Foto</div>
      <div className="row wrap" style={{ gap: 6 }}>
        {STILLS.map((s, i) => (
          <button key={i} onClick={() => pickStill(i + 1)} title={s.label + (s.warn ? ' (Text wird unruhig)' : '')} style={{ padding: 0, border: still === i + 1 && !own ? '2px solid var(--accent)' : '2px solid transparent', borderRadius: 4, background: 'none', position: 'relative', lineHeight: 0 }}>
            <img src={'stills/thumb-' + stillNo(i + 1) + '.jpg'} alt={s.label} style={{ width: 52, height: 92, objectFit: 'cover', borderRadius: 4 }} />
            {s.warn && <span style={{ position: 'absolute', right: 2, top: 2, fontSize: 11, fontWeight: 800, background: 'var(--accent)', color: 'var(--on-primary)', borderRadius: 4, padding: '0 4px', lineHeight: '16px' }}>!</span>}
          </button>
        ))}
      </div>
      <OwnPhoto id={p.id} own={own} bump={bump} />
      <div className="meta" style={{ marginTop: 4 }}>{own ? 'Eigenes Foto' : (STILLS[still - 1] || {}).label}{!own && (STILLS[still - 1] || {}).warn ? ' · Text wird auf diesem Foto unruhig, Ausschnitt prüfen' : ''}</div>
      <DesignControls t={t} upd={upd} defV={1} split />
      <Field label="Bildausschnitt (hoch / runter)"><input type="range" min="0" max="1" step="0.01" value={off == null ? 0.2 : off} onChange={e => upd({ off: parseFloat(e.target.value) })} /></Field>
      <div style={lblStyle}>Folie 2</div>
      <div className="row wrap">{[['dunkel', 'Dunkel'], ['hell', 'Hell']].map(([v, l]) => <Tag key={v} on={t.theme === v} onClick={() => upd({ theme: v })}>{l}</Tag>)}</div>
      <Field label="Hook auf Folie 1 (| trennt dunklen und hellen Kasten)"><input value={t.hook || ''} onChange={e => upd({ hook: e.target.value })} /></Field>
      <Field label="Kernsatz auf Folie 1 (unten, die Aussage)"><textarea rows={2} value={t.kern || ''} onChange={e => upd({ kern: e.target.value })} placeholder="Ein Satz mit der Kernaussage oder Zahl" /></Field>
      <Field label="Titel Folie 2"><input value={t.head2 || ''} onChange={e => upd({ head2: e.target.value })} /></Field>
      {t.mode === 'facts' && <Field label="Fakten auf Folie 2 (eine Zeile pro Punkt)"><textarea rows={5} value={(t.facts || []).join('\n')} onChange={e => upd({ facts: e.target.value.split('\n') })} /></Field>}
      {(t.mode === 'bars' || t.mode === 'items') && <div className="hint">Folie 2 zeigt {t.mode === 'bars' ? 'Balken' : 'Zahlenblöcke'} aus der Vorbelegung. Zum Ändern: Format im JSON anpassen.</div>}
      <div className="hint">Einordnung und Quelle kommen aus dem Feld „Sicherheit / Quelle“ (Zeilen „Einordnung: …“ und „Quelle: …“).{!ev.einordnung && !ev.quelle ? ' Dort steht noch nichts, Folie 2 hat dann keinen Fußblock.' : ''}</div>
      {err && <div className="warn" data-tile-err>{err}</div>}
      {chk.block.length > 0 && <div className="warn" data-tile-block>Export gesperrt: {chk.block.join('; ')}.</div>}
      {chk.warn.length > 0 && <div className="warn" data-tile-warn>Bitte prüfen: {chk.warn.join('; ')}.</div>}
      {(info.o1 || info.o2) && <div className="warn" data-tile-over>Zu viel Text auf {info.o1 ? 'Folie 1' : ''}{info.o1 && info.o2 ? ' und ' : ''}{info.o2 ? 'Folie 2' : ''}. Kürzen oder anderes Foto wählen.</div>}
      {!t.kern && <div className="warn" data-tile-kern>Der Kernsatz fehlt. Folie 1 trägt sonst keine Aussage.</div>}
      {!t.checked && <div className="warn" data-tile-check>Zahlen noch nicht am Original geprüft. Vor dem Posten Quelle öffnen und Werte vergleichen.</div>}
      <label style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '6px 0 10px', fontSize: 13, color: 'var(--muted)' }}><input type="checkbox" checked={!!t.checked} onChange={e => upd({ checked: e.target.checked })} style={{ width: 20, height: 20, flex: 'none' }} />Zahlen am Original geprüft</label>
      {(() => { const d = TILE_DATA[(p.title || '').trim().toLowerCase()]; const cap = d && d.caption; return (
        <>
          {cap && p.caption !== cap && <div className="row wrap" data-tile-caption style={{ marginBottom: 8 }}><Btn small onClick={() => set({ caption: cap })}>Neue Caption einsetzen</Btn><span className="meta">ersetzt die aktuelle Caption dieses Pieces</span></div>}
          {/\[HIER FEHLT/.test(p.caption || '') && <div className="warn" data-tile-caption-gap>In der Caption steht noch ein Platzhalter [HIER FEHLT …]. Bitte vor dem Posten ausfüllen.</div>}
        </>); })()}
      <div className="grid2">
        <div><div className="meta" style={{ marginBottom: 4 }}>Folie 1</div><canvas ref={c1} style={cv} /></div>
        <div><div className="meta" style={{ marginBottom: 4 }}>Folie 2</div><canvas ref={c2} style={cv} /></div>
      </div>
      <div className="row wrap" style={{ marginTop: 10 }}>
        <Btn kind="primary" disabled={blocked} onClick={shareBoth}>Beide Folien teilen / speichern</Btn>
        <Btn small disabled={blocked} onClick={() => saveOne(0)}>Folie 1 (PNG)</Btn>
        <Btn small disabled={blocked} onClick={() => saveOne(1)}>Folie 2 (PNG)</Btn>
      </div>
    </div>
  );
}


/* ---------- Spruch-Bilder: Karte (Studio + Spruch des Tages) ---------- */
const hashStr = (str) => { let h = 0; for (const ch of String(str)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
const spruchStill = (p) => { const t = p.tile || {}; if (t.still) return t.still; const ok = STILLS.map((x, i) => x.warn ? 0 : i + 1).filter(Boolean); return ok[hashStr(p.id) % ok.length]; };
const dlBlob = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
const TOEPFE = ['Bewegung', 'Alltag', 'Humor', 'Ich', 'Aufgabe'];
function SpruchCard({ p, set, edit }) {
  const t = p.tile || {};
  const [ver, setVer] = useState(0), own = ownPhotos[p.id], bump = () => setVer(v => v + 1);
  const still = spruchStill(p), off = t.off != null ? t.off : own ? 0.5 : (STILLS[still - 1] || {}).off, pos = t.pos || (STILLS[still - 1] || {}).pos || 'unten';
  const text = p.title || p.hook || '';
  const [fmt, setFmt] = useState('feed');
  const cv = useRef(null);
  const [err, setErr] = useState(''), [over, setOver] = useState(false);
  const upd = (patch) => set({ tile: { ...(p.tile || {}), ...patch } });
  const pickStill = (n) => { delete ownPhotos[p.id]; bump(); upd({ still: n, off: undefined }); };
  const sig = JSON.stringify([text, still, off, pos, fmt, t.tscale, t.vpos, t.side, t.order, t.bw, own ? ver : 0]);
  useEffect(() => {
    let dead = false;
    (async () => {
      try {
        await tileReady(); const img = own || await loadStill(still); if (dead) return;
        const r = JogaTile.render(cv.current, 'spruch', { text, pos, tscale: t.tscale, vpos: t.vpos, side: t.side, order: t.order, bw: t.bw }, img, off, null, fmt); setOver(r.overflow); setErr('');
      } catch (e) { if (!dead) setErr(e.message || 'Fehler beim Zeichnen'); }
    })();
    return () => { dead = true; };
  }, [sig]);
  const blobOf = async (f) => { const c = document.createElement('canvas'); await tileReady(); const img = own || await loadStill(still); JogaTile.render(c, 'spruch', { text, pos, tscale: t.tscale, vpos: t.vpos, side: t.side, order: t.order, bw: t.bw }, img, off, null, f); return JogaTile.toBlob(c); };
  const name = (f) => 'joga-spruch-' + (p.id || 'x') + '-' + f + '.png';
  const share = async (formats) => {
    const files = []; for (const f of formats) files.push(new File([await blobOf(f)], name(f), { type: 'image/png' }));
    if (navigator.canShare && navigator.canShare({ files })) { try { await navigator.share({ files }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    files.forEach((f, i) => setTimeout(() => dlBlob(f, f.name), i * 400));
  };
  return (
    <div data-spruch-card style={{ margin: '8px 0' }}>
      {edit && <>
        <Field label="Spruch"><textarea rows={3} value={text} onChange={e => set({ title: e.target.value, hook: e.target.value })} /></Field>
        <div className="row wrap">{TOEPFE.map(x => <Tag key={x} on={t.topf === x} onClick={() => upd({ topf: x })}>{x}</Tag>)}</div>
        {t.ich && <label style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '8px 0', fontSize: 13, color: 'var(--muted)' }}><input type="checkbox" checked={!!t.freigabe} onChange={e => upd({ freigabe: e.target.checked })} style={{ width: 20, height: 20, flex: 'none' }} />Ich-Spruch: stimmt für mich, darf gepostet werden</label>}
      </>}
      <div style={lblStyle}>Foto</div>
      <div className="row wrap" style={{ gap: 6 }}>
        {STILLS.map((s, i) => (
          <button key={i} onClick={() => pickStill(i + 1)} title={s.label} style={{ padding: 0, border: still === i + 1 && !own ? '2px solid var(--accent)' : '2px solid transparent', borderRadius: 4, background: 'none', position: 'relative', lineHeight: 0 }}>
            <img src={'stills/thumb-' + stillNo(i + 1) + '.jpg'} alt={s.label} style={{ width: 44, height: 78, objectFit: 'cover', borderRadius: 4 }} />
            {s.warn && <span style={{ position: 'absolute', right: 2, top: 2, fontSize: 11, fontWeight: 800, background: 'var(--accent)', color: 'var(--on-primary)', borderRadius: 4, padding: '0 4px', lineHeight: '16px' }}>!</span>}
          </button>
        ))}
      </div>
      <OwnPhoto id={p.id} own={own} bump={bump} />
      <div className="row wrap" style={{ marginTop: 8 }}>
        {[['feed', 'Feed 4:5'], ['story', 'Story 9:16'], ['yt', 'YouTube 9:16']].map(([v, l]) => <Tag key={v} on={fmt === v} onClick={() => setFmt(v)}>{l}</Tag>)}
      </div>
      <DesignControls t={t} upd={upd} defV={pos === 'oben' ? 0 : 1} />
      <Field label="Bildausschnitt (hoch / runter)"><input type="range" min="0" max="1" step="0.01" value={off == null ? 0.2 : off} onChange={e => upd({ off: parseFloat(e.target.value) })} /></Field>
      {err && <div className="warn" data-spruch-err>{err}</div>}
      {over && <div className="warn" data-spruch-over>Der Spruch ist für dieses Bild zu lang. Kürzen.</div>}
      <canvas ref={cv} style={{ width: '100%', maxWidth: fmt !== 'feed' ? 260 : 340, display: 'block', margin: '8px auto', borderRadius: 4, border: '1px solid var(--line)', background: 'var(--sunk)' }} />
      <div className="row wrap">
        <Btn kind="primary" onClick={() => share([fmt])}>{fmt === 'story' ? 'Story teilen / speichern' : fmt === 'yt' ? 'YouTube teilen / speichern' : 'Feed teilen / speichern'}</Btn>
        <Btn small onClick={() => share(['feed', 'story'])}>Beide Größen</Btn>
      </div>
    </div>
  );
}

function ContentDetail({ id, state, update, onClose, gotoContent }) {
  const p = state.content.find(c => c.id === id);
  const secRefs = useRef({});
  const [blocked, setBlocked] = useState([]);
  if (!p) return null;
  const set = (patch) => update(s => ({ ...s, content: s.content.map(c => c.id === id ? { ...c, ...patch, updated: todayISO() } : c) }));
  const jump = (i) => { const el = secRefs.current[i]; if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  const rule = ruleFor(p.format);
  const setFormat = (v) => { const r = ruleFor(v); const patch = { format: v }; if (r) { if (!p.entryManual) patch.entry = r.entry; if (!p.audioManual) patch.audio = r.audio; } set(patch); };
  const changeStatus = (v) => { if (v === 'Drehbereit') { const m = readinessMissing(p); if (m.length) { setBlocked(m); return; } } setBlocked([]); set({ status: v }); };
  const resetDefaults = () => { if (rule) set({ entry: rule.entry, audio: rule.audio, entryManual: false, audioManual: false }); };
  const shoot = state.shoots.find(s => s.id === p.shootId);
  const siblings = p.shootId ? state.content.filter(c => c.shootId === p.shootId && c.id !== p.id) : [];
  const moves = p.moveIds.map(mid => state.moves.find(m => m.id === mid)).filter(Boolean);
  // Hook-Bibliothek: gemerkte Hooks + Hook-Ideen der Moves (zuerst die der gewählten Moves)
  const hookOptions = (() => { const seen = new Set(), out = []; const add = (v, l) => { if (v && !seen.has(v)) { seen.add(v); out.push({ v, l }); } };
    moves.forEach(m => add(m.hookIdea, m.title + ': ' + m.hookIdea));
    state.hookNotes.forEach(n => add(n.line, 'Gemerkt: ' + n.line));
    state.moves.forEach(m => add(m.hookIdea, m.title + ': ' + m.hookIdea)); return out; })();
  const addCut = () => { const n = newPiece({ world: p.world, fn: p.fn, shootId: p.shootId, moveIds: p.moveIds, material: p.material, prodType: 'Bestand', title: '', status: 'Idee' }); update(s => ({ ...s, content: [...s.content, n] })); gotoContent(n.id); };
  const del = () => { if (confirm('Content-Piece löschen?')) { update(s => ({ ...s, content: s.content.filter(c => c.id !== id), shoots: s.shoots.map(sh => ({ ...sh, cuts: sh.cuts.map(c => c.contentId === id ? { ...c, contentId: '' } : c) })) })); onClose(); } };
  const setPerf = (eid, patch) => set({ perf: p.perf.map(e => e.id === eid ? { ...e, ...patch } : e) });
  const sec = (i, title, children) => (
    <div ref={el => { secRefs.current[i] = el; }} className="sheet" data-section={PIPE[i]}>
      <h2 style={{ marginBottom: 4 }}>{i + 1} · {title}</h2>
      {children}
    </div>
  );
  const choice = (opts, val, on) => <div className="row wrap">{opts.map(o => <Tag key={o} on={val === o} onClick={() => on(o)}>{o}</Tag>)}</div>;
  return (
    <section>
      <header className="head"><Btn small onClick={onClose}>← Zurück</Btn><div className="row" style={{ margin: 0 }}><WorldBadge w={p.world} /><span className={`type type-${p.fn}`}>{p.fn}</span></div></header>
      <h1 style={{ fontSize: 24, marginBottom: 10 }}>{p.title || '(ohne Titel)'}</h1>
      <PipeBar p={p} onJump={jump} />
      <div className="row between" style={{ marginTop: 10 }}>
        <span className="meta" data-now>Jetzt: <b style={{ color: 'var(--accent)' }}>{pipeNow(p)}</b></span>
        <select value={p.status} data-status onChange={e => changeStatus(e.target.value)} style={{ width: 'auto' }}>{C_STATUS.map(s => <option key={s}>{s}</option>)}</select>
      </div>
      {blocked.length > 0 && <div className="warn" data-blocked>Nicht drehbereit. Es fehlt: {blocked.join(' · ')}</div>}
      {blocked.length === 0 && p.status === 'Drehbereit' && readinessMissing(p).length > 0 && <div className="warn" data-incomplete>Als Drehbereit markiert, aber unvollständig: {readinessMissing(p).join(' · ')}</div>}
      {blocked.length === 0 && (p.status === 'Idee' || p.status === 'Skript fertig') && readinessMissing(p).length > 0 && <div className="meta" data-needs style={{ marginTop: 6 }}>Für „Drehbereit“ fehlt noch: {readinessMissing(p).join(' · ')}</div>}

      {sec(0, 'Idee', <>
        <div style={lblStyle}>Content-Welt</div>{choice(WORLDS, p.world, v => set({ world: v }))}
        <div style={lblStyle}>Funktion</div>
        <div className="row wrap">{TYPES.map(t => <Tag key={t} on={p.fn === t} onClick={() => set({ fn: t })}>{t}</Tag>)}</div>
        <div className="hint">{TYPE_INFO[p.fn]}</div>
        <Field label="Format (frei, mit Presets)"><input list="format-presets" value={p.format} onChange={e => setFormat(e.target.value)} placeholder="z. B. Oli Klärt, Routine / 1 Minute JOGA …" /></Field>
        <datalist id="format-presets">{FORMAT_PRESETS.map(f => <option key={f} value={f} />)}</datalist>
        <Field label="Titel"><input value={p.title} onChange={e => set({ title: e.target.value })} /></Field>
        <Field label="Hook"><input value={p.hook} onChange={e => set({ hook: e.target.value })} /></Field>
        {p.hook && <button className="btn btn-sm" data-copy="hook" onClick={() => copyText(p.hook)}>Hook kopieren</button>}
        {(p.variantOf || state.content.some(c => c.variantOf === p.id)) && <div className="hint" data-variant>{p.variantOf ? <>Variante von: <b style={{ cursor: 'pointer', color: 'var(--accent)' }} onClick={() => gotoContent(p.variantOf)}>{(state.content.find(c => c.id === p.variantOf) || {}).title || p.variantOf} ›</b></> : <>Varianten: {state.content.filter(c => c.variantOf === p.id).map(c => <b key={c.id} style={{ cursor: 'pointer', color: 'var(--accent)', marginRight: 8 }} onClick={() => gotoContent(c.id)}>{c.title} ›</b>)}</>}</div>}
        {hookOptions.length > 0 && <select data-hook-picker value="" onChange={e => { if (e.target.value) set({ hook: e.target.value }); }}>
          <option value="">Hook aus Bibliothek wählen …</option>
          {hookOptions.map(h => <option key={h.v} value={h.v}>{h.l}</option>)}
        </select>}
        <div style={lblStyle}>Serie</div>{choice(SERIES_CHOICES.includes(p.series || '–') ? SERIES_CHOICES : [...SERIES_CHOICES, p.series], p.series || '–', v => set({ series: v === '–' ? '' : v }))}
        {p.series && <>
          <Field label="Tipp / Kernaussage"><input value={p.tip || ''} onChange={e => set({ tip: e.target.value })} placeholder="Der eine Tipp dieses Videos in einem Satz" /></Field>
          <Field label="Redaktionelle Sicherheit / Quelle (intern)"><textarea rows={2} value={p.evidence || ''} onChange={e => set({ evidence: e.target.value })} placeholder="Wie gut belegt? Quelle? Formulierungsgrenze (kein Gesundheitsversprechen)" /></Field>
        </>}
        <Field label="Ziel / Hypothese des Posts"><textarea rows={3} value={p.goal} onChange={e => set({ goal: e.target.value })} placeholder="Was soll dieser Post zeigen oder testen?" /></Field>
      </>)}

      {sec(1, 'Skript', <>
        <div style={lblStyle}>Einstieg {rule && !p.entryManual && <span className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>· Default</span>}{p.entryManual && <span className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>· manuell</span>}</div>
        {choice(ENTRIES, p.entry, v => set({ entry: v, entryManual: true }))}
        <div style={lblStyle}>Audio {rule && !p.audioManual && <span className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>· Default</span>}{p.audioManual && <span className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>· manuell</span>}</div>
        {choice(AUDIOS, p.audio, v => set({ audio: v, audioManual: true }))}
        {rule && <div className="hint" data-rule>Regel „{rule.format}“: {rule.note}{(p.entryManual || p.audioManual) ? ' ' : ''}{(p.entryManual || p.audioManual) && <button className="x" style={{ fontSize: 13, textDecoration: 'underline' }} onClick={resetDefaults}>Zurück auf Default</button>}</div>}
        <Field label="Sprechtext"><textarea rows={5} value={p.speech} onChange={e => set({ speech: e.target.value })} /></Field>
        <div style={lblStyle}>Drehskript / Shotlist</div>
        <ShotList shots={p.shots} onChange={shots => set({ shots })} defaultAudio={p.audio === 'Silent/Musik' ? 'Silent/Musik' : p.audio === 'Voice-over' ? 'Voice-over' : 'On-Cam'} />
        <Field label="Drehskript (frei, Notizen)"><textarea rows={4} value={p.scriptText} onChange={e => set({ scriptText: e.target.value })} /></Field>
      </>)}

      {sec(2, 'Dreh', <>
        <div style={lblStyle}>Produktionsart</div>{choice(PROD_TYPES, p.prodType, v => set({ prodType: v }))}
        <Field label="Produktions-/Drehdatum (optional)"><input type="date" value={p.productionDate} onChange={e => set({ productionDate: e.target.value })} /></Field>
        <div style={lblStyle}>Produktionsaufgaben {p.tasks.length > 0 && <span className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>· {p.tasks.filter(t => t.done).length}/{p.tasks.length} erledigt · erscheinen in Heute, Woche und im Kalender-Export</span>}</div>
        <div data-tasks>{p.tasks.map(t => (
          <div key={t.id} data-task-edit className="row" style={{ gap: 6, margin: '4px 0', alignItems: 'center' }}>
            <input type="checkbox" checked={!!t.done} onChange={e => set({ tasks: p.tasks.map(x => x.id === t.id ? { ...x, done: e.target.checked } : x) })} style={{ width: 18, height: 18, flex: 'none' }} />
            <input type="date" value={t.date} onChange={e => set({ tasks: p.tasks.map(x => x.id === t.id ? { ...x, date: e.target.value } : x) })} style={{ width: 140, flex: 'none' }} />
            <input type="time" value={t.time || ''} onChange={e => set({ tasks: p.tasks.map(x => x.id === t.id ? { ...x, time: e.target.value } : x) })} style={{ width: 90, flex: 'none' }} />
            <input value={t.label} onChange={e => set({ tasks: p.tasks.map(x => x.id === t.id ? { ...x, label: e.target.value } : x) })} style={{ flex: 1 }} />
            <button className="x" onClick={() => set({ tasks: p.tasks.filter(x => x.id !== t.id) })}>×</button>
          </div>))}</div>
        <Btn small onClick={() => set({ tasks: [...p.tasks, { id: uid(), date: p.publishDate || todayISO(), time: '', label: '', done: false }] })}>+ Aufgabe</Btn>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '4px 0 8px', fontSize: 13, color: 'var(--muted)' }}><input type="checkbox" checked={!!p.preproductionRequired} onChange={e => set({ preproductionRequired: e.target.checked })} style={{ width: 20, height: 20, flex: 'none' }} />Muss vorproduziert werden (spätestens „Geschnitten“ vor der Veröffentlichung, keine spontane Aufnahme)</label>
        <Field label="Master-Dreh (Rohmaterial)"><select value={p.shootId} onChange={e => { const v = e.target.value; const sh = state.shoots.find(s => s.id === v); set({ shootId: v, ...(sh && p.moveIds.length === 0 ? { moveIds: sh.moves } : {}) }); }}>
          <option value="">– keiner –</option>
          {state.shoots.slice().sort((a, b) => b.date.localeCompare(a.date)).map(s => <option key={s.id} value={s.id}>{fmtD(s.date)} · {s.theme}</option>)}
        </select></Field>
        <div style={lblStyle}>Benötigte Moves</div>
        <div className="row wrap">{moves.map(m => <Tag key={m.id} on onClick={() => set({ moveIds: p.moveIds.filter(x => x !== m.id) })}>{m.title} ×</Tag>)}{moves.length === 0 && <span className="meta">Keine gewählt</span>}</div>
        <select value="" onChange={e => { if (e.target.value) set({ moveIds: [...p.moveIds, e.target.value] }); }}>
          <option value="">+ Move hinzufügen …</option>
          {state.moves.filter(m => m.src !== '22 Flows' && !p.moveIds.includes(m.id)).map(m => <option key={m.id} value={m.id}>{m.title}</option>)}
        </select>
        <Field label="Vorhandenes Ausgangsmaterial"><textarea rows={3} value={p.material} onChange={e => set({ material: e.target.value })} placeholder="Welches Rohmaterial gibt es schon? (Clips, Ordner, Dreh vom …)" /></Field>
      </>)}

      {sec(3, 'Cuts', <>
        <Field label="Geplante Cuts / Varianten"><textarea rows={3} value={p.variants} onChange={e => set({ variants: e.target.value })} placeholder="z. B. andere Hook, 15-Sek.-Version, Recut in einer Woche" /></Field>
        {p.shootId ? <>
          <div style={lblStyle}>Weitere Pieces aus demselben Master{shoot ? ' · ' + shoot.theme : ''}</div>
          {siblings.length === 0 && <div className="meta">Noch keine weiteren.</div>}
          <ul className="list">{siblings.map(c => <li key={c.id} className="card slim" onClick={() => gotoContent(c.id)}><div className="hook">{c.title || '(ohne Titel)'}</div><div className="meta">{c.world} · {c.fn} · {c.format || '–'} · {c.status}</div></li>)}</ul>
          <div className="row"><Btn small onClick={addCut}>+ Weiteren Cut aus diesem Master</Btn></div>
        </> : <div className="hint">Verknüpfe in Schritt 3 einen Master-Dreh, um mehrere Pieces aus demselben Rohmaterial zu bündeln.</div>}
      </>)}

      {sec(4, 'Post', <>
        {p.format === 'Kachel' && <TileStudio p={p} set={set} />}
        {p.format === 'Spruch' && <div className="sheet" style={{ background: 'var(--panel2)', marginBottom: 12 }}><h2 style={{ marginBottom: 4 }}>Spruch-Bild</h2><SpruchCard p={p} set={set} edit /></div>}
        <div style={lblStyle}>Plattformen</div>
        <div className="row wrap">{PLATFORMS.map(pl => <Tag key={pl} on={p.platforms.includes(pl)} onClick={() => set({ platforms: p.platforms.includes(pl) ? p.platforms.filter(x => x !== pl) : [...p.platforms, pl] })}>{pl}</Tag>)}</div>
        <div className="grid2">
          <Field label="Veröffentlichungsdatum"><input type="date" value={p.publishDate} onChange={e => set({ publishDate: e.target.value })} /></Field>
          <Field label="Uhrzeit (optional)"><input type="time" value={p.publishTime || ''} onChange={e => set({ publishTime: e.target.value })} /></Field>
        </div>
        {collisions(state.content, p).length > 0 && <div className="warn" data-collision>Terminkollision am {fmtD(p.publishDate)}: {collisions(state.content, p).map(c => c.title || '(ohne Titel)').join(' · ')}. Nichts wurde verschoben.</div>}
        <Field label="Covertext"><textarea rows={3} value={p.cover || ''} onChange={e => set({ cover: e.target.value })} placeholder="Text auf dem Cover / Thumbnail" /></Field>
        {p.cover && <button className="btn btn-sm" data-copy="cover" onClick={() => copyText(p.cover)}>Covertext kopieren</button>}
        <Field label="Caption (optional)"><textarea rows={3} value={p.caption} onChange={e => set({ caption: e.target.value })} placeholder="Max. 5 Hashtags. Hook nicht einfach wiederholen." /></Field>
        {p.caption && <button className="btn btn-sm" data-copy="caption" onClick={() => copyText(p.caption)}>Caption kopieren</button>}
      </>)}

      {sec(5, 'Ergebnis', <>
        {p.perf.length === 0 && <div className="hint">Noch keine Performance-Daten. Pro Plattform ein Eintrag.</div>}
        {p.perf.map(e => (
          <div key={e.id} data-perf className="sheet" style={{ background: 'var(--panel2)' }}>
            <div className="grid2">
              <Field label="Plattform"><select value={e.platform} onChange={ev => setPerf(e.id, { platform: ev.target.value })}>{PLATFORMS.map(x => <option key={x}>{x}</option>)}</select></Field>
              <Field label="Datum (leer = Veröffentlichung)"><input type="date" value={e.date} onChange={ev => setPerf(e.id, { date: ev.target.value })} /></Field>
            </div>
            <div className="grid3">
              <Field label="Views"><NumD value={e.views} onChange={v => setPerf(e.id, { views: v })} /></Field>
              <Field label="Reichweite"><NumD value={e.reach} onChange={v => setPerf(e.id, { reach: v })} /></Field>
              <Field label="Non-Follower %"><NumD value={e.nonFollower} onChange={v => setPerf(e.id, { nonFollower: v })} /></Field>
              <Field label="Ø Wiedergabe Sek."><NumD value={e.avgWatch} onChange={v => setPerf(e.id, { avgWatch: v })} /></Field>
              <Field label="Completion %"><NumD value={e.completion} onChange={v => setPerf(e.id, { completion: v })} /></Field>
              <Field label="Likes / Reactions"><NumD value={e.likes} onChange={v => setPerf(e.id, { likes: v })} /></Field>
              <Field label="Kommentare"><NumD value={e.comments} onChange={v => setPerf(e.id, { comments: v })} /></Field>
              <Field label="Shares"><NumD value={e.shares} onChange={v => setPerf(e.id, { shares: v })} /></Field>
              <Field label="Saves"><NumD value={e.saves} onChange={v => setPerf(e.id, { saves: v })} /></Field>
            </div>
            <Field label="Neue Follower"><NumD value={e.newFollowers} onChange={v => setPerf(e.id, { newFollowers: v })} /></Field>
            <div className="stats" style={{ gridTemplateColumns: 'repeat(4,1fr)' }} data-ratios>
              <div><b>{fmtP(pct(e.newFollowers, e.views))}</b><small>Follower / Views</small></div>
              <div><b>{fmtP(pct(e.saves, e.views))}</b><small>Saves / Views</small></div>
              <div><b>{fmtP(pct(e.shares, e.views))}</b><small>Shares / Views</small></div>
              <div><b>{fmtP(pct(e.comments, e.views))}</b><small>Komm. / Views</small></div>
            </div>
            <div className="row end"><Btn small onClick={() => set({ perf: p.perf.filter(x => x.id !== e.id) })}>Eintrag löschen</Btn></div>
          </div>
        ))}
        <Btn small onClick={() => set({ perf: [...p.perf, newPerf(p.platforms[0] || 'Instagram')] })}>+ Performance-Eintrag</Btn>
      </>)}
      <div className="row end"><Btn small onClick={del}>Piece löschen</Btn></div>
    </section>
  );
}

/* ---------- V2.2: Ansichten (alles berechnete Ansichten auf state.content) ---------- */
const Pill = ({ children }) => <span style={{ fontSize: 12, padding: '2px 9px', borderRadius: 999, border: '1px solid var(--line)', color: 'var(--text)' }}>{children}</span>;
const WRAP = { overflowWrap: 'anywhere' }; // lange Wortketten aus dem Plan (z. B. „Yoga/Pilates/Unterrichtsvorbereitung“) dürfen umbrechen
const stIdx = (p) => C_STATUS.indexOf(p.status);
const isDone = (p) => stIdx(p) >= 4; // Geschnitten oder Gepostet
const pieceLen = (p) => Math.round(p.shots.reduce((a, s) => a + durSec(s.dur), 0) * 10) / 10;
const byDate = (a, b) => (a.publishDate || '9999').localeCompare(b.publishDate || '9999');
// Ampel: Grün = fertig/geschnitten/gepostet · Gelb = noch ≥ 48 h · Rot = < 48 h (oder überfällig) und nicht fertig
function ampel(p, today) {
  if (isDone(p)) return { c: 'green', t: p.status === 'Gepostet' ? 'gepostet' : 'fertig' };
  const left = dayDiff(p.publishDate, today);
  if (left < 0) return { c: 'red', t: 'überfällig' };
  return left < 2 ? { c: 'red', t: left === 0 ? 'heute' : 'morgen' } : { c: 'yellow', t: 'in ' + left + ' Tagen' };
}
const AMPEL_COL = { green: 'var(--ok)', yellow: 'var(--warn)', red: 'var(--bad)' };
const Dot = ({ c }) => <span data-ampel={c} style={{ display: 'inline-block', width: 10, height: 10, borderRadius: '50%', background: AMPEL_COL[c], marginRight: 6, flex: 'none' }} />;
// Vorproduktion (Urlaubsabsicherung): `preproductionRequired` ist nur die Planungsabsicht.
// VORPRODUZIEREN = muss noch produziert werden · VORPRODUZIERT = Piece ist mindestens „Geschnitten“.
const preState = (p) => !p.preproductionRequired ? '' : isDone(p) ? 'VORPRODUZIERT' : 'VORPRODUZIEREN';
const PreBadge = ({ s }) => !s ? null : <span data-pre={s} style={{ fontSize: 11, fontWeight: 800, letterSpacing: '.06em', padding: '3px 8px', borderRadius: 4, whiteSpace: 'nowrap', background: s === 'VORPRODUZIERT' ? 'var(--ok)' : 'var(--accent)', color: 'var(--on-primary)' }}>{s}</span>;
const preCount = (list) => { const req = list.filter(p => p.preproductionRequired); return { n: req.length, done: req.filter(isDone).length }; };
const readinessLabel = (p) => { if (p.status === 'Gepostet') return 'veröffentlicht'; if (isDone(p)) return 'fertig'; const m = readinessMissing(p); return m.length ? '⚠ ' + m.length + ' fehlt' : '✓ vollständig'; };

const PLAN_START = '2026-10-12', PLAN_END = '2026-11-29'; // 7 Wochen Mo–So = 49 Tage, keine Baseline-Woche
const PLAN_WEEKS = Array.from({ length: 7 }, (_, i) => ({ n: i + 1, start: addDays(PLAN_START, 7 * i), end: addDays(PLAN_START, 7 * i + 6) }));
// Zusätzliche Serien-Slots: Di/Do/Sa je Woche = 21 Termine. Rein informativ (Zähler in PRODUKTION); es wird kein Datum automatisch vergeben.
const SERIES_SLOTS = PLAN_WEEKS.flatMap(w => [1, 3, 5].map(o => addDays(w.start, o)));
const WEEK_LABEL = ['Testphase', 'Testphase', 'Vertiefung', 'Vertiefung', 'Vertiefung', 'Vertiefung', 'Auswertung'];
const weekIdxOf = (iso) => { const d = dayDiff(iso, PLAN_START); return d < 0 ? 0 : d > 48 ? 6 : Math.floor(d / 7); };
const STAGES = [['ideen', 'IDEEN', 'Idee'], ['skripte', 'SKRIPTE', 'Skript fertig'], ['drehen', 'DREHEN', 'Drehbereit'], ['schneiden', 'SCHNEIDEN', 'Gedreht'], ['bereit', 'BEREIT', 'Geschnitten']];

/* ---- Produktionskarte: ohne externe Notiz drehbar (Neudreh) bzw. exakter Schnittplan (Recut/Bestand) ---- */
function ProdCard({ p, idx, gotoContent, onStatus }) {
  const miss = readinessMissing(p), len = pieceLen(p), neu = p.prodType === 'Neudreh';
  const L = ({ k, children }) => <div style={{ marginTop: 4 }}><b>{k}: </b>{children}</div>;
  return (
    <div data-prod-card data-id={p.id} className="sheet" style={{ marginBottom: 16, ...WRAP }}>
      <div className="row between">
        <div className="meta">{idx != null ? (neu ? 'DREH ' : 'SCHNITT ') + (idx + 1) + ' · ' : ''}POST {p.publishDate ? wdName(p.publishDate) + ' ' + fmtD(p.publishDate) : '–'}{p.productionDate ? ' · PRODUKTION ' + fmtD(p.productionDate) : ''}</div>
        <Btn small onClick={() => gotoContent(p.id)}>Öffnen</Btn>
      </div>
      <h2 style={{ margin: '4px 0 8px' }}>{p.title}</h2>
      <div className="row wrap"><WorldBadge w={p.world} /><span className={`type type-${p.fn}`}>{p.fn}</span><Pill>{p.prodType}</Pill><Pill>{p.entry}</Pill><Pill>{AUDIO_SHORT[p.audio] || p.audio}</Pill><Pill>9:16</Pill>{len > 0 && <Pill>{len} Sek.</Pill>}{p.preproductionRequired && <PreBadge s={preState(p)} />}</div>
      {!neu && <div className="hint" data-schnittplan style={{ marginTop: 8 }}><b>SCHNITTPLAN – KEIN NEUDREH.</b> Material, Ausschnitte, Reihenfolge, On-Screen-Text, Audio und Länge stehen unten exakt.</div>}
      {miss.length > 0 && <div className="warn" data-warn>NICHT DREHBEREIT: {miss.join(' · ')}</div>}
      <p style={{ margin: '10px 0 4px' }}><b>Hook: </b>{p.hook}</p>
      {p.goal && <L k="Ziel / Hypothese">{p.goal}</L>}
      {p.platforms.length > 0 && <L k="Plattformen">{p.platforms.join(' · ')}</L>}
      {p.material && <L k={neu ? 'Material / Setup' : 'Material (Quelle)'}>{p.material}</L>}
      {p.scriptText && <p className="meta" style={{ textTransform: 'none', letterSpacing: 0, margin: '8px 0 10px' }}><b>Produktionsnotiz: </b>{p.scriptText}</p>}
      {p.shots.map((sh, i) => (
        <div key={sh.id} data-shot-card style={{ borderLeft: '3px solid var(--accent)', background: 'var(--panel2)', borderRadius: 4, padding: '8px 10px', marginBottom: 8 }}>
          <div className="row between" style={{ margin: 0 }}><b>{neu ? 'SHOT' : 'AUSSCHNITT'} {i + 1}</b><span className="meta">{fmtDur(sh.dur)} · {AUDIO_SHORT[sh.audio] || sh.audio}</span></div>
          {sh.camera && <div className="meta" style={{ marginTop: 4, textTransform: 'none', letterSpacing: 0 }}>Kamera: {sh.camera}</div>}
          <div style={{ marginTop: 4 }}>{sh.action}</div>
          {sh.speech && <div style={{ marginTop: 4 }}><b>Sagen: </b>„{sh.speech}“</div>}
          {sh.onscreen && <div style={{ marginTop: 4 }}><b>On-Screen: </b>{sh.onscreen}</div>}
          {sh.note && <div className="meta" style={{ marginTop: 4, textTransform: 'none', letterSpacing: 0 }}>{sh.note}</div>}
        </div>
      ))}
      <div data-danach style={{ marginTop: 8, fontSize: 14 }}>
        <div className="meta" style={{ marginBottom: 2 }}>DANACH</div>
        <div><b>Masterlänge: </b>{len > 0 ? len + ' Sek.' : '–'}</div>
        {p.variants && <div><b>Schnitt / Plattformvarianten: </b>{p.variants}</div>}
        {p.caption && <div><b>Caption: </b>{p.caption}</div>}
      </div>
      {onStatus && p.status === 'Drehbereit' && <div className="row" style={{ marginTop: 12 }}>
        {neu ? <Btn kind="primary" onClick={() => onStatus(p.id, 'Gedreht')}>Als gedreht markieren</Btn>
          : <Btn kind="primary" onClick={() => onStatus(p.id, 'Geschnitten')}>Als geschnitten markieren</Btn>}
      </div>}
    </div>
  );
}

function PieceRow({ p, onOpen, today, actions }) {
  return (
    <li data-piece data-id={p.id} className="card slim" style={WRAP} onClick={() => onOpen(p.id)}>
      <div className="card-top"><div className="row" style={{ margin: 0 }}><WorldBadge w={p.world} /><span className={`type type-${p.fn}`}>{p.fn}</span>{p.format && <span className="meta">{p.format}</span>}</div><span className="meta">{p.publishDate ? wdName(p.publishDate) + ' ' + fmtD(p.publishDate) : 'ohne Datum'}</span></div>
      <div className="hook">{p.title || '(ohne Titel)'}</div>
      <div className="meta">{p.status} · {p.prodType} · {p.entry} · {AUDIO_SHORT[p.audio]}{p.platforms.length ? ' · ' + p.platforms.join(', ') : ''}</div>
      <div style={{ marginTop: 8 }}><PipeBar p={p} compact /></div>
      {actions && <div className="row" onClick={e => e.stopPropagation()} style={{ marginTop: 8 }}>{actions}</div>}
    </li>
  );
}

/* ---- HEUTE: Was muss ich jetzt tun? (berechnet, kein eigener Datentopf) ---- */

// Wochenvorschlag: gemischter Plan aus Videotypen, abgeleitet aus den Facebook-/Instagram-Daten (Aug–Nov 2026). Grobe Einteilung nach Wörtern in der Caption, kleine Stichprobe: Vorschlag, kein Gesetz.
const SLOTS = {
  funktion: { label: 'Funktions-Move', why: 'Funktions-Hooks (Aufstehen, Bücken, Boden, Balance): in deinen Facebook-Daten 26 % Treffer und 57 % aller Aufrufe', n: 2 },
  routine: { label: '1 Minute JOGA / Routine', why: 'Routinen und „Eine Minute“: 10 % Treffer, 24 % der Aufrufe', n: 2 },
  alter: { label: 'Alters-Test', why: 'Alters-Hooks: 12 % Treffer mit einzelnen Ausreißern (139.000), wird gegen Funktion getestet', n: 1 },
  frage: { label: 'US-Frage', why: 'Fragen holen Antworten statt Reichweite, kleine Stichprobe (14 Beiträge)', n: 1 },
  statement: { label: 'Statement', why: 'Eigene Stimme. Captions ohne Funktion oder Routine liefen schwächer (3 % Treffer bei 174 Beiträgen), daher nur eins pro Woche', n: 1 },
};
const SLOT_MATCH = {
  funktion: (p) => /aufstehen|hochkomm|boden|bücken|treppe|balance|gleichgewicht|hocke|einbein|ein bein/i.test([p.title, p.hook].join(' ')) || /Funktion/i.test(p.format || ''),
  routine: (p) => /Routine|1 Minute|WOW|Challenge/i.test(p.format || '') || /\b(eine|1|zwei|2|drei|3|5) (minute|minuten|moves|übungen)|\b\d+ (moves|übungen)|routine/i.test([p.title, p.hook].join(' ')),
  alter: (p) => ALTER_RE.test([p.title, p.hook].join(' ')),
  frage: (p) => p.fn === 'US' || /US-Frage/i.test(p.format || ''),
  statement: (p) => /Statement/i.test(p.format || ''),
};
const SLOT_ORDER = ['funktion', 'routine', 'alter', 'frage', 'statement'];
const WEEK_PATTERN = ['funktion', 'routine', 'alter', 'statement', 'funktion', 'routine', 'frage'];
const HIT_RULES = [
  [/aufstehen|hochkomm|boden|bücken|treppe/i, 3, 'Alltags-Funktion (Aufstehen, Bücken, Boden) wie deine stärksten Treffer'],
  [/wichtigste kraft/i, 3, 'ähnelt deinem Instagram-Treffer „Die wichtigste Kraft im Alter“ (7.000 Aufrufe)'],
  [/geburtsdatum|ausweis/i, 2, 'Geburtsdatum-Hook lief auf Facebook (bis 139.000 Aufrufe)'],
  [/sixpack|waschbrett/i, 2, 'ähnelt „Kein Waschbrettbauch…“ (Instagram, 2.800 Aufrufe)'],
  [/mit 70/i, 2, '„Was du mit 70 noch können möchtest“ lief auf Facebook (60.000 Aufrufe)'],
  [/(eine|1) minute(?!n)/i, 2, '„Eine Minute“ lief bei dir bis 91.000 Aufrufe'],
  [/\?/, 1, 'Frage'],
];
const ALTER_RE = /(^|[^a-zäöüß])(alt|alter|jung|jünger|56|70|geburtsdatum)([^a-zäöüß]|$)/i;
const PLAT_GUIDE = [
  ['Instagram', 'Reel. Hook als Text im ersten Bild und am Anfang der Caption.'],
  ['Facebook', 'Gleiches Video. Caption immer mit Hook-Text, nie leer oder „Dein Reel“. Höchstens 3–4 Beiträge pro Tag.'],
  ['TikTok', 'Gleiches Video ohne Instagram-Logo.'],
  ['YouTube', 'Als Short, gleicher Master, kein Extra-Aufwand (niedrigste Priorität).'],
];
// Briefs für Lücken: Videoidee mit Hook-Richtung aus den Treffern. Reihenfolge = Rotation, damit nicht jede Woche dasselbe vorgeschlagen wird.
const GAP_IDEAS = {
  funktion: [
    { fn: 'REACH', format: 'Funktions-Move', title: 'Funktions-Move: Aufstehen vom Boden (10–30 Sek.)', hook: 'Wann bist du das letzte Mal vom Boden aufgestanden, ohne dich abzustützen?' },
    { fn: 'REACH', format: 'Funktions-Move', title: 'Funktions-Move: Bücken (10–30 Sek.)', hook: 'Bücken ist keine Altersfrage. Es ist eine Benutzungsfrage.' },
    { fn: 'REACH', format: 'Funktions-Move', title: 'Funktions-Move: Einbeinstand (10–20 Sek.)', hook: 'Ein Bein. Kein Festhalten. Kein Trick.' },
    { fn: 'REACH', format: 'Funktions-Move', title: 'Funktions-Move: Treppe und Hocke (10–30 Sek.)', hook: 'Dein späteres Ich nimmt die Treppe. Oder auch nicht.' },
  ],
  routine: [
    { fn: 'DO', format: '1 Minute JOGA', title: '1 Minute JOGA: Hüfte nach langem Sitzen', hook: 'Eine Minute. Mehr will ich gar nicht von dir.' },
    { fn: 'DO', format: 'Routine / 1 Minute JOGA', title: 'Zwei Minuten, zwei Moves', hook: 'Zwei Minuten. Zwei Moves.' },
    { fn: 'DO', format: '1 Minute JOGA', title: '1 Minute JOGA: Rücken und Schultern', hook: 'Eine Minute für später.' },
  ],
  alter: [
    { fn: 'REACH', format: 'Statement', title: 'Alters-Test: Neuauflage „Dein Alter steht im Ausweis“', hook: 'Dein Alter steht im Ausweis. Wie alt sich dein Körper verhält, ist eine andere Geschichte.' },
    { fn: 'ME', format: 'Statement', title: 'Alters-Test: Mit 56 beweglicher als mit 36?', hook: 'Mit 56 beweglicher sein als mit 36?' },
  ],
  frage: [{ fn: 'US', format: 'US-Frage', title: 'Was willst du mit 70 noch können?', hook: 'Was willst du mit 70 noch können?' }],
  statement: [{ fn: 'ME', format: 'Statement', title: 'Statement einsprechen (03, 15 oder 16)', hook: '' }],
};
const scoreForWeek = (p) => {
  let s = 0; const why = [];
  const t = [p.title, p.hook].join(' ');
  HIT_RULES.forEach(([re, w, m]) => { if (re.test(t)) { s += w; why.push(m); } });
  if ((p.speech || '').split(/\s+/).filter(Boolean).length > 55) { s -= 1; why.push('Text eher lang (über ca. 30 Sek.)'); }
  return { s, why };
};
const mulberry32 = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// Zufallsziehung für einen einzelnen Beitrag (Tageswürfel und Zufallsgenerator). Art: v = vorhanden (noch nicht gepostet), n = Neuauflage (schon gepostet, Treffer mit mehr Gewicht), i = neue Videoidee.
function rollOne(content, today, { slot = null, source = 'mix', exclude = [] }, rng) {
  const kinds = { vorhanden: ['v'], neuauflage: ['n'], neu: ['i'], mix: ['v', 'n', 'i'], plan: ['v', 'i'] }[source] || ['v', 'n', 'i'];
  const slots = slot ? [slot] : SLOT_ORDER;
  const cands = [];
  content.forEach(p => {
    if (p.world !== 'JOGA' || p.format === 'Spruch' || exclude.includes(p.id) || /ERNSTES THEMA/.test(p.scriptText || '')) return;
    const ready = ['Skript fertig', 'Drehbereit', 'Gedreht', 'Geschnitten'].includes(p.status) && (!p.publishDate || p.publishDate < today);
    const kind = ready ? 'v' : p.status === 'Gepostet' ? 'n' : null;
    if (!kind || !kinds.includes(kind)) return;
    const k = SLOT_ORDER.find(x => slots.includes(x) && SLOT_MATCH[x](p)); if (!k) return;
    const sc = scoreForWeek(p);
    const views = Math.max(0, ...(p.perf || []).map(x => Number(x.views) || 0));
    cands.push({ kind, slot: k, piece: p, views, why: sc.why, w: 1 + Math.max(0, sc.s) + Math.min(views / 1000, 8) });
  });
  if (kinds.includes('i')) {
    const taken = new Set(content.map(c => c.title));
    slots.forEach(k => { const fresh = GAP_IDEAS[k].filter(g => !taken.has(g.title)); (fresh.length ? fresh : GAP_IDEAS[k]).forEach(g => cands.push({ kind: 'i', slot: k, gap: g, why: [], w: 1 })); });
  }
  if (!cands.length) return null;
  const R = rng || Math.random;
  const avail = kinds.filter(kd => cands.some(c => c.kind === kd));
  const kd = avail[Math.floor(R() * avail.length)];
  const ofKind = cands.filter(c => c.kind === kd);
  const slotsHere = [...new Set(ofKind.map(c => c.slot))];
  let r = R() * slotsHere.reduce((a, k) => a + SLOTS[k].n, 0), sl = slotsHere[0];
  for (const k of slotsHere) { r -= SLOTS[k].n; if (r <= 0) { sl = k; break; } }
  const list = ofKind.filter(c => c.slot === sl);
  let t = R() * list.reduce((a, c) => a + c.w, 0);
  for (const c of list) { t -= c.w; if (t <= 0) return c; }
  return list[0];
}
// seed 0 = beste zuerst. seed > 0 = Würfeln: Mix und Slots bleiben datenbasiert, Reihenfolge, Auswahl im Slot (Treffer-Nähe als Gewicht) und Videoideen sind zufällig.
function suggestWeek(content, today, skip, seed = 0, dayRolls = {}) {
  const rng = seed ? mulberry32(seed) : null;
  let pattern = WEEK_PATTERN.slice();
  if (rng) for (let t = 0; t < 30; t++) { for (let i = pattern.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [pattern[i], pattern[j]] = [pattern[j], pattern[i]]; } if (pattern.every((k, i) => i === 0 || k !== pattern[i - 1])) break; }
  const pick = (list) => { if (!rng || list.length < 2) return list[0]; const w = list.map(x => 1 + Math.max(0, x.s)); let r = rng() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < list.length; i++) { r -= w[i]; if (r <= 0) return list[i]; } return list[0]; };
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i));
  const pool = content.filter(p => p.world === 'JOGA' && ['Skript fertig', 'Drehbereit', 'Gedreht', 'Geschnitten'].includes(p.status) && (!p.publishDate || p.publishDate < today) && !skip.includes(p.id) && !/ERNSTES THEMA/.test(p.scriptText || ''))
    .map(p => ({ p, ...scoreForWeek(p) })).sort((a, b) => b.s - a.s);
  const left = {}; SLOT_ORDER.forEach(k => { left[k] = SLOTS[k].n; });
  const gapN = {}; let prev = null;
  const rows = days.map((day, i) => {
    const fixed = content.find(c => c.publishDate === day);
    if (fixed) { const k = SLOT_ORDER.find(k => SLOT_MATCH[k](fixed)); if (k && left[k] > 0) left[k]--; prev = k || prev; return { day, fixed }; }
    let slot = pattern[i];
    if (!(left[slot] > 0)) slot = SLOT_ORDER.filter(k => left[k] > 0 && k !== prev)[0] || SLOT_ORDER.filter(k => left[k] > 0)[0] || slot;
    left[slot] = Math.max(0, left[slot] - 1); prev = slot;
    const hit = pick(pool.filter(x => SLOT_MATCH[slot](x.p)));
    if (hit) { pool.splice(pool.indexOf(hit), 1); return { day, slot, piece: hit.p, why: hit.why }; }
    const ideas = GAP_IDEAS[slot]; const n = gapN[slot] || 0; gapN[slot] = n + 1;
    const taken = new Set(content.map(c => c.title));
    const free = ideas.filter(g => !taken.has(g.title));
    const idea = rng ? (free.length ? free[Math.floor(rng() * free.length)] : ideas[Math.floor(rng() * ideas.length)]) : (ideas.slice(n).concat(ideas.slice(0, n)).find(g => !taken.has(g.title)) || ideas[n % ideas.length]);
    return { day, slot, gap: idea };
  });
  Object.keys(dayRolls).forEach(day => {
    const i = rows.findIndex(r => r.day === day); if (i < 0 || rows[i].fixed) return;
    const used = rows.filter((r, j) => j !== i && r.piece).map(r => r.piece.id).concat(skip);
    const c = rollOne(content, today, { source: 'plan', exclude: used }, mulberry32(dayRolls[day]));
    if (c) rows[i] = c.piece ? { day, slot: c.slot, piece: c.piece, why: c.why } : { day, slot: c.slot, gap: c.gap };
  });
  return rows;
}


function SpruchDesTages({ state, update }) {
  const [pickId, setPickId] = useState(null);
  const all = state.content.filter(p => p.format === 'Spruch');
  const open = all.filter(p => p.status !== 'Gepostet');
  const ready = open.filter(p => !(p.tile && p.tile.ich && !p.tile.freigabe));
  const wait = open.length - ready.length;
  const posted = all.filter(p => p.status === 'Gepostet').sort((a, b) => (b.updated || '').localeCompare(a.updated || ''));
  const lastTopf = posted[0] && posted[0].tile ? posted[0].tile.topf : null;
  const roll = (skipId) => {
    let pool = ready.filter(p => p.id !== skipId);
    const alt = pool.filter(p => (p.tile || {}).topf !== lastTopf); if (alt.length) pool = alt;
    return pool.length ? pool[Math.floor(Math.random() * pool.length)].id : null;
  };
  useEffect(() => { if (ready.length && (!pickId || !ready.some(p => p.id === pickId))) setPickId(roll(null)); }, [all.length, ready.length, pickId]);
  const piece = ready.find(p => p.id === pickId);
  const patch = (pt) => update(s => ({ ...s, content: s.content.map(c => c.id === piece.id ? { ...c, ...pt, updated: todayISO() } : c) }));
  const done = () => { patch({ status: 'Gepostet', publishDate: todayISO(), platforms: ['Instagram', 'Facebook'] }); };
  return (
    <div data-heute="S" className="sheet" style={WRAP}>
      <h2 style={{ marginBottom: 2 }}>Spruch des Tages</h2>
      {!all.length && <div className="meta" data-spruch-empty>Noch keine Sprüche in der App. Importiere sprueche-001-100.json (Produktion, ÜBERSICHT, Import).</div>}
      {all.length > 0 && <div className="hint" style={{ marginTop: 0 }}>{ready.length} von {all.length} Sprüchen noch offen{wait ? ', ' + wait + ' warten auf deine Freigabe (Ich-Sprüche)' : ''}. Der Zufall meidet den Topf des zuletzt geposteten Spruchs.</div>}
      {all.length > 0 && !piece && <div className="meta" data-spruch-none>Keine freigegebenen Sprüche mehr offen.</div>}
      {piece && <>
        <div className="row wrap" style={{ margin: '4px 0' }}><span className="meta">Topf {(piece.tile || {}).topf || '–'}</span></div>
        <div className="hook" style={{ marginTop: 4 }}>{piece.title}</div>
        <SpruchCard key={piece.id} p={piece} set={patch} />
        <div className="row wrap"><Btn small onClick={() => setPickId(roll(piece.id))}>Anderen Spruch würfeln</Btn><Btn small kind="primary" onClick={done}>Als gepostet markieren</Btn></div>
      </>}
    </div>
  );
}

function HeuteView({ state, update, gotoContent, gotoBriefing, gotoLab }) {
  const [skip, setSkip] = useState([]);
  const [seed, setSeed] = useState(0);
  const [rolls, setRolls] = useState({});
  const [weekOpen, setWeekOpen] = useState(false);
  const [fold, setFold] = useState({ B: false, C: false }); // Heute produzieren / Offen-gefährdet: standardmäßig eingeklappt
  const [gen, setGen] = useState({ slot: '', source: 'mix', res: null, none: false });
  const today = todayISO(), horizon = addDays(today, 7);
  const markPosted = (p) => {
    if (stIdx(p) < 4 && !confirm('„' + (p.title || 'Piece') + '“ ist noch nicht geschnitten. Trotzdem als gepostet markieren?')) return;
    update(s => ({ ...s, content: s.content.map(c => c.id === p.id ? { ...c, status: 'Gepostet', updated: todayISO() } : c) }));
  };
  const open = state.content.filter(p => p.status !== 'Gepostet');
  const A = state.content.filter(p => p.publishDate === today).sort((a, b) => a.title.localeCompare(b.title));
  const rank = (p) => (p.productionDate === today ? 0 : p.status === 'Drehbereit' && p.prodType === 'Neudreh' ? 1 : p.status === 'Drehbereit' ? 2 : 3);
  const B = open.filter(p => !isDone(p) && ((p.productionDate && p.productionDate <= today) || (p.publishDate && p.publishDate <= horizon))).sort((a, b) => rank(a) - rank(b) || byDate(a, b));
  const C = open.filter(p => p.publishDate && p.publishDate <= horizon && !isDone(p)).sort(byDate);
  const greens = state.content.filter(p => p.publishDate >= today && p.publishDate <= horizon && isDone(p)).length;
  const D = open.filter(p => p.publishDate > today).sort(byDate).slice(0, 3);
  const act = (p) => p.status === 'Drehbereit' ? (p.prodType === 'Neudreh' ? 'Dreh öffnen' : 'Schnitt öffnen') : p.status === 'Gedreht' ? 'Schnitt öffnen' : 'Öffnen';
  const go = (p) => p.status === 'Drehbereit' ? gotoBriefing(p.id) : gotoContent(p.id); // Drehbereit → Drehbriefing, sonst Editor
  const sec = (id, title, sub, children) => <div data-heute={id} className="sheet" style={WRAP}><h2 style={{ marginBottom: 2 }}>{title}</h2>{sub && <div className="hint" style={{ marginTop: 0 }}>{sub}</div>}{children}</div>;
  const foldInfo = { B: B.length ? B.length + (B.length === 1 ? ' Piece' : ' Pieces') : 'nichts offen', C: C.length ? C.length + ' offen' + (C.filter(p => ampel(p, today).c === 'red').length ? ' · ' + C.filter(p => ampel(p, today).c === 'red').length + ' rot' : '') : 'nichts gefährdet' };
  const foldSec = (id, title, sub, children) => <div data-heute={id} className="sheet" style={WRAP}>
    <h2 style={{ marginBottom: fold[id] ? 2 : 0 }}><button type="button" data-fold={id} aria-expanded={!!fold[id]} onClick={() => setFold({ ...fold, [id]: !fold[id] })} style={{ display: 'flex', width: '100%', justifyContent: 'space-between', alignItems: 'center', gap: 8, background: 'none', border: 0, padding: 0, margin: 0, color: 'inherit', font: 'inherit', textAlign: 'left', cursor: 'pointer' }}><span>{title}</span><span className="meta" style={{ flex: 'none', fontWeight: 'normal' }}>{foldInfo[id]} {fold[id] ? '▾' : '▸'}</span></button></h2>
    {fold[id] && <>{sub && <div className="hint" style={{ marginTop: 0 }}>{sub}</div>}{children}</>}
  </div>;
  return (
    <section>
      <header className="head"><h1>Heute</h1><span className="meta" data-today>{wdName(today)} {fmtD(today)}{today.slice(0, 4)}</span></header>
      <div className="sheet" data-heute-lab style={{ padding: 12, marginBottom: 10, borderColor: 'var(--border)' }}>
        <div style={{ fontWeight: 900, fontSize: 20, letterSpacing: '.02em' }}>JOGA. LAB.</div>
        <div className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>Was drehen wir heute?</div>
        {(() => { const rv = state.labReview || {}; const p1 = LAB.MOVES.filter(m => m.prio === 1); const fr = p1.filter(m => LAB.eff(m.id, rv).review === 'frei').length;
          return <div className="row wrap" style={{ marginTop: 8 }} data-lab-entry><Btn kind="primary" onClick={() => gotoLab('surprise')}>SURPRISE ME</Btn><Btn kind="primary" onClick={() => gotoLab('ce-surprise')}>CONTENT SURPRISE ME</Btn><Btn small onClick={() => gotoLab('gen')}>Gezielt generieren</Btn><Btn small onClick={() => gotoLab('pruefen')}>Bewegungen prüfen ({fr}/{p1.length})</Btn></div>; })()}
      </div>
      <div className="sheet" data-heute-prod style={{ padding: 10, marginBottom: 10 }}><b>Produktion heute</b><ProdDay state={state} update={update} gotoContent={gotoContent} d={today} items={cycleItems(state)} compact /></div>
      {sec('A', 'Heute posten', A.length ? A.length + ' Piece' + (A.length > 1 ? 's' : '') : null, A.length === 0 ? <div className="meta" data-empty>Heute ist nichts zum Posten geplant.</div> : A.map(p => (
        <div key={p.id} data-card className="card slim" style={{ marginTop: 8 }}>
          <div className="row wrap" style={{ margin: 0 }}><WorldBadge w={p.world} /><span className={`type type-${p.fn}`}>{p.fn}</span><span className="meta">{p.prodType} · {p.status}</span>{p.series && <span className="meta" data-series-badge>· Serie {p.series}</span>}</div>
          <div className="hook" style={{ marginTop: 4 }}>{p.title}</div>
          <div className="meta">{p.platforms.join(' · ') || 'keine Plattform gewählt'}</div>
          <div className="meta" style={{ textTransform: 'none', letterSpacing: 0, marginTop: 6 }}>{PLAT_GUIDE.filter(([pl]) => p.platforms.includes(pl)).map(([pl, txt]) => <div key={pl}><b>{pl}:</b> {txt}</div>)}<div><b>Caption:</b> {p.caption || p.hook || p.title}</div></div>
          <div className="row" style={{ marginTop: 8 }}><Btn small onClick={() => gotoContent(p.id)}>Öffnen</Btn>{p.status !== 'Gepostet' ? <Btn small kind="primary" onClick={() => markPosted(p)}>Als gepostet markieren</Btn> : <span className="meta">✓ gepostet</span>}</div>
        </div>
      )))}
      <SpruchDesTages state={state} update={update} />
      {(() => {
        const KIND = { v: 'Vorhanden', n: 'Neuauflage', i: 'Neu produzieren' };
        const roll = () => { const c = rollOne(state.content, today, { slot: gen.slot || null, source: gen.source }, null); setGen({ ...gen, res: c, none: !c }); };
        const c = gen.res;
        const plan = (piece) => update(s => ({ ...s, content: s.content.map(x => x.id === piece.id ? { ...x, publishDate: today, platforms: PLATFORMS.slice(), updated: todayISO() } : x) }));
        const idea = (g, extra = {}) => update(s => ({ ...s, content: [...s.content, newPiece({ fn: g.fn, format: g.format, title: g.title, hook: g.hook, status: 'Idee', platforms: PLATFORMS.slice(), publishDate: today, ...extra })] }));
        const done = c && state.content.some(x => x.publishDate === today && (c.piece ? (x.id === c.piece.id || x.material === 'Neuauflage von „' + c.piece.title + '“') : x.title === c.gap.title));
        return sec('Z', 'Zufallsgenerator', 'Für Beiträge außerhalb des Plans. Kategorie und Quelle wählen, dann würfeln. Treffer-Nähe erhöht nur die Chance, garantiert nichts.', <>
          <div className="row wrap"><span className="meta">Kategorie</span><Tag on={!gen.slot} onClick={() => setGen({ ...gen, slot: '' })}>Alle</Tag>{SLOT_ORDER.map(k => <Tag key={k} on={gen.slot === k} onClick={() => setGen({ ...gen, slot: k })}>{SLOTS[k].label}</Tag>)}</div>
          <div className="row wrap"><span className="meta">Quelle</span>{[['mix', 'Alles'], ['vorhanden', 'Vorhanden'], ['neuauflage', 'Neuauflage'], ['neu', 'Neu produzieren']].map(([k, l]) => <Tag key={k} on={gen.source === k} onClick={() => setGen({ ...gen, source: k })}>{l}</Tag>)}</div>
          <div className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>Vorhanden = Piece mit Skript, noch nicht gepostet. Neuauflage = schon gepostetes Piece (Treffer bevorzugt) als neue Version. Neu produzieren = Videoidee mit Hook-Richtung.</div>
          <div className="row" style={{ marginTop: 8 }}><Btn kind="primary" onClick={roll}>🎲 Würfeln</Btn></div>
          {gen.none && <div className="meta" data-empty>Dazu gibt es nichts. Wähle eine andere Kategorie oder Quelle.</div>}
          {c && <div data-gen-result className="card slim" style={{ marginTop: 8 }}>
            <div className="row wrap" style={{ margin: 0 }}><span className="meta">{SLOTS[c.slot].label}</span><span className="meta">· {KIND[c.kind]}</span>{c.piece && <span className={`type type-${c.piece.fn}`}>{c.piece.fn}</span>}</div>
            <div className="hook" style={{ marginTop: 4 }}>{c.piece ? c.piece.title : c.gap.title}</div>
            {c.gap && c.gap.hook && <div className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>Hook-Richtung: „{c.gap.hook}“</div>}
            {c.kind === 'n' && c.views > 0 && <div className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>Beim ersten Mal: {c.views} Aufrufe</div>}
            <div className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>{c.why.length ? c.why.join(' · ') : SLOTS[c.slot].why}</div>
            <div className="row" style={{ marginTop: 8 }}>
              {c.piece && <Btn small onClick={() => gotoContent(c.piece.id)}>Öffnen</Btn>}
              {done ? <span className="meta">✓ für heute eingeplant</span> : c.kind === 'v' ? <Btn small kind="primary" onClick={() => plan(c.piece)}>Für heute einplanen</Btn> : c.kind === 'n' ? <Btn small kind="primary" onClick={() => idea({ fn: c.piece.fn, format: c.piece.format, title: c.piece.title, hook: c.piece.hook }, { speech: c.piece.speech, scriptText: c.piece.scriptText, material: 'Neuauflage von „' + c.piece.title + '“' })}>Als Neuauflage für heute anlegen</Btn> : <Btn small kind="primary" onClick={() => idea(c.gap)}>Als Idee für heute anlegen</Btn>}
              <Btn small onClick={roll}>Nochmal</Btn>
            </div>
          </div>}
        </>);
      })()}
      {(() => {
        const plan = suggestWeek(state.content, today, skip, seed, rolls);
        const assigns = plan.filter(r => r.piece);
        const accept = () => update(s => ({ ...s, content: s.content.map(c => { const r = assigns.find(a => a.piece.id === c.id); return r ? { ...c, publishDate: r.day, platforms: PLATFORMS.slice(), updated: todayISO() } : c; }) }));
        const addIdea = (g, day) => update(s => ({ ...s, content: [...s.content, newPiece({ fn: g.fn, format: g.format, title: g.title, hook: g.hook, status: 'Idee', platforms: PLATFORMS.slice(), publishDate: day })] }));
        const hasIdea = (g, day) => state.content.some(c => c.title === g.title && c.status === 'Idee' && c.publishDate === day);
        const cnt = {}; plan.forEach(r => { if (r.slot) cnt[r.slot] = (cnt[r.slot] || 0) + 1; });
        return sec('V', 'Wochenvorschlag aus den Daten', 'Gemischter Plan: 2 Funktions-Moves, 2 Routinen, 1 Alters-Test, 1 Statement, 1 US-Frage. Aus deinen Facebook-/Instagram-Daten, kleine Stichprobe, also ein Vorschlag.', <>
          <div className="row" style={{ marginTop: 6 }}>{assigns.length ? <Btn kind="primary" onClick={accept}>Vorhandene übernehmen ({assigns.length})</Btn> : <span className="meta">Keine vorhandenen Pieces zu übernehmen.</span>}<Btn small onClick={() => { setSkip([]); setRolls({}); setSeed(Math.floor(Math.random() * 1e9) + 1); }}>🎲 Ganze Woche würfeln</Btn>{(skip.length > 0 || seed > 0 || Object.keys(rolls).length > 0) && <Btn small onClick={() => { setSkip([]); setSeed(0); setRolls({}); }}>Beste zuerst</Btn>}</div>{seed > 0 && <div className="hint">Gewürfelt: Mix und Slots bleiben datenbasiert, Auswahl und Reihenfolge sind zufällig. Treffer-Nähe erhöht nur die Chance, garantiert nichts.</div>}
          {assigns.length > 0 && <div className="hint">Beim Übernehmen bekommen die Pieces das Datum und alle vier Plattformen (Facebook inklusive, dort liegt deine größte Reichweite).</div>}
          {(weekOpen ? plan : plan.slice(0, 3)).map(r => (
            <div key={r.day} data-plan-row className="card slim" style={{ marginTop: 8 }}>
              <div className="row wrap" style={{ margin: 0 }}><b>{wdName(r.day)} {fmtD(r.day)}</b>{r.slot && <span className="meta">{SLOTS[r.slot].label}</span>}{r.fixed && <><span className={`type type-${r.fixed.fn}`}>{r.fixed.fn}</span><span className="meta">✓ geplant</span></>}{r.piece && <span className={`type type-${r.piece.fn}`}>{r.piece.fn}</span>}{r.gap && <span className="meta">· Neu produzieren</span>}</div>
              {r.fixed && <div className="hook" style={{ marginTop: 4 }}>{r.fixed.title}</div>}
              {r.piece && <><div className="hook" style={{ marginTop: 4 }}>{r.piece.title}</div><div className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>{r.why.length ? r.why.join(' · ') : SLOTS[r.slot].why}</div><div className="row" style={{ marginTop: 8 }}><Btn small onClick={() => gotoContent(r.piece.id)}>Öffnen</Btn><Btn small onClick={() => setSkip([...skip, r.piece.id])}>Anderes</Btn><Btn small onClick={() => setRolls({ ...rolls, [r.day]: Math.floor(Math.random() * 1e9) + 1 })}>🎲 Tag</Btn></div></>}
              {r.gap && <><div className="hook" style={{ marginTop: 4 }}>{r.gap.title}</div>{r.gap.hook && <div className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>Hook-Richtung: „{r.gap.hook}“</div>}<div className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>{SLOTS[r.slot].why}</div><div className="row" style={{ marginTop: 8 }}>{hasIdea(r.gap, r.day) ? <span className="meta">✓ als Idee angelegt</span> : <Btn small onClick={() => addIdea(r.gap, r.day)}>Als Idee anlegen</Btn>}<Btn small onClick={() => setRolls({ ...rolls, [r.day]: Math.floor(Math.random() * 1e9) + 1 })}>🎲 Tag</Btn></div></>}
            </div>
          ))}
          {plan.length > 3 && <div className="row" style={{ marginTop: 8 }}><Btn small onClick={() => setWeekOpen(!weekOpen)}>{weekOpen ? 'Nur 3 Tage zeigen' : 'Alle ' + plan.length + ' Tage zeigen'}</Btn></div>}
        </>);
      })()}
      {foldSec('B', 'Heute produzieren', B.length ? 'Fällig in den nächsten 7 Tagen und noch nicht geschnitten. Drehbereite Neudrehs zuerst.' : null, B.length === 0 ? <div className="meta" data-empty>Nichts zu produzieren.</div> : B.map(p => (
        <div key={p.id} data-card data-id={p.id} className="card slim" style={{ marginTop: 8 }}>
          <div className="card-top"><div className="hook">{p.title}</div></div>
          <div className="meta">Veröffentlichung {wdName(p.publishDate)} {fmtD(p.publishDate)} · {pieceLen(p) ? pieceLen(p) + ' Sek.' : 'Länge offen'} · {p.entry} · {AUDIO_SHORT[p.audio]} · {p.prodType}</div>
          {p.material && <div className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>Material: {p.material}</div>}
          {p.preproductionRequired && <div style={{ marginTop: 6 }}><PreBadge s={preState(p)} /></div>}
          <div className="row" style={{ marginTop: 8 }}><Btn small kind={p.status === 'Drehbereit' ? 'primary' : undefined} onClick={() => go(p)}>{act(p)}</Btn></div>
        </div>
      )))}
      {foldSec('C', 'Offen / gefährdet', 'Nächste 7 Tage, Status noch zu niedrig. Rot: unter 48 h. Gelb: noch mindestens 48 h.' + (greens ? ' ' + greens + ' bereits fertig (grün).' : ''), C.length === 0 ? <div className="meta" data-empty>Nichts gefährdet.</div> : C.map(p => { const a = ampel(p, today); return (
        <div key={p.id} data-risk data-id={p.id} className="row between" onClick={() => gotoContent(p.id)} style={{ cursor: 'pointer', margin: '8px 0' }}>
          <span style={{ display: 'flex', alignItems: 'center', minWidth: 0 }}><Dot c={a.c} /><span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.title}</span></span>
          <span className="meta" style={{ flex: 'none' }}>{wdName(p.publishDate)} {fmtD(p.publishDate)} · {p.status} · {a.t}</span>
        </div>); }))}
      {sec('D', 'Danach', 'Die nächsten drei Veröffentlichungen.', D.length === 0 ? <div className="meta" data-empty>Keine weiteren geplanten Pieces.</div> : D.map(p => (
        <div key={p.id} data-next className="row between" onClick={() => gotoContent(p.id)} style={{ cursor: 'pointer', margin: '8px 0' }}>
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}><WorldBadge w={p.world} /> {p.title}</span><span className="meta" style={{ flex: 'none' }}>{wdName(p.publishDate)} {fmtD(p.publishDate)}</span>
        </div>)))}
    </section>
  );
}

/* ---- Serien-Sammlung: pro Serie/Format-Gruppe alle Videos gesammelt, nicht nach Tag sortiert ---- */
const seriesNo = (p) => { const m = /^dj-(\d+)$/.exec(p.id); return p.id === 'v23-herbst-4tipps' ? 0 : m ? parseInt(m[1], 10) : 999; };
// Anzeige-Gruppierung (nur Darstellung, die Pieces bleiben unverändert): uneinheitliche Formatnamen werden zu einer Reihe zusammengefasst.
const REIHE_ALIAS = [
  [/^typisch mann/i, 'Typisch Mann'], [/^oli geht/i, 'Oli Geht'], [/^oli klärt/i, 'Oli Klärt'], [/^oli bewegt hamburg/i, 'Oli Bewegt Hamburg'],
  [/^routine|^challenge\/routine|^1 minute joga/i, 'Routine / 1 Minute JOGA'], [/^wow|^challenge/i, 'WOW / Challenge'],
  [/^persönlichkeit|^erklärung/i, 'Haltung & Erklärung'],
];
const reiheOf = (p) => { if (p.series) return p.series; const f = (p.format || '').trim(); if (!f) return '(ohne Format)'; const a = REIHE_ALIAS.find(([re]) => re.test(f)); return a ? a[1] : f; };
function SeriesCollection({ state, gotoContent, ui, setUi }) {
  const groups = {};
  state.content.forEach(p => { (groups[reiheOf(p)] = groups[reiheOf(p)] || []).push(p); });
  const isSeries = (n) => state.content.some(p => p.series === n);
  const names = Object.keys(groups).sort((a, b) => (isSeries(b) - isSeries(a)) || groups[b].length - groups[a].length || a.localeCompare(b));
  if (names.length === 0) return <p className="empty" data-empty>Noch keine Inhalte.</p>;
  const cur = (names.includes(ui.reihe) || ui.reihe === '__alle') ? ui.reihe : names[0]; // Standard: erste Serie
  const shown = cur === '__alle' ? names : [cur];
  const idx = names.indexOf(cur); // bei „Alle“ = -1 → Pfeile ohne Wirkung
  return <div data-series-collection style={{ marginTop: 8 }}>
    <div className="row" style={{ margin: 0, gap: 6 }}>
      <Btn small onClick={() => idx > 0 && setUi({ reihe: names[idx - 1] })}>‹</Btn>
      <select data-reihe-select value={cur} onChange={e => setUi({ reihe: e.target.value })} style={{ flex: 1, minWidth: 0 }}>
        {names.map(n => <option key={n} value={n}>{isSeries(n) ? '★ ' : ''}{n} ({groups[n].length})</option>)}
        <option value="__alle">Alle Serien untereinander</option>
      </select>
      <Btn small onClick={() => idx >= 0 && idx < names.length - 1 && setUi({ reihe: names[idx + 1] })}>›</Btn>
    </div>
    <div className="hint" style={{ marginTop: 4 }}>Eine Serie wählen. ★ = Serie mit fester Reihenfolge, sonst nach Datum. Ähnliche Formate sind zusammengefasst.</div>
    {shown.map(n => {
    const ser = isSeries(n);
    const ps = groups[n].slice().sort((a, b) => ser ? (seriesNo(a) - seriesNo(b) || a.title.localeCompare(b.title)) : ((a.publishDate || '9999') < (b.publishDate || '9999') ? -1 : (a.publishDate || '9999') > (b.publishDate || '9999') ? 1 : a.title.localeCompare(b.title)));
    const dated = ps.filter(p => p.publishDate).length, posted = ps.filter(p => p.status === 'Gepostet').length;
    return (
      <div key={n} className="sheet" data-series={n} style={WRAP}>
        <h2 style={{ marginBottom: 2 }}>{n}</h2>
        <div className="hint" style={{ marginTop: 0 }}>{ps.length} Videos · {C_STATUS.map(st => [st, ps.filter(p => p.status === st).length]).filter(x => x[1]).map(x => x[1] + ' ' + x[0]).join(' · ')} · {dated} terminiert · {ps.length - dated} ohne Datum</div>
        {ps.map(p => { const no = seriesNo(p); return (
          <div key={p.id} data-series-item data-id={p.id} className="card slim" onClick={() => gotoContent(p.id)} style={{ marginTop: 6, ...WRAP }}>
            <div className="row between" style={{ margin: 0 }}><span className="meta"><b>{!ser ? p.world : no === 0 ? 'Pilot' : no === 999 ? '·' : '#' + String(no).padStart(2, '0')}</b></span><span className="meta">{p.publishDate ? wdName(p.publishDate) + ' ' + fmtD(p.publishDate) : (ser && no === 0 ? '08.10. gedreht' : ser ? 'Reserve · ohne Datum' : 'ohne Datum')}</span></div>
            <div className="hook" style={{ marginTop: 4 }}>{p.title || '(ohne Titel)'}</div>
            <div className="meta">{p.status} · {readinessLabel(p)}</div>
          </div>); })}
      </div>);
  })}</div>;
}

/* ---- 7-WOCHEN-PLAN: 12.10.–29.11.2026, ein Hauptslot pro Tag plus optionale Serien-Zusatzposts (mehrere Pieces pro Tag möglich); öffnet immer das Original ---- */
function PlanView({ state, gotoContent, ui, setUi }) {
  const today = todayISO();
  const wk = ui.planWeek, view = ui.planView, W = PLAN_WEEKS[wk];
  const piecesOn = (d) => state.content.filter(p => p.publishDate === d);
  const plannedDays = (() => { let n = 0; for (let i = 0; i < 49; i++) if (piecesOn(addDays(PLAN_START, i)).length) n++; return n; })();
  const days = (w) => Array.from({ length: 7 }, (_, i) => addDays(w.start, i));
  const weekPieces = (w) => state.content.filter(p => p.publishDate >= w.start && p.publishDate <= w.end);
  const weekPre = preCount(weekPieces(W));
  const allPre = preCount(state.content);
  const Slot = ({ p }) => (
    <div data-slot data-id={p.id} className="card slim" onClick={() => gotoContent(p.id)} style={{ marginTop: 6, ...WRAP }}>
      <div className="row wrap" style={{ margin: 0 }}><WorldBadge w={p.world} /><span className={`type type-${p.fn}`}>{p.fn}</span><span className="meta">{p.format}</span>{p.series && <span className="meta" data-series-badge>· Serie</span>}</div>
      <div className="hook" style={{ marginTop: 4 }}>{p.title}</div>
      <div className="meta">{p.prodType} · {p.platforms.join(', ') || '–'}</div>
      <div className="row between" style={{ margin: '2px 0 0' }}><span className="meta" data-readiness>{p.status} · {readinessLabel(p)}</span>{p.preproductionRequired && <PreBadge s={preState(p)} />}</div>
    </div>
  );
  return (
    <section>
      <header className="head"><h1>7-Wochen-Plan</h1></header>
      <div className="hint" data-plan-count style={{ marginTop: -4 }}>{plannedDays} von 49 Tagen belegt{allPre.n > 0 ? ' · Vorproduktion ' + allPre.done + ' von ' + allPre.n + ' geschnitten' : ''}</div>
      <div className="row wrap" data-week-tabs>{PLAN_WEEKS.map((w, i) => <Tag key={i} on={wk === i} onClick={() => setUi({ planWeek: i })}>W{w.n}{today >= w.start && today <= w.end ? ' •' : ''}</Tag>)}</div>
      <div className="row wrap"><Tag on={view === 'wochen'} onClick={() => setUi({ planView: 'wochen' })}>Wochen</Tag><Tag on={view === 'kalender'} onClick={() => setUi({ planView: 'kalender' })}>Kalender</Tag><Tag on={view === 'serien'} onClick={() => setUi({ planView: 'serien' })}>Serien</Tag></div>
      {view === 'wochen' && <>
        <div className="row between" data-week-head><h2 style={{ margin: 0 }}>W{W.n} · {fmtD(W.start)}–{fmtD(W.end)}</h2>{weekPre.n > 0 && <span data-week-pre style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span className="meta">{weekPre.done}/{weekPre.n}</span><PreBadge s={weekPre.n > 0 && weekPre.done === weekPre.n ? 'VORPRODUZIERT' : 'VORPRODUZIEREN'} /></span>}</div>
        <div className="hint" style={{ marginTop: 2 }}>{WEEK_LABEL[wk]}{weekPre.n > 0 ? ' · alle Pieces dieser Woche vorab drehen und schneiden. VORPRODUZIERT erst ab „Geschnitten“, keine spontane Aufnahme am Veröffentlichungstag' : ''}</div>
        {days(W).map(d => { const ps = piecesOn(d); return (
          <div key={d} data-day={d} className="sheet" style={{ padding: 10, marginBottom: 8, borderColor: d === today ? 'var(--accent)' : undefined }}>
            <div className="row between" style={{ margin: 0 }}><b>{wdName(d)} {fmtD(d)}</b>{d === today && <span className="meta" style={{ color: 'var(--accent)' }}>HEUTE</span>}</div>
            {ps.map(p => <Slot key={p.id} p={p} />)}
            {ps.length === 0 && <div className="meta" data-empty style={{ marginTop: 6 }}>Kein Slot geplant</div>}
          </div>); })}
      </>}
      {view === 'serien' && <SeriesCollection state={state} gotoContent={gotoContent} ui={ui} setUi={setUi} />}
      {view === 'kalender' && (
        <div data-calendar style={{ marginTop: 8 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '30px repeat(7, 1fr)', gap: 4, marginBottom: 4 }}><span />{['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map(x => <span key={x} className="meta" style={{ textAlign: 'center' }}>{x}</span>)}</div>
          {PLAN_WEEKS.map((w, i) => (
            <div key={i} data-cal-week={w.n} style={{ display: 'grid', gridTemplateColumns: '30px repeat(7, 1fr)', gap: 4, marginBottom: 4 }}>
              <span className="meta" style={{ alignSelf: 'center', lineHeight: 1.1 }}>W{w.n}{(() => { const c = preCount(weekPieces(w)); return c.n ? <small data-cal-pre style={{ display: 'block', fontSize: 9 }}>{c.done}/{c.n}</small> : null; })()}</span>
              {days(w).map(d => { const ps = piecesOn(d); return (
                <div key={d} data-cal-day={d} style={{ background: 'var(--panel)', border: '1px solid ' + (d === today ? 'var(--accent)' : 'var(--line)'), borderRadius: 4, minHeight: 46, padding: 3 }}>
                  <div style={{ fontSize: 10, color: 'var(--muted)' }}>{d.slice(8)}</div>
                  {ps.map(p => <div key={p.id} data-cal-piece onClick={() => gotoContent(p.id)} style={{ fontSize: 10, fontWeight: 800, textAlign: 'center', borderRadius: 3, marginTop: 2, padding: '1px 0', cursor: 'pointer', background: p.world === 'OLI' ? 'var(--accent)' : 'var(--panel2)', color: p.world === 'OLI' ? 'var(--accent-ink)' : 'var(--text)', outline: isDone(p) ? '2px solid ' + AMPEL_COL.green : 'none' }}>{p.series ? 'S' : p.world === 'OLI' ? 'O' : 'J'}</div>)}
                </div>); })}
            </div>))}
          <div className="hint">J = JOGA · O = OLI · S = Serie (zusätzlicher Post) · grüner Rahmen = geschnitten/gepostet · n/7 unter der Woche = bereits vorproduziert (mind. „Geschnitten“). Tippen öffnet das Piece.</div>
        </div>)}
    </section>
  );
}

/* ---- CONTENT: aktueller 3-Wochen-Zyklus (ersetzt den 7-Wochen-Plan im Menü). Alle 2 Wochen wird der nächste Zyklus hier eingetragen. ---- */
const CYCLE = {
  name: 'Zyklus 1', start: '2026-11-23',
  slots: { mittag: '12:00 · IG, TikTok, FB', unterwegs: '16:00 · Extra nach Bedarf', serie: '19:30 · alle Plattformen' },
  // 16:00-Hinweise je Tag (Index ab 0); erscheinen nur, solange für den Tag kein Extra eingeplant ist
  extraHints: { 15: 'Unterwegs', 17: 'Unterwegs', 18: 'Ehrlich-Freitag: Serie 1 fiel auf Instagram von 1.061 Views (Teil 2) auf 180 (Teil 7), 1 neuer FB-Follower', 19: 'Unterwegs' },
  days: [
    [{ match: 'AUFMERKSAMKEIT ZU ERZEUGEN', label: 'Oli geht: Ich hab beruflich jahrelang versucht, Aufmerksamkeit zu erzeugen …' }, { ref: 'cz1-s1-1' }],
    [{ match: 'KNIE NIE ÜBER DIE ZEHEN', label: 'Oli klärt: Knie nie über die Zehen?' }, { ref: 'cz1-s1-2' }],
    [{ ref: 'cz1-og-d' }, { ref: 'cz1-s1-3' }],
    [{ match: 'STEIF? DANN MUSST DU MEHR DEHNEN', label: 'Oli klärt: Steif? Dann musst du mehr dehnen.' }, { ref: 'cz1-s1-4' }],
    [{ ref: 'cz1-og-b' }, { ref: 'cz1-s1-5' }],
    [{ match: 'BALANCE HAT MAN', label: 'Oli klärt: Balance hat man. Oder eben nicht.' }, { ref: 'cz1-s1-6' }],
    [{ ref: 'cz1-og-c' }, { ref: 'cz1-s1-7' }],
    [{ ref: 'cz1-opa-1' }, { ref: 'cz1-vs-1' }],
    [{ match: 'ZU ALT FÜR MUSKELAUFBAU', label: 'Oli klärt: Zu alt für Muskelaufbau?' }, { ref: 'cz1-m70b-1' }],
    [{ ref: 'cz1-opa-2' }, { ref: 'cz1-vs-2' }],
    [{ match: 'KÖRPERPFLEGE NENNE', label: 'Oli geht: Warum ich Bewegung Körperpflege nenne' }, { ref: 'cz1-m70b-2' }],
    [{ ref: 'cz1-opa-3' }, { ref: 'cz1-vs-3' }],
    [{ match: 'ERST MAL LANGE DEHNEN', label: 'Oli klärt: Vor dem Sport erst mal lange dehnen?' }, { ref: 'cz1-m70b-3' }],
    [{ ref: 'cz1-og-e' }, { ref: 'cz1-vs-4' }],
    // Woche 3 (07.–13.12.): „Mit 70 noch können“, Staffel 3, täglich um 19:30; die anderen Formate greifen das Tagesthema auf (Plan vom 06.12.)
    [{ label: 'Opa-Oliver: Problem aus Staffel 3, Teil 1' }, { label: 'Mit 70 noch können, Staffel 3, Teil 1 von 7' }],
    [{ label: 'Oli klärt: Mythos zum Thema von Teil 2' }, { label: 'Mit 70 noch können, Staffel 3, Teil 2 von 7' }],
    [{ label: 'Opa-Oliver: Problem aus Teil 3' }, { label: 'Mit 70 noch können, Staffel 3, Teil 3 von 7' }],
    [{ label: 'Oli geht: Warum mir das Thema von Teil 4 wichtig ist' }, { label: 'Mit 70 noch können, Staffel 3, Teil 4 von 7' }],
    [{ label: 'Opa-Oliver: Problem aus Teil 5' }, { label: 'Mit 70 noch können, Staffel 3, Teil 5 von 7' }],
    [{ label: 'Challenge: Test zum Thema von Teil 6 („Schaffst du das?“)' }, { label: 'Mit 70 noch können, Staffel 3, Teil 6 von 7' }],
    [{ label: 'Statement oder Freeshot: Anknüpfen an „Ich hab noch einiges vor“' }, { label: 'Mit 70 noch können, Staffel 3, Teil 7 von 7' }],
  ],
  serie: {
    name: 'Mit 70 noch können',
    aufbau: '30–45 Sek., nur Musik. 0–3 Sek. Hook im Bild + „Teil X von 7“. Dann 3–4 nummerierte Übungen mit Dosis im Bild. Endbild: „Morgen Teil X+1“ + „Speichern“.',
    hooks: [['Facebook', 'Wenn du mit 70 noch ohne Hände vom Boden hochkommen willst. Teil 1 von 7.'], ['Instagram', 'Kommst du noch ohne Hände vom Boden hoch? Mit 56 trainiere ich das so. Schaffst du alle 3?'], ['TikTok', 'Mit 70 noch können. Teil 1 von 7: Vom Boden hochkommen. Endbild: Folg mir für Teil 2.']],
    teile: [
      ['Ohne Hände vom Boden hochkommen', 'Erst die Fähigkeit zeigen, dann: Tiefe Hocke 30 Sek. · Aus dem Kniestand aufstehen 5x je Seite · Becken heben 10x'],
      ['Bücken', 'Hüftbeuge 10x · Rumpfbeuge mit gebeugten Knien 30 Sek. · Windmühle 5x je Seite · Tiefe Hocke 30 Sek.'],
      ['Schuhe im Stehen zubinden', 'Einbeinstand 30 Sek. je Seite · Knie zur Brust im Stand 5x je Seite · Figur 4 im Stand 20 Sek. je Seite'],
      ['Treppe ohne Geländer', 'Aufsteigen auf eine Stufe 10x je Seite · Wadenheben 15x · Ausfallschritt am Platz 8x je Seite'],
      ['Koffer ins Gepäckfach heben', 'Flasche über Kopf drücken 10x · Liegestütz an der Wand 10x · Rotation mit gestreckten Armen 8x je Seite'],
      ['Schulterblick beim Einparken', 'Kopfdrehung im Sitzen 5x je Seite · Brustwirbel-Rotation im Vierfüßler 6x je Seite · Arm-Twist vor der Brust 30 Sek.'],
      ['Sicher auf einem Bein stehen', 'Einbeinstand Augen zu 20 Sek. je Seite · Tandemstand 30 Sek. · 10 Schritte auf einer Linie'],
    ],
    hinweis: 'Woche 3 (ab 07.12.): Staffel 3 täglich um 19:30, Folgen höchstens 30 Sek., korrekt durchnummeriert („Staffel 3, Teil X von 7“). Opa-Oliver, Oli klärt, Oli geht und Challenge greifen das Tagesthema auf. Vorher: Ab Woche 2 liefen um 19:30 zwei Serien im Wechsel: „56 gegen 26“ (7 Tests: Mo, Mi, Fr, So in Woche 2; Di, Do, Sa in Woche 3) und „Mit 70 noch können“, Staffel 2 (die anderen Tage). Übungen sind Vorschläge, austauschbar.',
  },
  formate: [
    ['Oli geht', 'Im Gehen in die Kamera sprechen, 20–25 Sek., ein Gedanke, gern privat. Schluss mit einer Handlung.'],
    ['Oli klärt', 'Ein Mythos, sofort mit Demonstration. Voice-over oder Hybrid.'],
    ['Statement', 'Ein Satz aus der Statement-Bibliothek, von dir gesprochen, plus ein Satz aus deinem Leben. 10–20 Sek.'],
    ['Challenge', 'Mitmachen ohne Sprache, Move in Frame 1.'],
    ['Freeshot', 'Ein Tipp in einem durchgehenden Take, Originalton.'],
    ['Ehrlich-Freitag', 'Was diese Woche nicht geklappt hat: ein Flop, eine Zahl, ein Fehlversuch. 20–30 Sek.'],
    ['Opa-Oliver', 'Ab Woche 2 Mo, Mi, Fr um 12 Uhr. 0–5 Sek.: „Ich bin du. 2051.“, ein Problem aus der Serie, Maske runter. Dann 2 passende Übungen, Endbild: Speichern und weiterschicken. Opa ist sauer auf dich, weil du sitzt – die Pointe trifft das Sitzen, nicht das Alter.'],
    ['Extras nach Bedarf', 'Statement, Challenge, Freeshot, Ehrlich-Freitag, Unterwegs: zusätzlich, wenn Material da ist, am besten 16 Uhr. Werden getrennt ausgewertet.'],
    ['Unterwegs', 'Immer dieselben 5 Moves, jeder an einem anderen Ort, Orte werden weitergezählt: Hopps, Bodywave, Arm-Twist vor der Brust, Rotation, Qi-Squats.'],
  ],
  messung: 'Pro Video und Plattform: neue Follower pro 1.000 Views, Saves, Ø Wiedergabezeit, Views. Auswertung So 29.11., So 06.12., So 13.12.',
};

// Zyklus-Slots einem Piece zuordnen (ref = feste ID, match = Titelteil eines vorhandenen Skripts).
const cycleResolve = (content, slot) => {
  if (!slot) return null;
  if (slot.ref) return content.find(c => c.id === slot.ref) || null;
  if (!slot.match) return null; // nur Platzhalter-Text: Piece wird im Tagesplan über „Ändern“ gewählt oder neu angelegt
  const hits = content.filter(c => (c.title || '').toUpperCase().includes(slot.match));
  hits.sort((x, y) => (/Oli/.test(y.format) - /Oli/.test(x.format)) || ((y.scriptText || '').length + (y.shots || []).length * 50) - ((x.scriptText || '').length + (x.shots || []).length * 50));
  return hits[0] || null;
};
// Einmalig: Datum der Zyklus-Pieces setzen, damit sie in HEUTE erscheinen. Alte, nicht gepostete Pieces aus dem 7-Wochen-Plan im Zyklus-Zeitraum verlieren ihr Datum.
const applyCycleDates = (st) => {
  const dates = CYCLE.days.map((_, i) => addDays(CYCLE.start, i));
  const assign = {};
  const ov = st.cpOverride || {};
  CYCLE.days.forEach((d, i) => d.forEach((slot, j) => { const k = dates[i] + '-' + (j === 0 ? 'm' : 's'); const p = (ov[k] && st.content.find(c => c.id === ov[k])) || cycleResolve(st.content, slot); if (p) assign[p.id] = dates[i]; }));
  const ex = st.cpExtras || {};
  Object.keys(ex).forEach(d => (ex[d] || []).forEach(id => { assign[id] = d; }));
  const end = dates[dates.length - 1];
  return { ...st, content: st.content.map(c => assign[c.id] ? { ...c, publishDate: assign[c.id] } : (c.publishDate >= CYCLE.start && c.publishDate <= end && c.status !== 'Gepostet' && !hasOwnPlan(c)) ? { ...c, publishDate: '' } : c) };
};
// Pieces mit eigenen Aufgaben (z. B. saisonale Flows) und ihre Varianten planen sich selbst; der Zyklus fasst ihr Datum nie an.
const hasOwnPlan = (c) => (c.tasks || []).length > 0 || !!c.variantOf;
// Alle Aufgaben aller Pieces, flach, mit Bezug zum Piece
const allTasks = (content) => content.flatMap(p => (p.tasks || []).map(t => ({ ...t, p })));
const tasksOn = (content, d, today) => allTasks(content).filter(t => !t.done ? (t.date === d || (d === today && t.date < today)) : t.date === d).sort((a, b) => (a.time || '99').localeCompare(b.time || '99'));
// Termin-Kollisionen: andere Pieces mit demselben Veröffentlichungsdatum (eigene Varianten ausgenommen). Wird nur angezeigt, nie verschoben.
const collisions = (content, p) => !p.publishDate ? [] : content.filter(c => c.id !== p.id && c.publishDate === p.publishDate && c.status !== 'Gepostet' && c.variantOf !== p.id && p.variantOf !== c.id && !(p.variantOf && c.variantOf === p.variantOf));
const setTask = (update, pid, tid, patch) => update(s => ({ ...s, content: s.content.map(c => c.id === pid ? { ...c, tasks: (c.tasks || []).map(t => t.id === tid ? { ...t, ...patch } : t), updated: todayISO() } : c) }));
const copyText = (txt) => { try { navigator.clipboard.writeText(txt); } catch { const t = document.createElement('textarea'); t.value = txt; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); } };
const EXTRA_GROUPS = [['Statement', ['Statement']], ['Challenge', ['WOW / Challenge']], ['Freeshot', ['Freeshot', 'Herbst-Tipp', 'Herbst-Tipp (4 in 1)']], ['Ehrlich-Freitag', ['Ehrlich-Freitag']], ['Unterwegs', ['Unterwegs']]];

// ---- Produktion aus dem Content-Zyklus: Indoor (So drehen, Mo schneiden) und Outdoor (Mi drehen, Do schneiden). Serie: ganze Woche am Indoor-Drehtag davor.
const PROD_DAYS = { indoor: { dreh: 0, schnitt: 1, label: 'Indoor' }, outdoor: { dreh: 3, schnitt: 4, label: 'Outdoor' } };
const isOutdoorP = (p) => /Oli Geht|Unterwegs/i.test((p && p.format) || '');
const wdNum = (iso) => new Date(iso + 'T00:00:00Z').getUTCDay();
const lastWeekdayBefore = (iso, wd) => { let d = addDays(iso, -1); for (let i = 0; i < 7; i++) { if (wdNum(d) === wd) return d; d = addDays(d, -1); } return d; };
const cycleDates = () => CYCLE.days.map((_, i) => addDays(CYCLE.start, i));
function cycleItems(st) {
  const dates = cycleDates(), ov = st.cpOverride || {}, ex = st.cpExtras || {};
  const byId = (id) => st.content.find(c => c.id === id);
  const out = [];
  dates.forEach((iso, i) => {
    [['m', 0, '12:00'], ['x', -1, '16:00'], ['s', 1, '19:30']].forEach(([kind, idx, time]) => {
      if (kind === 'x') { (ex[iso] || []).forEach(id => { const p = byId(id); if (p) out.push({ iso, kind, time, p, week: Math.floor(i / 7) }); }); return; }
      const p = (ov[iso + '-' + kind] && byId(ov[iso + '-' + kind])) || cycleResolve(st.content, CYCLE.days[i][idx]);
      if (p) out.push({ iso, kind, time, p, week: Math.floor(i / 7) });
    });
  });
  return out.map(it => {
    const t = isOutdoorP(it.p) ? 'outdoor' : 'indoor', P = PROD_DAYS[t];
    const ref = it.kind === 's' ? dates[it.week * 7] : it.iso;
    const dreh = lastWeekdayBefore(ref, P.dreh);
    let schnitt = addDays(dreh, (P.schnitt - P.dreh + 7) % 7); if (schnitt > it.iso) schnitt = it.iso;
    return { ...it, t, dreh, schnitt };
  });
}
const gedreht = (p) => stIdx(p) >= C_STATUS.indexOf('Gedreht');
const geschnitten = (p) => stIdx(p) >= C_STATUS.indexOf('Geschnitten');
// Was ist an Tag d zu tun? Überfälliges landet auf heute.
function prodTasks(items, d, today) {
  items = items.filter(it => it.iso >= today); // Vergangene Posttage sind keine Aufgabe mehr
  const dreh = items.filter(it => !gedreht(it.p) && it.p.prodType === 'Neudreh' && (it.dreh === d || (d === today && it.dreh < today))); // Bestand/Recut: nur schneiden
  const schnitt = items.filter(it => !geschnitten(it.p) && (it.schnitt === d || (d === today && it.schnitt < today)));
  const uniq = (l) => l.filter((x, i) => l.findIndex(y => y.p.id === x.p.id) === i);
  return { dreh: uniq(dreh), schnitt: uniq(schnitt) };
}
function prodIcs(items, content = []) {
  const days = {};
  items.forEach(it => {
    if (!gedreht(it.p) && it.p.prodType === 'Neudreh') (days[it.dreh + 'D' + it.t] = days[it.dreh + 'D' + it.t] || { d: it.dreh, what: 'Dreh', t: it.t, l: [] }).l.push(it.p.title);
    if (!geschnitten(it.p)) (days[it.schnitt + 'S'] = days[it.schnitt + 'S'] || { d: it.schnitt, what: 'Schnitt', t: '', l: [] }).l.push(it.p.title);
  });
  const esc = (x) => String(x).replace(/[\\,;]/g, m => '\\' + m).replace(/\n/g, '\\n');
  const ev = Object.values(days).map((e, i) => {
    const ymd = e.d.replace(/-/g, ''), [h1, h2] = e.what === 'Dreh' ? ['100000', '130000'] : ['140000', '160000'];
    const titles = [...new Set(e.l)];
    return ['BEGIN:VEVENT', 'UID:joga-' + ymd + '-' + e.what + e.t + '-' + i + '@joga-content', 'DTSTAMP:' + ymd + 'T080000', 'DTSTART:' + ymd + 'T' + h1, 'DTEND:' + ymd + 'T' + h2,
      'SUMMARY:' + esc('JOGA ' + (e.what === 'Dreh' ? PROD_DAYS[e.t].label + '-Dreh' : 'Schnitt') + ': ' + titles.length + ' Beiträge'), 'DESCRIPTION:' + esc(titles.join('\n')),
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc('JOGA ' + e.what), 'TRIGGER:-PT60M', 'END:VALARM', 'END:VEVENT'].join('\r\n');
  });
  const tev = allTasks(content).filter(t => !t.done && t.date).map(t => {
    const ymd = t.date.replace(/-/g, ''), hm = (t.time || '09:00').replace(':', '');
    const endH = String(Math.min(23, Number(hm.slice(0, 2)) + 1)).padStart(2, '0') + hm.slice(2);
    return ['BEGIN:VEVENT', 'UID:joga-task-' + t.id + '@joga-content', 'DTSTAMP:' + ymd + 'T080000', 'DTSTART:' + ymd + 'T' + hm + '00', 'DTEND:' + ymd + 'T' + endH + '00',
      'SUMMARY:' + esc('JOGA ' + t.label + ': ' + (t.p.title || '')), 'DESCRIPTION:' + esc((t.p.series ? t.p.series + ' · ' : '') + (t.p.title || '')),
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc('JOGA ' + t.label), 'TRIGGER:-PT60M', 'END:VALARM', 'END:VEVENT'].join('\r\n');
  });
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//JOGA Content//DE', 'CALSCALE:GREGORIAN', ...ev, ...tev, 'END:VCALENDAR'].join('\r\n');
}
const downloadIcs = (items, content) => { const a = document.createElement('a'); a.href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(prodIcs(items, content)); a.download = 'joga-produktion.ics'; a.click(); };
const EXTRA_FORMATS_ALL = ['Statement', 'WOW / Challenge', 'Freeshot', 'Herbst-Tipp', 'Herbst-Tipp (4 in 1)', 'Ehrlich-Freitag', 'Unterwegs'];
function scheduleExtra(update, id, d) {
  update(s => {
    const ex = { ...(s.cpExtras || {}) };
    Object.keys(ex).forEach(k => { ex[k] = (ex[k] || []).filter(x => x !== id); });
    if (d) ex[d] = [...(ex[d] || []), id];
    return { ...s, cpExtras: ex, content: s.content.map(c => c.id === id ? { ...c, publishDate: d || c.publishDate } : c) };
  });
}
// Kompakter Block: Was heute (bzw. an Tag d) zu drehen, schneiden und zu posten ist, plus Extra hinzufügen.
function ProdDay({ state, update, gotoContent, d, items, compact }) {
  const today = todayISO();
  const t = prodTasks(items, d, today);
  const posts = items.filter(it => it.iso === d);
  const extraOptions = state.content.filter(c => EXTRA_FORMATS_ALL.includes(c.format) && c.status !== 'Gepostet' && !posts.some(it => it.p.id === c.id));
  const setStatus = (p, st) => update(s => ({ ...s, content: s.content.map(c => c.id === p.id ? { ...c, status: st, updated: todayISO() } : c) }));
  const Line = ({ it, act }) => (
    <div className="row" style={{ margin: '5px 0 0', gap: 8, alignItems: 'flex-start' }}>
      <span style={{ flex: 1, cursor: 'pointer' }} onClick={() => gotoContent(it.p.id)}>
        <b style={{ fontWeight: 700 }}>{it.p.title || '(ohne Titel)'}</b> <span style={{ color: 'var(--accent)' }}>›</span>
        <span className="meta" style={{ display: 'block' }}>{it.p.format} · Post {wdName(it.iso)} {fmtD(it.iso)} {it.time}{act && (act === 'Gedreht' ? it.dreh : it.schnitt) < today ? ' · überfällig' : ''}</span>
      </span>
      {act && <button className="btn btn-sm" onClick={() => setStatus(it.p, act)}>{act} ✓</button>}
    </div>
  );
  const head = (txt) => <div className="meta" style={{ marginTop: 8, fontWeight: 800, letterSpacing: '.03em' }}>{txt}</div>;
  const drehIn = t.dreh.filter(x => x.t === 'indoor'), drehOut = t.dreh.filter(x => x.t === 'outdoor');
  const tasks = tasksOn(state.content, d, today);
  return (
    <div data-prod-day={d}>
      {drehIn.length > 0 && <>{head('INDOOR DREHEN (' + drehIn.length + ')')}{drehIn.map(it => <Line key={'d' + it.p.id} it={it} act="Gedreht" />)}</>}
      {drehOut.length > 0 && <>{head('OUTDOOR DREHEN (' + drehOut.length + ')')}{drehOut.map(it => <Line key={'o' + it.p.id} it={it} act="Gedreht" />)}</>}
      {t.schnitt.length > 0 && <>{head('SCHNEIDEN (' + t.schnitt.length + ')')}{t.schnitt.map(it => <Line key={'s' + it.p.id} it={it} act="Geschnitten" />)}</>}
      {!compact && posts.length > 0 && <>{head('POSTEN')}{posts.map(it => <Line key={'p' + it.p.id + it.kind} it={it} />)}</>}
      {tasks.length > 0 && <>{head('AUFGABEN (' + tasks.length + ')')}{tasks.map(tk => (
        <div key={tk.id} data-task={tk.id} className="row" style={{ margin: '5px 0 0', gap: 8, alignItems: 'flex-start' }}>
          <input type="checkbox" checked={!!tk.done} onChange={e => setTask(update, tk.p.id, tk.id, { done: e.target.checked })} style={{ width: 18, height: 18, flex: 'none', marginTop: 2 }} />
          <span style={{ flex: 1, cursor: 'pointer', textDecoration: tk.done ? 'line-through' : 'none' }} onClick={() => gotoContent(tk.p.id)}>
            <b style={{ fontWeight: 700 }}>{tk.time ? tk.time + ' · ' : ''}{tk.label}</b> <span style={{ color: 'var(--accent)' }}>›</span>
            <span className="meta" style={{ display: 'block' }}>{tk.p.title}{tk.date < d ? ' · überfällig seit ' + fmtD(tk.date) : ''}</span>
          </span>
        </div>))}</>}
      {t.dreh.length + t.schnitt.length + tasks.length === 0 && compact && <div className="meta" style={{ marginTop: 6 }}>Heute nichts zu drehen oder zu schneiden.</div>}
      <select value="" onChange={e => e.target.value && scheduleExtra(update, e.target.value, d)} style={{ marginTop: 8, width: '100%', background: 'var(--panel2)', color: 'var(--text)', border: '1px solid var(--line)', borderRadius: 4, fontSize: 12, padding: '5px' }}>
        <option value="">+ Extra für {d === today ? 'heute' : wdName(d) + ' ' + fmtD(d)} einplanen …</option>
        {EXTRA_GROUPS.map(([g, f]) => <optgroup key={g} label={g}>{extraOptions.filter(c => f.includes(c.format)).map(c => <option key={c.id} value={c.id}>{c.title || '(ohne Titel)'}</option>)}</optgroup>)}
      </select>
    </div>
  );
}
function ProdWeek({ state, update, gotoContent }) {
  const today = todayISO();
  const items = cycleItems(state);
  const dates = cycleDates();
  const start = today;
  const taskDays = new Set(allTasks(state.content).map(t => t.date));
  const days = Array.from({ length: 8 }, (_, i) => addDays(start, i)).filter(d => d <= dates[dates.length - 1] || taskDays.has(d));
  return (
    <div data-prod-week>
      <div className="hint">Produktion: Indoor So drehen, Mo schneiden · Outdoor (Oli geht, Unterwegs) Mi drehen, Do schneiden · Serie: ganze Woche am Indoor-Drehtag davor. Überfälliges steht auf heute.</div>
      <button className="btn btn-sm" style={{ marginTop: 6 }} onClick={() => downloadIcs(items, state.content)}>Dreh- und Schnitttermine in den Kalender</button>
      {days.map(d => (
        <div key={d} className="sheet" style={{ padding: 10, marginTop: 8, borderColor: d === today ? 'var(--accent)' : undefined }}>
          <div className="row between" style={{ margin: 0 }}><b>{d === today ? 'Heute' : d === addDays(today, 1) ? 'Morgen' : wdName(d)} · {fmtD(d)}</b><span className="meta">{wdNum(d) === 0 ? 'Indoor-Drehtag' : wdNum(d) === 1 ? 'Indoor-Schnitt' : wdNum(d) === 3 ? 'Outdoor-Drehtag' : wdNum(d) === 4 ? 'Outdoor-Schnitt' : ''}</span></div>
          <ProdDay state={state} update={update} gotoContent={gotoContent} d={d} items={items} />
        </div>))}
    </div>
  );
}
function ContentView({ state, update, gotoContent }) {
  const today = todayISO();
  const [sec, setSec] = useState('woche');
  const [grp, setGrp] = useState('Statement');
  const done = state.cpDone || {};
  const extras = state.cpExtras || {};
  const toggle = (k) => update(s => ({ ...s, cpDone: { ...(s.cpDone || {}), [k]: !(s.cpDone || {})[k] } }));
  const dates = CYCLE.days.map((_, i) => addDays(CYCLE.start, i));
  const end = dates[dates.length - 1];
  const byId = (id) => state.content.find(c => c.id === id);
  const plannedOn = (id) => dates.filter(d => (extras[d] || []).includes(id));
  const schedule = (id, d) => update(s => {
    const ex = { ...(s.cpExtras || {}) };
    Object.keys(ex).forEach(k => { ex[k] = (ex[k] || []).filter(x => x !== id); });
    if (d) ex[d] = [...(ex[d] || []), id];
    return { ...s, cpExtras: ex, content: s.content.map(c => c.id === id ? { ...c, publishDate: d || c.publishDate } : c) };
  });
  const createExtra = (format) => { const n = newPiece({ world: 'JOGA', format, title: format.toUpperCase() + ': ' }); update(s => ({ ...s, content: [...s.content, n] })); gotoContent(n.id); };
  const Check = ({ k }) => <span onClick={(e) => { e.stopPropagation(); toggle(k); }} style={{ width: 16, height: 16, flex: '0 0 16px', marginTop: 2, borderRadius: 4, border: '2px solid var(--accent)', background: done[k] ? 'var(--accent)' : 'transparent', cursor: 'pointer' }} />;
  const resolve = (slot) => cycleResolve(state.content, slot);
  const ov = state.cpOverride || {};
  const [edit, setEdit] = useState(null);
  const [q, setQ] = useState('');
  const slotOf = (iso, kind) => { const i = dates.indexOf(iso); return i < 0 ? null : CYCLE.days[i][kind === 'm' ? 0 : 1]; };
  const slotPiece = (iso, kind) => (ov[iso + '-' + kind] && byId(ov[iso + '-' + kind])) || resolve(slotOf(iso, kind));
  const setSlots = (pairs, dateFix) => update(s => {
    const o = { ...(s.cpOverride || {}) };
    pairs.forEach(([k, id]) => { o[k] = id; });
    return { ...s, cpOverride: o, content: s.content.map(c => (c.id in dateFix) ? { ...c, publishDate: dateFix[c.id] } : c) };
  });
  const chooseFor = (iso, kind, id) => {
    const old = slotPiece(iso, kind), fix = { [id]: iso };
    if (old && old.id !== id && old.status !== 'Gepostet') fix[old.id] = '';
    setSlots([[iso + '-' + kind, id]], fix); setEdit(null); setQ('');
  };
  const swapWith = (iso, kind, other) => {
    const a = slotPiece(iso, kind), b = slotPiece(other, kind);
    const fix = {}; if (a) fix[a.id] = other; if (b) fix[b.id] = iso;
    setSlots([[iso + '-' + kind, b ? b.id : ''], [other + '-' + kind, a ? a.id : '']], fix); setEdit(null);
  };
  const createFor = (iso, kind) => {
    const n = newPiece({ world: kind === 'm' ? 'OLI' : 'JOGA', fn: kind === 'm' ? 'ME' : 'REACH', format: kind === 'm' ? 'Oli Geht' : 'Serie', title: 'NEU · ' + wdName(iso) + ' ' + fmtD(iso), platforms: ['Instagram', 'TikTok', 'Facebook'], publishDate: iso, created: todayISO(), updated: todayISO() });
    update(s => ({ ...s, content: [...s.content, n] }));
    chooseFor(iso, kind, n.id); gotoContent(n.id);
  };
  const SlotEdit = ({ iso, kind }) => {
    const cur = slotPiece(iso, kind);
    const ql = q.trim().toUpperCase();
    const list = ql.length < 2 ? [] : state.content.filter(c => c.id !== (cur && cur.id) && c.status !== 'Gepostet' && (((c.title || '') + ' ' + (c.format || '')).toUpperCase().includes(ql))).slice(0, 12);
    return (
      <div data-cp-edit className="card slim" style={{ marginTop: 6, borderColor: 'var(--accent)' }} onClick={e => e.stopPropagation()}>
        <div className="meta" style={{ marginBottom: 4 }}>{kind === 'm' ? '12-Uhr-Slot' : '19:30-Slot'} ändern</div>
        <div className="row wrap" style={{ gap: 6, margin: 0 }}>
          <select defaultValue="" onChange={e => e.target.value && swapWith(iso, kind, e.target.value)} style={{ background: 'var(--panel2)', color: 'var(--text)', border: '1px solid var(--line)', borderRadius: 4, fontSize: 12, padding: '4px' }}>
            <option value="">Mit anderem Tag tauschen …</option>
            {dates.filter(d => d !== iso).map(d => <option key={d} value={d}>Tag {dates.indexOf(d) + 1} · {wdName(d)} {fmtD(d)}</option>)}
          </select>
          <button className="btn btn-sm" onClick={() => createFor(iso, kind)}>+ Neu erstellen</button>
          <button className="btn btn-sm" onClick={() => { setEdit(null); setQ(''); }}>Abbrechen</button>
        </div>
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="Anderen Beitrag suchen (Titel oder Format) …" style={{ width: '100%', marginTop: 6, background: 'var(--panel2)', color: 'var(--text)', border: '1px solid var(--line)', borderRadius: 4, fontSize: 13, padding: '6px' }} />
        {list.map(c => <div key={c.id} className="row" style={{ margin: '4px 0 0', cursor: 'pointer' }} onClick={() => chooseFor(iso, kind, c.id)}><span className="meta" style={{ flex: 1 }}><b style={{ color: 'var(--text)' }}>{c.title || '(ohne Titel)'}</b> · {c.format} · {c.status}</span></div>)}
        {ql.length >= 2 && list.length === 0 && <div className="meta" style={{ marginTop: 4 }}>Nichts gefunden.</div>}
      </div>
    );
  };
  const Row = ({ k, time, slot, piece, text, onEdit }) => {
    const p = piece || resolve(slot);
    const label = p ? (p.title || '(ohne Titel)') : (text || (slot && slot.label));
    if (!label) return null;
    return (
      <div data-cp-slot={k} className="row" style={{ margin: '8px 0 0', alignItems: 'flex-start', gap: 8, cursor: p ? 'pointer' : 'default' }} onClick={() => p && gotoContent(p.id)}>
        <Check k={k} />
        <span style={{ flex: 1, opacity: done[k] ? 0.5 : 1 }}>
          <span className="meta" style={{ display: 'block' }}>{time}{p ? ' · ' + (p.format || '') : ''}</span>
          {slot && slot.label && p && slot.label.split(':')[0].toLowerCase() !== (p.format || '').toLowerCase() ? <span className="meta" style={{ display: 'block' }}>{slot.label.split(':')[0]}</span> : null}
          <b style={{ fontWeight: 700 }}>{label}</b>{p && <span style={{ color: 'var(--accent)' }}> ›</span>}
          {p && <span className="meta" style={{ display: 'block' }}>{p.status}{p.hook ? ' · ' + p.hook : ''}</span>}
        </span>
        {onEdit && <button className="btn btn-sm" data-cp-change onClick={(e) => { e.stopPropagation(); onEdit(); }} style={{ flex: '0 0 auto' }}>Ändern</button>}
      </div>
    );
  };
  const groupPieces = (fmts) => state.content.filter(c => fmts.includes(c.format)).sort((x, y) => (x.status === 'Gepostet') - (y.status === 'Gepostet'));
  return (
    <section>
      <header className="head"><h1>Content</h1><span className="meta">{CYCLE.name} · {fmtD(CYCLE.start)}–{fmtD(end)}</span></header>
      <div className="row wrap"><Tag on={sec === 'woche'} onClick={() => setSec('woche')}>Woche</Tag><Tag on={sec === 'tage'} onClick={() => setSec('tage')}>Tage</Tag><Tag on={sec === 'extras'} onClick={() => setSec('extras')}>Extras</Tag><Tag on={sec === 'serie'} onClick={() => setSec('serie')}>Serie</Tag><Tag on={sec === 'formate'} onClick={() => setSec('formate')}>Formate</Tag></div>
      {sec === 'woche' && <ProdWeek state={state} update={update} gotoContent={gotoContent} />}
      {sec === 'tage' && [0, 1, 2].map(w => (
        <div key={w}>
          <h2 style={{ margin: '12px 0 4px' }}>Woche {w + 1}</h2>
          {CYCLE.days.slice(w * 7, w * 7 + 7).map((d, j) => { const i = w * 7 + j, iso = dates[i]; return (
            <div key={iso} data-cp-day={iso} className="sheet" style={{ padding: 10, marginBottom: 8, borderColor: iso === today ? 'var(--accent)' : undefined }}>
              <div className="row between" style={{ margin: 0 }}><b>Tag {i + 1} · {wdName(iso)} {fmtD(iso)}</b>{iso === today && <span className="meta" style={{ color: 'var(--accent)' }}>HEUTE</span>}</div>
              <Row k={iso + '-m'} time={CYCLE.slots.mittag} piece={slotPiece(iso, 'm')} slot={ov[iso + '-m'] ? null : d[0]} onEdit={() => setEdit(iso + '-m')} />
              {edit === iso + '-m' && SlotEdit({ iso, kind: 'm' })}
              {(extras[iso] || []).map(id => { const p = byId(id); return p ? <Row key={id} k={iso + '-x-' + id} time={'16:00 · Extra'} piece={p} /> : null; })}
              {!(extras[iso] || []).length && CYCLE.extraHints && CYCLE.extraHints[i] && <Row k={iso + '-h'} time={'16:00 · Extra'} text={CYCLE.extraHints[i]} />}
              <Row k={iso + '-s'} time={CYCLE.slots.serie} piece={slotPiece(iso, 's')} slot={ov[iso + '-s'] ? null : d[1]} onEdit={() => setEdit(iso + '-s')} />
              {edit === iso + '-s' && SlotEdit({ iso, kind: 's' })}
            </div>); })}
        </div>))}
      {sec === 'tage' && <div className="hint">Kästchen antippen hakt ab. Titel antippen öffnet das komplette Briefing: Drehanleitung, Shots, Hook pro Plattform, Caption. Extras planst du im Bereich „Extras“ ein. {CYCLE.messung}</div>}
      {sec === 'extras' && <div data-cp-extras>
        <div className="hint">Zusätzlich nach Bedarf, am besten 16 Uhr. Einplanen setzt das Datum und zeigt das Extra im Tagesplan. Antippen öffnet Skript und Details.</div>
        <div className="row wrap">{EXTRA_GROUPS.map(([g, f]) => <Tag key={g} on={grp === g} onClick={() => setGrp(g)}>{g} ({groupPieces(f).length})</Tag>)}</div>
        {(() => { const [g, f] = EXTRA_GROUPS.find(([x]) => x === grp); const list = groupPieces(f); return <>
          <button className="btn btn-sm" style={{ marginTop: 8 }} onClick={() => createExtra(f[0])}>+ Neu: {g}</button>
          {list.length === 0 && <div className="meta" style={{ marginTop: 8 }}>Noch keine Ideen in diesem Format.</div>}
          {list.map(p => { const on = plannedOn(p.id)[0] || ''; return (
            <div key={p.id} data-cp-extra={p.id} className="card slim" style={{ marginTop: 6 }}>
              <div className="hook" onClick={() => gotoContent(p.id)} style={{ cursor: 'pointer' }}>{p.title || '(ohne Titel)'} ›</div>
              <div className="row between" style={{ margin: '4px 0 0', alignItems: 'center' }}>
                <span className="meta">{p.format} · {p.status}</span>
                <select value={on} onChange={(e) => schedule(p.id, e.target.value)} style={{ background: 'var(--panel2)', color: 'var(--text)', border: '1px solid var(--line)', borderRadius: 4, fontSize: 12, padding: '3px 4px' }}>
                  <option value="">Einplanen …</option>
                  {dates.map((d, i) => <option key={d} value={d}>Tag {i + 1} · {wdName(d)} {fmtD(d)}</option>)}
                </select>
              </div>
            </div>); })}
        </>; })()}
      </div>}
      {sec === 'serie' && <div>
        <h2 style={{ margin: '12px 0 4px' }}>Serie 1: {CYCLE.serie.name}</h2>
        <div className="hint">{CYCLE.serie.aufbau}</div>
        {CYCLE.serie.teile.map(([t, u], i) => <div key={i} className="card slim" style={{ marginTop: 6 }}><div className="hook">Teil {i + 1}: {t}</div><div className="meta">{u}</div></div>)}
        <h2 style={{ margin: '12px 0 4px' }}>Hook pro Plattform (Beispiel Teil 1)</h2>
        {CYCLE.serie.hooks.map(([p, h]) => <div key={p} className="card slim" style={{ marginTop: 6 }}><div className="meta">{p}</div><div>{h}</div></div>)}
        <div className="hint">{CYCLE.serie.hinweis}</div>
      </div>}
      {sec === 'formate' && <div><FormatDailyMoves state={state} update={update} />{CYCLE.formate.map(([f, t]) => <div key={f} className="card slim" style={{ marginTop: 6 }}><div className="hook">{f}</div><div className="meta">{t}</div></div>)}</div>}
    </section>
  );
}

/* ---- PRODUKTION: Übersicht (Liste | Board) · Ideen · Skripte · Drehen · Schneiden · Bereit ---- */
function applyPf(list, pf) {
  return list.filter(p => (pf.world === 'Alle' || p.world === pf.world) && (pf.fn === 'Alle' || p.fn === pf.fn) && (pf.prodType === 'Alle' || p.prodType === pf.prodType) && (pf.platform === 'Alle' || p.platforms.includes(pf.platform)) && (pf.format === 'Alle' ? p.format !== 'Spruch' : p.format === pf.format) && (pf.status === 'Alle' || p.status === pf.status) && (!pf.series || pf.series === 'Alle' || p.series === pf.series));
}
function ProduktionView({ state, update, ui, setUi, gotoContent, gotoHooks }) {
  const fileRef = useRef();
  const pf = ui.pf, sec = ui.prodSec;
  const setPf = (patch) => setUi({ pf: { ...pf, ...patch } });
  const all = applyPf(state.content, pf);
  const countOf = (st) => all.filter(p => p.status === st).length;
  const formats = [...new Set(state.content.map(p => p.format).filter(Boolean))].sort();
  const create = () => { const n = newPiece({ world: pf.world === 'OLI' ? 'OLI' : 'JOGA' }); update(s => ({ ...s, content: [...s.content, n] })); gotoContent(n.id); };
  const exportJSON = () => { const a = document.createElement('a'); a.href = 'data:application/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(state.content, null, 1)); a.download = 'joga-content.json'; a.click(); };
  const importJSON = (f) => {
    const rd = new FileReader();
    rd.onload = () => {
      try {
        const arr = JSON.parse(rd.result); if (!Array.isArray(arr)) throw 0;
        update(s => {
          const ids = new Set(s.content.map(c => c.id));
          const add = arr.filter(m => m && m.title).map(m => {
            const piece = !m.world ? migrateOliItem(m, uid()) : normPiece(m);
            if (piece.status === 'Drehbereit' && readinessMissing(piece).length) piece.status = 'Skript fertig'; // kein unvollständiges Piece auf Drehbereit
            return ids.has(piece.id) ? { ...piece, id: uid() } : piece;
          });
          return { ...s, content: [...s.content, ...add] };
        });
      } catch { alert('Datei ist kein JSON-Array mit Content-Pieces.'); }
    };
    rd.readAsText(f);
  };
  const sel = (label, val, key, opts) => <Field label={label}><select value={val} onChange={e => setPf({ [key]: e.target.value })}><option>Alle</option>{opts.map(o => <option key={o}>{o}</option>)}</select></Field>;
  const stageList = (st) => all.filter(p => p.status === st).sort(byDate);
  const setStatus = (id, st) => update(s => ({ ...s, content: s.content.map(c => c.id === id ? { ...c, status: st, updated: todayISO() } : c) }));
  const focus = ui.focusId ? state.content.find(c => c.id === ui.focusId) : null;
  const today = todayISO();
  return (
    <section>
      <header className="head"><h1>Produktion</h1><Btn kind="primary" onClick={create}>+ Piece</Btn></header>
      {(() => {
        const key = (c) => (c.title || '').trim().toLowerCase();
        const todo = state.content.filter(c => c.format === 'Kachel' && TILE_DATA[key(c)] && TILE_DATA[key(c)].caption && TILE_DATA[key(c)].caption !== c.caption && (!c.caption || c.caption === OLD_TILE_CAPTIONS[key(c)]));
        if (!todo.length) return null;
        const apply = () => { if (!confirm(todo.length + ' Kachel-Captions durch die neuen Vorlagen ersetzen? Selbst geänderte Captions bleiben unangetastet.')) return; const ids = new Set(todo.map(c => c.id)); update(s => ({ ...s, content: s.content.map(c => ids.has(c.id) ? { ...c, caption: TILE_DATA[key(c)].caption, updated: todayISO() } : c) })); };
        return <div className="row wrap" data-tile-bulk style={{ alignItems: 'center', marginBottom: 8 }}><Btn small onClick={apply}>Alle {todo.length} neuen Kachel-Captions einsetzen</Btn><span className="meta">Nur Kacheln mit altem Entwurf oder leerer Caption.</span></div>;
      })()}
      <div className="row wrap" data-prod-nav>
        <Tag on={sec === 'uebersicht'} onClick={() => setUi({ prodSec: 'uebersicht', focusId: null })}>ÜBERSICHT</Tag>
        {STAGES.map(([k, label, st]) => <Tag key={k} on={sec === k} onClick={() => setUi({ prodSec: k, focusId: null })}>{label} {countOf(st)}</Tag>)}
      </div>
      <div className="row wrap" data-world-filter>{['Alle', ...WORLDS].map(w => <Tag key={w} on={pf.world === w} onClick={() => setPf({ world: w })}>{w}</Tag>)}</div>
      <div className="row wrap">{['Alle', ...TYPES].map(t => <Tag key={t} on={pf.fn === t} onClick={() => setPf({ fn: t })}>{t}</Tag>)}</div>
      <div className="row wrap" data-series-filter><span className="meta">Serie</span>{['Alle', SERIES_DARK, SERIES_SEASONAL].map(x => <Tag key={x} on={(pf.series || 'Alle') === x} onClick={() => setPf({ series: x })}>{x}</Tag>)}</div>
      {pf.series === SERIES_DARK && (() => { const sp = state.content.filter(c => c.series === SERIES_DARK); const pool = sp.filter(c => c.id !== 'v23-herbst-4tipps'); const slot = pool.filter(c => SERIES_SLOTS.includes(c.publishDate)).length; return <div className="hint" data-series-count>Pool {pool.length} von 28 (ohne Pilot) · terminiert {pool.filter(c => c.publishDate).length} · Serien-Slots Di/Do/Sa belegt {slot} von {SERIES_SLOTS.length}</div>; })()}
      <div className="grid2">
        {sel('Produktionsart', pf.prodType, 'prodType', PROD_TYPES)}
        {sel('Plattform', pf.platform, 'platform', PLATFORMS)}
        <Field label="Format"><select value={pf.format} onChange={e => setPf({ format: e.target.value })}>
          <option value="Alle">Alle ({state.content.length})</option>
          {[...FORMAT_GROUPS.map(([g]) => g), 'Weitere'].map(g => {
            const items = formats.filter(f => formatGroupOf(f) === g).map(f => [f, state.content.filter(c => c.format === f).length]).sort((x, y) => y[1] - x[1]);
            return items.length ? <optgroup key={g} label={g}>{items.map(([f, n]) => <option key={f} value={f}>{f} ({n})</option>)}</optgroup> : null;
          })}
        </select></Field>
        {sec === 'uebersicht' && sel('Status', pf.status, 'status', C_STATUS)}
      </div>

      {sec === 'uebersicht' && <>
        <div className="row wrap"><Tag on={ui.prodView === 'liste'} onClick={() => setUi({ prodView: 'liste' })}>Liste</Tag><Tag on={ui.prodView === 'board'} onClick={() => setUi({ prodView: 'board' })}>Board</Tag></div>
        {ui.prodView === 'board' ? <Board state={state} update={update} /> : <>
          <div className="stats" data-stage-counts style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
            {STAGES.map(([k, label, st]) => <div key={k} onClick={() => setUi({ prodSec: k, focusId: null })} style={{ cursor: 'pointer' }}><b>{countOf(st)}</b><small>{label}</small></div>)}
            <div><b>{countOf('Gepostet')}</b><small>GEPOSTET</small></div>
          </div>
          <p className="hint" data-count>{all.length} von {state.content.length} Pieces</p>
          <ul className="list">{all.slice().sort(byDate).map(p => <PieceRow key={p.id} p={p} onOpen={gotoContent} today={today} />)}</ul>
          {all.length === 0 && <p className="empty">Keine Pieces mit diesen Filtern.</p>}
          <div className="row end">
            <Btn small onClick={() => fileRef.current.click()}>JSON importieren</Btn><Btn small onClick={exportJSON}>JSON exportieren</Btn>
            <input ref={fileRef} type="file" accept="application/json" hidden onChange={e => e.target.files[0] && importJSON(e.target.files[0])} />
          </div>
        </>}
      </>}

      {['ideen', 'skripte', 'schneiden', 'bereit'].includes(sec) && (() => { const st = STAGES.find(x => x[0] === sec)[2], L = stageList(st); return (
        <>
          <p className="hint" data-count>{L.length} Pieces im Status „{st}“{sec === 'bereit' ? '. Gepostete Pieces findest du unter ANALYSE.' : ''}</p>
          <ul className="list">{L.map(p => <PieceRow key={p.id} p={p} onOpen={gotoContent} today={today} actions={sec === 'schneiden' ? <><Btn small kind="primary" onClick={() => setStatus(p.id, 'Geschnitten')}>Als geschnitten markieren</Btn><Btn small onClick={() => gotoContent(p.id)}>Öffnen</Btn></> : null} />)}</ul>
          {L.length === 0 && <p className="empty">Nichts in dieser Phase.</p>}
        </>); })()}

      {sec === 'drehen' && focus && focus.status === 'Drehbereit' && (
        <>
          <div className="row"><Btn small onClick={() => setUi({ focusId: null })}>← Alle Dreh-Karten</Btn></div>
          <ProdCard p={focus} gotoContent={gotoContent} onStatus={setStatus} />
        </>
      )}
      {sec === 'drehen' && focus && focus.status !== 'Drehbereit' && (() => { const nx = STAGES.find(x => x[2] === focus.status); return (
        <div className="sheet" data-focus-done>
          <h2>{focus.title}</h2>
          <p>Status jetzt: <b>{focus.status}</b>.</p>
          <div className="row wrap">
            {nx && <Btn kind="primary" onClick={() => setUi({ prodSec: nx[0], focusId: null })}>Weiter zu {nx[1]}</Btn>}
            <Btn small onClick={() => gotoContent(focus.id)}>Piece öffnen</Btn>
            <Btn small onClick={() => setUi({ focusId: null })}>Alle Dreh-Karten</Btn>
          </div>
        </div>); })()}
      {sec === 'drehen' && !focus && (() => {
        const L = all.filter(p => p.status === 'Drehbereit').sort((a, b) => (a.prodType === 'Neudreh' ? 0 : 1) - (b.prodType === 'Neudreh' ? 0 : 1) || byDate(a, b));
        const neu = L.filter(p => p.prodType === 'Neudreh').length;
        return (
          <>
            <p className="hint" data-count>{neu} Neudrehs · {L.length - neu} Recut/Bestand. „Drehbereit“ ist die Qualitätsfreigabe: Nur vollständige Pieces landen hier.</p>
            {L.length === 0 && <div className="sheet" data-empty>Keine drehbereiten Pieces. Ein Piece wird im Editor auf „Drehbereit“ gesetzt, sobald Hook, Shotlist und Sprechtext vollständig sind.</div>}
            <details className="sheet" data-rules><summary>Produktionsregeln für alle neuen Pieces</summary>
              <ol style={{ margin: '8px 0 0', paddingLeft: 20, lineHeight: 1.5 }}>
                <li>Kein gesprochenes „Heute zeige ich …“.</li>
                <li>Starker Bewegungscontent startet mit Bewegung in Frame 1.</li>
                <li>Humor braucht keine unkontrollierbaren Personen, Tiere oder Ereignisse.</li>
                <li>Kein künstliches Scheitern und kein künstliches „alt spielen“.</li>
                <li>OLI-Haltung kurz, konkret, trocken. Kein Motivationscoach-Ton.</li>
                <li>On-Screen-Hooks ab Frame 1, wenn sie die Idee tragen.</li>
                <li>Jeder Neudreh erhält 3–5 Sekunden sauberen Start und Ende ohne gesprochenen Text als Rohmaterial für spätere Recuts.</li>
                <li>Maximal 5 Hashtags in Captions; den Hook nicht einfach in der Caption wiederholen.</li>
                <li>Für Pieces mit Vorproduktionspflicht alle Dateien vorab fertig exportieren und im Piece auf mindestens „Geschnitten“ setzen.</li>
              </ol>
            </details>
            {L.map((p, i) => <ProdCard key={p.id} p={p} idx={i} gotoContent={gotoContent} onStatus={setStatus} />)}
            <details className="sheet" data-drehplan open={!!ui.dpOpen} onToggle={e => { if (e.target.open !== !!ui.dpOpen) setUi({ dpOpen: e.target.open }); }}><summary>Master-Drehs (Drehplan) und Cuts</summary>
              {ui.dpOpen && <div style={{ overflowX: 'auto' }}><ShootPlanner state={state} update={update} gotoContent={gotoContent} gotoHooks={gotoHooks} /></div>}
            </details>
          </>);
      })()}
    </section>
  );
}

/* ---- ANALYSE: Übersicht · Posts · Muster (nur real eingetragene Daten, rein deskriptiv) ---- */
function perfRows(state, from, to, serOk = () => true) {
  const rows = []; let undated = 0;
  state.content.filter(serOk).forEach(p => p.perf.forEach(e => {
    if (!(Number(e.views) > 0)) return;
    const d = e.date || p.publishDate || '';
    if (!d) { undated++; return; }
    if (d < from || d > to) return;
    rows.push({ p, e, d, world: p.world, fn: p.fn, entry: p.entry, audio: p.audio, prodType: p.prodType, format: p.format || '(ohne Format)', series: p.series || '(ohne Serie)', platform: e.platform, combo: [p.world, p.fn, p.entry, p.audio].join(' · ') });
  }));
  return { rows, undated };
}
// Gewichtete Quote: Σ Zähler / Σ Views, nur über Einträge mit erfasstem Zähler.
const ratioOf = (rows, key) => { const rs = rows.filter(r => r.e[key] !== '' && r.e[key] != null); const v = rs.reduce((a, r) => a + Number(r.e.views), 0); return v > 0 ? rs.reduce((a, r) => a + Number(r.e[key]), 0) / v : null; };
const avgOf = (rows, key) => { const vs = rows.map(r => r.e[key]).filter(x => x !== '' && x != null).map(Number); return vs.length ? vs.reduce((a, b) => a + b, 0) / vs.length : null; };
const medianOf = (rows, key) => { const vs = rows.map(r => Number(r.e[key])).filter(x => !isNaN(x)).sort((a, b) => a - b); if (!vs.length) return null; const m = Math.floor(vs.length / 2); return vs.length % 2 ? vs[m] : (vs[m - 1] + vs[m]) / 2; };
const fmtF = (x, d = 0) => x == null ? '–' : x.toFixed(d).replace('.', ',');
const COLS = [
  ['n', 'Posts', r => r.length],
  ['avgv', 'Ø Views', r => avgOf(r, 'views')],
  ['medv', 'Median Views', r => medianOf(r, 'views')],
  ['fol', 'Follower', r => ratioOf(r, 'newFollowers')],
  ['sav', 'Saves', r => ratioOf(r, 'saves')],
  ['sha', 'Shares', r => ratioOf(r, 'shares')],
  ['com', 'Komm.', r => ratioOf(r, 'comments')],
  ['watch', 'Ø Sek.', r => avgOf(r, 'avgWatch')],
  ['comp', 'Compl. %', r => avgOf(r, 'completion')],
];
const showCol = (k, v) => v == null ? '–' : k === 'n' ? fmtN(v) : (k === 'avgv' || k === 'medv') ? fmtN(Math.round(v)) : k === 'watch' ? fmtF(v, 1) : k === 'comp' ? fmtF(v, 0) : fmtP(v);
const DIMS = [['JOGA vs. OLI', 'world'], ['Funktion (REACH / DO / ME / US)', 'fn'], ['Einstieg', 'entry'], ['Audio', 'audio'], ['Produktionsart', 'prodType'], ['Format', 'format'], ['Serie', 'series'], ['Plattform', 'platform'], ['Kombination (Welt · Funktion · Einstieg · Audio)', 'combo']];
function GroupTable({ title, rows, dim }) {
  const [sortKey, setSortKey] = useState('n');
  const groups = {};
  rows.forEach(r => { (groups[r[dim]] = groups[r[dim]] || []).push(r); });
  const data = Object.keys(groups).map(g => ({ g, vals: Object.fromEntries(COLS.map(([k, , f]) => [k, f(groups[g])])) }));
  data.sort((a, b) => (b.vals[sortKey] ?? -1) - (a.vals[sortKey] ?? -1));
  return (
    <div className="sheet" data-dim={dim}>
      <h2>{title}</h2>
      <div style={{ overflowX: 'auto' }}><table className="tbl">
        <thead><tr><th>Gruppe</th>{COLS.map(([k, l]) => <th key={k} onClick={() => setSortKey(k)} style={{ cursor: 'pointer', color: sortKey === k ? 'var(--accent)' : undefined }}>{l}</th>)}</tr></thead>
        <tbody>{data.map(d => <tr key={d.g}><td>{d.g}{d.vals.n < 3 && <small> *</small>}</td>{COLS.map(([k]) => <td key={k}>{showCol(k, d.vals[k])}</td>)}</tr>)}</tbody>
      </table></div>
    </div>
  );
}
function AnalyseView({ state, update, ui, setUi, gotoContent }) {
  const ar = ui.ar, tab = ui.ana;
  const presets = [{ key: 'plan', label: '7-Wochen-Test', from: PLAN_START, to: PLAN_END }];
  const setRange = (patch) => setUi({ ar: { ...ar, ...patch } });
  const sf = ui.anaSeries || 'Alle'; // Serienfilter: Alle (wie bisher) | Dunkle Jahreszeit | Ohne Serie
  const serOk = (p) => sf === 'Alle' || (sf === 'Ohne Serie' ? !p.series : p.series === sf);
  const { rows, undated } = perfRows(state, ar.from, ar.to, serOk);
  const inRange = state.content.filter(p => p.publishDate >= ar.from && p.publishDate <= ar.to && serOk(p));
  const posted = inRange.filter(p => p.status === 'Gepostet').length;
  const views = rows.reduce((a, r) => a + Number(r.e.views), 0);
  const weekRows = PLAN_WEEKS.map(w => ({ w, rs: rows.filter(r => r.d >= w.start && r.d <= w.end), planned: state.content.filter(p => p.publishDate >= w.start && p.publishDate <= w.end).length })).filter(x => x.w.end >= ar.from && x.w.start <= ar.to);
  return (
    <section>
      <header className="head"><h1>Analyse</h1><span className="meta" data-window>{fmtD(ar.from)}–{fmtD(ar.to)}</span></header>
      <div className="row wrap" data-ana-nav>{[['uebersicht', 'ÜBERSICHT'], ['posts', 'POSTS'], ['muster', 'MUSTER']].map(([k, l]) => <Tag key={k} on={tab === k} onClick={() => setUi({ ana: k })}>{l}</Tag>)}</div>
      <div className="row wrap" data-ana-series><span className="meta">Serie</span>{['Alle', SERIES_DARK, 'Ohne Serie'].map(x => <Tag key={x} on={sf === x} onClick={() => setUi({ anaSeries: x })}>{x}</Tag>)}</div>
      <div className="sheet">
        <div className="row wrap" data-presets>{presets.map(pr => <Tag key={pr.key} on={ar.key === pr.key} onClick={() => setRange({ key: pr.key, from: pr.from, to: pr.to })}>{pr.label}</Tag>)}<Tag on={ar.key === 'custom'} onClick={() => setRange({ key: 'custom' })}>Eigener Zeitraum</Tag></div>
        <div className="grid2" style={{ gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)' }}><Field label="Von"><input style={{ minWidth: 0 }} type="date" value={ar.from} onChange={e => setRange({ key: 'custom', from: e.target.value })} /></Field><Field label="Bis"><input style={{ minWidth: 0 }} type="date" value={ar.to} onChange={e => setRange({ key: 'custom', to: e.target.value })} /></Field></div>
      </div>
      <p className="hint" data-summary>{new Set(rows.map(r => r.p.id)).size} Pieces mit Daten · {rows.length} Messwerte · Σ {fmtN(views)} Views{undated ? ' · ' + undated + ' Messwert(e) ohne Datum nicht eingerechnet' : ''}</p>

      {tab === 'uebersicht' && <>
        <div className="stats" data-kpis style={{ gridTemplateColumns: 'repeat(4,1fr)' }}>
          <div><b>{posted}/{inRange.length}</b><small>gepostet / geplant</small></div>
          <div><b>{fmtP(ratioOf(rows, 'newFollowers'))}</b><small>Follower / Views</small></div>
          <div><b>{fmtP(ratioOf(rows, 'saves'))}</b><small>Saves / Views</small></div>
          <div><b>{fmtP(ratioOf(rows, 'shares'))}</b><small>Shares / Views</small></div>
        </div>
        <div className="sheet" data-weeks><h2>Wochen</h2>
          <div style={{ overflowX: 'auto' }}><table className="tbl">
            <thead><tr><th>Woche</th><th>Geplant</th><th>Messwerte</th><th>Σ Views</th><th>Follower</th><th>Saves</th><th>Shares</th><th>Komm.</th></tr></thead>
            <tbody>{weekRows.map(({ w, rs, planned }) => <tr key={w.n} data-week={w.n}><td>W{w.n}</td><td>{planned}</td><td>{rs.length}</td><td>{rs.length ? fmtN(rs.reduce((a, r) => a + Number(r.e.views), 0)) : '–'}</td><td>{fmtP(ratioOf(rs, 'newFollowers'))}</td><td>{fmtP(ratioOf(rs, 'saves'))}</td><td>{fmtP(ratioOf(rs, 'shares'))}</td><td>{fmtP(ratioOf(rs, 'comments'))}</td></tr>)}</tbody>
          </table></div>
        </div>
        <details className="sheet" data-review><summary>Wochenreview (bisheriges Review, alle Daten erhalten)</summary><div style={{ overflowX: 'auto' }}><Review state={state} update={update} /></div></details>
      </>}

      {tab === 'posts' && (() => {
        // Gepostet, aber noch ohne Messwerte: hier beginnt die Kette Veröffentlichung → Analyse (sonst gäbe es keinen Weg zu den ersten Daten).
        const missing = state.content.filter(p => p.status === 'Gepostet' && !p.perf.some(e => Number(e.views) > 0) && (!p.publishDate || (p.publishDate >= ar.from && p.publishDate <= ar.to))).sort(byDate);
        return missing.length ? (
          <div className="sheet" data-missing-data><h2>Gepostet, noch ohne Daten ({missing.length})</h2>
            {missing.map(p => <div key={p.id} data-missing-row className="row between" onClick={() => gotoContent(p.id)} style={{ cursor: 'pointer', margin: '8px 0', ...WRAP }}>
              <span style={{ minWidth: 0 }}><WorldBadge w={p.world} /> {p.title}</span><span className="meta" style={{ flex: 'none' }}>{p.publishDate ? wdName(p.publishDate) + ' ' + fmtD(p.publishDate) : ''} · Daten eintragen ›</span>
            </div>)}
          </div>) : null;
      })()}
      {tab === 'posts' && (rows.length === 0 ? <p className="empty" data-empty>Noch keine Messwerte im Zeitraum. Trag Performance im Content-Piece ein (Schritt 6 · Ergebnis).</p>
        : <div className="sheet" data-posts><h2>Einzelperformance</h2><div style={{ overflowX: 'auto' }}><table className="tbl">
          <thead><tr><th>Datum</th><th>Piece</th><th>Plattform</th><th>Views</th><th>Follower</th><th>Saves</th><th>Shares</th><th>Komm.</th></tr></thead>
          <tbody>{rows.slice().sort((a, b) => a.d.localeCompare(b.d)).map(r => <tr key={r.e.id} data-post onClick={() => gotoContent(r.p.id)} style={{ cursor: 'pointer' }}><td>{fmtD(r.d)}</td><td>{r.p.title || '(ohne Titel)'}</td><td>{r.e.platform}</td><td>{fmtN(r.e.views)}</td><td>{fmtP(pct(r.e.newFollowers, r.e.views))}</td><td>{fmtP(pct(r.e.saves, r.e.views))}</td><td>{fmtP(pct(r.e.shares, r.e.views))}</td><td>{fmtP(pct(r.e.comments, r.e.views))}</td></tr>)}</tbody>
        </table></div></div>)}

      {tab === 'muster' && <>
        <p className="hint">Quoten = Σ Zähler / Σ Views, nur über Einträge mit erfasstem Zähler. * = weniger als 3 Posts: Unterschiede können Zufall sein. Die App benennt bewusst keinen Gewinner.</p>
        {rows.length === 0 ? <p className="empty" data-empty>Noch keine Messwerte im Zeitraum.</p> : DIMS.map(([t, d]) => <GroupTable key={d} title={t} rows={rows} dim={d} />)}
      </>}
    </section>
  );
}

/* ---- DAILY MOVES als Format unter Content → Formate (gleiche Komponente wie zuvor in der Bibliothek, keine Kopie) ---- */
function FormatDailyMoves({ state, update }) {
  const [open, setOpen] = useState(false);
  const c = DM.counts(DM.normalizeState(state.dailyMoves));
  const n = c.Offen + c.Gedreht + c.Veröffentlicht;
  return (
    <div data-format-daily>
      <div className="card slim" style={{ marginTop: 6 }}>
        <button type="button" data-format-daily-toggle aria-expanded={open} onClick={() => setOpen(!open)} style={{ all: 'unset', cursor: 'pointer', display: 'block', width: '100%' }}>
          <div className="hook">DAILY MOVES {open ? '▾' : '▸'}</div>
          {!open && <div className="meta">Dauerhafte Serie: {n} Routinen, je 5 Bewegungen à 60 Sek., mit Drehskript. Offen {c.Offen} · Gedreht {c.Gedreht} · Veröffentlicht {c.Veröffentlicht}.</div>}
        </button>
      </div>
      {open && <DailyMoves state={state} update={update} />}
    </div>
  );
}
/* ---- Bibliothek (Utility, kein Haupttab): Hooks und Moves ---- */
function BibliothekView({ state, update, sub, setSub, hookCtx, setHookCtx, onClose }) {
  return (
    <section>
      <header className="head"><h1>Bibliothek</h1><Btn small onClick={onClose}>Schließen</Btn></header>
      <div className="row wrap" data-lib-nav><Tag on={sub === 'hooks'} onClick={() => setSub('hooks')}>Hooks</Tag><Tag on={sub === 'moves'} onClick={() => setSub('moves')}>Moves</Tag></div>
      {sub === 'hooks' ? <Hooks state={state} update={update} ctx={hookCtx} setCtx={setHookCtx} /> : <Library state={state} update={update} />}
    </section>
  );
}

/* ---------- Drehplan ---------- */
const CUT_STATUS = ['geplant', 'gedreht', 'gepostet'];
// Vorschläge für Schnitte. Vorausgewählt: 1 Routine, 1 JOGA-Minute, 1 REACH-Version. Der Rest ist Angebot.
function proposeCuts(shoot, date) {
  const ms = shoot.moves, T = shoot.theme;
  const cuts = [
    { id: uid(), kind: 'Routine', type: 'DO', title: `Routine – ${T}`, moves: ms, date, on: true, why: 'Das Format mit der höchsten Save-Rate.' },
    { id: uid(), kind: 'REACH-Version', type: 'REACH', title: `${ms.length} Moves, damit du mit 70 noch ${SKILLS.includes(T) ? T : '…'}`, moves: ms, date: addDays(date, 1), on: true, why: 'Gleicher Dreh, Versprechens-Hook. Holt neue Leute.' },
  ];
  const pairs = []; for (let i = 0; i < ms.length; i += 2) pairs.push(ms.slice(i, i + 2));
  pairs.slice(0, 3).forEach((p, i) => cuts.push({ id: uid(), kind: '1 Minute JOGA', type: 'DO', title: `1 MINUTE JOGA – ${T.toUpperCase()}`, moves: p, date: addDays(date, i + 2), on: i === 0, why: i === 0 ? 'Die stärksten 1–2 Moves. Nur wenn sie allein tragen.' : 'Nur, wenn diese Moves eine eigene Minute wert sind.' }));
  if (shoot.goal === 'US') cuts.push({ id: uid(), kind: 'US-Frage', type: 'US', title: shoot.usQ || US_QUESTIONS[0], moves: ms.slice(0, 2), date: addDays(date, 3), on: true, why: 'Bewegung im Hintergrund, Frage im Vordergrund.' });
  cuts.push({ id: uid(), kind: 'Recut', type: 'REACH', title: 'Recut – andere Hook', moves: ms, date: addDays(date, 7), on: false, why: 'Eine Woche später, neue Hook, gleicher Schnitt. Reposts haben bei dir funktioniert.' });
  return cuts;
}

function ShootPlanner({ state, update, gotoHooks, gotoContent }) {
  const [draft, setDraft] = useState(null);
  const startDraft = () => setDraft({ id: uid(), theme: SKILLS[0], goal: 'DO', usQ: US_QUESTIONS[0], date: addDays(todayISO(), 1), moves: [], cuts: null });
  const fits = (m, theme) => m.skill === theme || m.area === theme || (m.benefit || '').toLowerCase().includes(theme.toLowerCase());
  const suggest = (theme, n = 5) => {
    const pool = state.moves.filter(m => m.src !== '22 Flows');
    const prim = pool.filter(m => fits(m, theme));
    const rest = pool.filter(m => !prim.includes(m));
    const pick = (arr, k) => arr.slice().sort(() => Math.random() - 0.5).slice(0, k);
    return [...pick(prim, Math.min(n, prim.length)), ...pick(rest, n - Math.min(n, prim.length))].map(m => m.id);
  };
  const toggle = (id) => setDraft(d => ({ ...d, moves: d.moves.includes(id) ? d.moves.filter(x => x !== id) : d.moves.length < 5 ? [...d.moves, id] : d.moves }));
  const propose = () => setDraft(d => ({ ...d, cuts: proposeCuts(d, d.date) }));
  const commit = () => { const cuts = draft.cuts.filter(c => c.on).map(({ on, why, ...c }) => ({ ...c, status: 'geplant', reelId: '' })); const { cuts: _c, ...rest } = draft; update(s => ({ ...s, shoots: [...s.shoots, { ...rest, cuts, created: todayISO() }] })); setDraft(null); };
  const setCut = (sid, cid, patch) => update(s => ({ ...s, shoots: s.shoots.map(sh => sh.id !== sid ? sh : { ...sh, cuts: sh.cuts.map(c => c.id === cid ? { ...c, ...patch } : c) }) }));
  const delShoot = (sid) => { if (confirm('Dreh und alle Schnitte löschen?')) update(s => ({ ...s, shoots: s.shoots.filter(x => x.id !== sid), content: s.content.map(p => p.shootId === sid ? { ...p, shootId: '', cutId: '' } : p) })); };
  const contentOf = (id) => id ? state.content.find(p => p.id === id) : null;
  const effStatus = (c) => { const p = contentOf(c.contentId); if (!p) return c.status; return p.status === 'Gepostet' ? 'gepostet' : (p.status === 'Gedreht' || p.status === 'Geschnitten') ? 'gedreht' : 'geplant'; };
  const CUT_FORMAT = { 'Routine': 'Routine / 1 Minute JOGA', '1 Minute JOGA': 'Routine / 1 Minute JOGA' };
  const toContent = (sh, c) => {
    const fmt = CUT_FORMAT[c.kind] || c.kind, r = ruleFor(fmt);
    const piece = newPiece({ world: 'JOGA', fn: c.type, format: fmt, title: c.title, hook: c.hook || c.title, status: c.status === 'gepostet' ? 'Gepostet' : c.status === 'gedreht' ? 'Gedreht' : 'Idee', prodType: c.kind === 'Recut' ? 'Recut' : 'Neudreh', entry: r ? r.entry : (c.kind === 'US-Frage' ? 'Text first' : 'Move first'), audio: r ? r.audio : 'Silent/Musik', moveIds: c.moves, shootId: sh.id, cutId: c.id, publishDate: c.date });
    update(s => ({ ...s, content: [...s.content, piece], shoots: s.shoots.map(x => x.id !== sh.id ? x : { ...x, cuts: x.cuts.map(k => k.id === c.id ? { ...k, contentId: piece.id } : k) }) }));
  };
  const newFromShoot = (sh) => { const piece = newPiece({ world: 'JOGA', fn: sh.goal || 'DO', shootId: sh.id, moveIds: sh.moves, prodType: 'Bestand', status: 'Idee', publishDate: '' }); update(s => ({ ...s, content: [...s.content, piece] })); gotoContent(piece.id); };
  const toBoard = (sh, c) => { const rid = uid(); const orig = c.kind === 'Recut' ? (sh.cuts.find(x => x.kind === 'Routine')?.reelId || '') : ''; update(s => ({ ...s, reels: [...s.reels, { id: rid, date: c.date, type: c.type, hook: c.hook || c.title, len: '', recutOf: orig, views: '', v3: '', saves: '', reacts: '', shares: '', comments: '', followers: '', notes: '' }], shoots: s.shoots.map(x => x.id !== sh.id ? x : { ...x, cuts: x.cuts.map(y => y.id === c.id ? { ...y, status: 'gepostet', reelId: rid } : y) }) })); };
  const mv = (id) => state.moves.find(m => m.id === id);
  const shoots = state.shoots.slice().sort((a, b) => b.date.localeCompare(a.date));
  const week = useMemo(() => { const days = Array.from({ length: 7 }, (_, i) => addDays(todayISO(), i)); return days.map(d => ({ d, cuts: state.shoots.flatMap(sh => sh.cuts.filter(c => c.date === d).map(c => ({ ...c, status: effStatus(c), sh }))) })); }, [state.shoots, state.content]);
  return (
    <section>
      <header className="head"><h1>Drehplan</h1><Btn kind="primary" onClick={startDraft}>+ Dreh</Btn></header>
      <p className="hint">Ein Dreh = Thema + Hauptziel + bis zu 5 Moves. Die App schlägt Schnitte vor, du wählst aus. Richtwert: 1 Routine, 1 JOGA-Minute, 1 REACH-Version.</p>
      {draft && (
        <div className="sheet">
          <div className="grid2">
            <Field label="Thema (Fähigkeit zuerst)"><select value={draft.theme} onChange={e => setDraft(d => ({ ...d, theme: e.target.value, moves: [], cuts: null }))}>
              <optgroup label="Fähigkeit / Alltagsziel">{SKILLS.map(a => <option key={a}>{a}</option>)}</optgroup>
              <optgroup label="Situation">{SITUATIONS.map(a => <option key={a}>{a}</option>)}</optgroup>
              <optgroup label="Körperbereich">{AREAS.map(a => <option key={a}>{a}</option>)}</optgroup>
            </select></Field>
            <Field label="Hauptziel des Drehs"><select value={draft.goal} onChange={e => setDraft(d => ({ ...d, goal: e.target.value, cuts: null }))}>{TYPES.map(t => <option key={t} value={t}>{t} – {TYPE_INFO[t]}</option>)}</select></Field>
          </div>
          <Field label="Erstes Reel am"><input type="date" value={draft.date} onChange={e => setDraft(d => ({ ...d, date: e.target.value, cuts: null }))} /></Field>
          {draft.goal === 'US' && <Field label="US-Frage"><select value={draft.usQ} onChange={e => setDraft(d => ({ ...d, usQ: e.target.value, cuts: null }))}>{US_QUESTIONS.map(q => <option key={q}>{q}</option>)}</select></Field>}
          <div className="row"><Btn small onClick={() => setDraft(d => ({ ...d, moves: suggest(d.theme) }))}>5 Moves vorschlagen</Btn><span className="meta">{draft.moves.length}/5 gewählt</span></div>
          <ul className="picklist">
            {[...draft.moves.map(mv).filter(Boolean), ...state.moves.filter(m => m.src !== '22 Flows' && !draft.moves.includes(m.id) && fits(m, draft.theme)), ...state.moves.filter(m => m.src !== '22 Flows' && !draft.moves.includes(m.id) && !fits(m, draft.theme))].map(m => (
              <li key={m.id} className={draft.moves.includes(m.id) ? 'on' : ''} onClick={() => toggle(m.id)}>
                <span className="order">{draft.moves.includes(m.id) ? draft.moves.indexOf(m.id) + 1 : ''}</span>
                <span>{m.title}<small> {m.area}{m.len ? ' · ' + m.len : ''}</small></span>
              </li>
            ))}
          </ul>
          {draft.cuts && (
            <div className="proposals">
              <p className="hint">Vorschläge. Du entscheidest, was stark genug ist – lieber drei gute als fünf.</p>
              {draft.cuts.map(c => (
                <label key={c.id} className={`proposal ${c.on ? 'on' : ''}`}>
                  <input type="checkbox" checked={c.on} onChange={() => setDraft(d => ({ ...d, cuts: d.cuts.map(x => x.id === c.id ? { ...x, on: !x.on } : x) }))} />
                  <div><div><span className={`type type-${c.type}`}>{c.type}</span> <b>{c.kind}</b> <span className="meta">{fmtD(c.date)}</span></div>
                    <div className="meta">{c.moves.map(mv).filter(Boolean).map(m => m.title).join(' + ')}</div>
                    <div className="why">{c.why}</div></div>
                </label>
              ))}
            </div>
          )}
          <div className="row end">
            <Btn onClick={() => setDraft(null)}>Abbrechen</Btn>
            {!draft.cuts ? <Btn kind="primary" disabled={draft.moves.length < 2} onClick={propose}>Schnitte vorschlagen</Btn>
              : <Btn kind="primary" disabled={!draft.cuts.some(c => c.on)} onClick={commit}>{draft.cuts.filter(c => c.on).length} Schnitte anlegen</Btn>}
          </div>
        </div>
      )}
      <div className="week">
        {week.map(({ d, cuts }) => (
          <div key={d} className={`day ${cuts.length ? '' : 'free'}`}>
            <div className="dlabel">{['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'][new Date(d + 'T00:00:00').getDay()]} {fmtD(d)}</div>
            {cuts.length ? cuts.map(c => <div key={c.id} className={`chip ${c.status}`}>{c.kind}</div>) : <div className="chip none">frei</div>}
          </div>
        ))}
      </div>
      {shoots.length === 0 && !draft && <p className="empty">Noch kein Dreh geplant. Leg den ersten an – Test 1 startet am {fmtD(state.goals.start)}.</p>}
      {shoots.map(sh => (
        <div key={sh.id} className="sheet">
          <div className="row between"><h2>{sh.theme} <small>ab {fmtD(sh.date)}{sh.goal ? ' · Ziel ' + sh.goal : ''}</small></h2><Btn small onClick={() => delShoot(sh.id)}>Löschen</Btn></div>
          <div className="meta">Moves: {sh.moves.map(mv).filter(Boolean).map(m => m.title).join(' · ')}</div>
          <ul className="cuts">
            {sh.cuts.map(c => (
              <li key={c.id} className={c.status}>
                <div className="row between">
                  <div><span className={`type type-${c.type}`}>{c.type}</span> <b>{c.kind}</b> <span className="meta">{fmtD(c.date)}</span></div>
                  {contentOf(c.contentId) ? <span className="meta" data-linked>Content: {contentOf(c.contentId).status}</span>
                    : <select value={c.status} onChange={e => setCut(sh.id, c.id, { status: e.target.value })}>{CUT_STATUS.map(s => <option key={s}>{s}</option>)}</select>}
                </div>
                <div className="meta">{c.moves.map(mv).filter(Boolean).map(m => m.title).join(' + ')}</div>
                <input value={c.hook || ''} placeholder={c.title} onChange={e => setCut(sh.id, c.id, { hook: e.target.value })} />
                <div className="row end">
                  <Btn small onClick={() => gotoHooks({ typ: c.type, thema: sh.theme, moves: c.moves.map(mv).filter(Boolean).map(m => m.title).join(', '), cutRef: { sid: sh.id, cid: c.id } })}>Hook-Impulse</Btn>
                  {contentOf(c.contentId) ? <Btn small onClick={() => gotoContent(c.contentId)}>Content öffnen</Btn> : <Btn small onClick={() => toContent(sh, c)}>→ Content</Btn>}
                  {c.reelId ? <span className="meta">im Board</span> : <Btn small kind="primary" onClick={() => toBoard(sh, c)}>Ins Board</Btn>}
                </div>
              </li>
            ))}
          </ul>
          {(() => { const extra = state.content.filter(p => p.shootId === sh.id && !sh.cuts.some(c => c.contentId === p.id)); return (
            <div data-master-pieces>
              {extra.length > 0 && <div className="meta" style={{ marginTop: 8 }}>Weitere Pieces aus diesem Master</div>}
              {extra.map(p => <div key={p.id} className="row between"><span><WorldBadge w={p.world} /> <b>{p.title || '(ohne Titel)'}</b> <span className="meta">{p.format || p.fn} · {p.status}</span></span><Btn small onClick={() => gotoContent(p.id)}>Öffnen</Btn></div>)}
              <div className="row"><Btn small onClick={() => newFromShoot(sh)}>+ Piece aus diesem Dreh</Btn></div>
            </div>); })()}
        </div>
      ))}
    </section>
  );
}

/* ---------- Hooks ---------- */
function Hooks({ state, update, ctx, setCtx }) {
  const [typ, setTyp] = useState(ctx?.typ || 'DO');
  const [thema, setThema] = useState(ctx?.thema || AREAS[0]);
  const [moves, setMoves] = useState(ctx?.moves || '');
  const [notiz, setNotiz] = useState('');
  const [roll, setRoll] = useState(0);
  const [ki, setKi] = useState({ lines: [], loading: false, err: '' });
  useEffect(() => { if (ctx) { setTyp(ctx.typ); setThema(ctx.thema); setMoves(ctx.moves || ''); } }, [ctx]);
  const pats = PATTERNS[typ];
  const pat = pats[roll % pats.length];
  const ask = async (type) => { setKi({ lines: [], loading: true, err: '' }); try { const lines = await api.ki(type, { typ, thema, moves, notiz }); setKi({ lines, loading: false, err: '' }); } catch (e) { setKi({ lines: [], loading: false, err: e.message }); } };
  const keep = (line) => update(s => ({ ...s, hookNotes: [{ id: uid(), line, typ, thema, date: todayISO() }, ...s.hookNotes].slice(0, 200) }));
  const useForCut = (line) => { if (!ctx?.cutRef) return; update(s => ({ ...s, shoots: s.shoots.map(sh => sh.id !== ctx.cutRef.sid ? sh : { ...sh, cuts: sh.cuts.map(c => c.id === ctx.cutRef.cid ? { ...c, hook: line } : c) }) })); setCtx(null); };
  return (
    <section>
      <header className="head"><h1>Hooks</h1><span className="meta">Rohmaterial. Die Zeile schreibst du.</span></header>
      <div className="row wrap">{TYPES.map(t => <Tag key={t} on={typ === t} onClick={() => { setTyp(t); setRoll(0); }}>{t}</Tag>)}</div>
      <p className="hint">{TYPE_INFO[typ]}. Gemessen an: {TYPE_METRIC[typ] === 'saves' ? 'Saves' : TYPE_METRIC[typ] === 'followers' ? 'Follower' : 'Kommentare'}.</p>
      <div className="grid2">
        <Field label="Thema"><select value={thema} onChange={e => setThema(e.target.value)}>{[...SKILLS, ...SITUATIONS, ...AREAS].map(a => <option key={a}>{a}</option>)}</select></Field>
        <Field label="Moves im Video"><input value={moves} onChange={e => setMoves(e.target.value)} placeholder="optional" /></Field>
      </div>
      <div className="pattern">
        <div className="meta">Muster {roll % pats.length + 1}/{pats.length} · {pat.name}</div>
        <div className="form">{pat.form}</div>
        <div className="ex">Belegt: {pat.ex}</div>
        <div className="row"><Btn small onClick={() => setRoll(r => r + 1)}>Nächstes Muster</Btn><Btn small onClick={() => keep(pat.form.replace('[NUTZEN]', thema.toUpperCase()).replace('[SITUATION]', thema.toUpperCase()))}>Als Notiz merken</Btn></div>
      </div>
      <Field label="Notiz für die KI (optional)"><input value={notiz} onChange={e => setNotiz(e.target.value)} placeholder="z. B. heute steif, Wohnzimmer, Regen" /></Field>
      <div className="row">
        <Btn kind="primary" onClick={() => ask('hookImpuls')} disabled={ki.loading}>{ki.loading ? 'Denkt …' : 'KI-Impulse'}</Btn>
        {typ === 'DO' && <Btn onClick={() => ask('minuteTitel')} disabled={ki.loading}>Minuten-Titel</Btn>}
      </div>
      {ki.err && <div className="warn">{ki.err}</div>}
      {ki.lines.length > 0 && (
        <ul className="impulses">{ki.lines.map((l, i) => (
          <li key={i}><span>{l}</span><div className="row">{ctx?.cutRef && <Btn small kind="primary" onClick={() => useForCut(l)}>Für Schnitt</Btn>}<Btn small onClick={() => keep(l)}>Merken</Btn></div></li>
        ))}</ul>
      )}
      {state.hookNotes.length > 0 && (
        <details className="sheet" open><summary>Gemerkt ({state.hookNotes.length})</summary>
          <ul className="notes-list">{state.hookNotes.map(n => (
            <li key={n.id}><span className={`type type-${n.typ}`}>{n.typ}</span> {n.line} <small>{n.thema}</small><button className="x" onClick={() => update(s => ({ ...s, hookNotes: s.hookNotes.filter(x => x.id !== n.id) }))}>×</button></li>
          ))}</ul>
        </details>
      )}
    </section>
  );
}

/* ---------- App ---------- */
// ---------- Speicherstatus, Warnungen und Speicheranzeige (Schritt A) ----------
const SYNC_LABEL = { 'lädt': 'lädt …', gespeichert: 'gespeichert', speichert: 'Speicherung läuft', ausstehend: 'nicht gespeichert', fehler: 'Speicherfehler', konflikt: 'Konflikt', 'zugroß': 'nicht gespeichert: zu groß', PIN: 'PIN', kopiert: 'kopiert …', veraltet: 'Tab veraltet' };
const syncTime = (iso) => iso ? new Date(iso).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '–';
const AREA_NAMES = { content: 'Content-Pieces', werkstatt: 'Stundenwerkstatt', dailyMoves: 'DAILY MOVES: Produktionsstatus', labEngineRuns: 'LAB: volle Laufdetails (40)', labRunIndex: 'LAB: Laufindex', labFeedback: 'LAB: Bewertungen', labIdeas: 'LAB: Ideen', labReview: 'LAB: Freigaben Bewegungen', labLibReview: 'LAB: Freigaben Bibliothek', labEdgeReview: 'LAB: Übergänge', labUsage: 'LAB: Kostenprotokoll', labConcepts: 'LAB: Content-Konzepte (volle Details)', labConceptIndex: 'LAB: Konzeptindex', labMoveSnaps: 'LAB: Bewegungs-Snapshots', moves: 'Moves', oliContent: 'Oli-Content', reels: 'Reels', reviews: 'Reviews', shoots: 'Drehs' };
function SyncBanner({ s, open, setOpen }) {
  const { sync, info } = s; const err = info.error, cf = info.conflict, loc = info.local, sz = info.sizes;
  const [rep, setRep] = useState(null), [srv, setSrv] = useState(null), [busy, setBusy] = useState(false), [ow, setOw] = useState(false);
  const measure = async () => { setRep(SYNC.sizeReport(s.stateRef.current)); setBusy(true); try { setSrv(await s.measure()); } catch (e) { setSrv({ error: e.message }); } setBusy(false); };
  useEffect(() => { if (open) measure(); }, [open]);
  const bar = (n, L) => { const pct = Math.min(100, Math.round(n / L.max * 100)); const lv = SYNC.level(n, L); return <span style={{ display: 'inline-block', width: 90, height: 8, background: 'var(--line)', borderRadius: 4, verticalAlign: 'middle', marginLeft: 6 }}><span style={{ display: 'block', width: pct + '%', height: 8, borderRadius: 4, background: lv === 'ok' ? 'var(--ok)' : lv === 'warnung' ? 'var(--warn)' : 'var(--bad)' }} /></span>; };
  const Bt = ({ onClick, children, primary }) => <button className={'btn btn-sm' + (primary ? ' primary' : '')} onClick={onClick} style={{ marginRight: 6, marginTop: 6 }}>{children}</button>;
  const warnSize = sz && sz.level && sz.level !== 'ok';
  const ceOpen = s.ceSum && (!s.ceSum.allSaved || s.ceSum.localError);
  const show = open || ow || ceOpen || info.restoreLock || info.backupError || sync === 'veraltet' || ['fehler', 'konflikt', 'zugroß', 'PIN', 'speichert'].includes(sync) && (ow || sync !== 'speichert') || (loc && !loc.ok) || warnSize || info.loadNote;
  if (!show) return null;
  const tone = sync === 'konflikt' || sync === 'veraltet' ? 'tone-conflict' : sync === 'zugroß' || (loc && !loc.ok) || sync === 'fehler' || sync === 'PIN' ? 'tone-bad' : warnSize || info.backupError ? 'tone-warn' : '';
  return <div data-sync-banner className={'syncbar ' + tone}>
    {sync === 'konflikt' && <div data-sync-conflict><b>Konflikt – nichts überschrieben.</b> {cf && cf.server ? 'Auf dem Server liegt inzwischen ein anderer Stand (Revision ' + cf.server.rev + ', ' + syncTime(cf.server.savedAt) + (cf.server.client ? ', ' + cf.server.client : '') + '). ' : (cf && cf.msg ? cf.msg + ' ' : '')}{cf && cf.server && /^Wiederherstellung/.test(cf.server.client || '') ? <span data-sync-restored>Auf dem Server wurde ein Backup wiederhergestellt. Für die Weiterarbeit gilt in der Regel der wiederhergestellte Serverstand. </span> : null}Deine Änderungen hier sind noch nicht gespeichert und bleiben erhalten, auch nach Neuladen. Bitte zuerst den Arbeitsstand sichern, dann entscheiden.
      <div><Bt primary onClick={s.downloadWork}>Arbeitsstand herunterladen{info.downloadedAt ? ' ✓' : ''}</Bt><Bt onClick={s.takeServer}>Serverstand laden (meine Änderungen verwerfen)</Bt><Bt onClick={() => setOw(true)}>Meinen Stand trotzdem speichern …</Bt></div></div>}
    {ow && <OverwriteDialog s={s} onClose={() => setOw(false)} />}
    {sync === 'veraltet' && <div data-sync-stale><b>Dieser Tab ist veraltet – hier wird nichts mehr gespeichert.</b> {(info.stale || {}).why} Der neuere Stand bleibt unverändert.{s.pending ? ' Änderungen aus diesem Tab sind nicht gespeichert; bitte zuerst herunterladen.' : ''}
      <div><Bt primary onClick={s.downloadWork}>Arbeitsstand dieses Tabs herunterladen{info.downloadedAt ? ' ✓' : ''}</Bt><Bt onClick={() => { if (!s.pending || window.confirm('Tab neu laden? Die nicht gespeicherten Änderungen dieses Tabs gehen verloren.' + (info.downloadedAt ? '' : '\n\nDu hast sie noch nicht heruntergeladen.'))) { s.pending = false; window.__jogaSkipLeave = true; location.reload(); } }}>Tab neu laden</Bt></div></div>}
    {sync === 'fehler' && err && <div data-sync-error><b>Nicht gespeichert.</b> {err.msg}{err.retryAt ? ' Nächster automatischer Versuch um ' + new Date(err.retryAt).toLocaleTimeString('de-DE') + '.' : ''} Deine Änderungen bleiben in diesem Browser erhalten.
      <div><Bt primary onClick={s.retrySave}>Jetzt erneut versuchen</Bt><Bt onClick={s.downloadWork}>Arbeitsstand herunterladen{info.downloadedAt ? ' ✓' : ''}</Bt></div></div>}
    {sync === 'zugroß' && err && <div data-sync-toolarge><b>Nicht gespeichert.</b> {err.msg}<div><Bt primary onClick={s.downloadWork}>Arbeitsstand herunterladen</Bt><Bt onClick={s.retrySave}>Erneut versuchen</Bt></div></div>}
    {sync === 'PIN' && <div><b>Nicht gespeichert:</b> {err ? err.msg : 'PIN fehlt oder ist falsch.'} <Bt onClick={s.downloadWork}>Arbeitsstand herunterladen</Bt></div>}
    {loc && !loc.ok && <div data-sync-local><b>Lokale Sicherung im Browser nicht möglich</b> ({loc.quota ? 'Speicher voll' : loc.error}). Gespeichert ist nur, was der Server bestätigt („gespeichert“). Bis dahin bitte den Tab offen lassen.{sync !== 'gespeichert' && <Bt onClick={s.downloadWork}>Arbeitsstand herunterladen</Bt>}</div>}
    {warnSize && <div data-sync-size><b>Datenbestand {sz.level === 'kritisch' ? 'kritisch groß' : 'groß'}:</b> {SYNC.mb(sz.bytes)} von höchstens {SYNC.mb(SYNC.LIMITS.transfer.max)} je Speicherung. Gelöscht wird nichts. {sz.level === 'kritisch' ? 'Bitte bald Arbeitsstand sichern; die Auslagerung der LAB-Daten (Schritt B) schafft dauerhaft Platz.' : ''}</div>}
    {info.backupError && <div data-backup-error><b>Automatische Tagessicherung fehlgeschlagen:</b> {info.backupError}. Deine Änderung ist trotzdem gespeichert. Bitte unter „Speicher anzeigen“ ein Backup manuell erstellen.</div>}
    {info.loadNote && sync !== 'konflikt' && <div style={{ opacity: 0.9 }}>{info.loadNote}</div>}
    <CeSyncNotice s={s} />
    <CeRestoreNotice s={s} />
    {!open && <button className="btn btn-sm" onClick={() => setOpen(true)} style={{ marginTop: 6 }}>Speicher anzeigen</button>}
    {open && <div data-store-panel className="store-panel">
      <div className="row between" style={{ margin: 0 }}><b>Speicher · {api.env === 'live' ? 'LIVE' : api.env === 'test' ? 'TEST' : (api.env || 'unbekannt')}</b><button className="btn btn-sm" onClick={() => setOpen(false)}>schließen</button></div>
      <div>Status: <b>{SYNC_LABEL[sync] || sync}</b> · Revision {s.meta.rev || 0} · zuletzt auf dem Server gespeichert {syncTime(info.savedAt)}</div>
      <div style={{ marginTop: 6 }}><b>Server (gemessen):</b> {busy ? 'misst …' : srv ? (srv.error ? 'nicht messbar – ' + srv.error : srv.exists ? SYNC.mb(srv.bytes) + ' gespeichert, Revision ' + srv.rev + ', ' + syncTime(srv.savedAt) + (srv.client ? ' (' + srv.client + ')' : '') : 'noch kein Dokument') : '–'}{srv && srv.exists ? bar(srv.bytes, SYNC.LIMITS.transfer) : null}</div>
      {rep && <>
        <div><b>Übertragung (aktueller Stand hier):</b> {SYNC.mb(rep.bytes)} von {SYNC.mb(SYNC.LIMITS.transfer.max)} je Anfrage{bar(rep.bytes, SYNC.LIMITS.transfer)} · Warnung ab {SYNC.mb(SYNC.LIMITS.transfer.warn)}, kritisch ab {SYNC.mb(SYNC.LIMITS.transfer.critical)}</div>
        <div><b>Lokale Kopie im Browser:</b> {loc ? (loc.ok ? (loc.chars / 1024 / 1024).toFixed(2).replace('.', ',') + ' Mio. Zeichen' : 'nicht gespeichert (' + (loc.quota ? 'Speicher voll' : loc.error) + ')') : '–'} von ca. 5,2 Mio. Zeichen (Browser-Grenze ca. 5 MiB){loc && loc.ok ? bar(loc.chars, SYNC.LIMITS.local) : null}</div>
        <div style={{ marginTop: 6 }}><b>Datenbereiche</b></div>
        <div data-store-areas style={{ fontSize: 12 }}>{rep.parts.filter(x => x.bytes >= 1024).slice(0, 14).map(x => <div key={x.key} className="row between" style={{ margin: 0 }}><span>{AREA_NAMES[x.key] || x.key}</span><span>{x.bytes >= 1024 * 1024 ? SYNC.mb(x.bytes) : Math.round(x.bytes / 1024) + ' KB'} · {Math.round(x.bytes / rep.bytes * 100)} %</span></div>)}
          {(r => r.length > 0 && <div className="row between" style={{ margin: 0 }}><span>{r.length} weitere Bereiche (Einstellungen, Marker)</span><span>{Math.max(1, Math.round(r.reduce((t, x) => t + x.bytes, 0) / 1024))} KB</span></div>)(rep.parts.filter((x, i) => x.bytes < 1024 || rep.parts.filter(y => y.bytes >= 1024).indexOf(x) >= 14))}</div>
      </>}
      <div style={{ marginTop: 4, opacity: 0.85 }}>Nichts wird automatisch gelöscht oder gekürzt. „gespeichert“ heißt: vom Server bestätigt.</div>
      <CeStoragePanel s={s} />
      <BackupsPanel s={s} />
      <div className="btn-row sep"><Bt onClick={measure}>Neu messen</Bt>{s.pending && sync !== 'konflikt' && <Bt onClick={s.retrySave}>Jetzt speichern</Bt>}<Bt onClick={s.downloadWork}>Arbeitsstand herunterladen</Bt></div>
    </div>}
  </div>;
}

// ---------- Backups (Schritt C + D1) ----------
const bkTime = (iso) => iso ? new Date(iso).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' }) : '–';
const saveText = (text, name) => { const b = new Blob([text], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); a.remove(); };
function BackupsPanel({ s }) {
  const [list, setList] = useState(null), [listErr, setListErr] = useState(null), [msg, setMsg] = useState(null), [busy, setBusy] = useState(false), [rs, setRs] = useState(null), [rlog, setRlog] = useState(null);
  // Ein Fehler beim Abrufen wird als Fehler angezeigt, nie als „Noch keine Backups“
  const refresh = async () => { try { const l = await api.backupList(); setList(l); setListErr(null); return l; } catch (e) { setListErr(e.message); return null; } };
  // Neu laden beim Öffnen und immer, wenn eine Sicherung entstanden ist (Live-Kopie, Wiederherstellung, Tagessicherung)
  useEffect(() => { refresh(); }, [s.info.backupsChanged]);
  // Nach dem Erstellen prüfen, ob das Backup in der Liste steht; sonst ausdrücklich melden
  const create = async () => { setBusy(true); setMsg(null); try { const r = await api.backupCreate(); const l = await refresh();
    setMsg(l && l.backups.some(x => x.key === r.key) ? 'Backup erstellt, geprüft und in der Liste: ' + r.id : 'Backup erstellt und geprüft (' + r.id + '), erscheint aber nicht in der Liste. Bitte „Liste neu laden“ und den Fehler melden.'); } catch (e) { setMsg('Backup fehlgeschlagen: ' + e.message); } setBusy(false); };
  // Nur geprüfte Backups werden gespeichert; ein beschädigtes Backup liefert keine Datei, sondern eine Fehlermeldung
  const download = async (it) => { setMsg(null); try { const r = await api.backupText(it.key); saveText(r.text, 'joga-backup-' + (it.env || api.env) + '-' + it.id.replace(/\//g, '-') + '.json'); setMsg('Heruntergeladen und geprüft: ' + it.kindLabel + ' ' + bkTime(it.createdAt)); } catch (e) { setMsg(e.code === 'corrupt' ? 'Nicht heruntergeladen. ' + e.message + ' Bitte ein anderes Backup verwenden oder ein neues erstellen.' : 'Download fehlgeschlagen: ' + e.message); } };
  const del = async (it) => { if (!window.confirm('Backup „' + it.kindLabel + ' ' + bkTime(it.createdAt) + '“ endgültig löschen?')) return; const a = await s.askAdmin('Backup löschen'); if (!a) return; try { await api.backupDelete(it.key, a); setMsg('Gelöscht.'); await refresh(); } catch (e) { setMsg('Nicht gelöscht: ' + e.message); } };
  const upload = (e) => { const f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return; const r = new FileReader(); r.onload = () => setRs({ text: String(r.result), label: 'Datei ' + f.name }); r.readAsText(f); };
  const st = list && list.status || {}, rr = list && list.restore || {}, live = api.env === 'live';
  // Sofortige Sperre der Live-Wiederherstellung (wirkt ohne Deploy) bzw. Aufhebung; beides nur mit Admin-PIN
  const lock = async (locked) => { if (!locked && !window.confirm('Sperre der Live-Wiederherstellung aufheben? Sie ist danach nur möglich, wenn auch der Schalter LIVE_RESTORE_ENABLED an ist.')) return; const a = await s.askAdmin(locked ? 'Live-Wiederherstellung sperren' : 'Sperre aufheben'); if (!a) return;
    try { await api.restoreLock(locked, a); setMsg(locked ? 'Live-Wiederherstellung gesperrt.' : 'Sperre aufgehoben.'); await refresh(); } catch (e) { setMsg('Nicht geändert: ' + e.message); } };
  const showLog = async () => { try { setRlog((await api.restoreLog()).log); } catch (e) { setMsg('Protokoll nicht abrufbar: ' + e.message); } };
  return <div data-backups className="sep">
    <b>Backups · {api.env === 'live' ? 'LIVE' : 'TEST'}</b>
    {st.lastAutoError && <div data-backup-status style={{ color: 'var(--bad)' }}>Letzte fehlgeschlagene Sicherung ({st.lastAutoError.kind}, {bkTime(st.lastAutoError.at)}): {st.lastAutoError.error}</div>}
    <div style={{ opacity: 0.85 }}>Tagessicherung: Stand vor der ersten Änderung des Tages, angelegt beim ersten Speichern (30 behalten), Monatssicherung (12), vor jeder Live-Kopie in die Preview (10). Manuelle Backups und Sicherungen vor Wiederherstellungen bleiben bis zur Löschung.</div>
    <div className="btn-row"><button className="btn btn-sm primary" data-bk-create disabled={busy} onClick={create}>Backup jetzt erstellen</button>
      {list && list.restoreAllowed && rr.fileAllowed !== false && <label className="btn btn-sm" style={{ cursor: 'pointer' }}>Backup-Datei wiederherstellen …<input type="file" accept="application/json,.json" data-bk-upload onChange={upload} style={{ display: 'none' }} /></label>}
      {!live && list && <button className="btn btn-sm" data-bk-log onClick={showLog}>Protokoll</button>}
      {list && <button className="btn btn-sm" onClick={refresh}>Liste neu laden</button>}</div>
    {list && live && <div data-bk-live-restore style={{ marginTop: 6 }}>Live-Wiederherstellung: <b data-bk-live-state>{rr.allowed ? 'freigeschaltet' : rr.lock ? 'gesperrt' : 'aus'}</b>{!rr.allowed && rr.reason ? ' · ' + rr.reason : ''}
      <div className="btn-row">{rr.lock ? <button className="btn btn-sm" data-bk-unlock onClick={() => lock(false)}>Sperre aufheben …</button> : <button className="btn btn-sm" data-bk-lock onClick={() => lock(true)}>Sofort sperren</button>}
        <button className="btn btn-sm" data-bk-log onClick={showLog}>Protokoll</button></div></div>}
    {rlog && <div data-bk-logview style={{ fontSize: 12, marginTop: 4 }}>{rlog.length === 0 ? 'Noch keine Einträge.' : rlog.slice(0, 20).map((e, i) => <div key={i}>{bkTime(e.at)} · {e.action} · {e.result}{e.restored ? ' · ' + e.restored : ''}{e.after ? ' · Revision ' + e.after.rev : ''}{e.error ? ' · ' + e.error : ''}</div>)}</div>}
    {msg && <div data-bk-msg style={{ marginTop: 4 }}>{msg}</div>}
    {listErr && <div data-bk-listerr style={{ color: 'var(--bad)', marginTop: 4 }}>Backup-Liste nicht abrufbar: {listErr} <button className="btn btn-sm" onClick={refresh}>Erneut versuchen</button></div>}
    <div data-bk-list style={{ fontSize: 12.5, marginTop: 8 }}>{!list ? (listErr ? '' : 'lädt …') : list.backups.length === 0 ? 'Noch keine Backups.' : list.backups.map(it => <div key={it.key} style={{ borderTop: '1px solid var(--line)', padding: '8px 0' }}>
      <b>{it.kindLabel}</b> · {it.metaMissing ? it.id + ' · Angaben nicht lesbar' : bkTime(it.createdAt) + ' · Revision ' + it.rev + ' · ' + Math.round((it.bytes || 0) / 1024) + ' KB · ' + it.content + ' Pieces' + (it.formatVersion === 2 ? ' · v2 mit ' + (it.objects || 0) + ' Konzept-Objekten (' + Math.round((it.objectBytes || 0) / 1024) + ' KB)' : '')}{it.formatVersion === 2 && it.complete === false && <span data-bk-incomplete style={{ color: 'var(--bad, #b00)' }}> · INKONSISTENT – nicht wiederherstellbar</span>}
      <div className="btn-row"><button className="btn btn-sm" onClick={() => download(it)}>Herunterladen</button>
        {list.restoreAllowed && !(it.formatVersion === 2 && it.complete === false) && <button className="btn btn-sm" data-bk-restore onClick={() => setRs({ key: it.key, label: it.kindLabel + ' ' + bkTime(it.createdAt) })}>Wiederherstellen …</button>}
        {it.deletable && <button className="btn btn-sm" onClick={() => del(it)}>Löschen</button>}</div></div>)}</div>
    {rs && <RestoreDialog key={rs.key || rs.label} s={s} src={rs} rule={rr} onUndo={(k) => setRs({ key: k, label: 'Vor Wiederherstellung (Rückkehr)' })} onClose={() => { setRs(null); refresh(); }} />}
  </div>;
}
// Wiederherstellung (Test; Live nur mit Schalter, ohne Sperre, aus Live-Backups): Prüfen, Gegenüberstellen, Bestätigen, Admin-PIN.
// Vorab-Sicherung, Basisstand-Prüfung und atomares Schreiben erzwingt der Server.
function RestoreDialog({ s, src, rule, onClose, onUndo }) {
  const live = api.env === 'live', word0 = (rule && rule.confirmWord) || (live ? 'LIVE WIEDERHERSTELLEN' : 'WIEDERHERSTELLEN');
  // Live: nur auf einem gespeicherten, konfliktfreien Stand (sonst wäre die Gegenüberstellung nicht der Serverstand)
  const notClean = live && (s.pending || s.sync !== 'gespeichert');
  const [chk, setChk] = useState(null), [cmp, setCmp] = useState(null), [err, setErr] = useState(null), [ok, setOk] = useState(false), [word, setWord] = useState(''), [busy, setBusy] = useState(false), [done, setDone] = useState(null);
  useEffect(() => { (async () => {
    try {
      const c = await api.backupCheck(src); setChk(c); if (!c.valid) return;
      const text = src.key ? (await api.backupText(src.key)).text : src.text;
      const f = JSON.parse(text); let migrated;
      try { migrated = s.migrate(JSON.parse(f.data)); } catch (e) { setErr('Kompatibilität: Die App kann dieses Backup nicht übernehmen (' + e.message + ').'); return; }
      setCmp({ diff: SYNC.diffStates(s.stateRef.current, migrated), head: f });
    } catch (e) { setErr('Prüfung fehlgeschlagen: ' + e.message); }
  })(); }, []);
  const go = async () => { const a = await s.askAdmin(live ? 'Wiederherstellung auf LIVE' : 'Wiederherstellung in der Testumgebung'); if (!a) return; setBusy(true); setErr(null);
    try { const r = await api.restore(src, a, s.meta.etag, live ? word.trim() : undefined); setDone(r); await s.afterRestore(); }
    catch (e) { setErr(e.code === 'conflict' ? 'Der aktuelle Stand wurde inzwischen geändert. Nichts überschrieben. Bitte den Dialog schließen und neu prüfen.' : 'Nicht wiederhergestellt: ' + e.message); }
    setBusy(false); };
  return <div data-restore-dialog className="scrim"><div className={'dialog' + (live ? ' live' : '')}>
    <div className="row between" style={{ margin: 0 }}><b style={{ fontSize: 16 }}>Wiederherstellung{live ? <span className="live-badge">LIVE</span> : ' · TEST'}</b><button className="btn btn-sm" onClick={onClose}>schließen</button></div>
    <div>Quelle: {src.label}</div>
    {!chk && !err && <div>prüft …</div>}
    {chk && <div data-rs-check style={{ marginTop: 6 }}><b>1. Prüfung:</b> {chk.valid ? 'Format, Version, Prüfsumme und Pflichtbereiche in Ordnung.' : 'abgelehnt'}
      {(chk.errors || []).map((x, i) => <div key={i} style={{ color: 'var(--bad)' }}>· {x}</div>)}
      {chk.valid && chk.restore === 'gesperrt' && <div data-rs-blocked style={{ color: 'var(--bad)' }}>Nicht wiederherstellbar: {chk.reason}</div>}
      {chk.head && <div style={{ opacity: 0.85 }}>{chk.head.env === 'live' ? 'Live-Backup' : 'Test-Backup'} vom {bkTime(chk.head.createdAt)}, Revision {(chk.head.source || {}).rev || 0}, {chk.head.counts ? chk.head.counts.content + ' Pieces, ' + chk.head.counts.labIdeas + ' Ideen, ' + chk.head.counts.labReview + ' Freigaben, ' + chk.head.counts.labRunIndex + ' Läufe' : ''}</div>}</div>}
    {cmp && !done && chk && chk.restore !== 'gesperrt' && <div data-rs-diff style={{ marginTop: 6 }}><b>2. Auswirkungen auf den aktuellen {live ? 'Live-Stand' : 'Teststand'}:</b>{cmp.diff.length === 0 ? <div>Keine Unterschiede.</div> : cmp.diff.map(d => <div key={d.key}>{AREA_NAMES[d.key] || d.key}: {d.onlyLocal ? <span style={{ color: 'var(--bad)' }}>{d.onlyLocal} entfallen{d.localExamples.length ? ' (' + d.localExamples.join(', ') + ')' : ''}</span> : null}{d.onlyLocal && (d.changed || d.onlyServer) ? ' · ' : ''}{d.changed ? d.changed + ' werden auf den Backup-Stand gesetzt' : ''}{d.changed && d.onlyServer ? ' · ' : ''}{d.onlyServer ? d.onlyServer + ' kommen hinzu' : ''}</div>)}
      {s.pending && <div style={{ color: 'var(--bad)' }}>Hier gibt es noch nicht gespeicherte Änderungen; {live ? 'Live-Wiederherstellung erst nach dem Speichern.' : 'sie gehen verloren.'} <button className="btn btn-sm" onClick={s.downloadWork}>Arbeitsstand herunterladen</button></div>}
      {notClean && !s.pending && <div data-rs-notclean style={{ color: 'var(--bad)' }}>Live-Wiederherstellung nur, wenn der Status „gespeichert“ zeigt (aktuell: {s.sync}).</div>}
      {live && <div data-rs-live-note style={{ marginTop: 6 }}>Andere geöffnete Browser und Geräte arbeiten danach auf einem veralteten Stand. Ihre nächste Speicherung wird als Konflikt abgelehnt; dort bitte „Serverstand laden“ wählen.</div>}
      <div style={{ marginTop: 8 }}><b>3. Bestätigen</b><label style={{ display: 'flex', gap: 6, marginTop: 4 }}><input type="checkbox" checked={ok} onChange={e => setOk(e.target.checked)} style={{ width: 18, height: 18 }} /> Der aktuelle {live ? 'Live-Stand' : 'Teststand'} wird vorher automatisch gesichert und dann vollständig ersetzt.</label>
        <input data-rs-word value={word} onChange={e => setWord(e.target.value)} placeholder={'zur Bestätigung ' + word0 + ' eingeben'} style={{ width: '100%', marginTop: 4 }} />
        <button className={'btn btn-sm ' + (live ? 'danger' : 'primary')} data-rs-go disabled={!ok || word.trim() !== word0 || busy || notClean} onClick={go} style={{ marginTop: 6 }}>Wiederherstellen (Admin-PIN)</button></div></div>}
    {done && <div data-rs-done style={{ marginTop: 8 }}><b>Wiederhergestellt.</b> Revision {done.rev}, Prüfsumme {String(done.checksum).slice(0, 12)}…{done.logged === false ? ' (Protokolleintrag fehlgeschlagen, im Status vermerkt)' : ''}<br />Vorheriger Stand gesichert als „Vor Wiederherstellung“{done.preRestore ? ' (' + done.preRestore.split('/').pop().replace('.json', '') + ')' : ''}.
      {done.preRestore && onUndo && <div><button className="btn btn-sm" data-rs-undo onClick={() => onUndo(done.preRestore)} style={{ marginTop: 6 }}>Rückgängig machen … (gleiche Prüfung und Bestätigung)</button></div>}</div>}
    {err && <div style={{ color: 'var(--bad)', marginTop: 8 }}>{err}</div>}
  </div></div>;
}
// Schritt E: Neubefüllung der Testumgebung aus Live. Auswahl (Standard wie vereinbart), Vorschau je Bereich, Admin-PIN.
// Vorher sichert der Server den bisherigen Teststand („Vor Live-Kopie“); Rückkehr über diese Sicherung.
const SEED_OPTS = [['review', 'Freigaben und Prüfstände behalten', true], ['runs', 'Testläufe behalten (Laufindex)', true], ['feedback', 'Testbewertungen behalten', true], ['engineRuns', 'Volle Laufdetails behalten (neueste 40)', true], ['concepts', 'Test-Konzepte der Content Engine behalten', true], ['ideas', 'Testideen übernehmen', false], ['pieces', 'Test-Pieces übernehmen', false]];
function SeedDialog({ s, run, onClose }) {
  const [o, setO] = useState(() => Object.fromEntries(SEED_OPTS.map(x => [x[0], x[2]])));
  const [pv, setPv] = useState(null), [err, setErr] = useState(null), [busy, setBusy] = useState(false), [done, setDone] = useState(null), [undo, setUndo] = useState(null);
  useEffect(() => { let live = true; setPv(null); setErr(null); api.seedPreview(o).then(d => live && setPv(d), e => live && setErr('Vorschau fehlgeschlagen: ' + e.message)); return () => { live = false; }; }, [JSON.stringify(o)]);
  const go = async () => { setBusy(true); setErr(null); try { const d = await run(o); if (d) setDone(d); } catch (e) { setErr('Nicht kopiert, nichts überschrieben: ' + e.message); } setBusy(false); };
  const rows = (rep) => Object.keys(rep || {}).map(k => { const r = rep[k]; const name = (SEED_OPTS.find(x => x[0] === k) || [k, k])[1].replace(/ behalten.*| übernehmen/, '');
    return <tr key={k} data-seed-row={k}><td>{name}</td><td>{r.fromLive}</td><td>{r.kept}{r.duplicates ? ' (' + r.duplicates + ' schon in Live)' : ''}</td><td style={{ color: r.dropped ? 'var(--bad)' : undefined }}>{r.dropped}</td></tr>; });
  if (undo) return <RestoreDialog s={s} src={{ key: undo, label: 'Vor Live-Kopie (Rückkehr)' }} onClose={onClose} />;
  return <div data-seed-dialog className="scrim"><div className="dialog">
    <div className="row between" style={{ margin: 0 }}><b>Live-Daten in die Testumgebung kopieren</b><button className="btn btn-sm" onClick={onClose}>schließen</button></div>
    <div style={{ opacity: 0.85 }}>Live wird nur gelesen. Der bisherige Teststand wird vorher automatisch gesichert („Vor Live-Kopie“). Aus dem Teststand übernommene Einträge werden als Test markiert und zählen in INSIGHTS standardmäßig nicht mit.</div>
    {!done && <>
      <div style={{ marginTop: 8 }}>{SEED_OPTS.map(([k, l]) => <label key={k} style={{ display: 'flex', gap: 6, marginTop: 3 }}><input type="checkbox" data-seed-opt={k} checked={!!o[k]} onChange={e => setO({ ...o, [k]: e.target.checked })} style={{ width: 18, height: 18 }} /> {l}</label>)}</div>
      {!pv && !err && <div style={{ marginTop: 8 }}>Vorschau wird berechnet …</div>}
      {pv && <div data-seed-preview style={{ marginTop: 8 }}><b>Vorschau</b>
        <table style={{ width: '100%', fontSize: 12, marginTop: 4 }}><thead><tr><th style={{ textAlign: 'left' }}>Bereich</th><th>aus Live</th><th>aus Test behalten</th><th>aus Test entfällt</th></tr></thead><tbody>{rows(pv.report)}</tbody></table>
        <div style={{ opacity: 0.85, marginTop: 4 }}>Alle übrigen Bereiche kommen vollständig aus Live.</div>
        {(pv.conflicts || []).length > 0 && <div data-seed-conflicts style={{ marginTop: 4 }}>Bei {pv.conflicts.length} Freigaben weicht Live ab; behalten wird der Teststand: {pv.conflicts.slice(0, 12).join(', ')}{pv.conflicts.length > 12 ? ' …' : ''}</div>}
        {s.pending && <div style={{ color: 'var(--bad)', marginTop: 4 }}>Hier gibt es noch nicht gespeicherte Änderungen; sie gehen verloren. <button className="btn btn-sm" onClick={s.downloadWork}>Arbeitsstand herunterladen</button></div>}
        <button className="btn btn-sm primary" data-seed-go disabled={busy} onClick={go} style={{ marginTop: 8 }}>Jetzt kopieren (Admin-PIN)</button></div>}
    </>}
    {done && <div data-seed-done style={{ marginTop: 8 }}><b>Kopiert.</b> Der bisherige Teststand ist gesichert{done.preSeed ? ' (' + done.preSeed.split('/').pop().replace('.json', '') + ')' : ''}.
      <table style={{ width: '100%', fontSize: 12, marginTop: 4 }}><thead><tr><th style={{ textAlign: 'left' }}>Bereich</th><th>aus Live</th><th>aus Test behalten</th><th>aus Test entfällt</th></tr></thead><tbody>{rows(done.report)}</tbody></table>
      {(done.conflicts || []).length > 0 && <div>Abweichende Freigaben (Teststand behalten): {done.conflicts.slice(0, 30).join(', ')}</div>}
      {done.preSeed && <button className="btn btn-sm" data-seed-undo onClick={() => setUndo(done.preSeed)} style={{ marginTop: 6 }}>Rückgängig machen … (Sicherung wiederherstellen)</button>}</div>}
    {err && <div style={{ color: 'var(--bad)', marginTop: 8 }}>{err}</div>}
  </div></div>;
}
// Admin-PIN: Passwortfeld, Wert nur für die eine Aktion. Wird nicht gespeichert und nicht vorbefüllt.
function AdminDialog({ ask }) {
  const [v, setV] = useState('');
  return <div data-admin-dialog className="scrim center" style={{ zIndex: 1100 }}>
    <form className="dialog" onSubmit={(e) => { e.preventDefault(); const x = v; setV(''); ask.resolve(x); }} style={{ maxWidth: 380, width: '100%', minHeight: 0, margin: 0, border: '1px solid var(--border)' }}>
      <b>Admin-Berechtigung</b><div style={{ fontSize: 13, margin: '6px 0' }}>{ask.title}. Die Admin-PIN wird nur für diese eine Aktion gesendet und nicht gespeichert.</div>
      <input type="password" autoComplete="off" autoFocus value={v} onChange={e => setV(e.target.value)} placeholder="Admin-PIN" style={{ width: '100%' }} />
      <div style={{ marginTop: 8 }}><button className="btn btn-sm primary" type="submit" disabled={!v}>Bestätigen</button> <button className="btn btn-sm" type="button" onClick={() => { setV(''); ask.resolve(null); }}>Abbrechen</button></div>
    </form></div>;
}
// Bewusstes Überschreiben in vier Schritten: sichern, gegenüberstellen, Verlust bestätigen, atomar schreiben
function OverwriteDialog({ s, onClose }) {
  const [saved, setSaved] = useState(false), [cmp, setCmp] = useState(null), [err, setErr] = useState(null), [ok, setOk] = useState(false), [word, setWord] = useState(''), [busy, setBusy] = useState(false);
  const compare = async (keepErr) => { setBusy(true); if (!keepErr) setErr(null); setOk(false); setWord(''); try { const r = await s.loadServerForCompare(); setCmp({ etag: r.etag, rev: r.rev, savedAt: r.savedAt, diff: SYNC.diffStates(s.stateRef.current, r.data) }); } catch (e) { setErr('Serverstand nicht abrufbar: ' + e.message); } setBusy(false); };
  const go = async () => { setBusy(true); const r = await s.overwriteWith(cmp.etag, cmp.rev); setBusy(false); if (r === 'ok') onClose(); else if (r === 'conflict') { setErr('Der Server wurde inzwischen erneut geändert. Nichts überschrieben. Die Gegenüberstellung wurde neu geladen.'); compare(true); } else setErr('Nicht gespeichert (' + r + '). Nichts überschrieben.'); };
  const lost = cmp ? cmp.diff.reduce((t, d) => t + d.onlyServer + d.changed, 0) : 0;
  return <div data-overwrite-dialog className="scrim"><div className="dialog live">
    <div className="row between" style={{ margin: 0 }}><b>Meinen Stand bewusst speichern</b><button className="btn btn-sm" onClick={onClose}>abbrechen</button></div>
    <div style={{ marginTop: 8 }}><b>1. Eigenen Arbeitsstand sichern</b> <button className="btn btn-sm" data-ow-save onClick={() => { s.downloadWork(); setSaved(true); }}>{saved ? 'gesichert ✓' : 'Arbeitsstand herunterladen'}</button></div>
    <div style={{ marginTop: 8, opacity: saved ? 1 : 0.4 }}><b>2. Serverstand gegenüberstellen</b> <button className="btn btn-sm" data-ow-compare disabled={!saved || busy} onClick={() => compare()}>{cmp ? 'neu laden' : 'Serverstand laden'}</button>
      {cmp && <div data-ow-diff style={{ marginTop: 6 }}>
        <div style={{ color: 'var(--bad)' }}>Serverstand: Revision {cmp.rev}, gespeichert {syncTime(cmp.savedAt)}. Seit deinem Stand geändert.</div>
        {cmp.diff.length === 0 && <div>Keine inhaltlichen Unterschiede.</div>}
        {cmp.diff.map(d => <div key={d.key} style={{ marginTop: 4, borderTop: '1px solid var(--line)', paddingTop: 4 }}><b>{AREA_NAMES[d.key] || d.key}</b>:{' '}
          {d.onlyServer + d.changed > 0 && <span style={{ color: 'var(--bad)' }}>geht verloren: {d.onlyServer ? d.onlyServer + ' nur auf dem Server' : ''}{d.onlyServer && d.changed ? ', ' : ''}{d.changed ? d.changed + ' dort anders' : ''}{d.lostExamples.length ? ' (' + d.lostExamples.join(', ') + ')' : ''}</span>}
          {d.onlyLocal > 0 && <span> · nur hier: {d.onlyLocal}{d.localExamples.length ? ' (' + d.localExamples.join(', ') + ')' : ''}</span>}</div>)}
      </div>}</div>
    {cmp && <div style={{ marginTop: 10 }}><b>3. Verlust bestätigen</b>
      <label style={{ display: 'flex', gap: 6, alignItems: 'flex-start', marginTop: 4 }}><input type="checkbox" checked={ok} onChange={e => setOk(e.target.checked)} style={{ width: 18, height: 18 }} /> Mir ist klar, dass {lost ? 'die rot markierten ' + lost + ' Änderungen auf dem Server' : 'der Serverstand'} durch meinen Stand ersetzt werden.</label>
      <input data-ow-word value={word} onChange={e => setWord(e.target.value)} placeholder={'zur Bestätigung ' + SYNC.CONFIRM_WORD + ' eingeben'} style={{ width: '100%', marginTop: 4 }} />
      <div style={{ marginTop: 8 }}><b>4. Schreiben</b> <button className="btn btn-sm danger" data-ow-go disabled={!ok || word.trim() !== SYNC.CONFIRM_WORD || busy} onClick={go}>Jetzt überschreiben</button>
        <div style={{ opacity: 0.8, marginTop: 4 }}>Geschrieben wird nur, wenn der Server noch genau auf dem gegenübergestellten Stand ist.</div></div></div>}
    {err && <div style={{ color: 'var(--bad)', marginTop: 8 }}>{err}</div>}
  </div></div>;
}

// Corporate Design: Original-Wortmarke (SVG aus dem Brand-Paket, unverändert) je Hintergrund; der Modus blendet die passende ein
function Wordmark({ className }) {
  return <span className={'wm ' + (className || '')} role="img" aria-label="JOGA.">
    <span className="on-dark" style={{ height: '100%', display: 'block' }} dangerouslySetInnerHTML={{ __html: BRAND_SVG.wmDark }} />
    <span className="on-light" style={{ height: '100%', display: 'block' }} dangerouslySetInnerHTML={{ __html: BRAND_SVG.wmLight }} />
  </span>;
}
// Darstellung (Dark/Light): nur im Browser gespeichert (joga_theme), unabhängig von den Content-Daten; Wechsel ohne Neuladen
const THEME_KEY = 'joga_theme';
const currentTheme = () => document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
function setTheme(t) {
  document.documentElement.setAttribute('data-theme', t);
  try { localStorage.setItem(THEME_KEY, t); } catch (e) { /* ohne Speicher gilt die Wahl bis zum Neuladen */ }
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.setAttribute('content', t === 'light' ? '#F2F0EB' : '#242424');
}
function ThemeToggle() {
  const [t, setT] = useState(currentTheme());
  const next = t === 'dark' ? 'light' : 'dark';
  return <button type="button" className="theme-toggle" data-theme-toggle onClick={() => { setTheme(next); setT(next); }} aria-label={next === 'light' ? 'Hellen Modus einschalten' : 'Dunklen Modus einschalten'} title={next === 'light' ? 'Hell' : 'Dunkel'}>
    {t === 'dark'
      ? <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2" /><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" /></svg>
      : <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true"><path d="M20 14.6A8 8 0 0 1 9.4 4a8 8 0 1 0 10.6 10.6z" /></svg>}
  </button>;
}

function PinGate({ onDone }) {
  const [pin, setPin] = useState('');
  return (
    <div className="gate">
      <img className="wm-photo on-dark" src="/brand/JOGA_Wortmarke_Foto-O_auf-anthrazit.svg" alt="JOGA." />
      <img className="wm-photo on-light" src="/brand/JOGA_Wortmarke_Foto-O_auf-hell.svg" alt="JOGA." />
      <p>Content-Board. PIN oder Passphrase eingeben.</p>
      <input type="password" autoComplete="current-password" autoCapitalize="off" value={pin} onChange={e => setPin(e.target.value)} onKeyDown={e => e.key === 'Enter' && onDone(pin)} autoFocus />
      <Btn kind="primary" onClick={() => onDone(pin)}>Öffnen</Btn>
    </div>
  );
}

function App() {
  const [tab, setTabRaw] = useState('heute');
  const [openContent, setOpenContent] = useState(null);
  const [lib, setLib] = useState(null); // null | 'hooks' | 'moves'
  const [lab, setLab] = useState(false); // JOGA LAB als eigene Ansicht: false | 'surprise' | 'ce-surprise' | 'gen' | 'pruefen'
  const [exp, setExp] = useState(false); // Export (eigener Bereich), nur sichtbar, wenn der Server ihn freigibt
  const [expStatus, setExpStatus] = useState(null);
  const [ui, setUiRaw] = useState(() => ({
    planWeek: weekIdxOf(todayISO()), planView: 'wochen',
    prodSec: 'uebersicht', prodView: 'liste', pf: { world: 'Alle', fn: 'Alle', prodType: 'Alle', platform: 'Alle', format: 'Alle', status: 'Alle', series: 'Alle' }, anaSeries: 'Alle',
    ana: 'uebersicht', ar: { key: 'plan', from: PLAN_START, to: PLAN_END },
  }));
  const setUi = (patch) => setUiRaw(u => ({ ...u, ...patch }));
  const setTab = (t) => { setOpenContent(null); setLib(null); setExp(false); setTabRaw(t); window.scrollTo(0, 0); };
  const gotoContent = (id) => { setLib(null); setOpenContent(id); window.scrollTo(0, 0); };
  // Direkt ins Drehbriefing (PRODUKTION → DREHEN, genau diese Karte)
  const gotoBriefing = (id) => { setLib(null); setOpenContent(null); setTabRaw('produktion'); setUiRaw(u => ({ ...u, prodSec: 'drehen', focusId: id })); window.scrollTo(0, 0); };
  const [state, setState] = useState(null);
  // ---------- Speichern (Schritt A) ----------
  // sync: lädt · gespeichert · speichert · ausstehend · fehler · konflikt · zugroß · PIN
  const [sync, setSync] = useState('lädt');
  const [needPin, setNeedPin] = useState(false);
  const [hookCtx, setHookCtx] = useState(null);
  const [syncInfo, setSyncInfo] = useState({}); // { error, conflict, local, sizes, savedAt, loadNote }
  const [storeOpen, setStoreOpen] = useState(false);
  const meta = useRef({ etag: null, rev: 0 });  // Serverstand, auf dem der Zustand im Speicher aufbaut
  const pending = useRef(false);                 // Änderungen, die der Server noch nicht bestätigt hat
  const inflight = useRef(false), timer = useRef(null), retryN = useRef(0), stateRef = useRef(null), blocked = useRef(null);
  const info = (patch) => setSyncInfo(x => ({ ...x, ...patch }));
  // Mehrere Tabs: jeder Tab schreibt die gemeinsame lokale Kopie nur, wenn er deren letzten Stand kennt. Hat ein anderer Tab
  // inzwischen einen anderen Stand geschrieben (z. B. „Serverstand laden“), wird dieser Tab als veraltet markiert, statt den
  // neueren Stand mit seinem alten zu überschreiben. Seine Änderungen bleiben im Tab und lassen sich herunterladen.
  const tabId = useRef(Math.random().toString(36).slice(2, 10));
  const lastSeen = useRef(null), lastHash = useRef(null);
  // Speicherarchitektur S1: Konzeptspeicher (nur im Objektmodus aktiv). setCache ändert nur den Arbeitsspeicher-Cache, nie das Dokument.
  const ce = useRef({ mgr: null, pending: null, mode: null }); const [ceSum, setCeSum] = useState(null);
  const setCache = (fn) => setState(s => s ? fn(s) : s);
  // Sitzungskennung für die Zwischenablage: bleibt beim Neuladen desselben Tabs gleich (sessionStorage), damit ungespeicherte Konzeptänderungen sofort wieder übernommen werden
  const ceTab = useRef(null); if (!ceTab.current) { try { ceTab.current = sessionStorage.getItem('joga_ce_tab') || ('t' + uid() + uid()); sessionStorage.setItem('joga_ce_tab', ceTab.current); } catch (e) { ceTab.current = 't' + uid() + uid(); } }
  const ceDeps = () => ({ api: (m, q, i) => api.ce(m, q, i), pending: ce.current.pending, getState: () => stateRef.current, update, setCache, now: () => new Date().toISOString(), uid, tab: ceTab.current, client: syncClient(), env: api.env,
    notify: (x) => { setCeSum(x); ceBus.sum = x; ceBus.subs.forEach(f => f(x)); } });
  const ceStart = (st) => {
    const objects = CS.isObjects(st);
    if (!objects) { if (ce.current.mgr) ce.current.mgr.dispose(); ce.current = { mgr: null, pending: null, mode: 'embedded' }; ceBus.mgr = null; setCeSum(null); return; }
    if (ce.current.mgr && ce.current.env === api.env) return;
    let pend; try { if (typeof indexedDB === 'undefined') throw new Error('IndexedDB nicht verfügbar'); pend = CS.idb(api.env); }
    catch (e) { pend = CS.memPending(api.env); pend.unavailable = String(e.message || e); }
    ce.current = { mgr: null, pending: pend, mode: 'objects', env: api.env };
    const mgr = CS.manager(ceDeps()); ce.current.mgr = mgr; ceBus.mgr = mgr; ceBus.deps = ceDeps;
    // Nur Läufe mit Verweis gelten als bekannt. Läufe ohne Verweis im geladenen Dokument kann im Objektmodus nur ein älterer Deploy
    // (vor S1) eingebettet haben: Sie werden nicht verworfen, sondern wie neue Änderungen lokal gesichert und als Objekte gespeichert.
    const cur0 = st || stateRef.current; // Zustand dieses Renders (stateRef kann hier noch den vorherigen Stand halten)
    const refsNow = CS.refsOf(cur0); const foreign = (cur0.labConcepts || []).filter(c => !refsNow[c.id]);
    (cur0.labConcepts || []).filter(c => refsNow[c.id]).forEach(c => mgr.seen(c));
    if (foreign.length) mgr.note('Von einem älteren Deploy eingebettete Konzeptläufe gefunden und übernommen: ' + foreign.map(c => c.id).join(', '));
    mgr.init(cur0).then(() => { if (foreign.length) mgr.observe(stateRef.current || cur0); })
      .then(() => CS.repair(ceDeps(), mgr, stateRef.current, { trigger: 'Start' })).then(async r => { if (CS.retentionPlan(stateRef.current).length) { const x = await CS.retention(ceDeps(), mgr, stateRef.current); if (x.removed.length || x.skipped.length) mgr.note('Aufbewahrung: ' + x.removed.length + ' ältere Läufe verdichtet' + (x.skipped.length ? ', übersprungen: ' + x.skipped.join(', ') : '')); } return r; })
      .then(r => { if (r && r.plan) mgr.note('Index geprüft: ' + r.plan.ok + ' passend' + (r.entry.updated.length + r.entry.adopted.length ? ', ' + (r.entry.updated.length + r.entry.adopted.length) + ' repariert' : '') + (r.plan.missing.length ? ', ' + r.plan.missing.length + ' fehlend' : '')); })
      .catch(e => mgr.note('Start der Konzeptprüfung fehlgeschlagen: ' + e.message));
  };
  // Cache beim Übernehmen eines anderen Stands behalten, soweit er zum neuen Index passt (sonst beim Öffnen neu laden)
  const keepCache = (prev, next) => { if (!CS.isObjects(next)) return next; const refs = CS.refsOf(next), m = ce.current.mgr;
    const cache = ((prev && prev.labConcepts) || []).filter(c => { if (m && m.entries.has(c.id)) return true; const o = m && m.origin.get(c.id); return !refs[c.id] || (o && refs[c.id].sha === o); }); // nur Cache, der zum neuen Verweis passt
    return { ...next, labConcepts: cache }; };
  const markStale = (why) => { blocked.current = 'veraltet'; clearTimeout(timer.current); setSync('veraltet'); info({ stale: { why, at: new Date().toISOString() } }); };
  const writeLocal = (st, pend) => {
    const ex = SYNC.peekLocal(localStorage);
    if (!SYNC.mayWrite(ex, { tab: tabId.current, lastSeen: lastSeen.current, lastHash: lastHash.current, base: meta.current.etag })) { markStale('In einem anderen Tab wurde inzwischen ein anderer Stand geladen oder gespeichert.'); return { ok: false, stale: true }; }
    const r = SYNC.writeLocal(localStorage, api.env, CS.persistView(st), meta.current, pend, { tab: tabId.current }); if (r.ok) { lastSeen.current = r.stamp; lastHash.current = r.hash; } info({ local: r }); return r; };

  const load = async () => {
    setSync('lädt'); clearTimeout(timer.current); blocked.current = null;
    const local = SYNC.readLocal(localStorage);
    lastSeen.current = local && !local.error ? (local.stamp || null) : null; lastHash.current = local && !local.error ? (local.hash || null) : null;
    try {
      const r = await api.load();
      const dec = SYNC.decideOnLoad(local, { etag: r.etag, env: api.env, raw: r.raw });
      meta.current = { etag: r.etag, rev: r.rev }; setNeedPin(false);
      if (dec.use === 'conflict') meta.current = { etag: local.base, rev: local.rev || 0 }; // Basis der lokalen Änderungen bleibt, damit nichts still überschrieben wird
      if (dec.use === 'local') { pending.current = true; setState(migrateState({ ...emptyState(), ...local.state })); setSync('ausstehend'); info({ loadNote: dec.why, error: null, conflict: null }); }
      else if (dec.use === 'conflict') { pending.current = true; blocked.current = 'konflikt'; setState(migrateState({ ...emptyState(), ...local.state })); setSync('konflikt');
        info({ conflict: { server: { etag: r.etag, rev: r.rev, savedAt: r.savedAt }, localBase: local.base, localRev: local.rev, localAt: local.at, atLoad: true }, loadNote: dec.why }); }
      else { pending.current = false; const st = migrateState(r.data && r.data.reels ? { ...emptyState(), ...r.data } : emptyState()); setState(st); setSync('gespeichert');
        // Schutz gegen ältere Deploys: Im Objektmodus schreibt nur S1-Code (Server lehnt eingebettete Läufe ab). Hat ein älterer Deploy gespeichert, wird das hier sichtbar gemeldet.
        const foreignNote = CS.isObjects(st) && (r.writer === 'alt' || (st.labConcepts || []).length) ? 'Achtung: Zuletzt hat ein älterer Deploy ohne Speicherarchitektur S1 gespeichert' + ((st.labConcepts || []).length ? '. ' + st.labConcepts.length + ' dort eingebettete Konzeptläufe werden als Objekte übernommen.' : '.') + ' Ältere Previews bitte nicht verwenden.' : null;
        info({ savedAt: r.savedAt, error: null, conflict: null, loadNote: foreignNote || dec.note || null, serverBytes: r.bytes, foreignWriter: !!foreignNote }); writeLocal(st, false); }
    } catch (e) {
      if (e.message === 'PIN') { setNeedPin(true); setSync('PIN'); return; }
      // Server nicht erreichbar: lokale Kopie verwenden. Ungespeicherte Änderungen bleiben markiert und werden später auf ihrem Basisstand gespeichert.
      if (local && local.state && !local.error) { meta.current = { etag: local.base, rev: local.rev || 0 }; pending.current = !!local.pending; setState(migrateState({ ...emptyState(), ...local.state })); }
      else { meta.current = { etag: null, rev: 0 }; pending.current = false; setState(migrateState(emptyState())); }
      blocked.current = 'nichtgeladen'; setSync('fehler'); info({ error: { code: e.code || 'server', msg: 'Serverstand nicht geladen: ' + e.message + '. Angezeigt wird die lokale Kopie' + (local && local.at ? ' vom ' + local.at.slice(0, 16).replace('T', ' ') : '') + '.' } });
    }
  };
  useEffect(() => { load(); }, []);
  // Export: Freigabe beim Server abfragen (ohne EXPORT_ENABLED antwortet er mit 404 → kein Menüpunkt)
  const pinOk = !!state && !needPin;
  useEffect(() => { if (!pinOk) return; fetch('/api/export/status', { headers: api.headers() }).then(r => r.ok ? r.json() : null).then(d => setExpStatus(d && d.enabled ? d : null)).catch(() => setExpStatus(null)); }, [pinOk]);
  // Objektmodus starten oder beenden, sobald das Dokument ihn trägt (Laden, Umstellung, Rückweg, Wiederherstellung)
  const ceModeNow = state && state.ceStore && state.ceStore.mode;
  useEffect(() => { if (state && api.env) ceStart(state); }, [ceModeNow, api.env, !!state]);
  // Verwaiste lokale Sicherungen geschlossener Tabs (älter als 2 Minuten) regelmäßig übernehmen
  useEffect(() => { const t = setInterval(() => { const m = ce.current.mgr; if (m && stateRef.current) m.init(stateRef.current, { othersOnly: true }).catch(() => {}); }, 60000); return () => clearInterval(t); }, []);

  // Änderungen: nur den Zustand ändern. Lokale Kopie und Serverspeicherung folgen im Effekt (keine Nebenwirkung im Updater).
  const update = (fn) => setState(s => { const n = typeof fn === 'function' ? fn(s) : fn; if (n !== s) pending.current = true; return n; });

  const saveNow = async () => {
    clearTimeout(timer.current);
    if (inflight.current || !pending.current || blocked.current) return 'skip';
    const st = stateRef.current; if (!st) return 'skip';
    const body = JSON.stringify(CS.persistView(st)); const sizes = { bytes: SYNC.utf8(body), level: SYNC.level(SYNC.utf8(body), SYNC.LIMITS.transfer) }; info({ sizes });
    if (sizes.bytes >= SYNC.LIMITS.transfer.hard) { setSync('zugroß'); info({ error: { code: 'toolarge', msg: 'Das Dokument ist mit ' + SYNC.mb(sizes.bytes) + ' zu groß für die Übertragung (Grenze ' + SYNC.mb(SYNC.LIMITS.transfer.max) + '). Nichts wurde gelöscht. Bitte Arbeitsstand sichern.' } }); return 'toolarge'; }
    inflight.current = true; setSync('speichert');
    try {
      const res = await api.save(body, meta.current.etag || 'none', (meta.current.rev || 0) + 1);
      meta.current = { etag: res.etag, rev: res.rev }; retryN.current = 0;
      // Im Objektmodus zählen nur Änderungen am Dokument (nicht das Nachladen von Konzepten in den Cache)
      const changedMeanwhile = stateRef.current !== st && (!CS.isObjects(st) || JSON.stringify(CS.persistView(stateRef.current)) !== body);
      pending.current = changedMeanwhile;
      if (ce.current.mgr) ce.current.mgr.onDocSaved(st);
      writeLocal(stateRef.current, changedMeanwhile);
      info({ savedAt: res.savedAt, error: null, serverBytes: res.bytes, ...(res.backup ? { backupError: res.backup.ok ? null : res.backup.error, ...(res.backup.created ? { backupsChanged: Date.now() } : {}) } : {}) });
      setSync(changedMeanwhile ? 'ausstehend' : 'gespeichert');
      if (changedMeanwhile) timer.current = setTimeout(saveNow, 600);
      return 'ok';
    } catch (e) {
      if (e.message === 'PIN') { setSync('PIN'); info({ error: { code: 'pin', msg: 'PIN abgelehnt. Änderungen sind nicht gespeichert.' } }); }
      else if (e.code === 'conflict') { blocked.current = 'konflikt'; setSync('konflikt'); info({ conflict: { server: e.server, localBase: meta.current.etag, localRev: meta.current.rev } }); return 'conflict'; }
      else if (e.code === 'toolarge') { setSync('zugroß'); info({ error: { code: 'toolarge', msg: e.message } }); }
      else if (e.code === 'base') { blocked.current = 'konflikt'; setSync('konflikt'); info({ conflict: { server: null, msg: e.message } }); }
      else { const n = retryN.current++; const d = SYNC.retryDelay(n); setSync('fehler'); info({ error: { code: e.code || 'server', msg: e.message, retryAt: Date.now() + d } }); timer.current = setTimeout(saveNow, d); }
      return 'error';
    } finally { inflight.current = false; }
  };
  useEffect(() => {
    stateRef.current = state;
    if (state && ce.current.mgr) ce.current.mgr.observe(state);
    if (!state || !pending.current) return;
    writeLocal(state, true); // Sicherung im Browser, ersetzt nicht die Serverspeicherung
    if (blocked.current) return;
    if (sync !== 'fehler') setSync('ausstehend');
    clearTimeout(timer.current);
    timer.current = setTimeout(saveNow, 1200);
  }, [state]);
  // Wieder online: sofort erneut versuchen. Beim Schließen mit ungespeicherten Änderungen warnen.
  useEffect(() => {
    const on = () => { if (blocked.current === 'nichtgeladen' && !pending.current) load(); else if (pending.current && !blocked.current) saveNow(); };
    const leave = (e) => { if (window.__jogaSkipLeave) return; if (pending.current || inflight.current) { e.preventDefault(); e.returnValue = ''; return ''; } };
    // Ein anderer Tab hat die lokale Kopie geschrieben: ohne eigene ungespeicherte Änderungen dessen gespeicherten Stand übernehmen,
    // sonst diesen Tab als veraltet markieren (nichts überschreiben, nichts verwerfen)
    const other = (e) => {
      if (e.key !== SYNC.META_KEY || !e.newValue) return;
      let m; try { m = JSON.parse(e.newValue); } catch (x) { return; }
      if (!m || m.writer === tabId.current || m.stamp === lastSeen.current || m.env !== api.env) return;
      if (m.hash && m.hash === lastHash.current && (m.base || null) === (meta.current.etag || null)) { lastSeen.current = m.stamp; return; } // gleicher Inhalt
      if (!pending.current && !inflight.current && !m.pending && !blocked.current) {
        const l = SYNC.readLocal(localStorage); if (!l || l.error || l.stamp !== m.stamp) return;
        meta.current = { etag: l.base, rev: l.rev || 0 }; lastSeen.current = l.stamp; lastHash.current = l.hash; const adopted = migrateState({ ...emptyState(), ...l.state }); setState(prev => keepCache(prev, adopted)); setSync('gespeichert');
      } else if ((pending.current || inflight.current) && blocked.current !== 'veraltet') {
        // Benachrichtigung kommt verspätet und dieser Tab hat danach selbst geschrieben: seine Kopie ist die aktuelle, der andere Tab wird veraltet
        const cur = SYNC.peekLocal(localStorage); if (cur && cur.writer === tabId.current) return;
        markStale('In einem anderen Tab wurde inzwischen ein anderer Stand geladen oder gespeichert.');
      }
      // Ohne eigene Änderungen und während der andere Tab noch ungespeichert ist: abwarten (Übernahme, sobald er gespeichert hat)
    };
    window.addEventListener('online', on); window.addEventListener('beforeunload', leave); window.addEventListener('storage', other);
    return () => { window.removeEventListener('online', on); window.removeEventListener('beforeunload', leave); window.removeEventListener('storage', other); };
  }, []);
  const retrySave = () => { if (blocked.current === 'nichtgeladen') { if (!pending.current) return load(); blocked.current = null; } retryN.current = 0; saveNow(); };
  // PR 2: Vor einem kostenpflichtigen Auftrag muss der Server die Auftragsreferenz bestätigt haben. Wartet, bis der Zustand die Referenz
  // enthält (pred), speichert sofort und meldet 'ok' erst, wenn genau dieser Stand vom Server bestätigt ist. Sonst ein Grund; dann startet nichts.
  const ensureSaved = async (pred, ms = 20000) => {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) {
      const st = stateRef.current;
      if (st && pred(st)) {
        if (blocked.current) return 'Speichern blockiert (' + blocked.current + ')';
        if (!pending.current && !inflight.current) return ce.current.mgr ? await ce.current.mgr.ensure(Math.max(2000, ms - (Date.now() - t0))) : 'ok';
        if (!inflight.current) { const r = await saveNow(); if (r === 'ok' && !pending.current && pred(stateRef.current)) return ce.current.mgr ? await ce.current.mgr.ensure(Math.max(2000, ms - (Date.now() - t0))) : 'ok'; if (r === 'conflict' || r === 'toolarge') return r === 'conflict' ? 'Konflikt' : 'Dokument zu groß'; if (r === 'error') return 'Serverfehler beim Speichern'; }
      }
      await new Promise(r => setTimeout(r, 150));
    }
    return 'keine Serverbestätigung nach ' + Math.round(ms / 1000) + ' Sek.';
  };
  window.__jogaEnsureSaved = ensureSaved;
  const downloadWork = () => { const f = SYNC.workFile(stateRef.current, api.env, meta.current, pending.current); if (ce.current.mgr) f.cePending = [...ce.current.mgr.entries.values()].map(e => ({ id: e.id, phase: e.phase, at: e.at, sha256: e.sha, raw: e.raw })); const blob = new Blob([JSON.stringify(f)], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'joga-arbeitsstand-' + (api.env || 'unbekannt') + '-' + new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-') + '.json'; document.body.appendChild(a); a.click(); a.remove(); info({ downloadedAt: new Date().toISOString() }); };
  // Konflikt lösen – nur ausdrücklich: Serverstand übernehmen (eigene ungespeicherte Änderungen verwerfen) oder eigenen Stand bewusst darüberschreiben
  const takeServer = () => { if (!window.confirm('Serverstand laden? Deine hier noch nicht gespeicherten Änderungen werden verworfen.' + (syncInfo.downloadedAt ? '' : '\n\nDu hast deinen Arbeitsstand noch nicht heruntergeladen.'))) return; pending.current = false; lastSeen.current = SYNC.clearPending(localStorage, tabId.current); info({ conflict: null }); load(); };
  // Bewusstes Überschreiben (nur über den geführten Dialog): geschrieben wird atomar auf genau den Serverstand, der gegenübergestellt wurde
  const overwriteWith = async (etag, rev) => { meta.current = { etag: etag || 'none', rev: rev || 0 }; blocked.current = null; pending.current = true; const r = await saveNow(); if (r === 'ok') info({ conflict: null }); return r; };
  const loadServerForCompare = async () => { const r = await api.load(); return { ...r, data: migrateState(r.data && r.data.reels ? { ...emptyState(), ...r.data } : emptyState()) }; };
  // Admin-Abfrage: Wert lebt nur bis zur einen Anfrage (keine Speicherung im Browser, kein Sitzungs-Token)
  const [adminAsk, setAdminAsk] = useState(null);
  const askAdmin = (title) => new Promise(resolve => setAdminAsk({ title, resolve: (v) => { setAdminAsk(null); resolve(v); } }));
  const syncApi = { ceSum, ce: () => ce.current, ceDeps, sync, info: syncInfo, meta: meta.current, pending: pending.current, retrySave, downloadWork, takeServer, overwriteWith, loadServerForCompare, measure: () => api.meta(), stateRef, askAdmin, afterRestore: async () => { clearTimeout(timer.current); pending.current = false; lastSeen.current = SYNC.clearPending(localStorage, tabId.current); await load(); info({ backupsChanged: Date.now() }); }, migrate: (d) => migrateState({ ...emptyState(), ...d }) };

  // Testumgebung: Neubefüllung aus Live (Schritt E). Auswahl und Vorschau im Dialog; Live wird nur gelesen.
  const [seedOpen, setSeedOpen] = useState(false);
  const seedFromLive = async (opts) => {
    const admin = await askAdmin('Live-Daten in die Testumgebung kopieren'); if (!admin) return null;
    const before = sync; clearTimeout(timer.current); setSync('kopiert');
    try {
      const d = await api.seedFromLive(admin, meta.current.etag || 'none', opts);
      pending.current = false; lastSeen.current = SYNC.clearPending(localStorage, tabId.current); await load();
      info({ backupsChanged: Date.now() }); // neue Sicherung „Vor Live-Kopie“ sofort in der Backup-Liste
      return d;
    } catch (e) { setSync(before); if (pending.current && !blocked.current) timer.current = setTimeout(saveNow, 1200); throw e; }
  };



  if (needPin) return <PinGate onDone={(p) => { localStorage.setItem(PIN_KEY, p); load(); }} />;
  if (!state) return <div className="gate"><Wordmark /><p className="txt-muted">{sync}</p></div>;

  // Fünf Hauptpunkte (STUNDEN = Stundenwerkstatt). Board, Review, Drehplan, Hooks, Moves und Oli sind eingeordnet, nicht gelöscht.
  const tabs = [['heute', 'HEUTE'], ['content', 'CONTENT'], ['produktion', 'PRODUKTION'], ['analyse', 'ANALYSE'], ['stunden', 'STUNDEN']];
  const detailOpen = openContent && state.content.some(c => c.id === openContent);
  return (
    <div className="app">
      <div className="topbar">
        <Wordmark />
        <span className="topbar-actions">
          <button className={`sync ${sync}`} data-sync onClick={() => setStoreOpen(!storeOpen)} style={{ background: 'none', border: 0, cursor: 'pointer', padding: 0 }}>{sync === 'gespeichert' && ceSum && !ceSum.allSaved ? 'nicht vollständig gespeichert' : SYNC_LABEL[sync] || sync}{syncInfo.local && !syncInfo.local.ok ? ' · lokal ✗' : ''}{ceSum && !ceSum.allSaved ? ' · Konzepte: ' + ceSum.status : ''}</button>
          {expStatus && <button className={'btn btn-sm' + (exp ? ' primary' : '')} data-export-btn onClick={() => { setOpenContent(null); setLib(null); setLab(false); setExp(!exp); window.scrollTo(0, 0); }}>Export</button>}
          <button className={'btn btn-sm' + (lib ? ' primary' : '')} data-lib-btn onClick={() => { setOpenContent(null); setExp(false); setLib(lib ? null : 'hooks'); }}>Bibliothek</button>
          <ThemeToggle />
        </span>
      </div>
      <SyncBanner s={syncApi} open={storeOpen} setOpen={setStoreOpen} />
      {adminAsk && <AdminDialog ask={adminAsk} />}
      {api.env === 'test' && <div data-test-env className="testbar">
        <span><b>TESTUMGEBUNG</b> · eigene Testdaten, Live bleibt unberührt</span>
        <button className="btn btn-sm" data-seed-live onClick={() => setSeedOpen(true)}>Live-Daten kopieren …</button>
      </div>}
      {seedOpen && api.env === 'test' && <SeedDialog s={syncApi} run={seedFromLive} onClose={() => setSeedOpen(false)} />}
      <main className={'w-' + (exp && expStatus ? 'export' : lab ? 'lab' : lib ? 'lib' : detailOpen ? 'detail' : tab)}>
        {exp && expStatus ? <ExportView status={expStatus} onClose={() => setExp(false)} />
          : lab ? <LabView key={lab} state={state} update={update} start={lab} onClose={() => setLab(false)} gotoContent={(id) => { setLab(false); gotoContent(id); }} />
          : lib ? <BibliothekView state={state} update={update} sub={lib} setSub={setLib} hookCtx={hookCtx} setHookCtx={setHookCtx} onClose={() => setLib(null)} />
          : detailOpen ? <ContentDetail key={openContent} id={openContent} state={state} update={update} onClose={() => setOpenContent(null)} gotoContent={gotoContent} />
          : <>
            {tab === 'heute' && <HeuteView state={state} update={update} gotoContent={gotoContent} gotoBriefing={gotoBriefing} gotoLab={(m) => setLab(m || 'gen')} />}
            {tab === 'content' && <ContentView state={state} update={update} gotoContent={gotoContent} />}
            {tab === 'plan' && <PlanView state={state} gotoContent={gotoContent} ui={ui} setUi={setUi} />}
            {tab === 'produktion' && <ProduktionView state={state} update={update} ui={ui} setUi={setUi} gotoContent={gotoContent} gotoHooks={(c) => { setHookCtx(c); setLib('hooks'); }} />}
            {tab === 'stunden' && <WerkstattView state={state} update={update} />}
            {tab === 'analyse' && <AnalyseView state={state} update={update} ui={ui} setUi={setUi} gotoContent={gotoContent} />}
          </>}
      </main>
      <nav className="tabs" data-main-nav>{tabs.map(([k, l]) => <button key={k} data-nav={k} className={tab === k ? 'on' : ''} onClick={() => { setTab(k); setLab(false); }}>{l}</button>)}</nav>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
