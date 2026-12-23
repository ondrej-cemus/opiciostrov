// 4.8.4: batoh a přehled uložených her. Čistá data a výpočty bez Three.js a bez DOM.
// Popisy předmětů odpovídají skutečnému chování ve hře (use() a zásahy střel v game.js) – při změně hry upravit i zde.

export const ITEMS = [
  { name: "Pěst", use: "Udeř šelmu zblízka. Ze skoku je rána dvojnásobná.", source: "Máš ji vždy." },
  { name: "Kamínek", use: "Hoď po šelmě z dálky.", source: "Leží na zemi (+3), zbydou po poražené šelmě (+4)." },
  { name: "Slupka", use: "Hoď po šelmě: uklouzne a na chvíli přestane útočit.", source: "Zbyde po každém snědeném banánu." },
  { name: "Kokos", use: "Hoď po šelmě: omráčí ji na 3 vteřiny.", source: "Vyšplhej na vrchol palmy, zbyde i po poražené šelmě." },
  { name: "Banán", use: "Sněz ho: přidá banán k evoluci a trochu zdraví.", source: "Seber svačinu turistovi." },
];

// karty batohu: stav každého předmětu pro vykreslení
export function bagCards(bag, slot) {
  return ITEMS.map((item, i) => {
    const count = i ? Math.max(0, Math.floor(Number(bag?.[i]) || 0)) : null;
    return { ...item, index: i, key: String(i + 1), count, empty: i > 0 && !count, selected: slot === i };
  });
}

// odehraný čas: „42 min“, „1 h 05 min“
export function playTime(seconds) {
  const m = Math.max(0, Math.floor((Number(seconds) || 0) / 60));
  return m < 60 ? m + " min" : Math.floor(m / 60) + " h " + String(m % 60).padStart(2, "0") + " min";
}

// stáří uložené hry česky; bez data nebo s datem z budoucnosti vrací prázdný text
export function ageText(savedAt, now) {
  const s = (now - savedAt) / 1000;
  if (!savedAt || !Number.isFinite(s) || s < -60) return "";
  if (s < 90) return "právě teď";
  const m = Math.round(s / 60);
  if (m < 60) return "před " + m + " min";
  const h = Math.round(m / 60);
  if (h < 24) return "před " + h + " h";
  const d = Math.round(h / 24);
  if (d === 1) return "včera";
  if (d < 31) return "před " + d + " dny";
  const mo = Math.round(d / 30);
  return mo < 12 ? "před " + mo + " měs." : "před více než rokem";
}

// index nejnovější uložené hry (podle savedAt), nebo −1; rozhoduje jen mezi platnými pozicemi
export function newestIndex(times) {
  let best = -1;
  times.forEach((v, i) => { if (Number.isFinite(v) && v > 0 && (best < 0 || v > times[best])) best = i; });
  return best;
}

// stupeň evoluce z počtu banánů (levels = prahy stupňů)
export function levelFor(bananas, levels) {
  let l = 0;
  for (let i = 0; i < levels.length; i++) if (bananas >= levels[i]) l = i;
  return l;
}
