// 4.8.2: kompas a značky minimapy. Čistá geometrie bez Three.js a bez DOM, aby šla testovat samostatně.
// Svět: sever = −z, východ = +x (stejně jako velká mapa). Úhly jsou azimuty v radiánech po směru hodin od severu.

const TAU = Math.PI * 2;
export const NAV = { span: Math.PI, step: Math.PI / 12 }; // pás ukazuje 180°, dílek po 15°
export const CARDINALS = ["S", "SV", "V", "JV", "J", "JZ", "Z", "SZ"];
export const CARDINAL_NAMES = ["sever", "severovýchod", "východ", "jihovýchod", "jih", "jihozápad", "západ", "severozápad"];

// úhel do rozsahu (−π, π]
export function relative(a) {
  a = ((a % TAU) + TAU) % TAU;
  return a > Math.PI ? a - TAU : a;
}
// azimut pohledu kamery: kamera s úhlem yaw se dívá směrem (−sin yaw, −cos yaw)
export const heading = (yaw) => relative(-yaw);
// azimut z bodu P k cíli G
export const bearingTo = (px, pz, gx, gz) => Math.atan2(gx - px, -(gz - pz));
// o kolik je cíl vpravo (+) nebo vlevo (−) od směru pohledu
export const goalOffset = (px, pz, yaw, gx, gz) => relative(bearingTo(px, pz, gx, gz) - heading(yaw));

// dílky pásu kompasu, které jsou právě vidět: x je −1 (levý okraj) až 1 (pravý okraj)
export function tapeMarks(head, span = NAV.span) {
  const out = [];
  for (let i = 0; i < 24; i++) {
    const d = relative(i * NAV.step - head);
    if (Math.abs(d) > span / 2) continue;
    out.push({ x: d / (span / 2), label: i % 3 ? "" : CARDINALS[i / 3], major: i % 6 === 0 });
  }
  return out.sort((a, b) => a.x - b.x);
}
// značka cíle na pásu; mimo pás se přilepí na okraj a edge říká, kam se otočit (−1 vlevo, 1 vpravo)
export function goalOnTape(offset, span = NAV.span) {
  const x = offset / (span / 2);
  return Math.abs(x) <= 1 ? { x, edge: 0 } : { x: Math.sign(x), edge: Math.sign(x) };
}
// kde je na otočné minimapě sever: jednotkový vektor v souřadnicích plátna (x vpravo, y dolů)
export const northOnRadar = (yaw) => ({ x: Math.sin(yaw), y: -Math.cos(yaw) });
// světová strana pohledu (index do CARDINALS)
export const cardinalIndex = (head) => ((Math.round(relative(head) / (Math.PI / 4)) % 8) + 8) % 8;
