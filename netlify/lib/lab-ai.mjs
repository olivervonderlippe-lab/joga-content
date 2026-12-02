// JOGA LAB: KI-Aufrufe mit erzwungener strukturierter Ausgabe (Tool-Schema), Schema-Prüfung und getrennten Fehlerarten.
// Wird von der Hintergrundfunktion lab-background genutzt (Netlify bricht normale Functions nach 10 Sekunden ab).
import { JOGA_BRAIN } from './brain.mjs';

export const MODEL = 'claude-sonnet-4-6';

export const LAB_RULES = `JOGA LAB – Regeln für Content-Ideen.
Formate: Daily Stretch (Mobilisation, Aktivierung, gehaltene Dehnungen, wenige Positionswechsel), Daily Moves (kurze Routine mit dynamischen Wiederholungen zum Nachmachen), Mini Flow (fließende Sequenz, kurze Haltezeiten, sinnvolle Übergänge), Mini Statement (kurze persönliche Aussage, gesprochen).
Referenz 001 „Richtig geil am Morgen. Und auch abends.“ (33 Sek. Video, ca. 10 Min. Übung): dynamische Wiederholungen und gehaltene Dehnungen kombiniert, wenige Positionswechsel (alles am Boden, gruppiert nach Lage), konkrete Dosierung im Bild („Arsch hoch 30x“, „1 Minute“), Videolänge und Übungsdauer getrennt, einfache Kamera, direkte Sprache, Bewegung als Körperpflege. Prinzipien übernehmen, Video nicht kopieren.
Bewegungen: NUR IDs aus der mitgelieferten Liste verwenden. Keine IDs erfinden. Dosierung innerhalb des angegebenen Bereichs für das Format. Nach Ausgangslage gruppieren (z. B. erst Rückenlage, dann Vierfüßler, dann Stand), keine unnötigen Wechsel. Je-Seite-Bewegungen bleiben je Seite. Bei Mini Flow muss jede Bewegung aus dem Ausstieg der vorherigen erreichbar sein.
Sprache: Interne Übungsnamen bleiben etabliert (Down Dog, Cat Cow, Schulterbrücke). Texteinblendungen sind öffentliche JOGA-Sprache: kurz, verständlich, mit Dosis („Rücken drehen. 10x je Seite.“). Nicht jede Übung braucht einen frechen Namen.
Statements: Die Statement-Bibliothek ist Stil- und Haltungsreferenz. Entwickle NEUE Gedanken über Bewegung, Körperpflege, Älterwerden, Alltag. Nicht umformulieren, was schon existiert. Keine erfundenen Erlebnisse als Tatsache: persönliche Aussagen sind Vorschläge zur Freigabe. Keine Heilsversprechen, keine medizinischen Behauptungen.
Caption: keine Emojis, höchstens fünf Hashtags, die Hook nicht wiederholen, keine künstliche Aufforderung, Signature-Sätze nicht erzwingen. Referenz-Caption: „Morgens die Steifheit der Nacht loswerden. Abends die Anspannung des Tages. Ein bisschen Bewegung tut zu beiden Tageszeiten verdammt gut. Probier’s aus und mach es zu deiner täglichen Körperpflege.“
Gib das Ergebnis ausschließlich über das Werkzeug zurück.`;


export function labPrompt(type, p) {
  const lib = (p.statements || []).map(t => '- ' + t).join('\n');
  const hist = (p.history || []).map(t => '- ' + t).join('\n');
  if (type === 'labIdee') return `Aufgabe: Eine Content-Idee für Oliver.
Format: ${p.formatName}${p.withStatement ? ' + Mini Statement' : ''}
Thema: ${p.theme || 'frei'} · Alltagssituation: ${p.situation || 'frei'} · Körperbereich: ${p.focus || 'frei'}
Videolänge: ca. ${p.videoSec} Sek. (Summe der clip-Werte soll etwa ${p.videoSec} ergeben) · tatsächliche Übungsdauer: ${p.exerciseLabel} · Level: ${p.level} · ${p.realtime ? 'Echtzeit-Flow: Video = Übung' : 'Video zeigt Ausschnitte, Dosis im Bild'}
${p.feedback ? 'Der vorige Vorschlag hatte diese Probleme, bitte beheben: ' + p.feedback : ''}
Bewegungsliste (id | Name | Haltung | Einstieg | Ausstieg | Art | Seite | Dosis für dieses Format | Familie | Belastung H/K/S/R | ✓ = freigegeben):
${p.moves}
Statement-Bibliothek (Stilreferenz, nicht umformulieren):
${lib || '- keine'}
Zuletzt generiert (für Abwechslung, nicht wiederholen):
${hist || '- nichts'}
${p.format === 'F' ? '5 bis 9 Bewegungen.' : '4 bis 8 Bewegungen.'}`;
  if (type === 'labStatement') return `Aufgabe: Ein eigenständiges Mini Statement (ohne Bewegungssequenz).
Thema: ${p.theme || 'frei'} · Tonalität: ${p.tone || 'frei'} · Typ: ${p.stype || 'frei'} · Länge gesprochen: ${p.speakSec || 15} Sek.
Statement-Bibliothek (Stilreferenz, NICHT umformulieren, neue Gedanken):
${lib || '- keine'}
Zuletzt generiert: 
${hist || '- nichts'}`;
  if (type === 'labText') return `Aufgabe: Nur das Feld „${p.field}“ neu formulieren${p.style ? ' (' + p.style + ')' : ''}. Bewegungen bleiben unverändert.
Aktueller Content: ${JSON.stringify(p.current)}
Statement-Bibliothek (Stilreferenz): 
${lib || '- keine'}`;
  return '';
}



const S = { type: 'string' };
const SA = { type: 'array', items: { type: 'string' } };
const NS = { type: ['string', 'null'] };
export const SCHEMAS = {
  labIdee: {
    type: 'object',
    properties: {
      title: S, idea: S, theme: S,
      moves: { type: 'array', minItems: 3, maxItems: 10, items: { type: 'object', properties: { id: S, dose: { type: ['number', 'null'] }, clip: { type: 'number' }, overlay: S }, required: ['id', 'clip', 'overlay'] } },
      hook: S, hooks: SA, cover: S, statement: NS, statementType: S, voiceover: NS, caption: S, hashtags: { type: 'array', items: S, maxItems: 5 }, shooting: S, cut: S, music: S,
    },
    required: ['title', 'idea', 'moves', 'hook', 'hooks', 'cover', 'caption', 'hashtags', 'shooting'],
  },
  labStatement: {
    type: 'object',
    properties: { title: S, statement: S, statementType: S, tone: S, alternatives: SA, hook: S, cover: S, overlays: SA, caption: S, hashtags: { type: 'array', items: S, maxItems: 5 }, shooting: S, speakSec: { type: 'number' }, personal: { type: 'boolean' } },
    required: ['title', 'statement', 'hook', 'caption', 'shooting'],
  },
  labText: { type: 'object', properties: { value: { type: ['string', 'array'], items: S }, alternatives: SA }, required: ['value'] },
};
const MAXTOK = { labIdee: 3500, labStatement: 1500, labText: 600 };

// Kleine Schema-Prüfung (Pflichtfelder, Typen, Arrays), ohne Zusatzbibliothek
const typeOk = (v, t) => (Array.isArray(t) ? t : [t]).some(x => x === 'null' ? v === null : x === 'array' ? Array.isArray(v) : x === 'number' ? typeof v === 'number' && isFinite(v) : typeof v === x && !Array.isArray(v));
export function checkSchema(v, sc, path = '') {
  const errs = [];
  if (!typeOk(v, sc.type)) return [path + ': erwartet ' + sc.type];
  if (sc.type === 'object' || (Array.isArray(sc.type) && sc.type.includes('object'))) {
    (sc.required || []).forEach(k => { if (v[k] === undefined) errs.push(path + '.' + k + ': fehlt'); });
    Object.entries(sc.properties || {}).forEach(([k, s]) => { if (v[k] !== undefined) errs.push(...checkSchema(v[k], s, path + '.' + k)); });
  }
  if (Array.isArray(v) && sc.items) {
    if (sc.minItems && v.length < sc.minItems) errs.push(path + ': mindestens ' + sc.minItems + ' Einträge');
    if (sc.maxItems && v.length > sc.maxItems) errs.push(path + ': höchstens ' + sc.maxItems + ' Einträge');
    v.forEach((x, i) => errs.push(...checkSchema(x, sc.items, path + '[' + i + ']')));
  }
  return errs;
}

// Ein Aufruf. Ergebnis immer als Datensatz mit status 'done' oder 'error' und stage (netz, api, abgeschnitten, format, schema).
export async function runLab(type, params, { key, fetchImpl = fetch } = {}) {
  const t0 = Date.now();
  const rec = (o) => ({ type, model: MODEL, ms: Date.now() - t0, finishedAt: new Date().toISOString(), ...o });
  if (!SCHEMAS[type]) return rec({ status: 'error', stage: 'anfrage', error: 'Unbekannter Typ ' + type });
  if (!key) return rec({ status: 'error', stage: 'konfiguration', error: 'ANTHROPIC_API_KEY fehlt in den Netlify-Umgebungsvariablen' });
  const body = {
    model: MODEL, max_tokens: MAXTOK[type],
    system: [{ type: 'text', text: JOGA_BRAIN + '\n\n' + LAB_RULES, cache_control: { type: 'ephemeral' } }],
    tools: [{ name: 'ergebnis', description: 'Gibt das fertige Ergebnis strukturiert zurück.', input_schema: SCHEMAS[type] }],
    tool_choice: { type: 'tool', name: 'ergebnis' },
    messages: [{ role: 'user', content: labPrompt(type, params || {}) }],
  };
  let r, data, rawText = '';
  try {
    r = await fetchImpl('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' }, body: JSON.stringify(body) });
  } catch (e) { return rec({ status: 'error', stage: 'netz', error: 'Anthropic nicht erreichbar: ' + (e.message || e) }); }
  try { rawText = await r.text(); data = JSON.parse(rawText); } catch (e) { return rec({ status: 'error', stage: 'api', httpStatus: r.status, error: 'API-Antwort nicht lesbar (HTTP ' + r.status + ')', raw: rawText.slice(0, 2000) }); }
  const usage = data.usage || null;
  if (!r.ok) return rec({ status: 'error', stage: 'api', httpStatus: r.status, error: (data.error && data.error.message) || ('API-Fehler HTTP ' + r.status), usage, raw: rawText.slice(0, 2000) });
  const tool = (data.content || []).find(b => b.type === 'tool_use');
  const text = (data.content || []).filter(b => b.type === 'text').map(b => b.text).join('\n');
  if (data.stop_reason === 'max_tokens') return rec({ status: 'error', stage: 'abgeschnitten', error: 'Antwort wurde bei ' + MAXTOK[type] + ' Token abgeschnitten', usage, stopReason: data.stop_reason, raw: JSON.stringify(tool ? tool.input : text).slice(0, 2000) });
  if (!tool || typeof tool.input !== 'object') return rec({ status: 'error', stage: 'format', error: 'Keine strukturierte Antwort erhalten', usage, stopReason: data.stop_reason, raw: (text || rawText).slice(0, 2000) });
  const errs = checkSchema(tool.input, SCHEMAS[type], 'ergebnis');
  if (errs.length) return rec({ status: 'error', stage: 'schema', error: 'Antwort passt nicht zum Schema: ' + errs.slice(0, 6).join('; '), usage, stopReason: data.stop_reason, raw: JSON.stringify(tool.input).slice(0, 2000) });
  return rec({ status: 'done', json: tool.input, usage, stopReason: data.stop_reason });
}
