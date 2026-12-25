// 4.7.0 – výkon a adaptivní grafika.
// Čtyři úrovně (LOW–ULTRA) a automatický regulátor. Mění se jen vzhled: fyzika, kolize, herní možnosti
// ani obtížnost na úrovni grafiky nezávisí (hra běží pevným krokem 60 Hz bez ohledu na vykreslování).

// ---------- úrovně ----------
// dprCap: strop poměru pixelů; pixels: nejvyšší počet vykreslených pixelů;
// shadowSize / shadowEvery: rozlišení stínové mapy a po kolika snímcích se obnovuje;
// range: dohled v metrech (mlha a mizení vzdálených dekorací); fine: podíl dohledu pro drobné objekty;
// plants: hustota podrostu 0–1; particles: násobek počtu částic;
// water: 2 = plná voda (kaustiky, příbojová pěna), 1 = bez nich, 0 = lehká (méně vrstev vln a odlesků);
// cosmetics: padající listí, stopa za surfem, kontaktní stíny, stíny kol; actors: dohled postav v metrech.
export const LEVELS = {
  low: { name: "Nízká", dprCap: 0.8, pixels: 1_300_000, shadowSize: 512, shadowEvery: 4, range: 96, fine: 0.3, plants: 0.35, particles: 0.4, water: 0, cosmetics: false, actors: 34 },
  medium: { name: "Střední", dprCap: 1, pixels: 2_600_000, shadowSize: 1024, shadowEvery: 3, range: 130, fine: 0.32, plants: 0.7, particles: 0.7, water: 2, cosmetics: true, actors: 44 },
  high: { name: "Vysoká", dprCap: 1.6, pixels: 6_200_000, shadowSize: 1024, shadowEvery: 2, range: 166, fine: 0.34, plants: 1, particles: 1, water: 2, cosmetics: true, actors: 52 },
  ultra: { name: "Ultra", dprCap: 2, pixels: 8_300_000, shadowSize: 2048, shadowEvery: 1, range: 200, fine: 0.4, plants: 1, particles: 1, water: 2, cosmetics: true, actors: 62 },
};
export const ORDER = ["low", "medium", "high", "ultra"];
export const MODES = ["auto", ...ORDER];
export const MODE_NAMES = { auto: "Automaticky", low: "Nízká", medium: "Střední", high: "Vysoká", ultra: "Ultra" };

// ---------- ubírání při poklesu výkonu ----------
// Pořadí podle plánu: 1. vzdálené dekorace, 2. nejdražší kosmetické efekty, 3. částice,
// 4. hustota vegetace, 5. kvalita vzdálených stínů, 6. teprve potom rozlišení.
// 4.7.1: úplně první krok je příbojová pěna a kaustiky vody. Měření na telefonu (Mali-G615) ukázalo zadrhávání
// u vody při lehké scéně; moře se počítá pro každý pixel a ubrání pěny je skoro neviditelné.
export const STEPS = [
  { key: "voda", label: "pěna a kaustiky vody", apply: (p) => { p.water = Math.min(p.water, 1); } },
  { key: "dekorace", label: "vzdálené dekorace", apply: (p) => { p.range *= 0.88; } },
  { key: "dekorace", label: "vzdálené dekorace", apply: (p) => { p.range *= 0.87; p.fine *= 0.88; p.actors *= 0.88; } },
  { key: "efekty", label: "kosmetické efekty a vlny vody", apply: (p) => { p.cosmetics = false; p.water = 0; } },
  { key: "castice", label: "částice", apply: (p) => { p.particles *= 0.5; } },
  { key: "vegetace", label: "hustota vegetace", apply: (p) => { p.plants *= 0.65; } },
  { key: "vegetace", label: "hustota vegetace", apply: (p) => { p.plants *= 0.6; } },
  { key: "stiny", label: "vzdálené stíny", apply: (p) => { p.shadowEvery *= 2; } },
  { key: "stiny", label: "vzdálené stíny", apply: (p) => { p.shadowSize = Math.max(512, p.shadowSize / 2); } },
  { key: "rozliseni", label: "rozlišení", apply: (p) => { p.resolution *= 0.85; } },
  { key: "rozliseni", label: "rozlišení", apply: (p) => { p.resolution *= 0.85; } },
];
export const FIRST_RESOLUTION_STEP = STEPS.findIndex((s) => s.key === "rozliseni");

// Výsledné parametry: úroveň + prvních `pressure` kroků ubírání.
// 5.4.3: calm = „klidnější stíny“ (0–2): stínová mapa se překresluje 2× / 4× řidčeji. Je to zvláštní páka
// proti cukání, mimo pořadí kroků: překreslení stínů je celý průchod navíc jen v některých snímcích.
export const CALM_MAX = 2;
export function params(level, pressure = 0, calm = 0) {
  const p = { ...LEVELS[level], resolution: 1, level, pressure, calm };
  for (let i = 0; i < Math.min(pressure, STEPS.length); i++) STEPS[i].apply(p);
  for (let i = 0; i < Math.min(calm, CALM_MAX); i++) p.shadowEvery *= 2;
  p.range = Math.round(p.range);
  p.actors = Math.round(p.actors);
  p.shadowEvery = Math.round(p.shadowEvery);
  return p;
}

// ---------- výchozí úroveň pro režim Automaticky ----------
const SOFTWARE = /swiftshader|llvmpipe|softpipe|software rasterizer|microsoft basic render/i,
  DISCRETE = /geforce|rtx|gtx|radeon (rx|pro)|radeon\(tm\) (rx|pro)|\barc\b|quadro|apple m\d|apple gpu/i,
  INTEGRATED = /intel|iris|uhd|hd graphics|radeon\(tm\) graphics|radeon graphics|vega|mali|adreno|powervr|videocore/i;
// gpu: název grafiky; mobile: telefon/tablet; memory: navigator.deviceMemory (GB) nebo 0; cores: počet jader nebo 0
export function startLevel({ gpu = "", mobile = false, memory = 0, cores = 0 } = {}) {
  if (SOFTWARE.test(gpu)) return "low";
  if (mobile) return (memory && memory <= 3) || (cores && cores <= 4) ? "low" : "medium";
  if (DISCRETE.test(gpu)) return "high";
  if (INTEGRATED.test(gpu)) return "medium";
  return "medium"; // neznámá grafika: opatrně, regulátor případně přidá
}

// ---------- automatický regulátor ----------
// Vyhodnocuje se po oknech (WINDOW s). Hlídá průměrné FPS okna proti cíli (60 nebo obnovovací frekvence, je-li nižší).
export const GOVERNOR = {
  window: 1.5, // délka měřicího okna v sekundách
  slowFrame: 1.5, // snímek delší než 1,5× cílový čas je „pomalý“ (při 60 FPS nad 25 ms)
  slowBad: 0.04, // 4 % a víc pomalých snímků v okně = špatné okno, i když je průměr dobrý (obraz cuká)
  slowGood: 0.015, // dobré okno smí mít nejvýš 1,5 % pomalých snímků
  low: 0.8, // pod 80 % cíle se ubírá
  veryLow: 0.58, // pod 58 % cíle se ubírá o dva kroky
  high: 0.95, // nad 95 % cíle se vrací
  dropAfter: 2, // kolik špatných oken po sobě, než se ubere (krátký zásek nic nezmění)
  restoreAfter: 4, // kolik dobrých oken po sobě, než se krok vrátí
  restoreResolutionAfter: 2, // rozlišení se vrací rychleji – obraz nesmí zůstat rozmazaný
  promoteAfter: 14, // kolik dobrých oken bez ubírání, než se zkusí vyšší úroveň
  retryPenalty: 2, // po nepovedeném návratu se čekání násobí (proti kmitání)
  maxWait: 40,
  // 5.4.2: ubírání kvůli cukání (průměr je dobrý, jen jednotlivé snímky vypadávají) se po několika krocích
  // vyhodnotí. Když pomalých snímků neubylo, příčina není v množství grafiky: kroky se vrátí a regulátor
  // na cukání nějakou dobu nereaguje. Na skutečně nízký průměr FPS reaguje dál jako dřív.
  futileSteps: 3, // po kolika krocích kvůli cukání se účinek vyhodnotí
  futileGain: 0.7, // pomohlo to, jen když podíl pomalých snímků klesl pod 70 % výchozího
  futileWait: 80, // kolik oken (2 minuty) pak regulátor cukání přehlíží
  futileWaitMax: 640, // nejdelší přestávka (16 minut); po každém marném pokusu se zdvojnásobí
  // 5.4.3: proti cukání se nejdřív zkusí klidnější stíny; teprve když nepomohou, běžné kroky
  calmRestoreAfter: 40, // po kolika dobrých oknech (1 minuta) se klidnější stíny zkusí vrátit
  calmRestoreMax: 640,
};

export function createGovernor(level = "medium", options = {}) {
  const o = { ...GOVERNOR, ...options };
  const s = {
    level,
    pressure: 0,
    bad: 0,
    good: 0,
    wait: o.restoreAfter, // kolik dobrých oken je teď potřeba k návratu o krok
    lastRestoreAt: -1, // číslo okna posledního návratu (pro odhalení kmitání)
    windows: 0,
    promoteBlockedUntil: 0,
    lastChange: "",
    target: 60,
    jitter: null, // 5.4.2: běžící pokus o odstranění cukání { slow, pressure, steps }
    futileUntil: 0, // do kterého okna se cukání přehlíží
    futileWait: o.futileWait,
    futile: 0, // kolikrát se ubírání kvůli cukání ukázalo jako marné
    calm: 0, // 5.4.3: klidnější stíny (0–2)
    calmTrial: null, // běžící zkouška { slow, from }
    calmFailed: false, // klidnější stíny cukání nepomohly – znovu se nezkoušejí
    calmNote: "", // poslední výsledek pro diagnostiku
    calmWait: o.calmRestoreAfter,
    calmRestoredAt: -1,
  };
  const idx = () => ORDER.indexOf(s.level);
  // fps: průměr okna; target: cílové FPS; slow: podíl pomalých snímků v okně (0–1)
  function feed(fps, target = 60, slow = 0) {
    s.windows++;
    s.target = target;
    s.slow = slow;
    const ratio = fps / target;
    let changed = false;
    const onlyJitter = ratio >= o.low && slow >= o.slowBad; // průměr stačí, jen snímky vypadávají
    if (ratio < o.low) s.jitter = null; // skutečná zátěž: pokus s cukáním končí, ubírá se jako dřív
    if (onlyJitter && s.windows < s.futileUntil) {
      // ubírání tomuhle cukání nepomohlo – nechává se být
      s.bad = 0;
      s.good = 0;
      return false;
    }
    if (ratio < o.low || slow >= o.slowBad) {
      s.good = 0;
      s.bad++;
      if (s.bad >= o.dropAfter) {
        if (onlyJitter && !s.calmFailed) {
          // 5.4.3: nejdřív klidnější stíny, s vyhodnocením účinku po každém stupni
          const pct = (v) => Math.round(v * 100) + " %";
          if (s.calmTrial) {
            const helped = slow < s.calmTrial.slow * o.futileGain;
            if (!helped) {
              s.calm = s.calmTrial.from;
              s.calmFailed = true;
              s.calmNote = "klidnější stíny nepomohly (" + pct(s.calmTrial.slow) + " → " + pct(slow) + ")";
              s.lastChange = "vráceno: klidnější stíny";
              s.calmTrial = null;
              s.bad = 0;
              return true;
            }
            s.calmNote = "klidnější stíny pomohly (" + pct(s.calmTrial.slow) + " → " + pct(slow) + ")";
            s.calmTrial = null;
          }
          if (s.calm < CALM_MAX) {
            // cukání krátce po návratu stínů = návrat byl chyba: příště čekat déle
            if (s.calmRestoredAt >= 0 && s.windows - s.calmRestoredAt <= 4) s.calmWait = Math.min(o.calmRestoreMax, s.calmWait * 2);
            s.calmTrial = { slow, from: s.calm };
            s.calm++;
            s.lastChange = "klidnější stíny " + s.calm + "/" + CALM_MAX;
            s.bad = 0;
            return true;
          }
        }
        if (onlyJitter) {
          if (!s.jitter) s.jitter = { slow, pressure: s.pressure, steps: 0 };
          else if (s.jitter.steps >= o.futileSteps) {
            if (slow >= s.jitter.slow * o.futileGain) {
              // marné: vrátit všechno, co se kvůli cukání ubralo, a dát pokoj
              s.pressure = s.jitter.pressure;
              s.futile++;
              s.futileUntil = s.windows + s.futileWait;
              s.futileWait = Math.min(o.futileWaitMax, s.futileWait * 2);
              s.lastChange = "vráceno: ubírání cukání nepomohlo";
              s.jitter = null;
              s.bad = 0;
              return true;
            }
            s.jitter = { slow, pressure: s.pressure, steps: 0 }; // pomohlo: pokračuje se od nového stavu
          }
          s.jitter.steps++;
        }
        // zhoršení krátce po návratu = kmitání: příští návrat bude čekat déle
        if (s.lastRestoreAt >= 0 && s.windows - s.lastRestoreAt <= 3) s.wait = Math.min(o.maxWait, s.wait * o.retryPenalty);
        const by = ratio < o.veryLow ? 2 : 1;
        for (let k = 0; k < by; k++) {
          if (s.pressure < STEPS.length) {
            s.lastChange = "ubráno: " + STEPS[s.pressure].label;
            s.pressure++;
            changed = true;
          } else if (idx() > 0) {
            // všechny kroky vyčerpány → o úroveň níž, bez ubraného rozlišení
            s.level = ORDER[idx() - 1];
            s.pressure = Math.min(FIRST_RESOLUTION_STEP, 4);
            s.lastChange = "úroveň snížena na " + LEVELS[s.level].name;
            s.promoteBlockedUntil = s.windows + o.maxWait * 4;
            changed = true;
            break;
          }
        }
        s.bad = 0;
      }
    } else if (ratio >= o.high && slow <= o.slowGood) {
      s.bad = 0;
      s.good++;
      if (s.pressure > 0) {
        const need = s.pressure > FIRST_RESOLUTION_STEP ? Math.min(s.wait, o.restoreResolutionAfter) : s.wait;
        if (s.good >= need) {
          s.jitter = null;
          s.pressure--;
          s.lastChange = "vráceno: " + STEPS[s.pressure].label;
          s.lastRestoreAt = s.windows;
          s.good = 0;
          changed = true;
        }
      } else if (s.calm > 0 && s.good >= s.calmWait) {
        // dlouhý klid: zkusit stíny zase častěji (když se cukání vrátí, páka se znovu utáhne a čekání prodlouží)
        s.calm--;
        s.calmTrial = null;
        s.calmRestoredAt = s.windows;
        s.lastChange = "vráceno: klidnější stíny " + s.calm + "/" + CALM_MAX;
        s.good = 0;
        changed = true;
      } else if (s.calm === 0 && s.good >= o.promoteAfter && idx() < ORDER.length - 1 && s.windows >= s.promoteBlockedUntil) {
        // (s klidnějšími stíny se vyšší úroveň nezkouší: zařízení cuká už na téhle)
        // zkusit vyšší úroveň; když to nevyjde, regulátor ji zase ubere a další pokus odloží
        s.level = ORDER[idx() + 1];
        s.lastChange = "úroveň zvýšena na " + LEVELS[s.level].name;
        s.promoteBlockedUntil = s.windows + o.maxWait * 2;
        s.lastRestoreAt = s.windows;
        s.good = 0;
        changed = true;
      }
      // dlouhý klid vrací trpělivost návratu na výchozí hodnotu
      if (s.pressure === 0 && s.good >= o.promoteAfter - 2) s.wait = o.restoreAfter;
    } else {
      // mezi hranicemi: nic se nemění (hystereze)
      s.bad = 0;
      s.good = 0;
    }
    return changed;
  }
  const reset = (lvl) => {
    s.level = lvl ?? s.level;
    s.pressure = s.bad = s.good = 0;
    s.wait = o.restoreAfter;
    s.lastRestoreAt = -1;
    s.lastChange = "";
    s.jitter = null;
    s.futileUntil = 0;
    s.futileWait = o.futileWait;
    s.futile = 0;
    s.calm = 0;
    s.calmTrial = null;
    s.calmFailed = false;
    s.calmNote = "";
    s.calmWait = o.calmRestoreAfter;
    s.calmRestoredAt = -1;
  };
  return { state: s, feed, reset, params: () => params(s.level, s.pressure, s.calm) };
}

// ---------- správce: režim (auto / ruční), měření oken, předání parametrů hře ----------
export function createQuality({ mode = "auto", device = {}, onChange }) {
  const governor = createGovernor(startLevel(device));
  let current = null,
    time = 0,
    frames = 0,
    slowFrames = 0;
  const m = { mode: MODES.includes(mode) ? mode : "auto" };
  function publish() {
    current = m.mode === "auto" ? governor.params() : params(m.mode, 0);
    current.mode = m.mode;
    onChange?.(current);
  }
  function setMode(next) {
    if (!MODES.includes(next)) return;
    m.mode = next;
    time = frames = slowFrames = 0;
    if (next === "auto") governor.reset(startLevel(device));
    publish();
  }
  // Volá se každý vykreslený snímek; dt = skutečný čas snímku v sekundách.
  // active = hra běží a je vidět (v nabídce, při pauze a ve filmu se neměří).
  function frame(dt, active, refresh = 60) {
    if (!active || m.mode !== "auto") {
      time = frames = slowFrames = 0;
      return;
    }
    // jednorázový dlouhý snímek (načítání, přepnutí okna) se nepočítá jako pokles výkonu
    if (dt > 0.5) return;
    time += dt;
    frames++;
    const target = Math.min(60, refresh);
    if (dt > GOVERNOR.slowFrame / target) slowFrames++;
    if (time >= GOVERNOR.window) {
      const fps = frames / time,
        slow = slowFrames / frames;
      time = frames = slowFrames = 0;
      if (governor.feed(fps, target, slow)) publish();
    }
  }
  publish();
  return {
    get params() {
      return current;
    },
    get mode() {
      return m.mode;
    },
    governor,
    setMode,
    frame,
    resetWindow() {
      time = frames = slowFrames = 0;
    },
    describe() {
      const p = current,
        g = governor.state;
      return (
        MODE_NAMES[m.mode] +
        (m.mode === "auto" ? " → " + LEVELS[p.level].name + (p.pressure ? ", ubráno " + p.pressure + "/" + STEPS.length + (g.lastChange ? " (" + g.lastChange + ")" : "") : "") +
          (p.calm ? " · klidnější stíny " + p.calm + "/" + CALM_MAX : "") +
          (g.calmNote ? " · " + g.calmNote : "") +
          (g.futile && g.windows < g.futileUntil ? " · cukání ponecháno: ubírání nepomohlo (" + g.futile + "×)" : "") : "")
      );
    },
  };
}
