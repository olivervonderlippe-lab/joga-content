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
  // KP: Knie-Stütz (Chaturanga mit abgelegten Knien). Eigene Position, weil Stützpunkte und Wege sich vom Liegestütz unterscheiden.
  const positions = { VB: 'Stehende Vorbeuge', KP: 'Knie-Stütz (Knie am Boden, Körper in einer Linie)' };
  const support = { VB: ['Füße', 'Hände'], KP: ['Hände', 'Knie'] };
  // Technische Körperzustände innerhalb einer Positionsfamilie (Korrektur 02.12.). Die Position (Familie) bleibt für Wege und Übergänge
  // maßgeblich; der Zustand beschreibt die tatsächliche Haltung. Nicht verwechseln: state = Haltung bzw. Startzustand, endState = Zustand am
  // Ende einer Bewegung, inp/out = mögliche Positionen davor/danach. Grundzustand jeder Position ist die Position selbst.
  const states = {
    'ST-A': { pos: 'ST', name: 'Stand, Arme über dem Kopf' },
    'ST-C': { pos: 'ST', name: 'Chair / Power Squat', note: 'Knie gebeugt, Gesäß sinkt nach hinten-unten' },
    'VB-H': { pos: 'VB', name: 'Half Lift', note: 'Rücken lang, Hände an den Schienbeinen oder am Boden' },
    'W2-R': { pos: 'W2', name: 'Reverse Warrior' },
    'W2-SA': { pos: 'W2', name: 'Side Angle, Unterarm am vorderen Oberschenkel' },
    'W2-SAH': { pos: 'W2', name: 'Side Angle, untere Hand am Boden' },
    'BE-L': { pos: 'BE', name: 'Loaded Beast', weight: 'Gewicht nach hinten auf die Füße verlagert, Gesäß Richtung Fersen, Hände entlastet, Knie schweben weiter' },
    'BA-BK': { pos: 'BA', name: 'Baby-Kobra', note: 'Brust hebt ohne nennenswerten Handdruck' },
    'BA-K': { pos: 'BA', name: 'Cobra', note: 'Hände drücken, Brustbein hebt deutlich, Becken am Boden' },
    'BA-SPX': { pos: 'BA', name: 'Sphinx', note: 'Unterarme am Boden, Ellbogen unter den Schultern' },
    'BA-KBK': { pos: 'BA', name: 'Knie-Brust-Kinn', note: 'Knie, Brust und Kinn am Boden, Hüfte angehoben' },
    'RU-B': { pos: 'RU', name: 'Schulterbrücke (Becken angehoben)' },
    'LL-C': { pos: 'LL', name: 'Couch Stretch', note: 'Hinterer Unterschenkel an der Wand' },
    'PL-T': { pos: 'PL', name: 'Tiefer Stütz (Chaturanga-Ende)', note: 'Ellbogen gebeugt und eng, Körper knapp über dem Boden' },
    'STB-H': { pos: 'STB', name: 'Horse Stance', note: 'Breiter Stand, Zehen nach außen, Knie gebeugt, tief' },
    'KP-T': { pos: 'KP', name: 'Tiefer Knie-Stütz', note: 'Knie am Boden, Ellbogen gebeugt, Körper knapp über dem Boden' },
  };
  // Gewichtsverteilung, wo sie Zustände unterscheidet (abgeleitet)
  const weight = { BE: 'gleichmäßig auf Händen und Füßen, Knie schweben knapp über dem Boden' };
  // Neue Übergänge (Ebene C, funktionell/organisch). Alle offen, zur Prüfung in ÜBERGÄNGE.
  const edges = [
    ['ST', 'VB', 'Aus der Hüfte nach vorn falten, Knie weich', 'Mit langem Rücken aufrichten, Arme heben'],
    ['VB', 'PL', 'Hände zum Boden, Schritt oder Sprung zurück in den Plank', 'Füße zu den Händen setzen'],
    ['VB', 'LU', 'Hände zum Boden, ein Bein weit nach hinten, hintere Ferse hebt, Bein streckt sich', 'Hände neben den vorderen Fuß, hinteren Fuß nach vorn setzen'],
    ['VB', 'DD', 'Hände zum Boden, Füße zurücksetzen, Hüfte hoch', 'Füße zu den Händen laufen'],
    ['VB', 'HO', 'Knie tief beugen, Gesäß sinkt zwischen die Fersen', 'Gesäß heben, Beine strecken'],
    ['BA', 'DD', 'Zehen aufstellen, Hände drücken, Hüfte hoch und zurück in den Down Dog', 'Knie ablegen, Körper kontrolliert auf den Bauch senken'],
    ['W2', 'DD', 'Hände rechts und links neben den vorderen Fuß, vorderen Fuß zurücksetzen, Hüfte hoch', 'Fuß nach vorn zwischen die Hände, hintere Ferse absetzen, Oberkörper aufrichten und öffnen'],
    // Korrektur 02.12.: Knie-Stütz
    ['PL', 'KP', 'Knie ablegen, Körper bleibt eine Linie', 'Knie anheben, Beine strecken'],
    ['KP', 'BA', 'Körper kontrolliert auf den Bauch ablegen', 'Hände unter die Schultern, Knie bleiben am Boden, Körper in einer Linie hochdrücken'],
    ['KP', 'VF', 'Hüfte nach hinten über die Knie schieben', 'Hüfte nach vorn schieben, bis Schultern, Hüfte und Knie eine Linie bilden'],
  ];

  // ---------- P2: Vinyasa-Grundbausteine ----------
  const J = 'Journeys', W = 'Stundenwerkstatt';
  const moves = [
    base({ id: 'v3-upsalute', pkg: 'P2', name: 'Upward Salute', jogaName: 'Reach', aliases: ['Arme heben', 'Arme hoch'], fam: 'Vinyasa', family: 'Vinyasa Flow', families: ['Standing Flow'], principles: ['EXPAND & CONTRACT'],
      layer: 'B', roles: ['B'], art: 'flow', side: 'bi', pos: 'ST', state: 'ST', endState: 'ST-A', inp: ['ST'], out: ['ST', 'VB'], lvl: 1, load: { h: 0, k: 0, s: 1, r: 0 }, fmt: ['F', 'M'], v: 2, patch: '02.12.',
      doses: { S: null, M: { t: 'w', min: 6, max: 12, spr: 4 }, F: { t: 'w', min: 1, max: 3, spr: 4 } },
      desc: 'Aus dem aufrechten Stand die Arme bis über den Kopf heben, Arme gestreckt, Schultern bleiben tief. Endposition: Stand mit den Armen über dem Kopf.', cues: ['Einatmen, Arme hoch. Ausatmen, Vorbeuge.'],
      cycle: { back: 'Arme zurück neben den Körper senken (Stand)', note: 'Nur bei Wiederholungen. Im Sonnengruß folgt stattdessen die Vorbeuge.' },
      derivedText: 'Ausführung und Rückbewegung präzisiert (abgeleitet, Korrektur 02.12.)',
      source: [{ ref: W + ': Sonnengruß A', text: '„Einatmen, Arme hoch. Ausatmen, Vorbeuge.“' }, { ref: J, text: 'Reach – Ein: Aufrichten, Arme hoch.' }] }),
    base({ id: 'v3-chair', pkg: 'P2', name: 'Chair', jogaName: 'Power Squat', aliases: ['Utkatasana', 'Stuhl'], fam: 'Vinyasa', family: 'Standing Flow', families: ['Vinyasa Flow', 'Squat Flow'], principles: ['RISE & FALL'],
      layer: 'A', roles: ['A'], art: 'hold', side: 'bi', pos: 'ST', state: 'ST-C', inp: ['ST', 'VB'], out: ['ST', 'VB', 'HO'], lvl: 1, load: { h: 0, k: 3, s: 1, r: 1 }, fmt: ['F', 'M'], v: 2, patch: '02.12.',
      doses: { S: null, M: { t: 's', min: 20, max: 45 }, F: { t: 's', min: 3, max: 8 } },
      desc: 'Füße hüftbreit, in die Kniebeuge sinken, Arme heben.', cues: ['Füße hüftbreit', 'In die Kniebeuge sinken', 'Arme heben'],
      note: 'Chair: moderate Kniebeuge, Oberschenkel schräg. Abgrenzung zur Variante „tief“ siehe dort.',
      variants: [{ key: 'tief', name: 'Power Squat (tief)', state: 'ST-C', desc: 'Tiefer als Chair: Gesäß sinkt weiter nach hinten-unten, Oberschenkel annähernd parallel zum Boden. Gewicht stabil über den ganzen Fuß verteilt, nicht nur auf den Fersen. Knie zeigen in Richtung der Zehen.', lvl: 2, load: { h: 0, k: 4, s: 1, r: 1 }, derivedText: 'Ausführung abgegrenzt (abgeleitet, Korrektur 02.12.)' }],
      source: [{ ref: J, text: 'Chair (Füße hüftbreit, in die Kniebeuge sinken, Arme heben)' }, { ref: J + ': Glossar', text: 'Power Squat = Chair' }] }),
    base({ id: 'v3-fold', pkg: 'P2', name: 'Forward Fold', jogaName: 'Fold', aliases: ['Vorbeuge', 'Uttanasana'], fam: 'Vinyasa', family: 'Vinyasa Flow', families: ['Standing Flow', 'Spinal Flow'], principles: ['RISE & FALL'],
      layer: 'A', roles: ['A'], art: 'hold', side: 'bi', pos: 'VB', state: 'VB', inp: ['ST', 'VB', 'HO', 'DD', 'PL', 'LU'], out: ['VB', 'ST', 'PL', 'LU', 'DD', 'HO'], lvl: 1, load: { h: 0, k: 0, s: 0, r: 1 }, fmt: ['S', 'F'],
      doses: { S: { t: 's', min: 20, max: 60 }, M: null, F: { t: 's', min: 3, max: 8 } },
      desc: 'Ausatmen, Vorbeuge, Knie weich.', cues: ['Ausatmen, Vorbeuge, Knie weich'],
      source: [{ ref: W + ': Sonnengruß A', text: '„Ausatmen, Vorbeuge, Knie weich.“' }, { ref: J + ': Glossar', text: 'Fold = Forward Fold' }] }),
    base({ id: 'v3-halflift', pkg: 'P2', name: 'Half Lift', jogaName: 'Halber Lift', aliases: ['halb hoch', 'Ardha Uttanasana'], fam: 'Vinyasa', family: 'Vinyasa Flow', families: ['Spinal Flow'], principles: ['WAVE'],
      layer: 'A', roles: ['A'], art: 'hold', side: 'bi', pos: 'VB', state: 'VB-H', inp: ['VB'], out: ['VB', 'PL', 'LU', 'DD'], lvl: 1, load: { h: 0, k: 0, s: 0, r: 1 }, fmt: ['F'],
      doses: { S: null, M: null, F: { t: 's', min: 3, max: 5 } },
      desc: 'Einatmen, halb hoch – langer Rücken, Hände an den Schienbeinen oder am Boden.', cues: ['Einatmen, halb hoch. Ausatmen, Vorbeuge.'],
      source: [{ ref: W + ': Sonnengruß A', text: '„Einatmen, halb hoch. Ausatmen, Schritt zurück in den Plank.“' }, { ref: J, text: '„Einatmen – halber Lift. Ausatmen – Fold.“' }] }),
    // Korrektur 02.12.: Chaturanga endet im tiefen Stütz, nicht zwangsläufig in Bauchlage. Einweg-Bewegung (Verbindungselement):
    // keine Wiederholungsdosis, solange keine Rückbewegung definiert ist. Knie-Variante ≠ Knie-Brust-Kinn (eigene Bewegung).
    base({ id: 'v3-chaturanga', pkg: 'P2', name: 'Chaturanga', jogaName: 'Low Line', aliases: ['Chaturanga Dandasana'], fam: 'Vinyasa', family: 'Vinyasa Flow', families: [], principles: ['RISE & FALL'],
      layer: 'B', roles: ['B', 'C'], conn: { from: 'PL', to: 'PL-T', kind: 'choreografisch' }, art: 'flow', side: 'bi', pos: 'PL', state: 'PL', endState: 'PL-T', inp: ['PL'], out: ['PL'], lvl: 2, load: { h: 3, k: 0, s: 3, r: 1 }, fmt: ['F'], v: 2, patch: '02.12.',
      doses: { S: null, M: null, F: { t: 's', min: 2, max: 4 } },
      desc: 'Ellbogen eng am Körper, Körper bleibt eine Linie, absenken bis knapp über den Boden. Endet in einer tiefen Stützposition.', cues: ['Ellbogen eng am Körper', 'Körper bleibt eine Linie'],
      oneWay: 'Einweg-Bewegung: endet im tiefen Stütz. Wiederholungen (z. B. für Daily Moves) erst mit definierter Rückbewegung – offen.',
      variantRequired: true,
      variants: [
        { key: 'knie', name: 'Chaturanga – Knie am Boden', pos: 'KP', state: 'KP', endState: 'KP-T', inp: ['KP'], out: ['KP'], conn: { from: 'KP', to: 'KP-T', kind: 'choreografisch' },
          desc: 'Knie ablegen. Schultern, Hüfte und Knie bilden möglichst eine Linie. Ellbogen eng, den Körper als Ganzes absenken bis knapp über den Boden. Nicht Knie-Brust-Kinn.', lvl: 1, load: { h: 2, k: 1, s: 2, r: 0 },
          next: 'Danach z. B. ablegen in Bauchlage (Cobra, Baby-Kobra) oder zurück in den Knie-Stütz.' },
        { key: 'voll', name: 'Chaturanga – voll', pos: 'PL', state: 'PL', endState: 'PL-T', inp: ['PL'], out: ['PL'],
          desc: 'Ellbogen eng, Körper als eine Linie absenken bis knapp über den Boden. Endet im tiefen Stütz.', lvl: 2, load: { h: 3, k: 0, s: 3, r: 1 },
          next: 'Direkt weiter in den Upward Dog oder kontrolliert ablegen in Bauchlage.' },
      ],
      source: [{ ref: W + ': Sonnengruß A', text: 'Chaturanga oder Knie ab … „Ausatmen, ab zum Boden, Knie dürfen ab.“' }, { ref: J, text: 'Chaturanga (Ellbogen eng am Körper, Körper bleibt eine Linie)' }, { ref: J + ': Glossar', text: 'Low Line = Chaturanga' }, { ref: 'Fachliche Prüfung 02.12.', text: 'Knie-Variante: Schultern, Hüfte, Knie in einer Linie; voll endet im tiefen Stütz; direkter Übergang in Upward Dog.' }] }),
    base({ id: 'v3-kbk', pkg: 'K', name: 'Knie-Brust-Kinn', jogaName: 'Knie-Brust-Kinn', aliases: ['Ashtanga Namaskara', 'Knees-Chest-Chin'], fam: 'Vinyasa', family: 'Vinyasa Flow', families: [], principles: ['RISE & FALL'],
      layer: 'B', roles: ['B', 'C'], conn: { from: 'KP', to: 'BA-KBK', kind: 'choreografisch' }, art: 'flow', side: 'bi', pos: 'KP', state: 'KP', endState: 'BA-KBK', inp: ['KP', 'VF'], out: ['BA'], lvl: 1, load: { h: 2, k: 1, s: 2, r: 1 }, fmt: ['F'],
      doses: { S: null, M: null, F: { t: 's', min: 2, max: 4 } },
      oneWay: 'Einweg-Bewegung: endet mit Brust und Kinn am Boden. Danach nach vorn in die Bauchlage gleiten (z. B. Cobra).',
      desc: 'Aus dem Knie-Stütz Brust und Kinn zum Boden senken, Hüfte bleibt angehoben, Ellbogen eng.', cues: ['Knie am Boden', 'Brust und Kinn zum Boden', 'Hüfte bleibt oben'],
      source: [{ ref: 'Fachliche Prüfung 02.12.', text: 'Knie-Brust-Kinn bei Bedarf als eigenständige Bewegung führen, nicht mit Chaturanga (Knie am Boden) gleichsetzen.' }] }),
    base({ id: 'v3-cobra', pkg: 'P2', name: 'Cobra', jogaName: 'Low Open Line', aliases: ['Kobra', 'Bhujangasana'], fam: 'Vinyasa', family: 'Vinyasa Flow', families: ['Spinal Flow'], principles: ['WAVE', 'EXPAND & CONTRACT'],
      layer: 'A', roles: ['A'], art: 'hold', side: 'bi', pos: 'BA', state: 'BA-K', inp: ['BA'], out: ['BA', 'DD', 'VF', 'FS'], lvl: 1, load: { h: 1, k: 0, s: 1, r: 2 }, fmt: ['S', 'F'],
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
      desc: 'Tiefer Ausfallschritt. Ausführung über die Variante festlegen (E1). Keine Variante ist Standard; die Basisdaten sind nur Sammelangaben.', cues: [],
      variantRequired: true,
      variants: [
        { key: 'knie', name: 'Deep Lunge – Knie am Boden', state: 'LL', desc: 'Hinteres Knie am Boden (wie Low Lunge), Becken sinkt nach vorn-unten.', pos: 'LL', inp: ['LL', 'LU', 'DD', 'VB'], out: ['LL', 'LU', 'DD', 'TA', 'VB'], lvl: 1, load: { h: 1, k: 2, s: 0, r: 0 } },
        { key: 'hoch', name: 'Deep Lunge – Knie angehoben', state: 'LU', desc: 'Hinteres Knie angehoben, tiefer High Lunge, Hände am Boden oder am Oberschenkel.', pos: 'LU', inp: ['LU', 'LL', 'DD', 'VB'], out: ['LU', 'LL', 'DD', 'VB', 'W2'], lvl: 2, load: { h: 1, k: 3, s: 0, r: 0 } },
      ],
      source: [{ ref: J, text: 'Aus der Inverted V … ein Bein nach vorne in den Deep Lunge mit sanfter Rotation zur Decke.' }, { ref: J + ': Glossar', text: 'Deep Lunge = Low Lunge (Ausführung in den Texten nicht eindeutig, daher zwei Varianten, Entscheidung E1)' }] }),
    base({ id: 'v3-reverse', pkg: 'P2', name: 'Reverse Warrior', jogaName: 'Reverse Reach', aliases: ['Viparita Virabhadrasana'], fam: 'Vinyasa', family: 'Standing Flow', families: ['Vinyasa Flow'], principles: ['EXPAND & CONTRACT'],
      layer: 'A', roles: ['A'], art: 'hold', side: 'js', sideRef: 'vorderes Bein', lead: true, pos: 'W2', state: 'W2-R', inp: ['W2'], out: ['W2'], lvl: 1, load: { h: 0, k: 2, s: 1, r: 1 }, fmt: ['S', 'F'],
      doses: { S: { t: 's', min: 20, max: 30 }, M: null, F: { t: 's', min: 3, max: 8 } },
      desc: 'Hinterer Arm sinkt zum hinteren Bein, vorderer Arm reicht über den Kopf zurück. Kein Gewicht in die hintere Hand.', cues: ['Hinterer Arm sinkt zum Bein', 'Vorderer Arm reicht über den Kopf zurück', 'Kein Gewicht in die hintere Hand'],
      source: [{ ref: J, text: 'Reverse Warrior (hinterer Arm sinkt zum hinteren Bein, vorderer Arm reicht über den Kopf zurück)' }, { ref: J, text: 'Reverse Warrior L (kein Gewicht in die hintere Hand)' }, { ref: J + ': Glossar', text: 'Reverse Reach = Reverse Warrior' }] }),
    base({ id: 'v3-sideangle', pkg: 'P2', name: 'Side Angle', jogaName: 'Long Side Line', aliases: ['Seitwinkel', 'Utthita Parsvakonasana'], fam: 'Vinyasa', family: 'Standing Flow', families: ['Vinyasa Flow'], principles: ['EXPAND & CONTRACT'],
      layer: 'A', roles: ['A'], art: 'hold', side: 'js', sideRef: 'vorderes Bein', lead: true, pos: 'W2', state: 'W2-SA', inp: ['W2'], out: ['W2', 'DD'], lvl: 1, load: { h: 0, k: 2, s: 1, r: 1 }, fmt: ['S', 'F'], v: 2, patch: '02.12.',
      doses: { S: { t: 's', min: 20, max: 40 }, M: null, F: { t: 's', min: 3, max: 8 } },
      desc: 'Oberkörper neigt über das vordere Bein, oberer Arm reicht weit nach vorn.', cues: ['Oberkörper neigt über das vordere Bein', 'Oberer Arm reicht weit nach vorn'],
      variants: [
        { key: 'unterarm', name: 'Side Angle – Unterarm am Oberschenkel', state: 'W2-SA', desc: 'Unterarm liegt auf dem vorderen Oberschenkel.', lvl: 1, load: { h: 0, k: 2, s: 1, r: 1 } },
        { key: 'hand', name: 'Side Angle – Hand am Boden', state: 'W2-SAH', desc: 'Untere Hand am Boden innen oder außen am vorderen Fuß.', lvl: 2, load: { h: 1, k: 2, s: 1, r: 1 },
          handPos: { innen: 'Hand innen am vorderen Fuß', außen: 'Hand außen am vorderen Fuß' }, handPosNote: 'Beide möglich (Entscheidung 03.12.). Im Ablauf je Schritt wählbar (hand: innen/außen); die automatische Wahl nach vorheriger und nächster Bewegung folgt mit der Choreografie-Engine.' },
      ],
      decided: 'Beide Varianten fachlich freigegeben (Prüfung 02.12.). Auswahl durch den Generator nach Level, Ziel, vorheriger Position, Belastung und nächster Bewegung folgt mit P1-d.',
      source: [{ ref: 'Fachliche Prüfung 02.12.', text: 'Beide Varianten freigegeben, eigenständig auswählbar.' }, { ref: J, text: 'Side Angle (Oberkörper neigt über das vordere Bein)' }, { ref: J, text: 'Side Angle, oberer Arm reicht weit nach vorn' }, { ref: J, text: 'Side Angle mit Unterarm am Oberschenkel.' }, { ref: W + ': Flow Plus', text: 'Krieger II → Seitwinkel → Reverse Warrior' }] }),
    // Korrektur 02.12.: 90/90-Sitz (statisch) und Hip Switches (dynamisch) getrennt, miteinander verknüpft
    base({ id: 'v3-hipswitch', pkg: 'K', name: 'Hip Switches (90/90)', jogaName: 'Hip Switches', aliases: ['90/90 Switch'], fam: '90/90-Bewegungen', family: 'Seated Flow', families: ['Mobility Flow'], principles: ['ROCK & ROLL'],
      layer: 'B', roles: ['B'], art: 'dyn', side: 'alt', count: 'je Seite', pos: 'S9', state: 'S9', inp: ['S9', 'SI'], out: ['S9', 'SI'], lvl: 1, load: { h: 0, k: 2, s: 0, r: 1 }, fmt: ['M'],
      doses: { S: null, M: { t: 'w', min: 6, max: 12, spr: 4 }, F: null }, staticOf: 'st8',
      desc: 'Im 90/90-Sitz beide Knie gleichzeitig zur anderen Seite drehen, Füße bleiben am Boden. Eine Wiederholung je Seite = ein Wechsel zu dieser Seite.', cues: ['Füße bleiben am Boden', 'Knie wechseln die Seite'],
      cycle: { back: 'Knie zurück zur Ausgangsseite drehen', note: 'Wechsel hin und zurück ist ein Zyklus; gezählt wird je Seite.' },
      source: [{ ref: 'Bestand 90/90-Sitz (st8), Notiz', text: 'Daily Moves: Hip Switches, 6–12 je Seite.' }, { ref: 'Fachliche Prüfung 02.12.', text: '90/90-Sitz und dynamische Hip Switches als getrennte, verknüpfte Bewegungen.' }] }),

    // ================= Bündel A – Verbindungen und Wellen (03.12., zur fachlichen Prüfung) =================
    base({ id: 'a-rolldown', pkg: 'A', name: 'Roll Down (stehend)', jogaName: 'Roll Down', aliases: ['Standing Roll Down'], fam: 'Spinal Flow', family: 'Spinal Flow', families: [], principles: ['WAVE'],
      layer: 'B', roles: ['B'], art: 'dyn', side: 'bi', pos: 'ST', state: 'ST', inp: ['ST'], out: ['ST', 'VB'], lvl: 1, load: { h: 0, k: 0, s: 0, r: 2 }, fmt: ['M', 'F'],
      doses: { S: null, M: { t: 'w', min: 2, max: 4, spr: 10 }, F: { t: 'w', min: 1, max: 2, spr: 10 } },
      desc: 'Aus dem Stand Kinn zur Brust, Wirbel für Wirbel abrollen, Arme und Kopf hängen schwer, dann Wirbel für Wirbel wieder aufrollen.', cues: ['Kinn zur Brust, Wirbel für Wirbel – kein Fallenlassen.'],
      cycle: { back: 'Wirbel für Wirbel wieder aufrollen', src: 'Journeys Wave: „dann Wirbel für Wirbel wieder aufrollen“' }, derivedText: 'Sekunden je Wiederholung abgeleitet (Quelle: ×3 in 1:30 inkl. Ansage)',
      source: [{ ref: J + ': Wave, Standing Roll Down als Welle ×3', text: 'Aus dem Stand Kinn zur Brust, Wirbel für Wirbel abrollen, Arme und Kopf hängen schwer, dann Wirbel für Wirbel wieder aufrollen.' }] }),
    base({ id: 'a-walkout', pkg: 'A', name: 'Walkout', jogaName: 'Walkout', aliases: ['Roll Down & Walkout'], fam: 'Verbindungen', family: 'Vinyasa Flow', families: ['Spinal Flow'], principles: ['WAVE', 'RISE & FALL'],
      layer: 'C', roles: ['B', 'C'], conn: { from: 'ST', to: 'PL', kind: 'choreografisch' }, art: 'flow', side: 'bi', pos: 'ST', state: 'ST', endState: 'PL', inp: ['ST', 'VB'], out: ['PL'], lvl: 1, load: { h: 2, k: 0, s: 2, r: 1 }, fmt: ['M', 'F'],
      doses: { S: null, M: { t: 'w', min: 2, max: 4, spr: 12 }, F: { t: 's', min: 5, max: 8 } },
      desc: 'Abrollen, Wirbel für Wirbel. Hände laufen nach vorn in die Plank (oder Knie-Plank).', cues: ['Abrollen, Wirbel für Wirbel. Hände laufen nach vorn.'],
      cycle: { back: 'Hände laufen zurück zu den Füßen, aufrollen', src: 'Journeys Wave: „Hände laufen zurück, aufrollen“' },
      variants: [
        { key: 'plank', name: 'Walkout in die Plank', endState: 'PL', out: ['PL'], desc: 'Hände laufen nach vorn bis in die Plank.', lvl: 1, load: { h: 2, k: 0, s: 2, r: 1 } },
        { key: 'knie', name: 'Walkout in die Knie-Plank', endState: 'KP', out: ['KP'], desc: 'Hände laufen nach vorn, Knie am Boden: Knie-Plank.', lvl: 1, load: { h: 2, k: 1, s: 1, r: 0 } },
      ], variantRequired: true,
      source: [{ ref: J + ': Roll Down & Walkout · 0:50', text: 'Abrollen, Kinn zur Brust, Wirbel für Wirbel. Hände laufen nach vorne, hinein in Down Dog.' }, { ref: J + ': Wave, Erste Verbindung', text: 'Roll Down → Hände laufen nach vorne in eine Knie-Plank (Knie am Boden)' }, { ref: J + ': PRIME', text: 'Walkout in die Plank ×2' }] }),
    base({ id: 'a-walkback', pkg: 'A', name: 'Hände laufen zurück', jogaName: 'Walk Back', aliases: [], fam: 'Verbindungen', family: 'Vinyasa Flow', families: [], principles: ['REWIND'],
      layer: 'C', roles: ['C'], conn: { from: 'PL', to: 'VB', kind: 'choreografisch' }, art: 'flow', side: 'bi', pos: 'PL', state: 'PL', endState: 'VB', inp: ['PL'], out: ['VB'], variantRequired: true,
      variants: [{ key: 'plank', name: 'Hände laufen zurück aus der Plank', desc: 'Aus der Plank laufen die Hände zurück zu den Füßen.', lvl: 1 }, { key: 'knie', name: 'Hände laufen zurück aus der Knie-Plank', pos: 'KP', state: 'KP', inp: ['KP'], desc: 'Aus der Knie-Plank Knie lösen, Hände laufen zurück zu den Füßen.', lvl: 1, load: { h: 1, k: 1, s: 1, r: 1 } }], lvl: 1, load: { h: 1, k: 0, s: 1, r: 1 }, fmt: ['F'],
      doses: { S: null, M: null, F: { t: 's', min: 4, max: 6 } },
      desc: 'Aus Plank oder Knie-Plank laufen die Hände zurück zu den Füßen, Oberkörper hängt in der Vorbeuge.', cues: ['Hände laufen zurück.'],
      oneWay: 'Verbindungselement Plank → Vorbeuge.',
      source: [{ ref: J + ': Wave, Erste Verbindung', text: 'zurück in die Knie-Plank → Hände laufen zurück, aufrollen' }] }),
    base({ id: 'a-rollup', pkg: 'A', name: 'Aufrollen in den Stand', jogaName: 'Roll Up (stehend)', aliases: ['Roll Up → Mountain'], fam: 'Verbindungen', family: 'Spinal Flow', families: [], principles: ['WAVE', 'RISE & FALL'],
      layer: 'C', roles: ['C'], conn: { from: 'VB', to: 'ST', kind: 'organisch' }, art: 'flow', side: 'bi', pos: 'VB', state: 'VB', endState: 'ST', inp: ['VB'], out: ['ST'], lvl: 1, load: { h: 0, k: 0, s: 0, r: 1 }, fmt: ['F', 'M'],
      doses: { S: null, M: { t: 's', min: 4, max: 8 }, F: { t: 's', min: 3, max: 6 } },
      desc: 'Aus der Vorbeuge Wirbel für Wirbel aufrollen, der Kopf kommt zuletzt. Stand.', cues: ['Roll Up, Wirbel für Wirbel, Kopf kommt zuletzt.'],
      oneWay: 'Verbindungselement Vorbeuge → Stand. Nicht der liegende Pilates Roll Up.',
      source: [{ ref: J + ': Moon Flow', text: 'Roll Up, Wirbel für Wirbel, Kopf kommt zuletzt. Mountain.' }] }),
    base({ id: 'a-bodywave', pkg: 'A', name: 'Body Wave (stehend)', jogaName: 'Body Wave', aliases: ['Body Waves'], fam: 'Spinal Flow', family: 'Spinal Flow', families: ['Flowing Arts'], principles: ['WAVE'],
      layer: 'B', roles: ['B'], art: 'dyn', side: 'bi', pos: 'ST', state: 'ST', inp: ['ST'], out: ['ST'], lvl: 1, load: { h: 0, k: 1, s: 0, r: 1 }, fmt: ['M', 'F'],
      doses: { S: null, M: { t: 'w', min: 4, max: 8, spr: 4 }, F: { t: 'w', min: 2, max: 4, spr: 4 } },
      desc: 'Welle beginnt in den Knien, wandert durch Becken und Brustkorb bis in den Kopf, dann rückwärts zurück.', cues: ['Die Welle startet in den Knien – Becken, Brustkorb, Kopf. Und wieder zurück.'],
      cycle: { back: 'Welle rückwärts zurück', src: 'Journeys: „dann rückwärts zurück“' },
      note: 'Quellen uneinheitlich: Journeys (mehrfach) Start in den Knien; Werkstatt einmal „beginnt im Becken“. Übernommen ist Journeys.',
      source: [{ ref: J + ': Body Wave · 0:50', text: 'Welle beginnt in den Knien, wandert durch Becken und Brustkorb bis in den Kopf, dann rückwärts zurück.' }, { ref: W + ': Body Waves', text: 'Knie beugen, die Welle beginnt im Becken und läuft durch die Wirbelsäule bis zum Kopf. Zwei, drei Wellen langsam, dann fließend.' }] }),
    base({ id: 'a-standwave', pkg: 'A', name: 'Standing Wave (seitlich)', jogaName: 'Standing Wave', aliases: [], fam: 'Spinal Flow', family: 'Spinal Flow', families: ['Flowing Arts'], principles: ['WAVE'],
      layer: 'B', roles: ['B'], art: 'dyn', side: 'bi', pos: 'ST', state: 'ST', inp: ['ST'], out: ['ST'], lvl: 1, load: { h: 0, k: 0, s: 0, r: 1 }, fmt: ['M', 'F'],
      doses: { S: null, M: { t: 's', min: 30, max: 60 }, F: { t: 's', min: 8, max: 15 } },
      desc: 'Stehend wellt sich die Wirbelsäule seitlich von einer Seite zur anderen, die Arme schwingen locker mit dem Impuls mit.', cues: ['Lasst die Welle durch den ganzen Körper laufen, nicht nur die Arme schwingen.'],
      source: [{ ref: J + ': Wave, Standing Wave · 1:30', text: 'Stehend, die Wirbelsäule wellt sich seitlich von einer Seite zur anderen, Arme schwingen locker mit dem Impuls mit.' }] }),
    base({ id: 'a-plankwave', pkg: 'A', name: 'Plank Wave', jogaName: 'Plank Wave', aliases: [], fam: 'Vinyasa', family: 'Vinyasa Flow', families: ['Spinal Flow'], principles: ['WAVE'],
      layer: 'B', roles: ['B'], art: 'dyn', side: 'bi', pos: 'DD', state: 'DD', inp: ['DD'], out: ['DD'], lvl: 1, load: { h: 3, k: 0, s: 3, r: 1 }, fmt: ['M', 'F'],
      doses: { S: null, M: { t: 'w', min: 4, max: 6, spr: 5 }, F: { t: 'w', min: 1, max: 3, spr: 5 } },
      desc: 'Aus dem Down Dog Brustkorb nach vorn in die Plank, Becken zurück, wieder Down Dog.', cues: ['Brustkorb nach vorne. Becken zurück. Wieder Down Dog.'],
      cycle: { back: 'Becken zurück in den Down Dog', src: 'Journeys: „Becken zurück. Wieder Down Dog.“' }, variantRequired: true,
      variants: [
        { key: 'ground', name: 'Plank Wave – Ground (Knie am Boden)', desc: 'Die Knie bleiben am Boden: Brustkorb nach vorn in die Knie-Plank, Becken zurück.', lvl: 1, load: { h: 2, k: 1, s: 2, r: 1 } },
        { key: 'float', name: 'Plank Wave – Float (kurze Plank)', desc: 'Kurz in die volle Plank, Becken zurück in den Down Dog.', lvl: 2, load: { h: 3, k: 0, s: 3, r: 1 } },
      ],
      source: [{ ref: J + ': Warrior Flow', text: 'Plank Wave (Ground: Knie am Boden / Float: kurze Plank) → Down Dog. „Brustkorb nach vorne. Becken zurück. Wieder Down Dog.“' }] }),
    base({ id: 'a-walkingdog', pkg: 'A', name: 'Walking Dog', jogaName: 'Walking Dog', aliases: ['Fersen abwechselnd senken'], fam: 'Vinyasa', family: 'Vinyasa Flow', families: [], principles: ['ROCK & ROLL'],
      layer: 'B', roles: ['B'], art: 'dyn', side: 'alt', pos: 'DD', state: 'DD', inp: ['DD'], out: ['DD'], lvl: 1, load: { h: 2, k: 0, s: 2, r: 0 }, fmt: ['M', 'F'],
      doses: { S: null, M: { t: 's', min: 20, max: 40 }, F: { t: 's', min: 6, max: 12 } },
      desc: 'Im Down Dog abwechselnd die Fersen senken.', cues: ['Fersen abwechselnd senken – Walking Dog.'], note: 'Dosierung in Sekunden, weil die Quelle keine Wiederholungszahl nennt.',
      source: [{ ref: J + ': Walking Dog', text: 'Aus der Inverted V abwechselnd Fersen senken.' }] }),
    base({ id: 'a-vfdd', pkg: 'A', name: 'Wave-Übergang Vierfüßler ↔ Down Dog', jogaName: 'Wave-Übergang', aliases: [], fam: 'Spinal Flow', family: 'Spinal Flow', families: ['Vinyasa Flow'], principles: ['WAVE', 'RISE & FALL'],
      layer: 'B', roles: ['B'], art: 'dyn', side: 'bi', pos: 'VF', state: 'VF', inp: ['VF'], out: ['VF'], lvl: 1, load: { h: 2, k: 1, s: 2, r: 1 }, fmt: ['M', 'F'],
      doses: { S: null, M: { t: 'w', min: 3, max: 6, spr: 8 }, F: { t: 'w', min: 1, max: 2, spr: 8 } },
      desc: 'Aus dem Vierfüßler Zehen aufstellen, Becken hebt sich nach hinten-oben in den Down Dog – das Becken führt, die Wirbelsäule folgt Wirbel für Wirbel. Kontrolliert zurück in den Vierfüßler.', cues: ['Zehen aufstellen, Becken hebt sich nach hinten-oben – das Becken führt, die Wirbelsäule folgt.'],
      cycle: { back: 'Kontrolliert zurück in den Vierfüßler, Wirbel für Wirbel', src: 'Journeys Wave' },
      source: [{ ref: J + ': Wave, Wave-Übergang · 2:00', text: 'Aus dem Vierfüßler Zehen aufstellen, Becken hebt sich nach hinten-oben in Downward Dog — das Becken führt die Bewegung, die Wirbelsäule folgt Wirbel für Wirbel. Kontrolliert zurück in den Vierfüßler.' }] }),
    base({ id: 'a-bodycircles', pkg: 'A', name: 'Body Circles im Vierfüßler', jogaName: 'Body Circles', aliases: [], fam: 'Spinal Flow', family: 'Spinal Flow', families: [], principles: ['CIRCLE'],
      layer: 'B', roles: ['B'], art: 'dyn', side: 'alt', count: 'je Seite', pos: 'VF', state: 'VF', inp: ['VF'], out: ['VF', 'FS'], lvl: 1, load: { h: 1, k: 1, s: 1, r: 1 }, fmt: ['M', 'F'],
      doses: { S: null, M: { t: 'w', min: 3, max: 5, spr: 5 }, F: { t: 'w', min: 1, max: 3, spr: 5 } },
      countDef: 'Seite = Kreisrichtung. Ein Kreis (zurück → rechts → vorn → links) = eine Wiederholung; danach Richtungswechsel.',
      desc: 'Im Vierfüßler kreist der Körper: zurück → rechts → vorn → links, dann Richtungswechsel.', cues: ['Zurück, zur Seite, nach vorn, zur anderen Seite.'],
      cycle: { back: 'Ein vollständiger Kreis endet in der Ausgangsposition', src: 'Journeys Melting Cat' },
      source: [{ ref: J + ': Melting Cat', text: 'Body Circles: zurück→rechts→vorne→links, 3×, Richtungswechsel.' }] }),
    base({ id: 'a-horse', pkg: 'A', name: 'Horse Stance', jogaName: 'Horse', aliases: ['Horse Hold', 'Sumo Stance'], fam: 'Squat Flow', family: 'Standing Flow', families: ['Squat Flow'], principles: ['HUB'],
      layer: 'A', roles: ['A'], art: 'hold', side: 'bi', pos: 'STB', state: 'STB-H', inp: ['ST', 'STB'], out: ['ST', 'STB', 'LU', 'W2', 'HO'], lvl: 2, load: { h: 0, k: 3, s: 1, r: 1 }, fmt: ['M', 'F'],
      doses: { S: null, M: { t: 's', min: 30, max: 60 }, F: { t: 's', min: 5, max: 15 } },
      desc: 'Breiter Stand, Zehen nach außen, Knie gebeugt, tief bleiben. Hände vor der Brust oder Arme in Kaktus-Position.', cues: ['Weiter in Horse, breiter Stand.'],
      note: 'Mini-Flow-Dosis abgeleitet. Rolle als neutrale Mitte (HUB) beim Seitenwechsel.',
      source: [{ ref: J, text: 'Schritt in Horse (breiter Stand, Zehen nach außen) … tief bleiben. Horse halten, 30 Sek., Arme in Kaktus-Position.' }, { ref: 'Referenzvideo c11f412a', text: 'Horse Stance 1 Min.' }, { ref: 'Referenzvideo Longevity Flow 1:56–2:04', text: 'tiefer Horse/Sumo Stance, Hände vor der Brust' }] }),
    base({ id: 'a-horseshift', pkg: 'A', name: 'Horse Stance, Gewicht verlagern', jogaName: 'Horse Shift', aliases: [], fam: 'Squat Flow', family: 'Standing Flow', families: ['Squat Flow'], principles: ['ROCK & ROLL'],
      layer: 'B', roles: ['B'], art: 'dyn', side: 'alt', pos: 'STB', state: 'STB-H', inp: ['STB'], out: ['STB'], lvl: 2, load: { h: 0, k: 3, s: 0, r: 1 }, fmt: ['M', 'F'],
      doses: { S: null, M: { t: 's', min: 20, max: 40 }, F: { t: 's', min: 8, max: 15 } },
      desc: 'Im Horse Stance das Gewicht seitlich von einem Bein zum anderen verlagern, tief bleiben.', cues: ['Gewicht wandert seitlich, tief bleiben.'],
      note: 'Quelle: ×6 – ob insgesamt oder je Seite, ist offen. Deshalb Dosierung in Sekunden.',
      source: [{ ref: J, text: 'Aus dem Stand Schritt in Horse (breiter Stand, Zehen nach außen): Gewicht seitlich von einem Bein zum anderen verlagern ×6, tief bleiben.' }] }),
    base({ id: 'a-pivot', pkg: 'A', name: 'Pivot-Seitenwechsel (Warrior II)', jogaName: 'Pivot', aliases: [], fam: 'Verbindungen', family: 'Standing Flow', families: [], principles: ['MIRROR', 'SPIRAL'],
      layer: 'C', roles: ['C'], conn: { from: 'W2', to: 'W2', kind: 'choreografisch' }, art: 'flow', side: 'bi', pos: 'W2', state: 'W2', inp: ['W2'], out: ['W2'], lvl: 1, load: { h: 0, k: 2, s: 0, r: 1 }, fmt: ['F'],
      doses: { S: null, M: null, F: { t: 's', min: 2, max: 4 } }, genLock: 'Abgeleitete Ausführung, gesperrt bis zur fachlichen Prüfung.',
      cycleProposal: 'Abgeleitet, zur Prüfung: Aus Warrior II das vordere Knie strecken, beide Füße auf den Fersen bzw. Ballen um 180° drehen, Becken und Arme drehen mit, das neue vordere Knie beugen – Warrior II der anderen Seite. Seitenwechsel ohne Umweg über eine neutrale Position.',
      desc: 'Seitenwechsel von Warrior II rechts nach Warrior II links durch Drehen der Füße.', cues: [],
      source: [{ ref: 'Kandidat (Bibliothekslücken C5, von Oliver bestätigt)', text: 'Pivot: aus Warrior II über die Füße 180° drehen in Warrior II andere Seite.' }, { ref: J + ': Heel-toe Pivot', text: 'Fersen und Ballen versetzt drehen, bis der ganze Körper die Richtung wechselt.' }] }),
    base({ id: 'a-ruvf', pkg: 'A', name: 'Aus der Rückenlage in den Vierfüßler', jogaName: 'Roll to All Fours', aliases: [], fam: 'Bodenübergänge', family: 'Floor Flow', families: [], principles: ['ROCK & ROLL'],
      layer: 'C', roles: ['C'], conn: { from: 'RU', to: 'VF', kind: 'funktionell' }, art: 'flow', side: 'js', sideRef: 'Bewegungsrichtung', pos: 'RU', state: 'RU', endState: 'VF', inp: ['RU'], out: ['VF'], lvl: 1, load: { h: 1, k: 1, s: 0, r: 1 }, fmt: ['F', 'S'],
      doses: { S: { t: 's', min: 8, max: 15 }, M: null, F: { t: 's', min: 4, max: 8 } }, genLock: 'Abgeleitete Ausführung, gesperrt bis zur fachlichen Prüfung.',
      cycleProposal: 'Abgeleitet, zur Prüfung (Gegenrichtung zu „Aus dem Vierfüßler auf den Rücken rollen“): Knie zur Brust ziehen, auf eine Seite rollen bis in den seitlichen Sitz, Hände aufsetzen, Becken über die Knie heben – Vierfüßler. Seite = Seite, zu der gerollt wird.',
      desc: 'Gegenrichtung zum Rollen in die Rückenlage.', cues: [],
      source: [{ ref: 'Entscheidung 03.12.', text: 'Gegenrichtung von der Rückenlage in den Vierfüßler als eigenständiges Verbindungselement in Bündel A.' }, { ref: J + ': Rückführung', text: 'über die Seite zum Sitz kommen' }] }),
    base({ id: 'a-crossgetup', pkg: 'A', name: 'Aufstehen aus dem Schneidersitz', jogaName: 'Schneidersitz Get-up', aliases: ['Aufsteh-Challenge', 'Aufstehen vom Boden'], fam: 'Boden ↔ Stand', family: 'Floor Flow', families: ['Strength'], principles: ['RISE & FALL'],
      layer: 'C', roles: ['B', 'C'], conn: { from: 'SI', to: 'ST', kind: 'choreografisch' }, art: 'dyn', side: 'js', sideRef: 'vorderes Bein', count: 'je Seite', pos: 'SI', state: 'SI', endState: 'ST', inp: ['SI'], out: ['ST'], lvl: 2, load: { h: 0, k: 3, s: 0, r: 1 }, fmt: ['M', 'F'],
      doses: { S: null, M: { t: 'w', min: 2, max: 3, spr: 8 }, F: { t: 's', min: 4, max: 8 } },
      desc: 'Füße eng zum Becken, Oberkörper weit nach vorn, aufstehen, oben stabilisieren, kontrolliert wieder in den Schneidersitz absetzen. Seite = vorn gekreuztes Bein; danach Kreuzung wechseln.', cues: ['Nase vor die Knie. Po hoch.', 'Hoch ist die halbe Übung. Runter gehört dazu.'],
      cycle: { back: 'Kontrolliert wieder in den Schneidersitz absetzen, kein Fallenlassen', src: 'Strength GET UP B, Woche 4' }, variantRequired: true,
      variants: [
        { key: 'zwei', name: 'Aufstehen – mit beiden Händen oder Stuhl', desc: 'Stufe 1: mit beiden Händen, Stuhl oder Wand.', lvl: 1, load: { h: 1, k: 2, s: 0, r: 1 } },
        { key: 'eine', name: 'Aufstehen – mit einer Hand', desc: 'Stufe 2: mit einer Hand oder nur Fingerspitzen.', lvl: 2, load: { h: 1, k: 3, s: 0, r: 1 } },
        { key: 'ohne', name: 'Aufstehen – ohne Hände', desc: 'Stufe 3: Arme nach vorn, ohne Hände aufstehen, Beine beim Hochkommen entkreuzen.', lvl: 3, load: { h: 0, k: 3, s: 0, r: 1 } },
      ],
      source: [{ ref: W + ': Aufsteh-Challenge / Aufstehen vom Boden', text: 'Drei Stufen: mit beiden Händen oder Stuhl, mit einer Hand, ohne Hände. Seite wechseln (andere Kreuzung der Beine).' }, { ref: 'Strength: GET UP B', text: 'Schneidersitz Get-up … kontrolliert wieder in den Schneidersitz absetzen. Kein Fallenlassen.' }] }),
    base({ id: 'a-rockgetup', pkg: 'A', name: 'Rock and Roll Get-up', jogaName: 'Rock and Roll Get-up', aliases: [], fam: 'Boden ↔ Stand', family: 'Floor Flow', families: ['Strength'], principles: ['ROCK & ROLL', 'RISE & FALL'],
      layer: 'C', roles: ['B', 'C'], conn: { from: 'SI', to: 'ST', kind: 'choreografisch' }, art: 'dyn', side: 'bi', pos: 'SI', state: 'SI', endState: 'ST', inp: ['SI'], out: ['ST', 'HO'], lvl: 3, load: { h: 0, k: 3, s: 0, r: 2 }, fmt: ['M', 'F'],
      doses: { S: null, M: { t: 'w', min: 1, max: 1, spr: 6 }, F: { t: 's', min: 4, max: 8 } },
      repLock: 'Rückweg vom Stand in den Sitz nicht beschrieben: Wiederholungen gesperrt, nur eine Ausführung.',
      cycleProposal: 'Abgeleitet, zur Prüfung: Aus dem Stand kontrolliert in die tiefe Hocke, Gesäß zum Boden, zur Kugel einrollen – Ausgangsposition für die nächste Wiederholung.',
      desc: 'Enge Kugel, über den oberen Rücken nach hinten rollen, mit Schwung nach vorn, beide Füße gleichzeitig nah am Po aufsetzen, in der Hocke landen, Oberkörper nach vorn, aufstehen.', cues: ['Enge Kugel. Füße nah ran. Brust nach vorn.', 'Erst landen. Dann aufstehen.'],
      variantRequired: true,
      variants: [
        { key: 'haende', name: 'Rock and Roll Get-up – mit Händen', desc: 'Stufe 1–2: mit beiden Händen bzw. Fingerspitzen abdrücken, in der Hocke landen.', lvl: 2, load: { h: 1, k: 3, s: 0, r: 2 } },
        { key: 'hocke', name: 'Rock and Roll Get-up – ohne Hände in die Hocke', desc: 'Stufe 3: ohne Hände, beide Füße gleichzeitig, zwei Sekunden stabil in der Hocke, dann normal aufstehen.', lvl: 3, load: { h: 0, k: 3, s: 0, r: 2 } },
        { key: 'durch', name: 'Rock and Roll Get-up – durchgehend', desc: 'Stufe 4: ohne Pause aus der Hocke in den Stand, Hüfte und Knie vollständig strecken.', lvl: 3, load: { h: 0, k: 4, s: 0, r: 2 } },
      ],
      source: [{ ref: 'Strength: GET UP A', text: '5 enge Rock-and-Rolls … Füße gleichzeitig nah am Po aufsetzen … stabil in der Hocke landen … durchgehend in den Stand.' }] }),
  ];

  // ---------- Korrekturen 02.12. an bestehenden Bewegungen (Bestand bleibt in lab_core.js unverändert; hier nur die Änderung) ----------
  // set: geänderte Felder. Ausführungsänderungen erhöhen die Version v → die Bewegung liegt erneut zur Prüfung vor (E2).
  // meta: nur beschreibende Angaben (Zustand, Seitenbezug), ändern weder Ausführung noch Prüfstand.
  const patches = [
    { id: 'st8', v: 3, why: 'Statische Haltung ohne Wiederholungsdosis; Hip Switches sind eigene Bewegung', set: { doses: { S: { t: 's', min: 30, max: 45 }, M: null, F: { t: 's', min: 3, max: 5 } }, count: null, fmt: ['S', 'F'], note: 'Statischer 90/90-Sitz. Dynamisch: „Hip Switches (90/90)“ als eigene Bewegung.', dynVariant: 'v3-hipswitch' } },
    { id: 'r001-6', v: 3, why: 'Beide Ausführungen als eigene Varianten (Entscheidung 02.12.)', set: {
      note: 'Zwei Ausführungen (Varianten A und B). Welche in Referenz 001 gezeigt wird, ist offen.', desc: 'Rückenlage. Ausführung über die Variante festlegen.',
      prov: { art: 'bestätigt', side: 'bestätigt', load: 'abgeleitet', lvl: 'abgeleitet', fmt: 'abgeleitet', equip: 'abgeleitet', pos: 'abgeleitet', inp: 'abgeleitet', out: 'abgeleitet', doses: 'bestätigt', refDose: 'bestätigt' },
      variantRequired: true, sideRef: null, openQ: 'Zuordnung zu Referenz 001 (ein oder beide Beine) aus dem Video nicht eindeutig.',
      variants: [
        { key: 'einbein', name: 'Liegende Rotation – ein Bein gestreckt (A)', state: 'RU', sideRef: 'bewegtes Bein', desc: 'Rückenlage. Ein gestrecktes Bein wird kontrolliert über die Körpermitte zur Gegenseite geführt. Seite = bewegtes Bein.', lvl: 1, load: { h: 0, k: 0, s: 0, r: 2 }, doses: { S: { t: 's', min: 30, max: 60 }, M: null, F: { t: 's', min: 3, max: 8 } } },
        { key: 'beidbein', name: 'Liegende Rotation – beide Beine gestreckt (B)', state: 'RU', sideRef: 'Bewegungsrichtung', desc: 'Rückenlage. Beide gestreckten Beine werden gemeinsam kontrolliert zur Seite geführt. Seite = Bewegungsrichtung der Beine.', lvl: 2, load: { h: 0, k: 0, s: 0, r: 3 }, doses: { S: { t: 's', min: 30, max: 60 }, M: null, F: { t: 's', min: 3, max: 8 } } },
      ] } },
    { id: 'r001-8', v: 3, why: 'Handgelenksentlastung: nicht pauschal Cobra', set: { alt: 'Baby-Kobra (wenig Handdruck) oder Sphinx',
      note: 'Referenz 001: 1 Minute gehalten. Allgemeiner Standard 10–20 Sek. Bei Level einfach oder „Handgelenke schonen“: Baby-Kobra mit wenig Handdruck oder Sphinx.',
      desc: '1 Minute halten ist für Handgelenke, Schultern und unteren Rücken die stärkste Belastung der Referenz. Zur Handgelenksentlastung je nach Ausführung Baby-Kobra mit wenig Handdruck oder Sphinx – Cobra entlastet die Handgelenke nicht zuverlässig.' } },
    { id: 'lab-babykobra', v: 3, why: 'Mini-Flow-Dosierung ergänzt', set: { doses: { S: { t: 's', min: 30, max: 60 }, M: null, F: { t: 's', min: 3, max: 5 } }, fmtAdd: 'F' } },
    { id: 'bt3', date: '03.12.', v: 3, why: 'Dauer als Übergang 4–8 Sek.; Rollseite rechts oder links (Entscheidung 03.12.)', set: { doses: { S: { t: 's', min: 15, max: 30 }, M: null, F: { t: 's', min: 4, max: 8 } }, dir: 'Vierfüßler → Rückenlage',
      side: 'js', sideRef: 'Bewegungsrichtung',
      note: 'Richtung: vom Vierfüßler über den seitlichen Sitz in die Rückenlage. Seite = Seite, zu der das Gesäß neben die Fersen abgesetzt wird (rechts oder links). Mini Flow: fließender Übergang 4–8 Sek. Daily Stretch: 15–30 Sek. inklusive Strecken und Loslassen am Ende. Gegenrichtung (Rücken → Vierfüßler) nicht angelegt: dafür gibt es keine Ausführungsbeschreibung.' } },
    { id: 'kr8', date: '03.12.', v: 2, why: 'Vollständige Wiederholung aus der Quelle: auffangen und zurückdrücken', set: { cycle: { back: 'Mit den Händen auffangen und zurück in den Kniestand drücken', src: 'Flow Builder: „Mit Händen auffangen, zurückdrücken“' } } },
    { id: 'af9', date: '03.12.', v: 3, why: 'Zählstandard festgelegt (03.12.); Rückweg zur Bestätigung, bis dahin nur eine Ausführung', set: { doses: { S: null, M: null, F: { t: 'w', min: 1, max: 1, spr: 4 } }, count: 'Zyklen',
      repLock: 'Rückweg Crab → Beast noch nicht fachlich bestätigt.', genLock: 'Gesperrt für die Generierung, bis der Rückweg fachlich bestätigt ist (03.12.).',
      countDef: 'Beast → Crab → Beast = eine vollständige Wiederholung, danach Seitenwechsel (Entscheidung 03.12.).',
      cycleProposal: 'Abgeleitet, zur praktischen Prüfung (grundsätzlich plausibel, 03.12.): 1. Aus Beast kontrolliert unter dem Körper hindurch in Crab drehen. 2. Die Bewegung in umgekehrter Richtung kontrolliert zurückführen. 3. Das zuvor durchgezogene Bein zurückführen und die freie Hand wieder aufsetzen. 4. In Beast mit schwebenden Knien enden. 5. Anschließend die Gegenseite ausführen. Beast → Crab → Beast = eine Wiederholung.' } },
    { id: 'af7', date: '03.12.', v: 4, why: 'Zählweise und Dosierung je Format festgelegt (03.12.)', set: { count: 'je Seite', doses: { S: null, M: { t: 'w', min: 5, max: 8, spr: 4 }, F: { t: 'w', min: 1, max: 3, spr: 4 } }, fmtAdd: 'M', countDef: 'Ein Kick einschließlich Rückkehr in Beast = eine Wiederholung. Mini Flow 1–3 je Seite, Daily Moves 5–8 je Seite (Entscheidung 03.12.).', cycle: { back: 'Zurück in Beast', src: 'Flow Builder: „Zurück in Beast. Beide Seiten.“' } } },
    { id: 'af10', date: '03.12.', v: 3, why: 'Zählweise festgelegt (03.12.)', set: { count: 'je Seite', countDef: 'Ein Schritt nach vorn einschließlich Rückkehr in Beast = eine Wiederholung; 5–8 je Seite (Entscheidung 03.12.).', cycle: { back: 'Fuß zurück, Beast', src: 'Flow Builder: „Zurück, dann linke Seite.“' } } },
    { id: 'jf1', date: '03.12.', v: 3, why: 'Wiederholung nicht eindeutig definiert: nur eine Ausführung', set: { doses: { S: null, M: null, F: { t: 'w', min: 1, max: 1, spr: 6 } }, repLock: 'Endet im Sitz; Rückweg in die Hocke nicht beschrieben: Wiederholungen gesperrt, nur eine Ausführung.' } },
    { id: 'jf10', date: '03.12.', v: 3, why: 'Wiederholung nicht eindeutig definiert: nur eine Ausführung', set: { doses: { S: null, M: null, F: { t: 'w', min: 1, max: 1, spr: 5 } }, repLock: 'Endet in Rückenlage; Rückweg in den Sitz nicht beschrieben: Wiederholungen gesperrt, nur eine Ausführung.' } },
    { id: 'jf11', date: '03.12.', v: 2, why: 'Wiederholung nicht eindeutig definiert: nur eine Ausführung', set: { doses: { S: null, M: { t: 'w', min: 1, max: 1, spr: 6 }, F: null }, repLock: 'Rückweg aus der Vorverlagerung nicht beschrieben: Wiederholungen gesperrt, nur eine Ausführung.' } },
    { id: 'st4', v: 3, why: 'Couch Stretch vom Low Lunge abgegrenzt', set: { state: 'LL-C',
      note: 'Hinterer Unterschenkel senkrecht an der Wand, Knie in der Ecke zwischen Wand und Boden, vorderer Fuß aufgestellt. Nicht gleich Low Lunge: Der hintere Fuß ist an der Wand fixiert, dadurch deutlich stärkere Dehnung von vorderem Oberschenkel und Hüftbeuger.' } },
  ];
  // Nur beschreibend (kein Versionssprung): technischer Zustand und eindeutiger Seitenbezug für bestehende Bewegungen
  const meta = {
    'ya4': { state: 'W2' }, 'af2': { state: 'BE', weight: 'gleichmäßig auf Händen und Füßen' }, 'af5': { state: 'BE', endState: 'BE-L', weight: 'wechselt: gleichmäßig (Beast) ↔ nach hinten auf die Füße (Loaded Beast)' },
    'lab-babykobra': { state: 'BA-BK' }, 'al8': { state: 'BA-SPX' }, 'ya7': { state: 'RU-B' }, 'r001-1': { state: 'RU', endState: 'RU-B' },
    'ya15': { state: 'ST' }, 'st1': { state: 'LL' }, 'af3': { state: 'KR' }, 'lab-reverse-table': { state: 'RT' },
    'r001-5': { sideRef: 'Bewegungsrichtung' },
  };
  // Zulässige Bedeutungen einer Seitenangabe (rechts/links)
  const sideRefs = ['vorderes Bein', 'bewegtes Bein', 'Stützseite', 'Standbein', 'Bewegungsrichtung', 'gedehnte Seite'];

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
    { id: 'af2', jogaName: 'Beast Hover', aliases: [], basis: 'Aus Ausführungstexten abgeleitet (Knie 2–3 cm schweben). Nicht im Glossar.',
      compare: { 'Beast (Bestand af2)': 'Grundposition. Auf Händen und Füßen, Knie 2 cm vom Boden.', 'Beast Hover (Journeys-Texte)': 'Knie 2–3 cm schweben.', 'Nicht beschrieben': 'Fußstellung (Ballen/Zehen), Lage der Knie unter der Hüfte, Gewichtsverteilung' },
      note: 'Gleichsetzung nur bestätigen, wenn die Ausführung identisch ist. Loaded Beast ist ein eigener Zustand (Gewicht nach hinten).',
      held: 'Getrennt gehalten (Entscheidung 03.12.): Zusammenführung erst bei eindeutig identischer Ausführung. Der Name wird nicht angewendet.' },
  ];

  // ---------- P3: Kombinationen (Ebene D) ----------
  // steps: { ref: Bewegungs-ID | combo: Kombinations-ID | open: Name (undefiniert, nicht ausführbar) , variant, side, dose, note }
  const combos = [
    { id: 'k-flowlink', pkg: 'P2', v: 2, name: 'Flow Link (Ground)', jogaName: 'Flow Link', aliases: ['Ground-Weg'], family: 'Vinyasa Flow', roles: ['D', 'C'], conn: { from: 'PL', to: 'DD', kind: 'choreografisch' },
      derivedFrom: 'Abgeleitete Ausführung. Glossar: Flow Link = Vinyasa, ohne Festlegung auf Ground oder Flight. Ground ist kein bestätigter Standard.',
      steps: [{ ref: 'lab-highplank', note: 'Strong Line' }, { ref: 'v3-chaturanga', variant: 'knie', note: 'Low Line, Knie am Boden' }, { ref: 'v3-cobra' }, { ref: 'ya1', note: 'Inverted V' }],
      sideLogic: 'bilateral', rounds: 1, principles: ['WAVE', 'RISE & FALL'], formats: ['F', 'M'], excerptable: false,
      source: [{ ref: J + ': Glossar', text: 'Flow Link = Vinyasa' }, { ref: J, text: 'Power Squat → Fold → Strong Line → Low Line → Full Open Line → Inverted V' }, { ref: W + ': Sonnengruß A', text: 'Leichter: Knie ab, Kobra statt Upward Dog' }] },
    { id: 'k-flowlink-flight', pkg: 'P2', v: 2, parent: 'k-flowlink', name: 'Flow Link (Flight)', derivedFrom: 'Abgeleitete Ausführung. Glossar: Flow Link = Vinyasa, ohne Festlegung auf Ground oder Flight.', jogaName: 'Flow Link', family: 'Vinyasa Flow', roles: ['D', 'C'], conn: { from: 'PL', to: 'DD', kind: 'choreografisch' },
      steps: [{ ref: 'lab-highplank', note: 'Strong Line' }, { ref: 'v3-chaturanga', variant: 'voll', note: 'Low Line, endet im tiefen Stütz' }, { ref: 'r001-8', note: 'Full Open Line, direkt aus dem tiefen Stütz' }, { ref: 'ya1', note: 'Inverted V' }],
      sideLogic: 'bilateral', rounds: 1, principles: ['WAVE', 'RISE & FALL'], formats: ['F', 'M'], excerptable: false,
      source: [{ ref: J, text: 'Strong Line → Low Line → Full Open Line → Inverted V' }, { ref: W + ': Sonnengruß A', text: 'Härter: Chaturanga, Upward Dog, Sprung' }] },
    // Atemphase je Schritt (phase): ein/aus = halber Atemzyklus, die Bewegung dorthin liegt in der Atemphase (keine zusätzliche Übergangszeit).
    // phaseSrc: 'abgeleitet', wenn die Quelle die Atemphase für diesen Schritt nicht nennt.
    { id: 'k-sun-a', pkg: 'P3', v: 2, name: 'Sonnengruß A', jogaName: 'Sonnengruß A', aliases: ['Surya Namaskar A', 'Sun Salutation A'], family: 'Vinyasa Flow',  roles: ['D'],
      steps: [
        { ref: 'ya15', note: 'Stand (Ausgangsposition, Dauer nicht in der Quelle)' }, { ref: 'v3-upsalute', phase: 'ein', note: 'Einatmen, Arme hoch' }, { ref: 'v3-fold', phase: 'aus', note: 'Ausatmen, Vorbeuge' }, { ref: 'v3-halflift', phase: 'ein', note: 'Einatmen, halb hoch' },
        { ref: 'lab-highplank', phase: 'aus', note: 'Ausatmen, Schritt zurück in den Plank' }, { ref: 'v3-chaturanga', variant: 'knie', phase: 'aus', note: 'Ausatmen, ab zum Boden, Knie dürfen ab' }, { ref: 'v3-cobra', phase: 'ein', note: 'Einatmen, Kobra' },
        { ref: 'ya1', breaths: 5, note: 'Hund, fünf Atemzüge' }, { ref: 'v3-halflift', phase: 'ein', phaseSrc: 'abgeleitet', note: 'Schritt nach vorn, halb hoch' }, { ref: 'v3-fold', phase: 'aus', phaseSrc: 'abgeleitet', note: 'Vorbeuge' }, { ref: 'v3-upsalute', phase: 'ein', phaseSrc: 'abgeleitet', note: 'aufrichten' }],
      sideLogic: 'bilateral', rounds: 3, principles: ['WAVE', 'RISE & FALL', 'REWIND', 'CLASSIC'], formats: ['F', 'M'], excerptable: true,
      openNotes: ['Quelle nennt zwei Ausatmungen nacheinander (Plank, dann ab zum Boden). Eine Einatmung im Plank ist nicht angegeben und nicht eingerechnet.', 'Atemphasen nach dem Hund (halb hoch, Vorbeuge, aufrichten) nennt die Quelle nicht; abgeleitet nach dem Muster der ersten Hälfte.'],
      note: 'Leichtere Variante laut Quelle (Knie ab, Kobra, Schritt). Härtere Variante: „Sonnengruß A (härter)“.',
      source: [{ ref: W + ': Flow Kern, Sonnengruß A (3 Runden à ca. 70 Sek.)', text: 'Arme hoch, Vorbeuge, halb hoch, Schritt oder Sprung zurück, Plank, Chaturanga oder Knie ab, Kobra, Hund, Schritt nach vorn, halb hoch, Vorbeuge, aufrichten.' }] },
    { id: 'k-sun-a-atem', pkg: 'P3', v: 1, parent: 'k-sun-a', name: 'Sonnengruß A – Atemvariante', jogaName: 'Sonnengruß A', family: 'Vinyasa Flow', roles: ['D'],
      derivedFrom: 'Plausible Ausführungsvariante (Entscheidung 03.12.): Einatmung im Plank, Ausatmung beim Absenken. Die Quelle (Sonnengruß A) bleibt unverändert.',
      steps: [
        { ref: 'ya15', note: 'Stand' }, { ref: 'v3-upsalute', phase: 'ein', note: 'Einatmen, Arme hoch' }, { ref: 'v3-fold', phase: 'aus', note: 'Ausatmen, Vorbeuge' }, { ref: 'v3-halflift', phase: 'ein', note: 'Einatmen, halb hoch' },
        { ref: 'lab-highplank', phase: ['aus', 'ein'], phaseSrc: 'abgeleitet', note: 'Ausatmen, Schritt zurück in den Plank; Einatmen im Plank' }, { ref: 'v3-chaturanga', variant: 'knie', phase: 'aus', note: 'Ausatmen, ab zum Boden' }, { ref: 'v3-cobra', phase: 'ein', note: 'Einatmen, Kobra' },
        { ref: 'ya1', breaths: 5, note: 'Hund, fünf Atemzüge' }, { ref: 'v3-halflift', phase: 'ein', phaseSrc: 'abgeleitet', note: 'Schritt nach vorn, halb hoch' }, { ref: 'v3-fold', phase: 'aus', phaseSrc: 'abgeleitet', note: 'Vorbeuge' }, { ref: 'v3-upsalute', phase: 'ein', phaseSrc: 'abgeleitet', note: 'aufrichten' }],
      sideLogic: 'bilateral', rounds: 3, principles: ['WAVE', 'RISE & FALL', 'REWIND', 'CLASSIC'], formats: ['F', 'M'], excerptable: true,
      openNotes: ['Einatmung im Plank ist abgeleitet, nicht aus der Quelle.'],
      source: [{ ref: 'Entscheidung 03.12.', text: 'Einatmung im Plank und Ausatmung beim Absenken als plausible Ausführungsvariante hinterlegen; Quelle unverändert.' }] },
    { id: 'k-sun-a-plus', pkg: 'P3', v: 2, parent: 'k-sun-a', name: 'Sonnengruß A (härter)', jogaName: 'Sonnengruß A', family: 'Vinyasa Flow', roles: ['D'],
      steps: [
        { ref: 'ya15', note: 'Stand' }, { ref: 'v3-upsalute', phase: 'ein' }, { ref: 'v3-fold', phase: 'aus' }, { ref: 'v3-halflift', phase: 'ein' }, { ref: 'lab-highplank', phase: 'aus', note: 'Sprung zurück' }, { ref: 'v3-chaturanga', variant: 'voll', phase: 'aus' }, { ref: 'r001-8', phase: 'ein', phaseSrc: 'abgeleitet', note: 'Upward Dog, direkt aus dem tiefen Stütz' },
        { ref: 'ya1', breaths: 5, note: 'fünf Atemzüge' }, { ref: 'v3-halflift', phase: 'ein', phaseSrc: 'abgeleitet', note: 'Sprung nach vorn, halb hoch' }, { ref: 'v3-fold', phase: 'aus', phaseSrc: 'abgeleitet' }, { ref: 'v3-upsalute', phase: 'ein', phaseSrc: 'abgeleitet', note: 'aufrichten' }],
      openNotes: ['Atemphasen wie Sonnengruß A übernommen; für die härtere Variante nennt die Quelle sie nicht ausdrücklich.'],
      sideLogic: 'bilateral', rounds: 3, principles: ['WAVE', 'RISE & FALL', 'REWIND', 'CLASSIC'], formats: ['F', 'M'], excerptable: true,
      source: [{ ref: W + ': Sonnengruß A', text: 'Härter: Chaturanga, Upward Dog, Sprung' }] },
    { id: 'k-sun-b', pkg: 'P3', v: 2, name: 'Sonnengruß B mit Rising Lunge', jogaName: 'Sonnengruß B', aliases: ['Sun Salutation B'], family: 'Vinyasa Flow', roles: ['D'],
      steps: [
        { ref: 'v3-chair', note: 'Power Squat' }, { ref: 'v3-fold', note: 'Fold' }, { ref: 'lab-highplank', note: 'Strong Line' }, { ref: 'v3-chaturanga', note: 'Low Line – Variante in der Quelle nicht festgelegt' },
        { ref: 'r001-8', note: 'Full Open Line' }, { ref: 'ya1', note: 'Inverted V' }, { ref: 'ya3', side: 'R', note: 'Rising Lunge rechts' }, { open: 'Flow Link (Ground oder Flight nicht festgelegt)' },
        { ref: 'ya3', side: 'L', note: 'Rising Lunge links' }, { open: 'Flow Link (Ground oder Flight nicht festgelegt)' }],
      sideLogic: 'mirror', rounds: 2, principles: ['WAVE', 'MIRROR', 'RISE & FALL'], formats: ['F', 'M'], excerptable: true,
      openNotes: ['Originalquelle: Low Line (Chaturanga voll oder Knie am Boden) und Flow Link (Ground oder Flight) sind nicht festgelegt. Das Original ist deshalb nicht ausführbar; ausführbar sind die Varianten „Ground“ und „Flight“, deren Zuordnung zum Original abgeleitet ist. Keine davon ist Standard.', 'Ende im Down Dog (Inverted V), nicht im Stand.', 'Atemphasen nennt die Quelle nicht; Zeit über die Dosierung.'],
      source: [{ ref: J + ': Power Athletic, Block SONNENGRUSS B (2×)', text: 'Power Squat → Fold → Strong Line → Low Line → Full Open Line → Inverted V → Rising Lunge rechts → Flow Link → Rising Lunge links → Flow Link.' }, { ref: J, text: '„Der Rising Lunge trägt euch tiefer in die Beinarbeit — Becken nach vorne.“' }] },
    // Ausführungsvarianten von Sonnengruß B (Olivers Entscheidung): Ground über die Knie + Cobra, Flight über Chaturanga + Upward Dog.
    { id: 'k-sun-b-ground', pkg: 'P3', v: 3, parent: 'k-sun-b', name: 'Sonnengruß B – Ground', jogaName: 'Sonnengruß B', family: 'Vinyasa Flow', roles: ['D'], derivedFrom: 'Zuordnung zum Original abgeleitet (Quelle legt Ground/Flight nicht fest)',
      steps: [
        { ref: 'v3-chair', note: 'Power Squat' }, { ref: 'v3-fold', note: 'Fold' }, { ref: 'lab-highplank', note: 'Strong Line' }, { ref: 'v3-chaturanga', variant: 'knie', note: 'Low Line, Knie am Boden' },
        { ref: 'v3-cobra', note: 'Low Open Line' }, { ref: 'ya1', note: 'Inverted V' }, { ref: 'ya3', side: 'R', note: 'Rising Lunge rechts' }, { combo: 'k-flowlink', note: 'Flow Link Ground' },
        { ref: 'ya3', side: 'L', note: 'Rising Lunge links' }, { combo: 'k-flowlink', note: 'Flow Link Ground' }],
      sideLogic: 'mirror', rounds: 2, principles: ['WAVE', 'MIRROR', 'RISE & FALL'], formats: ['F', 'M'], excerptable: true,
      openNotes: ['Ground ist eine abgeleitete Ausführung, kein bestätigter Standard für das Original.'],
      decided: 'Cobra ist Standard für Ground; Baby-Kobra als leichtere Variante „Sonnengruß B – Ground leicht“ (Entscheidung 03.12.).',
      source: [{ ref: J + ': Power Athletic, Block SONNENGRUSS B (2×)', text: 'Power Squat → Fold → Strong Line → Low Line → Full Open Line → Inverted V → Rising Lunge rechts → Flow Link → Rising Lunge links → Flow Link.' }, { ref: W + ': Sonnengruß A', text: 'Leichter: Knie ab, Kobra statt Upward Dog' }] },
    { id: 'k-sun-b-ground-leicht', pkg: 'P3', v: 1, parent: 'k-sun-b-ground', name: 'Sonnengruß B – Ground leicht', jogaName: 'Sonnengruß B', family: 'Vinyasa Flow', roles: ['D'],
      derivedFrom: 'Wie Ground, Baby-Kobra statt Cobra (Entscheidung 03.12.).',
      steps: [
        { ref: 'v3-chair', note: 'Power Squat' }, { ref: 'v3-fold', note: 'Fold' }, { ref: 'lab-highplank', note: 'Strong Line' }, { ref: 'v3-chaturanga', variant: 'knie', note: 'Low Line, Knie am Boden' },
        { ref: 'lab-babykobra', note: 'Baby-Kobra statt Cobra' }, { ref: 'ya1', note: 'Inverted V' }, { ref: 'ya3', side: 'R', note: 'Rising Lunge rechts' }, { combo: 'k-flowlink', note: 'Flow Link Ground' },
        { ref: 'ya3', side: 'L', note: 'Rising Lunge links' }, { combo: 'k-flowlink', note: 'Flow Link Ground' }],
      sideLogic: 'mirror', rounds: 2, principles: ['WAVE', 'MIRROR', 'RISE & FALL'], formats: ['F', 'M'], excerptable: true,
      openNotes: ['Flow Link enthält weiterhin Cobra (Flow Link Ground ist unverändert).'],
      source: [{ ref: 'Entscheidung 03.12.', text: 'Sonnengruß B Ground: Cobra als Standard, Baby-Kobra als leichtere Variante.' }] },
    { id: 'k-sun-b-flight', pkg: 'P3', v: 2, parent: 'k-sun-b', name: 'Sonnengruß B – Flight', jogaName: 'Sonnengruß B', family: 'Vinyasa Flow', roles: ['D'], derivedFrom: 'Zuordnung zum Original abgeleitet (Quelle legt Ground/Flight nicht fest)',
      steps: [
        { ref: 'v3-chair', note: 'Power Squat' }, { ref: 'v3-fold', note: 'Fold' }, { ref: 'lab-highplank', note: 'Strong Line' }, { ref: 'v3-chaturanga', variant: 'voll', note: 'Low Line' },
        { ref: 'r001-8', note: 'Full Open Line' }, { ref: 'ya1', note: 'Inverted V' }, { ref: 'ya3', side: 'R', note: 'Rising Lunge rechts' }, { combo: 'k-flowlink-flight', note: 'Flow Link Flight' },
        { ref: 'ya3', side: 'L', note: 'Rising Lunge links' }, { combo: 'k-flowlink-flight', note: 'Flow Link Flight' }],
      sideLogic: 'mirror', rounds: 2, principles: ['WAVE', 'MIRROR', 'RISE & FALL'], formats: ['F', 'M'], excerptable: true,
      source: [{ ref: J + ': Power Athletic, Block SONNENGRUSS B (2×)', text: 'Strong Line → Low Line → Full Open Line → Inverted V' }, { ref: W + ': Sonnengruß A', text: 'Härter: Chaturanga, Upward Dog, Sprung' }] },
    // Vorgemerkt (Referenzvideo), prüfbedürftig, nicht ausführbar, solange Bausteine fehlen
    { id: 'k-pendel', pkg: 'A', v: 2, candidate: true, name: 'Horse-Lunge-Airplane-Pendel', family: 'Standing Flow', families: ['Lunge Flow', 'Squat Flow'], roles: ['D'],
      steps: [
        { ref: 'a-horse', note: 'Horse Stance (Mitte), Hände vor der Brust' }, { ref: 'v3-deeplunge', side: 'R', note: 'hinteres Knie am Boden oder angehoben – im Video nicht eindeutig' },
        { ref: 'ya24', side: 'R', note: 'Airplane' }, { ref: 'v3-deeplunge', side: 'R', note: 'zurück in den Ausfallschritt' },
        { ref: 'a-horse', note: 'Horse Stance (Mitte)' }, { ref: 'v3-deeplunge', side: 'L' }, { ref: 'ya24', side: 'L', note: 'Airplane' }, { ref: 'v3-deeplunge', side: 'L' }, { ref: 'a-horse', note: 'Horse Stance (Mitte)' }],
      sideLogic: 'mirror', rounds: null, principles: ['MIRROR', 'HUB', 'RISE & FALL', 'BUILD'], formats: ['F'], excerptable: true,
      openNotes: ['Reihenfolge innerhalb einer Runde, Anzahl Runden und Kniehaltung im Ausfallschritt sind im Video nicht eindeutig.', 'Übergänge außerhalb des Bildes (Boden → Horse Stance) werden nicht rekonstruiert.'],
      source: [{ ref: 'Referenzvideo „Longevity Flow“ 2:14–2:48 (Standbilder)', text: 'Horse Stance (Mitte) → Ausfallschritt → Airplane → Ausfallschritt → Horse Stance → andere Seite; mindestens drei Airplanes, beide Seiten.' }] },

    // ================= Bündel A – Kombinationen als zusammenhängende Sequenzen =================
    { id: 'k-a-welle-ground', pkg: 'A', v: 1, name: 'Welle – Ground', jogaName: 'Wave (Ground)', family: 'Spinal Flow', families: ['Vinyasa Flow'], roles: ['D'],
      steps: [{ ref: 'v3-fold', note: 'Fold' }, { ref: 'v3-halflift', note: 'Half Lift, Fingerspitzen an den Schienbeinen' }, { ref: 'lab-highplank', note: 'Plank' },
        { ref: 'lab-babykobra', via: 'KP', note: 'Knie absetzen, in Bauchlage absenken, kleine Cobra' }, { ref: 'ya1', via: 'VF', note: 'über den Vierfüßler in den Down Dog' }, { ref: 'v3-fold', note: 'Füße laufen zu den Händen, Fold' }],
      sideLogic: 'bilateral', rounds: 2, principles: ['WAVE', 'RISE & FALL'], formats: ['F', 'M'], excerptable: true,
      openNotes: ['„Kleine Cobra“ (Brustbein hebt, Becken bleibt am Boden) ist als Baby-Kobra eingesetzt – Zuordnung abgeleitet.'],
      source: [{ ref: J + ': Wave, Durchgang 1–3', text: 'Fold → Half Lift → Plank → GROUND: Knie absetzen → kontrolliert in Bauchlage absenken → kleine Cobra, Brustbein hebt, Becken bleibt am Boden → Vierfüßler → Down Dog → Füße laufen zu den Händen, zurück zu Fold.' }] },
    { id: 'k-a-welle-flight', pkg: 'A', v: 1, parent: 'k-a-welle-ground', name: 'Welle – Flight', jogaName: 'Wave (Flight)', family: 'Spinal Flow', families: ['Vinyasa Flow'], roles: ['D'],
      steps: [{ ref: 'v3-fold', note: 'Fold' }, { ref: 'v3-halflift', note: 'Half Lift' }, { ref: 'lab-highplank', note: 'Plank' }, { ref: 'v3-chaturanga', variant: 'voll', note: 'Chaturanga, Ellbogen eng' },
        { ref: 'r001-8', note: 'Upward Dog, Oberschenkel heben ab' }, { ref: 'ya1', note: 'Down Dog' }, { ref: 'v3-fold', note: 'Füße laufen zu den Händen, Fold' }],
      sideLogic: 'bilateral', rounds: 2, principles: ['WAVE', 'RISE & FALL'], formats: ['F', 'M'], excerptable: true,
      source: [{ ref: J + ': Wave, Durchgang 1–3', text: 'FLIGHT Plank → kontrolliert über Chaturanga (Ellbogen eng am Körper, Körper bleibt eine Linie) → Upward Dog, Oberschenkel heben ab → Down Dog.' }] },
    { id: 'k-a-verbindung', pkg: 'A', v: 1, name: 'Erste Verbindung mit Knieoption', jogaName: 'Erste Verbindung', family: 'Spinal Flow', families: ['Vinyasa Flow'], roles: ['D'],
      steps: [{ ref: 'a-walkout', variant: 'knie', note: 'Roll Down, Hände laufen vor in die Knie-Plank' }, { ref: 'lab-babykobra', note: 'kontrolliert in Bauchlage, kleine Cobra' },
        { ref: 'a-walkback', variant: 'knie', note: 'zurück in die Knie-Plank, Hände laufen zurück' }, { ref: 'a-rollup', note: 'aufrollen' }],
      sideLogic: 'bilateral', rounds: 1, principles: ['WAVE', 'RISE & FALL', 'REWIND'], formats: ['F', 'M'], excerptable: true,
      openNotes: ['„Kleine Cobra“ als Baby-Kobra – Zuordnung abgeleitet.', 'Aus der Knie-Plank in den Stand: Wie die Knie sich lösen, beschreibt die Quelle nicht („Hände laufen zurück“).'],
      source: [{ ref: J + ': Wave, Erste Verbindung · 1:30', text: 'Roll Down → Hände laufen nach vorne in eine Knie-Plank → kontrolliert in Bauchlage absenken → kleine Cobra → zurück in Bauchlage → zurück in die Knie-Plank → Hände laufen zurück, aufrollen.' }] },
    { id: 'k-a-vfdd', pkg: 'A', v: 1, name: 'Cat-Cow und Wave-Übergang', jogaName: 'Basis-Welle', family: 'Spinal Flow', families: [], roles: ['D'],
      steps: [{ ref: 'al3', note: 'Cat-Cow als Basis-Welle' }, { ref: 'a-vfdd', note: 'Vierfüßler → Down Dog → zurück' }],
      sideLogic: 'bilateral', rounds: 1, principles: ['WAVE'], formats: ['F', 'M', 'S'], excerptable: true,
      source: [{ ref: J + ': Wave, AWAKEN', text: 'Cat-Cow als Basis-Welle ×6 → Wave-Übergang: Vierfüßler → Downward Dog → zurück.' }] },
    { id: 'k-a-ignite', pkg: 'A', v: 1, name: 'Walkout in den Walking Dog', jogaName: 'Ignite-Kette', family: 'Vinyasa Flow', families: ['Spinal Flow'], roles: ['D'],
      steps: [{ ref: 'a-walkout', variant: 'plank', note: 'Roll Down, Walkout in die Plank' }, { ref: 'ya1', note: 'hoch in die Inverted V' }, { ref: 'a-walkingdog', note: 'Fersen abwechselnd senken' }],
      sideLogic: 'bilateral', rounds: 1, principles: ['WAVE', 'RISE & FALL'], formats: ['F', 'M'], excerptable: true,
      source: [{ ref: J + ': IGNITE', text: 'Roll Down → Walkout in die Plank, weiter in die Inverted V. Walking Dog: aus der Inverted V abwechselnd Fersen senken.' }] },
    { id: 'k-a-pivot', pkg: 'A', v: 1, candidate: true, name: 'Warrior II mit Pivot-Wechsel', jogaName: 'Pivot-Wechsel', family: 'Standing Flow', families: [], roles: ['D'],
      steps: [{ ref: 'ya4', side: 'R', note: 'Warrior II rechts' }, { ref: 'a-pivot', note: 'Pivot über die Füße' }, { ref: 'ya4', side: 'L', note: 'Warrior II links' }],
      sideLogic: 'mirror', rounds: 1, principles: ['MIRROR', 'SPIRAL'], formats: ['F'], excerptable: true,
      openNotes: ['Pivot ist abgeleitet und bis zur Prüfung gesperrt.'],
      source: [{ ref: 'Kandidat C5 (Bibliothekslücken)', text: 'Seitenwechsel als choreografisches Element statt Umweg über eine neutrale Position.' }] },
  ];
  combos.forEach(c => { c.v = c.v || 1; }); // Version je Kombination: Freigabe gilt nur für die freigegebene Version

  // Choreografische Prinzipien (Katalog für P1-d). HUB = Olivers Muster aus dem Longevity Flow.
  const principles = {
    CIRCLE: 'kreisförmige Bewegungsentwicklung', WAVE: 'Bewegungswellen', MIRROR: 'gespiegelte Bewegungssequenzen', BUILD: 'schrittweiser Aufbau',
    'RISE & FALL': 'Wechsel der Bewegungsebenen', SPIRAL: 'Rotationen und diagonale Richtungen', REWIND: 'Rückführung über die umgekehrte Folge',
    'EXPAND & CONTRACT': 'Öffnen und Schließen', 'ROCK & ROLL': 'rhythmische Gewichtsverlagerungen und Rollbewegungen', 'FREE FLOW': 'freie, organische Verbindungen', CLASSIC: 'klassische Yoga-Sequenzen',
    HUB: 'Gemeinsame Mitte: eine Ausgangs- oder Zwischenposition verbindet zwei gespiegelte Sequenzen (z. B. Horse Stance, Deep Squat, Beast, Down Dog, neutraler Sitz), sofern die Übergänge fachlich sinnvoll sind. Eine Option, kein verpflichtender Standard für alle Seitenwechsel',
  };
  // Atemzyklus (Ein- + Ausatmung) als technischer Rechenstandard in Sekunden, keine Vorgabe für das Atemtempo. Standard 5 Sek. (Entscheidung 02.12.).
  // Zentral änderbar in der App (labSettings.breath). Einzelne Ein- oder Ausatmung = halber Zyklus.
  const breath = { dynamisch: 4, normal: 5, ruhig: 8, standard: 'normal' };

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
  // alt (abwechselnd): keine Seitenangabe je Schritt, die Zählweise (count) entscheidet
  const sideRefOf = (m) => m.side === 'bi' || m.side === 'alt' ? null : ['LU', 'LL', 'W1', 'W2', 'TRI', 'TA'].includes(m.pos) ? 'vorderes Bein' : m.pos === 'EB' ? 'Standbein' : ['SPH', 'SPU'].includes(m.pos) ? 'Stützseite' : 'arbeitende Seite';

  return { positions, support, states, weight, edges, moves, patches, meta, sideRefs, aliases, combos, principles, breath, familyOf, subOf, sideRefOf };
})();
