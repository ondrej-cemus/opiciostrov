// 4.8.3: deník a navigace – co dělat, kam jít a proč. Čistá logika bez Three.js a bez DOM.
import { CARDINAL_NAMES, cardinalIndex } from "./navigation.js";

export const WAYPOINT = { near: 7, edgeX: 0.9, top: 0.62, bottom: -0.8, lift: 2.4 };

// proč je aktuální krok důležitý (jedna věta do deníku)
export function whyText({ crowned, stars, allies, isFinal, ready, seals, sideActive }) {
  if (sideActive) return "Vedlejší výzva: odměnou jsou banány, rekordy a doplňky do Šatníku. Hlavní příběh počká.";
  if (crowned) return stars >= 8 ? "Souostroví je v bezpečí. Můžeš volně objevovat." : "Každá hvězda rozzáří tvou korunu. Zbývá jich " + (8 - stars) + ".";
  if (isFinal) return "Všech osm strážců stojí při tobě. Jen s nimi můžeš Šerovi vzít ukradené slunce.";
  if (ready) return "Máš všechny tři pečeti ostrova. Když strážce porazíš, přidá se k tobě.";
  const left = 3 - seals;
  return "Tři pečeti ostrova přivolají jeho strážce. " + (left === 1 ? "Chybí poslední." : "Chybí " + left + ".") +
    (allies ? " Strážců máš " + allies + " z 8." : " Osm strážců ti pomůže vrátit ukradené slunce.");
}

// „152 m na jihovýchod“; blízko cíle „jsi na místě“
export function directionText(distance, bearing) {
  if (!(distance >= 0)) return "";
  if (distance < WAYPOINT.near) return "jsi na místě";
  const d = distance >= 1000 ? (distance / 1000).toFixed(1).replace(".", ",") + " km" : Math.round(distance) + " m";
  return d + " na " + CARDINAL_NAMES[cardinalIndex(bearing)];
}

// značka cíle v obraze: ndc = promítnutá poloha cíle (x, y v −1..1, z < 1 je před kamerou)
// vrací polohu v procentech obrazovky, nebo null (cíl za zády, mimo obraz, nebo jsi u něj)
export function waypointSpot(ndc, distance) {
  if (!ndc || !(ndc.z < 1) || !(ndc.z > -1) || distance < WAYPOINT.near) return null;
  if (Math.abs(ndc.x) > WAYPOINT.edgeX || ndc.y > WAYPOINT.top || ndc.y < WAYPOINT.bottom) return null;
  return { left: (ndc.x * 0.5 + 0.5) * 100, top: (-ndc.y * 0.5 + 0.5) * 100 };
}
