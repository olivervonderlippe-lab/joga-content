// Schreibt die Versionskennung für die Netlify Functions (siehe build.js)
const fs = require('fs');
function writeBuildInfo(file, info) {
  const safe = { commit: String(info.commit || '').slice(0, 40), engineVersion: String(info.engineVersion || ''), builtAt: String(info.builtAt || '') };
  fs.writeFileSync(file, '// Automatisch beim Build erzeugt (build.js). Nicht von Hand ändern.\nexport const BUILD_INFO = ' + JSON.stringify(safe) + ';\n');
  return safe;
}
module.exports = { writeBuildInfo };
