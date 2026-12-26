// Export-Modul (Architektur C) – feste Grenzen und Versionen. Änderungen nur per PR.
// Worker-Image ist per Digest gepinnt: Ein Worker-Update ändert die App nie still.
const FLY_FRA = 1.154; // Regionsaufschlag Frankfurt (Fly-Preisseite, Stand Dez. 2026); Amsterdam ist bei Fly abgekündigt
// Je Umgebung eigene Ressourcen. Welche Umgebung ein Deploy bedient, folgt aus seinen Variablen (Bucket-Endung);
// jede Anfrage muss zusätzlich laut dataEnv zur selben Umgebung gehören, sonst lehnt der Server ab.
export const EXPORT_ENVS = {
  test: {
    workerImage: 'registry.fly.io/joga-media-worker-test@sha256:614163499e47fbb2ad27457297d54a66294d83b0dafd8f5297c0dd636fd21591', // joga-media-worker@7221d88 (Phase 2: Carousel-Modus; enthält Phase 1)
    cleanupUrl: 'https://joga-media-cleanup-test.stpauli20359.workers.dev', // joga-media-worker@4f488ba (Takt 1 min)
    dailyLimit: 20,
  },
  live: {
    // joga-media-worker@f4b3f8c (Quellstand wie TEST 7221d88, gleiches Basis-Image), gebaut und getestet im Workflow „Worker-Image (LIVE)“ 25.12.
    workerImage: 'registry.fly.io/joga-media-worker-live@sha256:d6b2d909858f19b8775c6bd4a4bb33178b5181f3497d27a752b12b053edb5c91',
    cleanupUrl: 'https://joga-media-cleanup-live.stpauli20359.workers.dev',
    dailyLimit: 30,
  },
};
export const EXPORT_CONFIG = {
  region: 'fra',
  defaultSize: 'performance-2x',
  upsizeTo: 'performance-4x',
  allowedSizes: ['performance-2x', 'performance-4x'], // manuelle Wahl pro Auftrag, keine Automatik
  ratesUsdPerHour: { 'performance-2x': +(0.0917 * FLY_FRA).toFixed(5), 'performance-4x': +(0.1833 * FLY_FRA).toFixed(5) },
  egressUsdPerGb: 0.02,
  maxConcurrent: 1,
  hardLimitMs: 11 * 60e3,        // harter Abbruch im Worker: 10 min Laufzeitgrenze + 1 min für letzten Upload/Bericht
  maxCostUsd: 0.05,              // Kostengrenze pro AUFTRAG inkl. aller automatischen Wiederholungen; Worker erhält das Restbudget
  minAttemptBudgetUsd: 0.003,    // darunter wird kein weiterer Versuch gestartet
  egressReserveUsd: 0.003,       // Reserve Datenverkehr je Versuch (ca. 150 MB)
  maxApprovedBudgetUsd: 0.25,    // Obergrenze für eine ausdrücklich freigegebene höhere Auftragsgrenze
  costReserveS: 90,              // Maschinenstart vor dem Prozess + Beendigung danach
  projectionLimitS: 600,         // Hochrechnung nach Clip 1
  minDiskBytes: 6e9,             // geforderte freie Platte
  maxSourceBytes: 4e9,
  maxSourceSeconds: 300,
  maxSegments: 10,
  maxAttempts: 2,                // höchstens eine automatische Wiederholung, nur bei Infrastrukturausfall
  lockStaleMs: 25 * 60e3,
  partSize: 8 * 1024 * 1024,      // kleinere Teile: weniger Wiederholung nach Abbruch bei langsamem Mobilfunk
  partUrlTtlS: 15 * 60,
  workerUrlTtlS: 60 * 60,        // Laufzeit + Wiederholung
  downloadTtlS: 10 * 60,
  sigWindowS: 300,
  encode: { preset: 'fast', crf: 20, maxrate: '8M', bufsize: '16M', audioBitrate: '160k' },
  allowWithoutClientKey: false,  // Anlegen nur mit Idempotenz-Schlüssel
  allowedMaxFps: [30],           // optionale Bildratengrenze; ohne Angabe bleibt die Originalrate
  zip: true,                     // ZIP aller Clips im selben Auftrag (zählt zu Laufzeit und Kosten)
};
// Umgebung eines Deploys aus seinen Variablen: Bucket UND Fly-App müssen dieselbe Endung tragen, sonst keine
export function exportEnvOf(env) {
  const b = String(env.R2_BUCKET || ''), f = String(env.FLY_APP || '');
  for (const e of Object.keys(EXPORT_ENVS)) if (b.endsWith('-' + e) && f.endsWith('-' + e)) return e;
  return null;
}
