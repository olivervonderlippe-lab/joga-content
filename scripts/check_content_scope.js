// Prüft für Content-Engine-PRs: Die Movement-Engine-Version bleibt unverändert, brain.mjs bleibt unverändert,
// und die Content-Engine-Version wird ausgegeben. Aufruf: node scripts/check_content_scope.js [basis=origin/main]
const { execSync } = require('child_process'), fs = require('fs');
const V = require('./versions.js');
const base = process.argv[2] || 'origin/main';
const at = (ref) => (f) => execSync('git show ' + ref + ':' + f, { encoding: 'utf8' });
const head = (f) => fs.readFileSync(f, 'utf8');
const mBase = V.movementHash(at(base)), mHead = V.movementHash(head);
const brainSame = at(base)('netlify/lib/brain.mjs') === head('netlify/lib/brain.mjs');
let cHead = null; try { cHead = V.contentHash(head); } catch (e) { cHead = '(keine Content-Engine-Dateien)'; }
console.log('Movement-Engine-Version: ' + V.MOVEMENT_PHASE + '+' + mBase + ' (' + base + ') → ' + V.MOVEMENT_PHASE + '+' + mHead + ' (Arbeitsstand)');
console.log('Content-Engine-Version: ' + V.CONTENT_PHASE + '+' + cHead);
if (mBase !== mHead) console.log('FEHLER: Movement-Engine-Version verändert');
if (!brainSame) console.log('FEHLER: netlify/lib/brain.mjs verändert');
if (mBase === mHead && brainSame) console.log('OK: Movement Engine und brain.mjs unverändert');
process.exit(mBase === mHead && brainSame ? 0 : 1);
