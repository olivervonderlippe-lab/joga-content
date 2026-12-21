// Export-Modul (Architektur C) – feste Grenzen und Versionen. Änderungen nur per PR.
// Worker-Image ist per Digest gepinnt: Ein Worker-Update ändert die App nie still.
const FLY_AMS = 1.038; // Regionsaufschlag Amsterdam (Fly-Preisseite, Stand Dez. 2026)
export const EXPORT_CONFIG = {
  workerImage: 'registry.fly.io/joga-media-worker-test@sha256:ef50fd5bc41eb472b813adc97e5219d62f673b3498df3d088b97133b0d945eb5', // joga-media-worker@39a7443
  cleanupUrl: '',  // https://joga-media-cleanup-test.<subdomain>.workers.dev (nach dem ersten Worker-Deploy eingetragen)
  region: 'ams',
  defaultSize: 'performance-2x',
  upsizeTo: 'performance-4x',
  ratesUsdPerHour: { 'performance-2x': +(0.0917 * FLY_AMS).toFixed(5), 'performance-4x': +(0.1833 * FLY_AMS).toFixed(5) },
  egressUsdPerGb: 0.02,
  maxConcurrent: 1,
  hardLimitMs: 15 * 60e3,        // harter Abbruch im Worker
  projectionLimitS: 600,         // Hochrechnung nach Clip 1
  minDiskBytes: 6e9,             // geforderte freie Platte
  maxSourceBytes: 4e9,
  maxSourceSeconds: 300,
  maxSegments: 10,
  dailyLimit: { test: 20, live: 30 },
  maxAttempts: 2,                // höchstens eine automatische Wiederholung, nur bei Infrastrukturausfall
  lockStaleMs: 25 * 60e3,
  partSize: 16 * 1024 * 1024,
  partUrlTtlS: 15 * 60,
  workerUrlTtlS: 60 * 60,        // Laufzeit + Wiederholung
  downloadTtlS: 10 * 60,
  sigWindowS: 300,
  encode: { preset: 'fast', crf: 20, maxrate: '8M', bufsize: '16M', audioBitrate: '160k' },
  requiredSuffix: '-test',       // Spike: nur TEST-Bucket und TEST-App zulässig
};
