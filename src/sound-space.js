// 5.0.0: prostorový zvuk – odkud zvuk přichází a jak je daleko. Čistá geometrie bez Web Audio a bez Three.js.
// Posluchač je kamera: stojí v (lx, lz) a dívá se směrem (fx, fz) (nemusí být jednotkový).

export const SPACE = { near: 4, far: 46, minGain: 0.06 };

// vrací { pan: −1 (vlevo) … 1 (vpravo), gain: 0…1 }; zvuk blíž než near hraje naplno, za far se neztlumí pod minGain
export function placeSound(lx, lz, fx, fz, sx, sz) {
  const dx = sx - lx, dz = sz - lz, d = Math.hypot(dx, dz), f = Math.hypot(fx, fz) || 1;
  if (d < 0.001) return { pan: 0, gain: 1 };
  // vpravo od směru pohledu (fx, fz) je vektor (−fz, fx); ve světě hry je +x vpravo při pohledu na sever (−z)
  const right = (dx * -fz + dz * fx) / (d * f);
  const k = Math.max(0, Math.min(1, (d - SPACE.near) / (SPACE.far - SPACE.near)));
  return { pan: Math.max(-1, Math.min(1, right)) * Math.min(1, d / SPACE.near), gain: Math.max(SPACE.minGain, (1 - k) * (1 - k)) };
}
