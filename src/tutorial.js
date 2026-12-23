// 4.8.6: interaktivní výcvik – krok se splní tím, že ho hráč opravdu udělá. Čistý stavový automat bez DOM.
// Texty: [klávesnice a myš, dotyk, gamepad]; názvy ovládání odpovídají Návodu ve hře.

export const TUTORIAL_KEY = "opiceVycvik";
export const TUTORIAL = { look: 0.5, move: 5, finalTime: 7 };

export const STEPS = [
  { id: "look", title: "Rozhlédni se", how: ["Pohni myší, nebo stiskni J a L.", "Táhni prstem po scéně.", "Pohni pravou páčkou."] },
  { id: "move", title: "Projdi se", how: ["Klávesy W A S D nebo šipky.", "Levý kruh.", "Levá páčka."] },
  { id: "jump", title: "Vyskoč", how: ["Mezerník.", "Tlačítko Skok.", "Tlačítko A."] },
  { id: "banana", title: "Seber banán", how: ["Doběhni k němu, sebere se sám.", "Doběhni k němu, sebere se sám.", "Doběhni k němu, sebere se sám."] },
  { id: "attack", title: "Udeř pěstí", how: ["Levé tlačítko myši.", "Tlačítko Útok.", "Tlačítko RT."] },
  { id: "journal", title: "Otevři deník", how: ["Klávesa B.", "Klepni na cíl nahoře.", "Start → Deník."] },
];
export const FINAL_TEXT = "Výcvik hotov! Jdi za žlutým kosočtvercem k první pečeti.";

// vzorek stavu hry: { time, yaw, x, z, ground, vy, bananas, attacks, journal }
export function createTutorial() {
  let index = -1, last = null, acc = 0, base = null, finishedAt = -1, wasGround = true;
  const begin = (s) => { acc = 0; base = { bananas: s.bananas, attacks: s.attacks, journal: s.journal }; wasGround = s.ground; };
  function start(sample) { index = 0; finishedAt = -1; last = sample; begin(sample); }
  function stop() { index = -1; finishedAt = -1; last = null; }
  function met(s) {
    const id = STEPS[index].id;
    if (id === "look") return acc >= TUTORIAL.look;
    if (id === "move") return acc >= TUTORIAL.move;
    if (id === "jump") return acc > 0;
    if (id === "banana") return s.bananas > base.bananas;
    if (id === "attack") return s.attacks > base.attacks;
    return s.journal > base.journal;
  }
  // vrací { active, index, total, final, completed }; completed je true právě jednou, když výcvik skončil sám
  function update(s) {
    if (index < 0) return { active: false, completed: false };
    if (finishedAt >= 0) {
      if (s.time - finishedAt >= TUTORIAL.finalTime) { stop(); return { active: false, completed: true }; }
      return { active: true, final: true, index: STEPS.length, total: STEPS.length, completed: false };
    }
    const id = STEPS[index].id;
    if (last) {
      if (id === "look") { let d = s.yaw - last.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); acc += Math.abs(d); }
      else if (id === "move") { const d = Math.hypot(s.x - last.x, s.z - last.z); if (d < 3) acc += d; } // skok polohy (cestování) se nepočítá
      else if (id === "jump" && wasGround && !s.ground && s.vy > 2) acc = 1;
    }
    wasGround = s.ground;
    last = s;
    if (met(s)) {
      index++;
      if (index >= STEPS.length) { index = STEPS.length - 1; finishedAt = s.time; return { active: true, final: true, index: STEPS.length, total: STEPS.length, completed: false }; }
      begin(s);
    }
    return { active: true, final: false, index, total: STEPS.length, completed: false };
  }
  return { start, stop, update, get running() { return index >= 0; } };
}

// text kroku pro zařízení (0 klávesnice, 1 dotyk, 2 gamepad)
export function stepText(view, device) {
  if (!view.active) return null;
  if (view.final) return { label: "Výcvik " + view.total + "/" + view.total, title: FINAL_TEXT, how: "" };
  const s = STEPS[view.index];
  return { label: "Výcvik " + (view.index + 1) + "/" + view.total, title: s.title, how: s.how[device] ?? s.how[0] };
}
