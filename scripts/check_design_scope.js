// Prüft für Design-PRs: keine Änderung an Logik, Generatoren, Prompts, INSIGHTS-Berechnung, Speicher, Backup oder Server.
// Aufruf: node scripts/check_design_scope.js [basis=main]
const { execSync } = require('child_process');
const base = process.argv[2] || 'main';
const PROTECTED = ['netlify/', 'src/lab_lib.js', 'src/lab_core.js', 'src/lab_engine.js', 'src/lab_insights.js', 'src/store_sync.js', 'src/werkstatt_core.js', 'src/tile_render.js', 'src/seed_moves.json'];
const changed = execSync('git diff --name-only ' + base + '...HEAD', { encoding: 'utf8' }).split('\n').filter(Boolean);
const bad = changed.filter(f => PROTECTED.some(p => f === p || f.startsWith(p)));
// Engine-relevanter Teil von lab_pipeline.jsx (bis „Export der gespeicherten Läufe“) muss unverändert sein
const part = (ref) => execSync('git show ' + ref + ':src/lab_pipeline.jsx', { encoding: 'utf8' }).split('// Export der gespeicherten Läufe')[0];
const pipeOk = part(base) === part('HEAD');
console.log('Geänderte Dateien:', changed.length); changed.forEach(f => console.log('  ' + f));
if (bad.length) console.log('FEHLER: geschützte Dateien geändert:', bad.join(', '));
if (!pipeOk) console.log('FEHLER: engine-relevanter Teil von lab_pipeline.jsx geändert');
if (!bad.length && pipeOk) console.log('OK: keine Änderungen an Logik, Generatoren, Prompts, INSIGHTS-Berechnung, Speicher, Backup oder Server');
process.exit(bad.length || !pipeOk ? 1 : 0);
