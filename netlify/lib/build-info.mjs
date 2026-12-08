// Wird beim Netlify-Build von build.js überschrieben (COMMIT_REF gibt es nur beim Build, nicht zur Laufzeit der Functions).
// Lokal und im Repository: leere Kennung.
export const BUILD_INFO = { commit: '', engineVersion: '', builtAt: '' };
