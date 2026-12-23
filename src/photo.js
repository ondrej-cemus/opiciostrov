// 4.8.5: režim focení – ohnisko a posun kamery tažením. Čistá geometrie bez Three.js a bez DOM.
// Kamera stojí v bodě cíl + dir·vzdálenost a dívá se na cíl; dir = (sin yaw·cos pitch, sin pitch, cos yaw·cos pitch).

export const PHOTO = { fovMin: 20, fovMax: 90, fovDefault: 52, fovStep: 6, pan: 0.0016 };

export const clampFov = (v) => Math.max(PHOTO.fovMin, Math.min(PHOTO.fovMax, Number.isFinite(v) ? v : PHOTO.fovDefault));
// dir > 0 = širší záběr, dir < 0 = delší ohnisko (přiblížení)
export const stepFov = (fov, dir) => clampFov(fov + Math.sign(dir) * PHOTO.fovStep);

// posun cíle při tažení o (dx, dy) pixelů: obraz jede s prstem, tedy cíl opačně; rychlost roste se vzdáleností
export function panDelta(yaw, pitch, dx, dy, distance) {
  const k = PHOTO.pan * distance;
  const rx = Math.cos(yaw), rz = -Math.sin(yaw);                                  // vpravo na obrazovce
  const ux = -Math.sin(yaw) * Math.sin(pitch), uy = Math.cos(pitch), uz = -Math.cos(yaw) * Math.sin(pitch); // nahoru na obrazovce
  return { x: (-dx * rx + dy * ux) * k, y: dy * uy * k, z: (-dx * rz + dy * uz) * k };
}
