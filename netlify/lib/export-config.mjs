// Export-Modul (Architektur C) – feste Grenzen und Versionen. Änderungen nur per PR.
// Worker-Image ist per Digest gepinnt: Ein Worker-Update ändert die App nie still.
const FLY_FRA = 1.154; // Regionsaufschlag Frankfurt (Fly-Preisseite, Stand Dez. 2026); Amsterdam ist bei Fly abgekündigt
export const EXPORT_CONFIG = {
  workerImage: 'registry.fly.io/joga-media-worker-test@sha256:b7f2322fbaccf3c708c94eb625b657aa189caeaa257c3a78fe75fc3be62150f3', // joga-media-worker@66c7a4d
  cleanupUrl: 'https://joga-media-cleanup-test.stpauli20359.workers.dev', // joga-media-worker@4f488ba (Takt 1 min)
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
  dailyLimit: { test: 20, live: 30 },
  maxAttempts: 2,                // höchstens eine automatische Wiederholung, nur bei Infrastrukturausfall
  lockStaleMs: 25 * 60e3,
  partSize: 8 * 1024 * 1024,      // kleinere Teile: weniger Wiederholung nach Abbruch bei langsamem Mobilfunk
  partUrlTtlS: 15 * 60,
  workerUrlTtlS: 60 * 60,        // Laufzeit + Wiederholung
  downloadTtlS: 10 * 60,
  sigWindowS: 300,
  encode: { preset: 'fast', crf: 20, maxrate: '8M', bufsize: '16M', audioBitrate: '160k' },
  allowWithoutClientKey: false,  // Anlegen nur mit Idempotenz-Schlüssel
  requiredSuffix: '-test',       // Spike: nur TEST-Bucket und TEST-App zulässig
};
