// Trennung von Live- und Testdaten.
// Live-Speicher nur, wenn die Anfrage über die Hauptadresse kommt (kein "--" im Hostnamen,
// das tragen Deploy-Previews, Branch-Deploys und Deploy-Permalinks) UND der Deploy laut Netlify
// produktiv oder veröffentlicht ist. In allen anderen Fällen: Testspeicher (Name mit "-test").
// Im Zweifel also Test, nie Live.
export function dataEnv(req, context) {
  let host = '';
  try { host = new URL(req.url).hostname; } catch (e) { return 'test'; }
  if (!host || host.includes('--') || host === 'localhost' || host === '127.0.0.1') return 'test';
  const d = (context && context.deploy) || {};
  if (typeof d.context !== 'string') return 'live'; // ältere Laufzeit ohne Deploy-Angabe: Hostname entscheidet
  return d.context === 'production' || d.published === true ? 'live' : 'test';
}

export const storeName = (base, env) => env === 'live' ? base : base + '-test';
