// 5.2.0: pravidla soubojů se strážci – každý strážce má svůj podpis a druhou fázi.
// Čistý modul bez Three.js a bez DOM. Hra z něj čte, co má vlna navíc; vykreslení a vstupy zůstávají ve hře.
// Pořadí odpovídá obsazení ve hře: 0 Šero (finále), 1 Uhlík, 2 Jinovatka, 3 Poupě, 4 Rezák, 5 Perla,
// 6 Klobouček, 7 Skarab, 8 Třpytka.

// podpis strážce: co se v souboji objeví od druhé fáze
export const SIGNS = ["finale", "burn", "veil", "decoy", "sweep", "tide", "bounce", "fade", "mirror"];

// kolik sluncí je potřeba k výhře (dřív 7, 4, 4, 6, 4, 3, 4, 5, 4); hvězdná zkouška zůstává na 6 bez chyby
export const NEED = [9, 6, 6, 7, 6, 5, 6, 7, 6];
export const HARD_NEED = 6;
export const needFor = (id, hard) => (hard ? HARD_NEED : NEED[id]);

export const SIGN_NAMES = {
  burn: "Žhavá dráha", veil: "Sněhová clona", decoy: "Falešné slunce", sweep: "Řev přes kaňon", tide: "Příliv",
  bounce: "Dvojitý odraz", fade: "Slábnoucí paprsky", mirror: "Zrcadlo", finale: "Ukradené triky",
};
// nápověda k druhé fázi (obrazovka „Ještě jednou?“)
export const SIGN_HINTS = [
  "Ve druhé a třetí fázi si Šero půjčuje triky strážců: clonu, falešné slunce, zrcadlo i odrazy. Čti nápis nad dráhami.",
  "Ve druhé fázi krajní dráha po dopadu trnu chvíli hoří. Do hořící dráhy se nedá vstoupit.",
  "Ve druhé fázi padá sníh: světla i trny uvidíš až v půlce pádu. Zůstaň uprostřed a čekej.",
  "Ve druhé fázi padají dvě slunce, ale jedno je jen okvětí. Těsně před dopadem se rozpadne.",
  "Ve druhé fázi Rezák zařve a světla přeletí přes dvě dráhy. Počkej, až dosednou.",
  "Ve druhé fázi přichází příliv častěji. Uhni do volné dráhy, nebo vlnu přeskoč.",
  "Ve druhé fázi slunce poskočí dvakrát. Dopadne o dvě dráhy dál, než začalo.",
  "Ve druhé fázi paprsky slábnou: každý zásah trnem jedno chycené slunce zhasne.",
  "Ve druhé fázi křišťál občas ukazuje strany obráceně. Když svítí nápis Zrcadlo, jdi na opačnou stranu.",
];

// triky, které si Šero půjčuje; jen ty, které se týkají jedné vlny
export const FINALE_SIGNS = ["veil", "decoy", "mirror", "sweep", "bounce"];

export const DUEL = {
  veil: 0.42, // do této části pádu není vlna vidět
  decoyReveal: 0.62, // od této části pádu se falešné slunce rozpadá
  mirrorFlip: 0.68, // od této části pádu se zrcadlo narovnává
  mirrorTime: 0.12,
};

// fáze souboje: 1 = jako dřív, 2 = podpis strážce; finále má tři fáze
export function phaseOf(id, hits, need) {
  if (id === 0) return hits >= Math.ceil((need * 2) / 3) ? 3 : hits >= Math.ceil(need / 3) ? 2 : 1;
  return hits >= Math.ceil(need / 2) ? 2 : 1;
}
// od kolika sluncí začíná daná fáze (pod tuto hodnotu Skarabovo slábnutí neklesne)
export function phaseStart(id, phase, need) {
  if (phase <= 1) return 0;
  if (id === 0) return phase >= 3 ? Math.ceil((need * 2) / 3) : Math.ceil(need / 3);
  return Math.ceil(need / 2);
}

// podpis platný pro tuto vlnu ("" = vlna jako dřív)
export function signFor(id, phase, wave) {
  if (phase < 2) return "";
  if (id !== 0) return SIGNS[id];
  // Šero: ve 2. fázi každá druhá vlna, ve 3. fázi každá
  if (phase === 2 && wave % 2) return "";
  return FINALE_SIGNS[(phase === 2 ? wave >> 1 : wave) % FINALE_SIGNS.length];
}

// příliv: kdy přijde vlna k přeskočení a kde je mezera. Základ (každá čtvrtá vlna) je jako dřív.
export function surgeFor(wave, tide) {
  if (wave % 4 === 2) return { surge: true, safe: wave % 8 === 2 ? 0 : 2 };
  if (tide && wave % 2 === 0) return { surge: true, safe: (wave >> 1) % 3 };
  return { surge: false, safe: -1 };
}

// která krajní dráha po minulé vlně hoří (-1 = žádná). Po zásahu hráče nehoří nic; nikdy nehoří prostředek
// ani dráha, ve které hráč stojí.
export function burnLane({ prevLanes, lane, failed, wave }) {
  if (!prevLanes || failed) return -1;
  const edges = [0, 2].filter((j) => prevLanes[j] === "thorn" && j !== lane);
  if (!edges.length) return -1;
  if (edges.length === 1) return edges[0];
  return lane === 1 ? (wave % 2 ? 0 : 2) : lane === 0 ? 2 : 0;
}

// Doplní základní vlnu o podpis. Vstup: lanes (pole tří "light" | "thorn" | "empty"), safe, solar, surge,
// wave, sign, slide/jump z původních pravidel, a pro hořící dráhu stav minulé vlny.
// Výstup: nový popis vlny; lanes je vždy pravdivé (co kde dopadne), ostatní pole říkají, jak se to ukáže.
export function applySign(base) {
  const { sign, wave, surge } = base;
  const out = {
    lanes: [...base.lanes], safe: base.safe, solar: base.solar,
    steps: base.slide ? 1 : 0, bounce: !!(base.slide && base.jump), glide: false,
    veil: 0, mirror: false, burn: -1, decoy: -1, label: "",
  };
  if (!sign) return out;
  if (sign === "burn") {
    const burn = burnLane({ prevLanes: base.prevLanes, lane: base.lane, failed: base.failed, wave });
    out.burn = burn;
    if (burn >= 0) {
      // volná dráha nesmí být ta hořící: přesune se doprostřed a obsah drah se přepočítá
      if (out.safe === burn) {
        out.safe = 1;
        for (let j = 0; j < 3; j++) out.lanes[j] = j === 1 ? (out.solar ? "light" : "empty") : "thorn";
      }
      out.lanes[burn] = "thorn";
      out.label = (burn === 0 ? "Levá" : "Pravá") + " dráha hoří";
    }
    return out;
  }
  if (sign === "tide") { if (surge) out.label = "Příliv!"; return out; }
  if (sign === "fade") return out;
  if (surge) return out; // ostatní podpisy se vlny k přeskočení netýkají
  if (sign === "veil") { out.veil = DUEL.veil; out.label = "Sněží"; return out; }
  if (sign === "decoy") {
    if (!out.solar) return out;
    out.decoy = (out.safe + 1 + (wave % 2)) % 3;
    out.lanes[out.decoy] = "decoy";
    out.label = "Jedno slunce je jen okvětí";
    return out;
  }
  if (sign === "sweep") { out.steps = 2; out.bounce = false; out.glide = true; out.label = "Řev!"; return out; }
  if (sign === "bounce") { out.steps = 2; out.bounce = true; out.label = "Dvojitý odraz"; return out; }
  if (sign === "mirror") {
    // zrcadlo jen u vln, které se jinak nehýbou, a ne u každé (aby šlo poznat, kdy platí)
    if (out.steps || !(wave % 2 === 0 || !out.solar)) return out;
    out.mirror = true; out.label = "Zrcadlo!";
    return out;
  }
  return out;
}

const smooth = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };

// Kde je vlna v části pádu f (0–1): svislý poskok, vodorovný posun každé dráhy (v šířkách dráhy), průhlednost
// a zda se už falešné slunce rozpadá. Pro steps = 1 dává přesně původní pohyb.
export function waveView(w, f) {
  f = Math.max(0, Math.min(1, f));
  let progress = 1, hop = 0;
  if (w.steps === 1) {
    const s = smooth((f - 0.19) / 0.28);
    progress = s; hop = w.bounce ? Math.sin(Math.PI * s) * 0.19 : 0;
  } else if (w.steps === 2) {
    if (w.glide) progress = smooth((f - 0.14) / 0.46);
    else {
      const a = smooth((f - 0.12) / 0.22), b = smooth((f - 0.44) / 0.22);
      progress = (a + b) / 2; hop = w.bounce ? (Math.sin(Math.PI * a) + Math.sin(Math.PI * b)) * 0.15 : 0;
    }
  }
  const flip = w.mirror ? 1 - smooth((f - DUEL.mirrorFlip) / DUEL.mirrorTime) : 0;
  const shift = [0, 1, 2].map((j) => {
    const start = (j + (w.steps || 0)) % 3;
    return (start - j) * (1 - progress) + (2 - 2 * j) * flip;
  });
  return {
    y: f - hop, shift,
    opacity: w.veil ? smooth((f - w.veil) / 0.1) : 1,
    shed: w.decoy >= 0 && f >= DUEL.decoyReveal,
  };
}

// Skarab: po zásahu trnem jedno chycené slunce zhasne, ne však pod začátek fáze. Vrací nový počet sluncí.
export function fadeHits(id, hits, need) {
  const phase = phaseOf(id, hits, need);
  if (SIGNS[id] !== "fade" || phase < 2) return hits;
  return Math.max(phaseStart(id, phase, need), hits - 1);
}

// smí hráč vstoupit do dráhy?
export const canEnter = (w, lane) => !(w && w.burn === lane);
