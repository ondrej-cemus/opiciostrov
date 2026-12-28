// 5.6.0: stavba a šířka hudby. Skladby jsou 16taktové smyčky (vítězná 8 taktů), které hrály stále stejně nahlas,
// skoro mono a pořád dokola. Tenhle modul z týchž not postaví dvojnásobně dlouhou formu se ztišením a návratem
// a rozloží nástroje do stran. Nic nového se neskládá: jen se určuje, které nástroje ve kterých taktech hrají.
// Čistá logika bez zvukového rozhraní; míchá ji game.js.

// Rodina každého z 73 zvuků banky (změřeno 28. 12. 2026 z délky, dozvuku a výšky vzorku):
// p = bicí, b = basa a hluboké hlasy, d = dlouhá plocha, l = táhlý hlas, k = drnknutí a zvonky (nese melodii).
export const FAMILY = "ppppppbblkkkkkkkbkkkkkkkbbppppkddddlllllkklpkllkpkkkkkkkkbbbbbbbbbbllllkk";
export const familyOf = (sample) => FAMILY[sample] || "k";

// Formy: úseky po čtyřech taktech první a druhé otočky; číslo je hlasitost rodiny v úseku (1 = jako dřív).
const FULL = { p: 1, b: 1, d: 1, l: 1, k: 1 };
export const FORMS = {
  // klidná: úvod bez bicích, plná, ztišení bez bicích a basy, plná s důrazem
  calm: [
    { p: 0, b: 0.85, d: 1.1, l: 1, k: 1 }, { p: 0.55, b: 1, d: 1, l: 1, k: 1 }, FULL, FULL,
    { p: 0, b: 0, d: 1.3, l: 1.1, k: 1 }, { p: 0.55, b: 1, d: 1.1, l: 1, k: 1 }, { p: 1.08, b: 1, d: 1, l: 1.2, k: 1 }, { p: 1.08, b: 1, d: 1, l: 1.2, k: 1 },
  ],
  // akční: začíná naplno, uprostřed krátké nadechnutí
  drive: [
    FULL, FULL, FULL, FULL,
    { p: 0.3, b: 0.7, d: 1.3, l: 1.1, k: 1 }, FULL, { p: 1.1, b: 1.05, d: 1, l: 1.2, k: 1 }, { p: 1.1, b: 1.05, d: 1, l: 1.2, k: 1 },
  ],
  // krátká znělka: jen jednou tak, jak je
  plain: [FULL, FULL, FULL, FULL],
};
// Která skladba má kterou formu a jak se liší v míchání (hlavní téma, průzkum a surf sdílejí přes polovinu not,
// proto se od sebe odlišují aspoň stavbou a poměrem nástrojů).
export const TRACKS = [
  { form: "calm", mix: {} }, // Za obzorem
  { form: "calm", mix: { p: 0.72, d: 1.25, l: 1.15 } }, // Stezka v korunách: klidnější, víc ploch
  { form: "drive", mix: { p: 1.12, k: 1.08, d: 0.85 } }, // Po hřebenech vln: úderněji
  { form: "calm", mix: {} }, // Červená země
  { form: "calm", mix: {} }, // Pod souhvězdím palem
  { form: "drive", mix: {} }, // Rytmus strážců
  { form: "drive", mix: {} }, // Stín nad vesnicí
  { form: "plain", mix: {} }, // Slunce se vrací
];

export const WIDTH = { p: 1.8, b: 0.6, d: 3.6, l: 3, k: 3.4 }; // kolikrát se zvětší vychýlení do strany

// Rozšíří stereo: střed zůstane, rozdíl stran se zvětší; žádná strana neklesne pod 12 % středu.
export function widen(l, r, family, amount = 1) {
  const mid = (l + r) / 2, side = ((l - r) / 2) * (1 + ((WIDTH[family] ?? 1) - 1) * amount), floor = mid * 0.12;
  return [Math.max(floor, mid + side), Math.max(floor, mid - side)];
}

// Kolikrát se původní smyčka přehraje (1 nebo 2) a kolik taktů má jedna otočka.
export function formOf(id, bars) {
  const track = TRACKS[id] || TRACKS[0], steps = FORMS[track.form] || FORMS.plain;
  const passes = steps.length > 4 && bars >= 16 ? 2 : 1;
  return { track, steps, passes, bars, total: bars * passes, name: track.form };
}

// Rozvine noty jedné smyčky do celé formy.
// notes: [vzorek, začátek, délka, levá, pravá, ozvěna, půltón]; N = délka smyčky ve vzorcích; bars = taktů ve smyčce.
// plain = true vrátí původní podobu (přepínač ?hudba=puvodni).
export function expand(notes, id, N, bars, plain = false) {
  if (plain) return { notes, length: N, passes: 1, ref: [0, N] };
  const { track, steps, passes } = formOf(id, bars), bar = N / bars, seg = bars / 4, out = [];
  for (let pass = 0; pass < passes; pass++) {
    for (const [sample, ix, length, l, r, wet, semitone] of notes) {
      const fam = familyOf(sample), part = Math.min(3, Math.floor(Math.min(bars - 1, Math.floor(ix / bar)) / seg));
      const gain = (steps[pass * 4 + part]?.[fam] ?? 1) * (track.mix[fam] ?? 1);
      if (!(gain > 0)) continue;
      const [wl, wr] = widen(l, r, fam);
      out.push([sample, ix + pass * N, length, wl * gain, wr * gain, wet, semitone]);
    }
  }
  // hlasitost se rovná podle plného úseku (druhá polovina první otočky), aby plné pasáže zněly stejně silně jako dřív
  return { notes: out, length: N * passes, passes, ref: passes > 1 ? [N / 2, N] : [0, N] };
}
