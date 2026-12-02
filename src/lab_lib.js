/* JOGA LAB – Bibliothek V3 (additiv zu den Bewegungsdaten in lab_core.js).
   Ebenen: A Positionen, B dynamische Bewegungen, C Verbindungselemente, D Kombinationen.
   Inhalt dieses Schritts: Prüfpakete P1 (Terminologie/Aliasse), P2 (Vinyasa-Grundbausteine), P3 (Sonnengrüße).
   Alles hier ist NICHT fachlich freigegeben. Herkunft je Datensatz in `source`. Texte aus Olivers eigenen Apps
   (JOGA Journeys, Stundenwerkstatt) sind wörtlich übernommen; Positionen, Belastung, Level, Dosis sind von Claude abgeleitet. */
const LAB_LIB = (() => {
  const P_TAKEN = ['name', 'desc', 'cues'];
  const prov = (taken) => { const o = {}; ['art', 'side', 'load', 'lvl', 'fmt', 'equip', 'pos', 'inp', 'out', 'doses'].forEach(k => { o[k] = (taken || []).includes(k) ? 'übernommen' : 'abgeleitet'; }); return o; };
  const base = (o) => ({ src: 'lib3', equip: [], prio: 1, pub: '', alt: '', note: '', dir: '', lead: false, count: null, v: 1, lib: 3, cues: [], ...o, prov: prov(o.taken) });

  // Neue Position: stehende Vorbeuge (Forward Fold, Half Lift). Ohne sie lässt sich kein Sonnengruß abbilden.
  const positions = { VB: 'Stehende Vorbeuge' };
  const support = { VB: ['Füße', 'Hände'] };
  // Neue Übergänge (Ebene C, funktionell/organisch). Alle offen, zur Prüfung in ÜBERGÄNGE.
  const edges = [
    ['ST', 'VB', 'Aus der Hüfte nach vorn falten, Knie weich', 'Mit langem Rücken aufrichten, Arme heben'],
    ['VB', 'PL', 'Hände zum Boden, Schritt oder Sprung zurück in den Plank', 'Füße zu den Händen setzen'],
    ['VB', 'LU', 'Hände zum Boden, ein Bein weit nach hinten, hintere Ferse hebt, Bein streckt sich', 'Hände neben den vorderen Fuß, hinteren Fuß nach vorn setzen'],
    ['VB', 'DD', 'Hände zum Boden, Füße zurücksetzen, Hüfte hoch', 'Füße zu den Händen laufen'],
    ['VB', 'HO', 'Knie tief beugen, Gesäß sinkt zwischen die Fersen', 'Gesäß heben, Beine strecken'],
    ['BA', 'DD', 'Zehen aufstellen, Hände drücken, Hüfte hoch und zurück in den Down Dog', 'Knie ablegen, Körper kontrolliert auf den Bauch senken'],
    ['W2', 'DD', 'Hände rechts und links neben den vorderen Fuß, vorderen Fuß zurücksetzen, Hüfte hoch', 'Fuß nach vorn zwischen die Hände, hintere Ferse absetzen, Oberkörper aufrichten und öffnen'],
  ];

  // ---------- P2: Vinyasa-Grundbausteine ----------
  const J = 'Journeys', W = 'Stundenwerkstatt';
  const moves = [
    base({ id: 'v3-upsalute', pkg: 'P2', name: 'Upward Salute', jogaName: 'Reach', aliases: ['Arme heben', 'Arme hoch'], fam: 'Vinyasa', family: 'Vinyasa Flow', families: ['Standing Flow'], principles: ['EXPAND & CONTRACT'],
      layer: 'B', roles: ['B'], art: 'flow', side: 'bi', pos: 'ST', inp: ['ST'], out: ['ST', 'VB'], lvl: 1, load: { h: 0, k: 0, s: 1, r: 0 }, fmt: ['F', 'M'],
      doses: { S: null, M: { t: 'w', min: 6, max: 12, spr: 4 }, F: { t: 'w', min: 1, max: 3, spr: 4 } },
      desc: 'Einatmen, Arme hoch.', cues: ['Einatmen, Arme hoch. Ausatmen, Vorbeuge.'],
      source: [{ ref: W + ': Sonnengruß A', text: '„Einatmen, Arme hoch. Ausatmen, Vorbeuge.“' }, { ref: J, text: 'Reach – Ein: Aufrichten, Arme hoch.' }] }),
    base({ id: 'v3-chair', pkg: 'P2', name: 'Chair', jogaName: 'Power Squat', aliases: ['Utkatasana', 'Stuhl'], fam: 'Vinyasa', family: 'Standing Flow', families: ['Vinyasa Flow', 'Squat Flow'], principles: ['RISE & FALL'],
      layer: 'A', roles: ['A'], art: 'hold', side: 'bi', pos: 'ST', inp: ['ST', 'VB'], out: ['ST', 'VB', 'HO'], lvl: 1, load: { h: 0, k: 3, s: 1, r: 1 }, fmt: ['F', 'M'],
      doses: { S: null, M: { t: 's', min: 20, max: 45 }, F: { t: 's', min: 3, max: 8 } },
      desc: 'Füße hüftbreit, in die Kniebeuge sinken, Arme heben.', cues: ['Füße hüftbreit', 'In die Kniebeuge sinken', 'Arme heben'],
      variants: [{ key: 'tief', name: 'Power Squat (tief)', desc: 'Tiefer Squat-Halt, Gewicht in den Fersen.', lvl: 2, load: { h: 0, k: 4, s: 1, r: 1 } }],
      source: [{ ref: J, text: 'Chair (Füße hüftbreit, in die Kniebeuge sinken, Arme heben)' }, { ref: J + ': Glossar', text: 'Power Squat = Chair' }] }),
    base({ id: 'v3-fold', pkg: 'P2', name: 'Forward Fold', jogaName: 'Fold', aliases: ['Vorbeuge', 'Uttanasana'], fam: 'Vinyasa', family: 'Vinyasa Flow', families: ['Standing Flow', 'Spinal Flow'], principles: ['RISE & FALL'],
      layer: 'A', roles: ['A'], art: 'hold', side: 'bi', pos: 'VB', inp: ['ST', 'VB', 'HO', 'DD', 'PL', 'LU'], out: ['VB', 'ST', 'PL', 'LU', 'DD', 'HO'], lvl: 1, load: { h: 0, k: 0, s: 0, r: 1 }, fmt: ['S', 'F'],
      doses: { S: { t: 's', min: 20, max: 60 }, M: null, F: { t: 's', min: 3, max: 8 } },
      desc: 'Ausatmen, Vorbeuge, Knie weich.', cues: ['Ausatmen, Vorbeuge, Knie weich'],
      source: [{ ref: W + ': Sonnengruß A', text: '„Ausatmen, Vorbeuge, Knie weich.“' }, { ref: J + ': Glossar', text: 'Fold = Forward Fold' }] }),
    base({ id: 'v3-halflift', pkg: 'P2', name: 'Half Lift', jogaName: 'Halber Lift', aliases: ['halb hoch', 'Ardha Uttanasana'], fam: 'Vinyasa', family: 'Vinyasa Flow', families: ['Spinal Flow'], principles: ['WAVE'],
      layer: 'A', roles: ['A'], art: 'hold', side: 'bi', pos: 'VB', inp: ['VB'], out: ['VB', 'PL', 'LU', 'DD'], lvl: 1, load: { h: 0, k: 0, s: 0, r: 1 }, fmt: ['F'],
      doses: { S: null, M: null, F: { t: 's', min: 3, max: 5 } },
      desc: 'Einatmen, halb hoch – langer Rücken, Hände an den Schienbeinen oder am Boden.', cues: ['Einatmen, halb hoch. Ausatmen, Vorbeuge.'],
      source: [{ ref: W + ': Sonnengruß A', text: '„Einatmen, halb hoch. Ausatmen, Schritt zurück in den Plank.“' }, { ref: J, text: '„Einatmen – halber Lift. Ausatmen – Fold.“' }] }),
    base({ id: 'v3-chaturanga', pkg: 'P2', name: 'Chaturanga', jogaName: 'Low Line', aliases: ['Chaturanga Dandasana', 'Knie ab'], fam: 'Vinyasa', family: 'Vinyasa Flow', families: [], principles: ['RISE & FALL'],
      layer: 'B', roles: ['B', 'C'], conn: { from: 'PL', to: 'BA', kind: 'choreografisch' }, art: 'flow', side: 'bi', pos: 'PL', inp: ['PL'], out: ['BA'], lvl: 2, load: { h: 3, k: 0, s: 3, r: 1 }, fmt: ['F', 'M'],
      doses: { S: null, M: { t: 'w', min: 3, max: 8, spr: 4 }, F: { t: 'w', min: 1, max: 3, spr: 3 } },
      desc: 'Ellbogen eng am Körper, Körper bleibt eine Linie, absenken bis knapp über den Boden.', cues: ['Ellbogen eng am Körper', 'Körper bleibt eine Linie'],
      variantRequired: true,
      variants: [
        { key: 'knie', name: 'Chaturanga – Knie ab', desc: 'Knie ablegen, Brust und Kinn kontrolliert zum Boden.', lvl: 1, load: { h: 2, k: 1, s: 2, r: 0 } },
        { key: 'voll', name: 'Chaturanga – voll', desc: 'Ellbogen eng, Körper als eine Linie absenken, knapp über dem Boden.', lvl: 2, load: { h: 3, k: 0, s: 3, r: 1 } },
      ],
      source: [{ ref: W + ': Sonnengruß A', text: 'Chaturanga oder Knie ab … „Ausatmen, ab zum Boden, Knie dürfen ab.“' }, { ref: J, text: 'Chaturanga (Ellbogen eng am Körper, Körper bleibt eine Linie)' }, { ref: J + ': Glossar', text: 'Low Line = Chaturanga' }] }),
    base({ id: 'v3-cobra', pkg: 'P2', name: 'Cobra', jogaName: 'Low Open Line', aliases: ['Kobra', 'Bhujangasana'], fam: 'Vinyasa', family: 'Vinyasa Flow', families: ['Spinal Flow'], principles: ['WAVE', 'EXPAND & CONTRACT'],
      layer: 'A', roles: ['A'], art: 'hold', side: 'bi', pos: 'BA', inp: ['BA'], out: ['BA', 'DD', 'VF', 'FS'], lvl: 1, load: { h: 1, k: 0, s: 1, r: 2 }, fmt: ['S', 'F'],
      note: 'Anders als Baby-Kobra: Hände drücken, Brustbein hebt sich deutlich, Becken bleibt am Boden.',
      doses: { S: { t: 's', min: 15, max: 30 }, M: null, F: { t: 's', min: 3, max: 5 } },
      desc: 'Brustbein hebt sich, Becken bleibt am Boden.', cues: ['Brustbein hebt sich', 'Becken bleibt am Boden'],
      source: [{ ref: J, text: 'Cobra, Brustbein hebt, Becken bleibt am Boden → Vierfüßler → Down Dog.' }, { ref: J + ': Glossar', text: 'Low Open Line = Cobra – Becken und Beine bleiben am Boden' }] }),
    base({ id: 'v3-highlunge', pkg: 'P2', name: 'High Lunge', jogaName: 'High Lunge', aliases: ['Hoher Ausfallschritt', 'Crescent Lunge'], fam: 'Vinyasa', family: 'Lunge Flow', families: ['Standing Flow', 'Vinyasa Flow'], principles: ['RISE & FALL'],
      layer: 'A', roles: ['A'], art: 'hold', side: 'js', sideRef: 'vorderes Bein', lead: true, pos: 'LU', inp: ['LU', 'LL', 'VB', 'DD', 'W1', 'W2'], out: ['LU', 'W1', 'W2', 'LL', 'VB', 'DD'], lvl: 1, load: { h: 0, k: 2, s: 1, r: 1 }, fmt: ['F', 'M'],
      doses: { S: null, M: { t: 's', min: 20, max: 40 }, F: { t: 's', min: 3, max: 8 } },
      desc: 'Bein weit nach hinten, hintere Ferse hebt, Bein streckt sich. Hinteres Knie bleibt angehoben.', cues: ['Hintere Ferse hebt', 'Hinteres Bein streckt sich', 'Hinteres Knie bleibt angehoben'],
      source: [{ ref: J, text: 'rechtes Bein weit nach hinten, hintere Ferse hebt, Bein streckt sich = High Lunge' }, { ref: J, text: 'High Lunge, hinteres Knie bleibt angehoben.' }] }),
    base({ id: 'v3-deeplunge', pkg: 'P2', name: 'Deep Lunge', jogaName: 'Deep Lunge', aliases: [], fam: 'Vinyasa', family: 'Lunge Flow', families: ['Vinyasa Flow'], principles: ['RISE & FALL'],
      layer: 'A', roles: ['A'], art: 'hold', side: 'js', sideRef: 'vorderes Bein', lead: true, pos: 'LL', inp: ['LL', 'LU', 'DD', 'VB'], out: ['LL', 'LU', 'DD', 'TA', 'VB'], lvl: 1, load: { h: 1, k: 2, s: 0, r: 0 }, fmt: ['S', 'F'],
      doses: { S: { t: 's', min: 20, max: 45 }, M: null, F: { t: 's', min: 3, max: 8 } },
      desc: 'Tiefer Ausfallschritt. Ausführung über die Variante festlegen (E1).', cues: [],
      variantRequired: true,
      variants: [
        { key: 'knie', name: 'Deep Lunge – Knie am Boden', desc: 'Hinteres Knie am Boden (wie Low Lunge), Becken sinkt nach vorn-unten.', pos: 'LL', inp: ['LL', 'LU', 'DD', 'VB'], out: ['LL', 'LU', 'DD', 'TA', 'VB'], lvl: 1, load: { h: 1, k: 2, s: 0, r: 0 } },
        { key: 'hoch', name: 'Deep Lunge – Knie angehoben', desc: 'Hinteres Knie angehoben, tiefer High Lunge, Hände am Boden oder am Oberschenkel.', pos: 'LU', inp: ['LU', 'LL', 'DD', 'VB'], out: ['LU', 'LL', 'DD', 'VB', 'W2'], lvl: 2, load: { h: 1, k: 3, s: 0, r: 0 } },
      ],
      source: [{ ref: J, text: 'Aus der Inverted V … ein Bein nach vorne in den Deep Lunge mit sanfter Rotation zur Decke.' }, { ref: J + ': Glossar', text: 'Deep Lunge = Low Lunge (Ausführung in den Texten nicht eindeutig, daher zwei Varianten, Entscheidung E1)' }] }),
    base({ id: 'v3-reverse', pkg: 'P2', name: 'Reverse Warrior', jogaName: 'Reverse Reach', aliases: ['Viparita Virabhadrasana'], fam: 'Vinyasa', family: 'Standing Flow', families: ['Vinyasa Flow'], principles: ['EXPAND & CONTRACT'],
      layer: 'A', roles: ['A'], art: 'hold', side: 'js', sideRef: 'vorderes Bein', lead: true, pos: 'W2', inp: ['W2'], out: ['W2'], lvl: 1, load: { h: 0, k: 2, s: 1, r: 1 }, fmt: ['S', 'F'],
      doses: { S: { t: 's', min: 20, max: 30 }, M: null, F: { t: 's', min: 3, max: 8 } },
      desc: 'Hinterer Arm sinkt zum hinteren Bein, vorderer Arm reicht über den Kopf zurück. Kein Gewicht in die hintere Hand.', cues: ['Hinterer Arm sinkt zum Bein', 'Vorderer Arm reicht über den Kopf zurück', 'Kein Gewicht in die hintere Hand'],
      source: [{ ref: J, text: 'Reverse Warrior (hinterer Arm sinkt zum hinteren Bein, vorderer Arm reicht über den Kopf zurück)' }, { ref: J, text: 'Reverse Warrior L (kein Gewicht in die hintere Hand)' }, { ref: J + ': Glossar', text: 'Reverse Reach = Reverse Warrior' }] }),
    base({ id: 'v3-sideangle', pkg: 'P2', name: 'Side Angle', jogaName: 'Long Side Line', aliases: ['Seitwinkel', 'Utthita Parsvakonasana'], fam: 'Vinyasa', family: 'Standing Flow', families: ['Vinyasa Flow'], principles: ['EXPAND & CONTRACT'],
      layer: 'A', roles: ['A'], art: 'hold', side: 'js', sideRef: 'vorderes Bein', lead: true, pos: 'W2', inp: ['W2'], out: ['W2', 'DD'], lvl: 1, load: { h: 0, k: 2, s: 1, r: 1 }, fmt: ['S', 'F'],
      doses: { S: { t: 's', min: 20, max: 40 }, M: null, F: { t: 's', min: 3, max: 8 } },
      desc: 'Oberkörper neigt über das vordere Bein, oberer Arm reicht weit nach vorn.', cues: ['Oberkörper neigt über das vordere Bein', 'Oberer Arm reicht weit nach vorn'],
      variants: [
        { key: 'unterarm', name: 'Side Angle – Unterarm am Oberschenkel', desc: 'Unterarm liegt auf dem vorderen Oberschenkel.', lvl: 1 },
        { key: 'hand', name: 'Side Angle – Hand am Boden', desc: 'Untere Hand am Boden innen oder außen am vorderen Fuß.', lvl: 2, load: { h: 1, k: 2, s: 1, r: 1 } },
      ],
      source: [{ ref: J, text: 'Side Angle (Oberkörper neigt über das vordere Bein)' }, { ref: J, text: 'Side Angle, oberer Arm reicht weit nach vorn' }, { ref: J, text: 'Side Angle mit Unterarm am Oberschenkel.' }, { ref: W + ': Flow Plus', text: 'Krieger II → Seitwinkel → Reverse Warrior' }] }),
  ];

  // ---------- P1: Terminologie (Aliasse für bestehende Bewegungen; ändern keine Ausführung) ----------
  const G = 'Journeys: Glossar JOGA_TO_YOGA';
  const aliases = [
    { id: 'ya1', jogaName: 'Inverted V', aliases: ['Downward Dog'], basis: G },
    { id: 'ya3', jogaName: 'Rising Lunge', aliases: [], basis: G },
    { id: 'ya4', jogaName: 'Open Lunge', aliases: [], basis: G },
    { id: 'ya5', jogaName: 'Long Triangle', aliases: ['Trikonasana'], basis: G },
    { id: 'ya24', jogaName: 'Airplane', aliases: ['Warrior III'], basis: G, note: 'In Journeys auch dynamisch („Airplane Balance ×4/Seite“); die dynamische Variante kommt mit Paket P5.' },
    { id: 'ya25', jogaName: 'Open Balance', aliases: ['Half Moon'], basis: G },
    { id: 'r001-8', jogaName: 'Full Open Line', aliases: [], basis: G },
    { id: 'lab-highplank', jogaName: 'Strong Line', aliases: ['Plank'], basis: G },
    { id: 'ya7', jogaName: 'Half Arc', aliases: ['Half Bridge'], basis: G },
    { id: 'jf18', jogaName: 'Full Arc', aliases: ['Wheel'], basis: G },
    { id: 'st7', jogaName: 'Wide Lizard', aliases: ['Lizard'], basis: G },
    { id: 'ya17', jogaName: 'Forearm Stand', aliases: ['Pincha'], basis: G },
    { id: 'af2', jogaName: 'Beast Hover', aliases: [], basis: 'Aus Ausführungstexten abgeleitet (Knie 2–3 cm schweben). Nicht im Glossar.' },
  ];

  // ---------- P3: Kombinationen (Ebene D) ----------
  // steps: { ref: Bewegungs-ID | combo: Kombinations-ID | open: Name (undefiniert, nicht ausführbar) , variant, side, dose, note }
  const combos = [
    { id: 'k-flowlink', pkg: 'P2', name: 'Flow Link (Ground)', jogaName: 'Flow Link', aliases: ['Vinyasa', 'Ground-Weg'], family: 'Vinyasa Flow', roles: ['D', 'C'], conn: { from: 'PL', to: 'DD', kind: 'choreografisch' },
      steps: [{ ref: 'lab-highplank', note: 'Strong Line' }, { ref: 'v3-chaturanga', variant: 'knie', note: 'Knie ab' }, { ref: 'v3-cobra' }, { ref: 'ya1', note: 'Inverted V' }],
      sideLogic: 'bilateral', rounds: 1, principles: ['WAVE', 'RISE & FALL'], formats: ['F', 'M'], excerptable: false,
      source: [{ ref: J + ': Glossar', text: 'Flow Link = Vinyasa' }, { ref: J, text: 'Power Squat → Fold → Strong Line → Low Line → Full Open Line → Inverted V' }, { ref: W + ': Sonnengruß A', text: 'Leichter: Knie ab, Kobra statt Upward Dog' }] },
    { id: 'k-flowlink-flight', pkg: 'P2', parent: 'k-flowlink', name: 'Flow Link (Flight)', jogaName: 'Flow Link', family: 'Vinyasa Flow', roles: ['D', 'C'], conn: { from: 'PL', to: 'DD', kind: 'choreografisch' },
      steps: [{ ref: 'lab-highplank', note: 'Strong Line' }, { ref: 'v3-chaturanga', variant: 'voll', note: 'Low Line' }, { ref: 'r001-8', note: 'Full Open Line' }, { ref: 'ya1', note: 'Inverted V' }],
      sideLogic: 'bilateral', rounds: 1, principles: ['WAVE', 'RISE & FALL'], formats: ['F', 'M'], excerptable: false,
      source: [{ ref: J, text: 'Strong Line → Low Line → Full Open Line → Inverted V' }, { ref: W + ': Sonnengruß A', text: 'Härter: Chaturanga, Upward Dog, Sprung' }] },
    { id: 'k-sun-a', pkg: 'P3', name: 'Sonnengruß A', jogaName: 'Sonnengruß A', aliases: ['Surya Namaskar A', 'Sun Salutation A'], family: 'Vinyasa Flow',  roles: ['D'],
      steps: [
        { ref: 'ya15', note: 'Stand' }, { ref: 'v3-upsalute', note: 'Einatmen, Arme hoch' }, { ref: 'v3-fold', note: 'Ausatmen, Vorbeuge' }, { ref: 'v3-halflift', note: 'Einatmen, halb hoch' },
        { ref: 'lab-highplank', note: 'Ausatmen, Schritt zurück in den Plank' }, { ref: 'v3-chaturanga', variant: 'knie', note: 'ab zum Boden, Knie dürfen ab' }, { ref: 'v3-cobra', note: 'Einatmen, Kobra' },
        { ref: 'ya1', breaths: 5, rhythm: 'normal', note: 'Hund, fünf Atemzüge' }, { ref: 'v3-halflift', note: 'Schritt nach vorn, halb hoch' }, { ref: 'v3-fold', note: 'Vorbeuge' }, { ref: 'v3-upsalute', note: 'aufrichten' }],
      sideLogic: 'bilateral', rounds: 3, principles: ['WAVE', 'RISE & FALL', 'REWIND', 'CLASSIC'], formats: ['F', 'M'], excerptable: true,
      note: 'Leichtere Variante laut Quelle (Knie ab, Kobra, Schritt). Härtere Variante: „Sonnengruß A (härter)“.',
      source: [{ ref: W + ': Flow Kern, Sonnengruß A (3 Runden à ca. 70 Sek.)', text: 'Arme hoch, Vorbeuge, halb hoch, Schritt oder Sprung zurück, Plank, Chaturanga oder Knie ab, Kobra, Hund, Schritt nach vorn, halb hoch, Vorbeuge, aufrichten.' }] },
    { id: 'k-sun-a-plus', pkg: 'P3', parent: 'k-sun-a', name: 'Sonnengruß A (härter)', jogaName: 'Sonnengruß A', family: 'Vinyasa Flow', roles: ['D'],
      steps: [
        { ref: 'ya15' }, { ref: 'v3-upsalute' }, { ref: 'v3-fold' }, { ref: 'v3-halflift' }, { ref: 'lab-highplank', note: 'Sprung zurück' }, { ref: 'v3-chaturanga', variant: 'voll' }, { ref: 'r001-8', note: 'Upward Dog' },
        { ref: 'ya1', breaths: 5, rhythm: 'normal', note: 'fünf Atemzüge' }, { ref: 'v3-halflift', note: 'Sprung nach vorn, halb hoch' }, { ref: 'v3-fold' }, { ref: 'v3-upsalute', note: 'aufrichten' }],
      sideLogic: 'bilateral', rounds: 3, principles: ['WAVE', 'RISE & FALL', 'REWIND', 'CLASSIC'], formats: ['F', 'M'], excerptable: true,
      source: [{ ref: W + ': Sonnengruß A', text: 'Härter: Chaturanga, Upward Dog, Sprung' }] },
    { id: 'k-sun-b', pkg: 'P3', name: 'Sonnengruß B mit Rising Lunge', jogaName: 'Sonnengruß B', aliases: ['Sun Salutation B'], family: 'Vinyasa Flow', roles: ['D'],
      steps: [
        { ref: 'v3-chair', note: 'Power Squat' }, { ref: 'v3-fold', note: 'Fold' }, { ref: 'lab-highplank', note: 'Strong Line' }, { ref: 'v3-chaturanga', note: 'Low Line – Variante in der Quelle nicht festgelegt' },
        { ref: 'r001-8', note: 'Full Open Line' }, { ref: 'ya1', note: 'Inverted V' }, { ref: 'ya3', side: 'R', note: 'Rising Lunge rechts' }, { combo: 'k-flowlink', note: 'Flow Link (Ground/Flight nicht festgelegt)' },
        { ref: 'ya3', side: 'L', note: 'Rising Lunge links' }, { combo: 'k-flowlink', note: 'Flow Link' }],
      sideLogic: 'mirror', rounds: 2, principles: ['WAVE', 'MIRROR', 'RISE & FALL'], formats: ['F', 'M'], excerptable: true,
      openNotes: ['Originalquelle: Low Line (Chaturanga voll oder Knie ab) und Flow Link (Ground oder Flight) sind nicht festgelegt. Ausführbar über die Varianten „Ground“ und „Flight“; deren Zuordnung zum Original ist abgeleitet.', 'Ende im Down Dog (Inverted V), nicht im Stand.'],
      source: [{ ref: J + ': Power Athletic, Block SONNENGRUSS B (2×)', text: 'Power Squat → Fold → Strong Line → Low Line → Full Open Line → Inverted V → Rising Lunge rechts → Flow Link → Rising Lunge links → Flow Link.' }, { ref: J, text: '„Der Rising Lunge trägt euch tiefer in die Beinarbeit — Becken nach vorne.“' }] },
    // Ausführungsvarianten von Sonnengruß B (Olivers Entscheidung): Ground über die Knie + Cobra, Flight über Chaturanga + Upward Dog.
    { id: 'k-sun-b-ground', pkg: 'P3', parent: 'k-sun-b', name: 'Sonnengruß B – Ground', jogaName: 'Sonnengruß B', family: 'Vinyasa Flow', roles: ['D'], derivedFrom: 'Zuordnung zum Original abgeleitet (Quelle legt Ground/Flight nicht fest)',
      steps: [
        { ref: 'v3-chair', note: 'Power Squat' }, { ref: 'v3-fold', note: 'Fold' }, { ref: 'lab-highplank', note: 'Strong Line' }, { ref: 'v3-chaturanga', variant: 'knie', note: 'Low Line, Knie ab' },
        { ref: 'v3-cobra', note: 'Low Open Line' }, { ref: 'ya1', note: 'Inverted V' }, { ref: 'ya3', side: 'R', note: 'Rising Lunge rechts' }, { combo: 'k-flowlink', note: 'Flow Link Ground' },
        { ref: 'ya3', side: 'L', note: 'Rising Lunge links' }, { combo: 'k-flowlink', note: 'Flow Link Ground' }],
      sideLogic: 'mirror', rounds: 2, principles: ['WAVE', 'MIRROR', 'RISE & FALL'], formats: ['F', 'M'], excerptable: true,
      openNotes: ['„Geeignete Cobra-Variante“: eingesetzt ist Cobra; alternativ Baby-Kobra (leichter). Bitte festlegen.'],
      source: [{ ref: J + ': Power Athletic, Block SONNENGRUSS B (2×)', text: 'Power Squat → Fold → Strong Line → Low Line → Full Open Line → Inverted V → Rising Lunge rechts → Flow Link → Rising Lunge links → Flow Link.' }, { ref: W + ': Sonnengruß A', text: 'Leichter: Knie ab, Kobra statt Upward Dog' }] },
    { id: 'k-sun-b-flight', pkg: 'P3', parent: 'k-sun-b', name: 'Sonnengruß B – Flight', jogaName: 'Sonnengruß B', family: 'Vinyasa Flow', roles: ['D'], derivedFrom: 'Zuordnung zum Original abgeleitet (Quelle legt Ground/Flight nicht fest)',
      steps: [
        { ref: 'v3-chair', note: 'Power Squat' }, { ref: 'v3-fold', note: 'Fold' }, { ref: 'lab-highplank', note: 'Strong Line' }, { ref: 'v3-chaturanga', variant: 'voll', note: 'Low Line' },
        { ref: 'r001-8', note: 'Full Open Line' }, { ref: 'ya1', note: 'Inverted V' }, { ref: 'ya3', side: 'R', note: 'Rising Lunge rechts' }, { combo: 'k-flowlink-flight', note: 'Flow Link Flight' },
        { ref: 'ya3', side: 'L', note: 'Rising Lunge links' }, { combo: 'k-flowlink-flight', note: 'Flow Link Flight' }],
      sideLogic: 'mirror', rounds: 2, principles: ['WAVE', 'MIRROR', 'RISE & FALL'], formats: ['F', 'M'], excerptable: true,
      source: [{ ref: J + ': Power Athletic, Block SONNENGRUSS B (2×)', text: 'Strong Line → Low Line → Full Open Line → Inverted V' }, { ref: W + ': Sonnengruß A', text: 'Härter: Chaturanga, Upward Dog, Sprung' }] },
    // Vorgemerkt (Referenzvideo), prüfbedürftig, nicht ausführbar, solange Bausteine fehlen
    { id: 'k-pendel', pkg: 'REF', candidate: true, name: 'Horse-Lunge-Airplane-Pendel', family: 'Standing Flow', families: ['Lunge Flow', 'Squat Flow'], roles: ['D'],
      steps: [
        { missing: 'Horse Stance (noch nicht in der Bibliothek; Quelle Journeys „Horse Hold“, Paket P6)' }, { ref: 'v3-deeplunge', side: 'R', note: 'hinteres Knie am Boden oder angehoben – im Video nicht eindeutig' },
        { ref: 'ya24', side: 'R', note: 'Airplane' }, { ref: 'v3-deeplunge', side: 'R', note: 'zurück in den Ausfallschritt' },
        { missing: 'Horse Stance (Mitte)' }, { ref: 'v3-deeplunge', side: 'L' }, { ref: 'ya24', side: 'L', note: 'Airplane' }, { ref: 'v3-deeplunge', side: 'L' }, { missing: 'Horse Stance (Mitte)' }],
      sideLogic: 'mirror', rounds: null, principles: ['MIRROR', 'HUB', 'RISE & FALL', 'BUILD'], formats: ['F'], excerptable: true,
      openNotes: ['Reihenfolge innerhalb einer Runde, Anzahl Runden und Kniehaltung im Ausfallschritt sind im Video nicht eindeutig.', 'Übergänge außerhalb des Bildes (Boden → Horse Stance) werden nicht rekonstruiert.'],
      source: [{ ref: 'Referenzvideo „Longevity Flow“ 2:14–2:48 (Standbilder)', text: 'Horse Stance (Mitte) → Ausfallschritt → Airplane → Ausfallschritt → Horse Stance → andere Seite; mindestens drei Airplanes, beide Seiten.' }] },
  ];
  combos.forEach(c => { c.v = c.v || 1; }); // Version je Kombination: Freigabe gilt nur für die freigegebene Version

  // Choreografische Prinzipien (Katalog für P1-d). HUB = Olivers Muster aus dem Longevity Flow.
  const principles = {
    CIRCLE: 'kreisförmige Bewegungsentwicklung', WAVE: 'Bewegungswellen', MIRROR: 'gespiegelte Bewegungssequenzen', BUILD: 'schrittweiser Aufbau',
    'RISE & FALL': 'Wechsel der Bewegungsebenen', SPIRAL: 'Rotationen und diagonale Richtungen', REWIND: 'Rückführung über die umgekehrte Folge',
    'EXPAND & CONTRACT': 'Öffnen und Schließen', 'ROCK & ROLL': 'rhythmische Gewichtsverlagerungen und Rollbewegungen', 'FREE FLOW': 'freie, organische Verbindungen', CLASSIC: 'klassische Yoga-Sequenzen',
    HUB: 'Gemeinsame Mitte: eine Ausgangs- oder Zwischenposition verbindet zwei gespiegelte Sequenzen (z. B. Horse Stance, Deep Squat, Beast, Down Dog, neutraler Sitz), sofern die Übergänge fachlich sinnvoll sind',
  };
  // Atemzyklus (Ein- + Ausatmung) als Planungswert in Sekunden. Änderbar in der App (labSettings.breath). Nur für Zeitplanung.
  const breath = { dynamisch: 4, normal: 6, ruhig: 8, standard: 'normal' };

  // ---------- Familien und Seitenbezug für bestehende Bewegungen (abgeleitet, nur Anzeige und spätere Pakete) ----------
  const FAM_MAP = {
    'Lunge-Varianten': (m) => ['W1', 'W2', 'TRI'].includes(m.pos) ? 'Standing Flow' : m.pos === 'BE' ? 'Animal Flow' : 'Lunge Flow',
    'Athletische Stützbewegungen': (m) => ['BE', 'KR'].includes(m.pos) || /^af/.test(m.id) ? 'Animal Flow' : 'Vinyasa Flow',
    'Core-Bewegungen': () => 'Pilates Flow', 'Kraft': (m) => m.pos === 'ST' ? 'Standing Flow' : 'Floor Flow',
    'Stehende Mobilisation': (m) => /^(tc|qg)/.test(m.id) ? 'Flowing Arts' : 'Mobility Flow',
    'Statische Dehnungen': (m) => m.pos === 'ST' ? 'Standing Flow' : m.pos === 'SI' ? 'Seated Flow' : 'Floor Flow',
    'Wirbelsäulenextension': () => 'Spinal Flow', 'Wirbelsäulenflexion': () => 'Spinal Flow', 'Wellen': () => 'Spinal Flow', 'Vierfüßler-Bewegungen': () => 'Spinal Flow',
    'Seitbeugen': () => 'Spinal Flow', 'Rotation': () => 'Spinal Flow', 'Brustöffnung': () => 'Spinal Flow',
    'Umkehrhaltungen': () => 'Inversions & Armbalancen', 'Armbalancen': () => 'Inversions & Armbalancen',
    'Rückenlage-Mobility': () => 'Floor Flow', 'Liegende Rotationen': () => 'Floor Flow', 'Schulterbrücken': () => 'Floor Flow', 'Regeneration': () => 'Floor Flow',
    'Bauchlage-Mobility': () => 'Floor Flow', 'Seitlage-Mobility': () => 'Floor Flow', 'JOGA Bett': () => 'Floor Flow', 'Bodenübergänge': () => 'Floor Flow', 'Rollbewegungen': () => 'Floor Flow',
    'Hüftmobilisation': (m) => m.pos === 'SI' || m.pos === 'S9' ? 'Seated Flow' : 'Mobility Flow', '90/90-Bewegungen': () => 'Seated Flow',
    'Balance': () => 'Standing Flow', 'Koordination': () => 'Standing Flow', 'Squat-Varianten': () => 'Squat Flow', 'Schulterbewegungen': () => 'Mobility Flow', 'Seitbeugen und Hüfte': () => 'Standing Flow',
  };
  const familyOf = (m) => (FAM_MAP[m.fam] ? FAM_MAP[m.fam](m) : /^JOGA /.test(m.fam) ? 'Mobility Flow' : 'Mobility Flow');
  const subOf = (m) => m.family === 'Animal Flow' ? (m.pos === 'KR' ? 'Crab' : /ape/i.test(m.name) ? 'Ape' : 'Beast') : m.family === 'Flowing Arts' ? (/^tc/.test(m.id) ? 'Tai Chi' : 'Qigong') : /^JOGA /.test(m.fam) ? 'JOGA Alltag' : '';
  const sideRefOf = (m) => m.side === 'bi' ? null : ['LU', 'LL', 'W1', 'W2', 'TRI', 'TA'].includes(m.pos) ? 'vorderes Bein' : m.pos === 'EB' ? 'Standbein' : ['SPH', 'SPU'].includes(m.pos) ? 'Stützseite' : 'arbeitende Seite';

  return { positions, support, edges, moves, aliases, combos, principles, breath, familyOf, subOf, sideRefOf };
})();
