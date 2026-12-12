// Versionskennungen der Engines aus ihren generierungsrelevanten Quellen (gemeinsam für build.js und die Prüfskripte).
// Movement Engine: Bibliothek, Kern (inkl. Prüfstand-Aufbau reviewState), Engine, KI-Prompts, brain.mjs und der Engine-Teil von lab_pipeline.jsx (bis „Export der gespeicherten Läufe“).
// Content Engine: src/content_engine.js, src/content_dev.js und netlify/lib/content-ai.mjs (eigenes Markenmodul, eigene Prompts, eigener Aufruf).
const crypto = require('crypto');
const MOVEMENT_PHASE = 'P1-d', CONTENT_PHASE = 'CE2-a';
// PR 1b: brain.mjs steht im System-Prompt jedes Movement-KI-Aufrufs und ist daher generierungsrelevant.
const MOVEMENT_FILES = ['src/lab_lib.js', 'src/lab_core.js', 'src/lab_engine.js', 'netlify/lib/lab-ai.mjs', 'netlify/lib/brain.mjs'];
// PR 2: src/content_dev.js (Creative Development: Konzeptmodell, Prüfung, Ablauf) ist generierungs- und prüfungsrelevant.
const CONTENT_FILES = ['src/content_engine.js', 'src/content_dev.js', 'netlify/lib/content-ai.mjs'];
const h8 = (s) => crypto.createHash('sha256').update(s).digest('hex').slice(0, 8);
// read(f) liefert den Dateiinhalt (Arbeitskopie oder ein Git-Stand)
const movementHash = (read) => h8(MOVEMENT_FILES.map(read).concat([read('src/lab_pipeline.jsx').split('// Export der gespeicherten Läufe')[0]]).join('\n').replace(/\r\n/g, '\n'));
const contentHash = (read) => h8(CONTENT_FILES.map(read).join('\n').replace(/\r\n/g, '\n'));
module.exports = { MOVEMENT_PHASE, CONTENT_PHASE, MOVEMENT_FILES, CONTENT_FILES, movementHash, contentHash };
