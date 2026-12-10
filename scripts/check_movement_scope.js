// Prüft für Movement-PRs (PR 1b): Die Movement-Version darf sich bewusst ändern, die Content-Engine-Version nicht,
// brain.mjs bleibt inhaltlich unverändert, und geändert sind nur erlaubte Dateien. Aufruf: node scripts/check_movement_scope.js [basis=origin/main]
const { execSync } = require('child_process'), fs = require('fs');
const V = require('./versions.js');
const base = process.argv[2] || 'origin/main';
const at = (ref) => (f) => { try { return execSync('git show ' + ref + ':' + f, { encoding: 'utf8' }); } catch (e) { return ''; } };
const head = (f) => fs.readFileSync(f, 'utf8');
// Versionsberechnung des Basisstands mit dessen eigener Dateiliste (ohne brain.mjs), damit die alte Kennung exakt stimmt
const baseFiles = ['src/lab_lib.js', 'src/lab_core.js', 'src/lab_engine.js', 'netlify/lib/lab-ai.mjs'];
const crypto = require('crypto'); const h8 = (s) => crypto.createHash('sha256').update(s).digest('hex').slice(0, 8);
const mBase = h8(baseFiles.map(at(base)).concat([at(base)('src/lab_pipeline.jsx').split('// Export der gespeicherten Läufe')[0]]).join('\n').replace(/\r\n/g, '\n'));
const mHead = V.movementHash(head), cBase = V.contentHash(at(base)), cHead = V.contentHash(head);
const brainSame = at(base)('netlify/lib/brain.mjs') === head('netlify/lib/brain.mjs');
const ALLOWED = ['src/lab_core.js', 'src/lab_engine.js', 'src/lab_pipeline.jsx', 'src/lab_gen.jsx', 'src/lab_insights.js', 'netlify/lib/lab-ai.mjs', 'scripts/versions.js', 'scripts/check_movement_scope.js',
  'build/app.js', 'index.html', 'package.json', 'docs/', 'tests/'];
const changed = execSync('git diff --name-only ' + base, { encoding: 'utf8' }).split('\n').filter(Boolean).concat(execSync('git ls-files --others --exclude-standard', { encoding: 'utf8' }).split('\n').filter(Boolean));
const bad = changed.filter(f => !ALLOWED.some(a => f === a || (a.endsWith('/') && f.startsWith(a))));
console.log('Movement-Engine-Version: ' + V.MOVEMENT_PHASE + '+' + mBase + ' (' + base + ') → ' + V.MOVEMENT_PHASE + '+' + mHead + ' (Arbeitsstand, bewusst verändert)');
console.log('Content-Engine-Version: ' + V.CONTENT_PHASE + '+' + cBase + ' → ' + V.CONTENT_PHASE + '+' + cHead);
const errs = [];
if (cBase !== cHead) errs.push('Content-Engine-Version verändert');
if (!brainSame) errs.push('netlify/lib/brain.mjs inhaltlich verändert');
if (bad.length) errs.push('nicht erlaubte Dateien geändert: ' + bad.join(', '));
errs.forEach(e => console.log('FEHLER: ' + e));
if (!errs.length) console.log('OK: Content-Engine-Version und brain.mjs unverändert, nur erlaubte Dateien geändert');
process.exit(errs.length ? 1 : 0);
