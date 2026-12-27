// 5.6.0: řev opice, druhé pojetí. První (5.5.4) byl součet pilových tónů pod dolní propustí: na reproduktoru
// telefonu z něj zbylo tiché bzučení. Tenhle se počítá jako hlas: nepravidelné rázy hlasivek (kolísavá výška
// i síla, chvílemi každý druhý ráz slabší = chrapot), hrudník a ústní dutina jako pět rezonancí, dech jako šum, zkreslení
// a krátká ozvěna. Většina síly leží mezi 400 Hz a 3 kHz, kde hraje i malý reproduktor.
// Čistý výpočet bez zvukového rozhraní: vrací hotové vzorky, game.js je jen přehraje.

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// level 0 (mimino) až 9 (dospělá opice): větší opice řve hlouběji a déle.
export function roarPlan(level = 0) {
  const k = clamp((Number.isFinite(level) ? level : 0) / 9, 0, 1);
  return {
    k,
    len: +(1.45 + 0.55 * k).toFixed(3), // délka hlasu v sekundách (ozvěna přidá 0,25 s)
    base: +(170 - 72 * k).toFixed(1), // základní výška hlasu (Hz)
    tract: +(1 - 0.2 * k).toFixed(3), // větší tělo = nižší rezonance úst
    formants: [[250, 2.2, 1.5], [680, 5.5, 1], [1150, 7, 0.7], [2550, 8, 0.38], [3500, 7, 0.16]], // kmitočet, ostrost, síla; první je hrudník
    jitter: 0.075, // kolísání délky rázu
    rasp: 0.5, // o kolik slábne každý druhý ráz v nejdrsnější části
    breath: 0.42, // podíl dechu
    drive: 2.4, // zkreslení
    echo: [[0.085, 0.26], [0.19, 0.15]], // zpoždění (s) a síla ozvěn
    tail: 0.25,
    vol: 0.6, // hlasitost při přehrání
  };
}

// Výška hlasu v čase u = 0..1: rychlý náběh k vrcholu a dlouhé klesání.
export function roarPitch(u, base) {
  return base * (u < 0.16 ? 0.82 + 0.66 * (u / 0.16) : 1.48 - 0.98 * Math.pow((u - 0.16) / 0.84, 0.75));
}

// Obálka hlasitosti: náběh 45 ms, držení, doznění v poslední třetině.
export function roarEnvelope(u, len) {
  const t = u * len, attack = Math.min(1, t / 0.045);
  return attack * (u < 0.62 ? 1 : Math.pow(1 - (u - 0.62) / 0.38, 1.6));
}

function mulberry(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Vypočítá řev jako pole vzorků (mono, −1..1). Stejná úroveň a vzorkovací kmitočet dají vždy stejný zvuk.
export function renderRoar(level = 0, rate = 44100) {
  const q = roarPlan(level), n = Math.round(q.len * rate), total = n + Math.round(q.tail * rate);
  const rnd = mulberry(7919 + Math.round(q.k * 9)), gauss = () => (rnd() + rnd() + rnd() + rnd() - 2) * 1.2;
  // 1) buzení: rázy hlasivek + dech
  const src = new Float32Array(n);
  let next = 0, odd = false, tilt = 0, slow = 0, noiseLp = 0;
  for (let i = 0; i < n; i++) {
    const u = i / n;
    if (i >= next) {
      const f = roarPitch(u, q.base), rough = Math.sin(Math.PI * clamp((u - 0.05) / 0.8, 0, 1)); // chrapot hlavně uprostřed
      odd = !odd;
      src[i] += (odd ? 1 : 1 - q.rasp * rough) * (1 + 0.22 * gauss());
      next = i + Math.max(8, (rate / f) * (1 + q.jitter * (0.4 + rough) * gauss()));
    }
    slow += (gauss() - slow) * (38 / rate) * 6.283; // pomalé nepravidelné vrčení
    const white = rnd() * 2 - 1; noiseLp += (white - noiseLp) * 0.35;
    const breath = (white - noiseLp) * q.breath * 0.16 * (0.55 + 0.9 * Math.abs(slow) + (u < 0.06 || u > 0.7 ? 0.8 : 0));
    tilt += (src[i] - tilt) * 0.3; // změkčení rázu
    src[i] = (tilt + breath) * (1 + 0.5 * clamp(slow, -1, 1));
  }
  // 2) hrudník a ústní dutina: rezonance, které se během řevu trochu zavírají
  const out = new Float32Array(total);
  for (const [freq, Q, gain] of q.formants) {
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0, b0 = 0, a1 = 0, a2 = 0;
    for (let i = 0; i < n; i++) {
      if ((i & 63) === 0) {
        const u = i / n, f = Math.min(rate * 0.45, freq * q.tract * (1.06 - 0.2 * u)), w = (2 * Math.PI * f) / rate, alpha = Math.sin(w) / (2 * Q), a0 = 1 + alpha;
        b0 = alpha / a0; a1 = (-2 * Math.cos(w)) / a0; a2 = (1 - alpha) / a0;
      }
      const x = src[i], y = b0 * x - b0 * x2 - a1 * y1 - a2 * y2;
      x2 = x1; x1 = x; y2 = y1; y1 = y;
      out[i] += y * gain;
    }
  }
  // 3) obálka, zkreslení, ozvěna a vyrovnání hlasitosti
  let peak = 0;
  for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(out[i]));
  const pre = peak > 0 ? 1 / peak : 0, norm = Math.tanh(q.drive);
  for (let i = 0; i < n; i++) out[i] = (Math.tanh(out[i] * pre * q.drive * (0.75 + 0.5 * roarEnvelope(i / n, q.len))) / norm) * roarEnvelope(i / n, q.len);
  for (const [delay, gain] of q.echo) {
    const d = Math.round(delay * rate); let lp = 0;
    for (let i = d; i < total; i++) { const s = i - d < n ? out[i - d] : 0; lp += (s - lp) * 0.25; out[i] += lp * gain; }
  }
  peak = 0;
  for (let i = 0; i < total; i++) peak = Math.max(peak, Math.abs(out[i]));
  if (peak > 0) for (let i = 0; i < total; i++) out[i] *= 0.92 / peak;
  const fade = Math.round(0.02 * rate);
  for (let i = 0; i < fade; i++) out[total - 1 - i] *= i / fade;
  return out;
}
