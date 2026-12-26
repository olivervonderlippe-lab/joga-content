// Baut index.html: Tailwind-CSS + Babel-kompiliertes JSX + Seed-Moves + Font in eine Datei.
const fs = require('fs'), { execSync } = require('child_process');
execSync('npx tailwindcss -i src/input.css -o build/app.css --minify', { stdio: 'inherit' });
// Stundenwerkstatt: gemeinsamer Kern + Ansicht vor die App; zur Laufzeit werden sie erst beim Rendern benutzt.
// Engine-Version: Phase + Prüfsumme der engine-relevanten Quellen (Bibliothek, Kern, Engine, Pipeline-Ablauf, KI-Prompts).
// UI-Teile von lab_pipeline.jsx (ab „Export der gespeicherten Läufe“) zählen nicht. Gleicher Code = gleiche Version, jede Änderung = neue Version.
const V = require('./scripts/versions.js');
const ENGINE_PHASE = V.MOVEMENT_PHASE;
const engHash = V.movementHash((f) => fs.readFileSync(f, 'utf8'));
// Content Engine: eigene Kennung aus ihren eigenen Quellen; ändert die Movement-Version nie
const ceHash = V.contentHash((f) => fs.readFileSync(f, 'utf8'));
const commit = process.env.COMMIT_REF || ''; // nur im Netlify-Build gesetzt; lokal leer, damit der Build reproduzierbar bleibt
const engBuild = 'const LAB_ENGINE_BUILD = ' + JSON.stringify({ phase: ENGINE_PHASE, hash: engHash, commit: commit.slice(0, 7) }) + ';\n';
const ceBuild = 'const CE_BUILD = ' + JSON.stringify({ phase: V.CONTENT_PHASE, hash: ceHash }) + ';\n';
console.log('Engine-Version', ENGINE_PHASE + '+' + engHash, '· Content-Engine-Version', V.CONTENT_PHASE + '+' + ceHash);
// Versionskennung für die Functions: Netlify stellt COMMIT_REF nur beim Build bereit, nicht zur Laufzeit.
// Deshalb hier fest in netlify/lib/build-info.mjs schreiben (wird danach von Netlify mit den Functions gebündelt).
// Ohne COMMIT_REF (lokal) bleibt die Datei unverändert.
if (commit) require('./scripts/build-info.js').writeBuildInfo('netlify/lib/build-info.mjs', { commit, engineVersion: ENGINE_PHASE + '+' + engHash, builtAt: new Date().toISOString() });
const brandJs = 'const BRAND_SVG = ' + JSON.stringify({ wmDark: fs.readFileSync('src/brand/JOGA_Wortmarke_typografisch_auf-anthrazit.svg', 'utf8'), wmLight: fs.readFileSync('src/brand/JOGA_Wortmarke_typografisch_auf-hell.svg', 'utf8') }) + ';\n';
fs.writeFileSync('build/all.jsx', engBuild + ceBuild + brandJs + ['src/werkstatt_core.js', 'src/werkstatt_view.jsx', 'src/daily_moves.js', 'src/daily_view.jsx', 'src/lab_lib.js', 'src/lab_core.js', 'src/lab_engine.js', 'src/lab_insights.js', 'src/content_engine.js', 'src/content_dev.js', 'src/lab_gen.jsx', 'src/lab_pipeline.jsx', 'src/lab_insights_view.jsx', 'src/content_view.jsx', 'src/content_dev_view.jsx', 'src/lab_view.jsx', 'src/store_sync.js', 'src/ce_sync.js', 'src/ce_view.jsx', 'src/export_core.js', 'src/export_view.jsx', 'src/carousel_assets.js', 'src/carousel_layout.js', 'src/carousel_core.js', 'src/carousel_view.jsx', 'src/app.jsx'].map(f => fs.readFileSync(f, 'utf8')).join('\n'));
execSync('npx babel build/all.jsx -o build/app.js', { stdio: 'inherit' });
const tpl = fs.readFileSync('src/template.html', 'utf8');
// Corporate Design: Archivo (SIL OFL) und Original-SVGs aus dem Brand-Paket v1.0, unverändert eingebettet
const svgUri = (f) => 'data:image/svg+xml;base64,' + fs.readFileSync('src/brand/' + f).toString('base64');
const archivo = 'data:font/woff2;base64,' + fs.readFileSync('src/brand/archivo-var.woff2').toString('base64');
const out = tpl
  .replace(/__FAV_LIGHT__/g, () => svgUri('JOGA_Zeichen-J_auf-hell.svg'))
  .replace(/__FAV_DARK__/g, () => svgUri('JOGA_Zeichen-J_auf-anthrazit.svg'))
  .replace('__TILEFONTS__', () => fs.readFileSync('src/tile_fonts.css', 'utf8').trim())
  .replace('__TILERENDER__', () => fs.readFileSync('src/tile_render.js', 'utf8'))
  .replace('__CSS__', () => fs.readFileSync('build/app.css', 'utf8').replace('__ARCHIVO__', archivo))
  .replace('__SEED__', fs.readFileSync('src/seed_moves.json', 'utf8').trim())
  .replace('__REACT__', () => fs.readFileSync('node_modules/react/umd/react.production.min.js', 'utf8'))
  .replace('__REACTDOM__', () => fs.readFileSync('node_modules/react-dom/umd/react-dom.production.min.js', 'utf8'))
  .replace('__JS__', () => fs.readFileSync('build/app.js', 'utf8'));
fs.writeFileSync('index.html', out);
console.log('index.html', (out.length / 1024).toFixed(0) + ' KB');
