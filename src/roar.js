// 5.5.4: řev opice. Dřív jedno klesající pípnutí; teď vrstvený zvuk – dva rozladěné hlasy, spodní tón,
// drsnost (rychlé chvění hlasitosti), zkreslení a šum dechu. Čistá čísla bez zvukového rozhraní; hraje je game.js.

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// level 0 (mimino) až 9 (dospělá opice): větší opice řve hlouběji, déle a hlasitěji.
export function roarPlan(level = 0) {
  const k = clamp((Number.isFinite(level) ? level : 0) / 9, 0, 1);
  const base = 150 - 62 * k;
  return {
    len: +(1.15 + 0.4 * k).toFixed(3), // délka v sekundách
    attack: 0.05, // náběh hlasitosti
    rise: 0.13, // za jak dlouho hlas vystoupá na vrchol
    base: +base.toFixed(1), // výchozí výška hlasu (Hz)
    peak: +(base * 1.55).toFixed(1), // vrchol řevu
    end: +(base * 0.42).toFixed(1), // dozvuk dole
    detune: 1.013, // druhý hlas je o kousek výš: zvuk je širší a „živější“
    sub: 0.6, // hlasitost spodního tónu (o oktávu níž)
    rough: +(27 + 7 * k).toFixed(1), // drsnost: kolikrát za vteřinu se hlas zachvěje
    roughDepth: 0.42,
    drive: 3.2, // zkreslení
    throat: [+(980 - 260 * k).toFixed(0), +(360 - 80 * k).toFixed(0)], // „hrdlo“: filtr se během řevu zavírá
    breath: 0.5, // podíl šumu dechu
    breathBand: [1500, 520],
    vol: +(0.2 + 0.06 * k).toFixed(3),
  };
}

// Křivka zkreslení pro WaveShaper (tanh), n vzorků.
export function driveCurve(drive = 3, n = 256) {
  const curve = new Float32Array(n), norm = Math.tanh(drive);
  for (let i = 0; i < n; i++) curve[i] = Math.tanh(((i / (n - 1)) * 2 - 1) * drive) / norm;
  return curve;
}
