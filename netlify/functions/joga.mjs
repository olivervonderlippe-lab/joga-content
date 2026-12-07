// KI-Impulse für Hooks. Liefert Rohmaterial, keine fertigen Texte – Oliver formuliert.
// Braucht ANTHROPIC_API_KEY als Umgebungsvariable. Zugriffsschutz wie bei data.mjs (lib/auth.mjs).

import { JOGA_BRAIN } from '../lib/brain.mjs';
import { getStore } from '@netlify/blobs';
import { checkAuth } from '../lib/auth.mjs';

const MUSTER = {
  REACH: `Muster REACH (holt neue Leute): eine alltägliche Fähigkeit (Aufstehen, Bücken, Boden, Treppen) oder eine ehrliche Behauptung mit Zahl, 10–30 Sekunden. Treffer aus deinen Daten (Aug–Nov 2026, Facebook/Instagram): "Ich will nicht möglichst lange jung aussehen. Ich will möglichst lange alles selbst können." (542.000 Aufrufe), "Die geilste Bewegungsroutine der Welt?" (271.000), "Zwei Minuten. Zwei Moves." (205.000), "Bücken ist keine Altersfrage. Es ist eine Benutzungsfrage." (142.000), "Dein Alter steht im Ausweis. Wie alt sich dein Körper verhält, ist eine andere Geschichte." (139.000), "Aufstehen können wir alle. Bis wir es irgendwann nicht mehr können." (116.000), Instagram: "Wann bist du das letzte Mal vom Boden aufgestanden, ohne dich abzustützen?". Schwach: Begrüßungen ("Moin"), Platzhalter, reine Montagen. Ziel: Follower.`,
  DO: `Muster DO (Mitmachen): Nutzen + Dauer, Format "1 Minute JOGA" mit Untertitel (für deine Hüfte / nach 8 Stunden Sitzen / wenn du morgens eingerostet bist). Treffer: "Eine Minute. Mehr will ich gar nicht von dir." (91.000), "Eine Minute für später." (84.000). Abschluss immer "Morgen wieder." Ziel: Saves.`,
  US: `Muster US (Gespräch/Bedürfnisse): eine echte Frage an die Leute, Bewegung im Hintergrund. Belegte Muster: "Was willst du mit 70 noch können?", "Was fällt dir heute schwerer als vor zehn Jahren?", "Ihr habt gesagt: [Problem]. Also machen wir heute genau das." Kein Engagement-Bait. Ziel: echte Antworten in Kommentaren.`,
  ME: `Muster ME (Oliver kennenlernen): eine Haltung, ein Satz, Alter als Kontext. Treffer: "Mit 56 trainiere ich Kraft nicht nur mit Gewichten, sondern gern mit dem Körpergewicht." (104.000), "Mit 56 beweglicher sein als mit 36?" (Instagram), "Mit 56 trainiere ich nicht mehr für Optik. Sondern dafür, mit 70 noch beweglich zu sein." Ziel: Kommentare.`,
};

function buildPrompt(type, p) {
  if (type === 'hookImpuls') {
    return `${JOGA_BRAIN}

Aufgabe: Liefere 6 Hook-IMPULSE für ein JOGA-Reel. Impulse sind Rohmaterial: Richtung, Bild, Zahl, Kontrast – kurz genug, dass Oliver daraus seine eigene Zeile macht. Keine fertigen Slogans, keine Erklärung.

Typ: ${p.typ}
${MUSTER[p.typ] || ''}
Thema/Körperbereich: ${p.thema}
Moves im Video: ${p.moves || 'offen'}
${p.notiz ? 'Notiz von Oliver: ' + p.notiz : ''}

Format: 6 Zeilen, je max. 12 Wörter, nummeriert 1–6. Mindestens zwei mit einer Zahl, Kontrast (nicht X, sondern Y) nur, wenn er echt ist, höchstens bei einem Impuls. Keine zwei mit demselben Mechanismus. Nichts davor, nichts danach.`;
  }
  if (type === 'minuteTitel') {
    return `${JOGA_BRAIN}

Aufgabe: 6 Untertitel für das Format "1 MINUTE JOGA". Jeder Untertitel nennt einen konkreten Nutzen oder eine Alltagssituation in 2–6 Wörtern, GROSSBUCHSTABEN, ohne Punkt. Beispiele der Machart: FÜR DEINE HÜFTE / NACH 8 STUNDEN SITZEN / BEVOR DU AUFS SOFA GEHST.
Körperbereich/Thema: ${p.thema}
Moves: ${p.moves || 'offen'}
Nur die 6 Zeilen, nummeriert.`;
  }
  return `${JOGA_BRAIN}\n\n${JSON.stringify(p)}`;
}

export default async (req, context) => {
  const denied = await checkAuth(req, context, getStore);
  if (denied) return denied;
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return new Response(JSON.stringify({ error: 'ANTHROPIC_API_KEY fehlt in den Netlify-Umgebungsvariablen' }), { status: 500 });

  const { type, params } = await req.json();
  const body = { model: 'claude-sonnet-4-6', max_tokens: 400, messages: [{ role: 'user', content: buildPrompt(type, params || {}) }] };
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify(body),
  });
  const data = await r.json();
  if (!r.ok) return new Response(JSON.stringify({ error: data.error?.message || 'API-Fehler' }), { status: 500 });
  const text = (data.content || []).filter(b => b.type === 'text').map(b => b.text).join('\n');
  const lines = text.split('\n').map(l => l.replace(/^\s*\d+[.)]\s*/, '').trim()).filter(Boolean);
  return new Response(JSON.stringify({ lines }), { status: 200, headers: { 'content-type': 'application/json' } });
};

export const config = { path: '/api/joga', rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
