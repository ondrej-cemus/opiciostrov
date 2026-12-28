// 4.6.0 – uživatelský zážitek 1: HUD podle situace.
// Rozhoduje jen o tom, CO je vidět. Herní pravidla, obtížnost ani ovládání se nemění.

// Režimy: "explore" (průzkum – minimum rušivých prvků), "combat" (souboj), "interact" (dostupná akce).
export const HUD = {
  combatHold: 3.5, // jak dlouho po posledním ohrožení zůstává bojový HUD (s)
  calmAfter: 4, // po jak dlouhém klidu se v průzkumu schovají ukazatele (s)
  comboWindow: 2.6, // nejdelší prodleva mezi zásahy v jedné sérii (s)
  dangerRange: 11, // dosah, ve kterém zvíře útočí (m) – stejný jako ve hře
  dangerCone: 0.9, // za jakým úhlem od směru pohledu (rad) se ukáže šipka nebezpečí
};

// ctx: { time, threat (bool: útočící zvíře v dosahu), hurtAt, hitAt (čas posledního zranění / zásahu),
//        prompt (text dostupné akce), full (zdraví a výdrž plné), busy (lezení, surf, závod…) }
export function createHudMode() {
  const s = { mode: "explore", calm: false, lastThreat: -99, lastBusy: -99 };
  function update(c) {
    if (c.threat || c.time - c.hurtAt < 1.5 || c.time - c.hitAt < 1.5) s.lastThreat = c.time;
    const combat = c.time - s.lastThreat < HUD.combatHold;
    if (combat || !c.full || c.busy) s.lastBusy = c.time;
    s.mode = combat ? "combat" : c.prompt ? "interact" : "explore";
    // klid = průzkum, plné zdraví i výdrž a nějakou dobu se nic nedělo
    s.calm = s.mode !== "combat" && c.time - s.lastBusy > HUD.calmAfter;
    return s;
  }
  return { state: s, update, reset: () => Object.assign(s, { mode: "explore", calm: false, lastThreat: -99, lastBusy: -99 }) };
}

// Série zásahů: počítá zásahy hráče jdoucí rychle po sobě. Jen ukazatel, žádný bonus.
export function createCombo() {
  const s = { count: 0, last: -99 };
  return {
    state: s,
    hit(time) {
      s.count = time - s.last <= HUD.comboWindow ? s.count + 1 : 1;
      s.last = time;
      return s.count;
    },
    // kolik se má ukázat (série od 2 zásahů, po vypršení okna 0)
    shown: (time) => (time - s.last <= HUD.comboWindow && s.count >= 2 ? s.count : 0),
    reset: () => Object.assign(s, { count: 0, last: -99 }),
  };
}

// Směr k nebezpečí vůči pohledu kamery. camYaw: směr pohledu kamery (rad, atan2(dx, dz)).
// Vrací { show, angle } – angle je úhel šipky na obrazovce (0 = nahoře/vpředu, + = vpravo, ±π = za zády).
export function dangerArrow(px, pz, camYaw, ex, ez) {
  const to = Math.atan2(ex - px, ez - pz);
  let angle = to - camYaw;
  angle = Math.atan2(Math.sin(angle), Math.cos(angle));
  // Three.js: kladný úhel kolem osy Y točí doleva při pohledu shora → na obrazovce je to opačně
  return { show: Math.abs(angle) > HUD.dangerCone, angle: -angle };
}

// „E • otevřít poklad“ → [{keys:["E"], label:"otevřít poklad"}];
// „W / S • lézt   E • pustit   Mezerník • skok“ → tři položky. Text bez „•“ je jen popisek.
export function parsePrompt(text) {
  const out = [];
  for (const part of String(text || "").split(/\s{2,}|\u3000+/)) {
    const p = part.trim();
    if (!p) continue;
    const i = p.indexOf("•");
    if (i < 0) out.push({ keys: [], label: p });
    else
      out.push({
        keys: p.slice(0, i).split("/").map((k) => k.trim()).filter(Boolean),
        label: p.slice(i + 1).trim(),
      });
  }
  return out;
}
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
export function promptHTML(text) {
  return parsePrompt(text)
    .map((a) => "<span>" + a.keys.map((k) => "<kbd>" + esc(k) + "</kbd>").join("") + (a.label ? "<em>" + esc(a.label) + "</em>" : "") + "</span>")
    .join("");
}

// 4.7.2 (přibaleno): popisek místa pro diagnostiku. waterline = výška terénu pod hráčem (m nad hladinou).
export function placeLabel({ state, region, surf, y, ground, x, z }) {
  const where = state === "play" ? "" : state === "menu" ? "nabídka" : "pauza";
  if (state === "menu") return "nabídka";
  const kind = surf ? "surf" : y < 0 && ground < -0.2 ? "ve vodě" : ground < 1.1 ? "u vody" : "souš";
  return (where ? where + " · " : "") + region + " · " + kind + " · X " + Math.round(x) + " Z " + Math.round(z);
}

// 5.0.1: řádek „Opice“ v diagnostice – stav postavy hráče ve chvíli, kdy na obrazovce chybí.
// Jen popis naměřeného stavu; nic neopravuje. Čistá funkce bez Three.js a bez DOM.
export function heroLabel({ visible, inScene, drawn, meshes, shown, view, arm, hideBelow, above, mode, scale, finite, bad, heals = 0, cause = "" }) {
  const yes = (v) => (v ? "ano" : "NE");
  const num = (v, d = 2) => (Number.isFinite(v) ? v.toFixed(d).replace(".", ",") : "NEPLATNÉ");
  return (
    "viditelná " + yes(visible) + " · ve scéně " + yes(inScene) + " · vykreslena " + yes(drawn) +
    " · díly " + shown + "/" + meshes + " · pohled " + view +
    " · rameno " + num(arm) + " m (skrytí pod " + num(hideBelow) + ") · nad terénem " + num(above) + " m" +
    " · režim " + (mode || "chůze") + " · měřítko " + num(scale) +
    " · hodnoty " + (finite ? "platné" : "NEPLATNÉ (" + (bad || "?") + ")") +
    (heals ? " · póza opravena " + heals + "× (poprvé: " + (cause || "?") + ")" : "") // 5.5.3
  );
}

// 5.5.3: najde první neplatné číslo v pojmenovaných hodnotách pózy. Vrací "název=hodnota", nebo "" když je vše platné.
export function firstInvalid(values) {
  for (const k in values) if (!Number.isFinite(values[k])) return k + "=" + values[k];
  return "";
}

// 5.5.3: velikost herní plochy. iPhone při přiblížení stránky hlásí v innerWidth/innerHeight jen viditelný výřez;
// skutečná plocha je výřez × měřítko přiblížení. Bez přiblížení (měřítko ≈ 1) se hodnoty nemění.
export function layoutSize(innerW, innerH, scale = 1) {
  const s = Number.isFinite(scale) && scale > 1.01 ? scale : 1;
  return { w: Math.max(1, Math.round(innerW * s)), h: Math.max(1, Math.round(innerH * s)), zoomed: s > 1 };
}

// 5.5.4: co udělat po stisku „Celá obrazovka“.
// supported = prohlížeč umí celou obrazovku pro stránku (Android, počítač; iPhone ne),
// active = stránka je právě přes celou obrazovku, standalone = hra běží z ikony na ploše.
export function fullscreenPlan({ supported, active, standalone }) {
  if (active) return "exit";
  if (standalone) return "already";
  return supported ? "enter" : "homescreen";
}

// 5.6.1: pořadí, ve kterém tlačítko Pohled střídá pohledy (čísla jsou místa v seznamu pohledů, ten se nemění,
// aby platilo uložené nastavení). „Vlastní oči“ (1) jsou až poslední: jedno náhodné klepnutí opici neschová.
export const VIEW_ORDER = [0, 2, 3, 4, 1];
export function nextView(current, order = VIEW_ORDER) {
  const at = order.indexOf(current);
  return order[(at + 1) % order.length]; // neznámý pohled (at = −1) začne od prvního
}
