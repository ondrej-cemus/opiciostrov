# Hudba – revize a návrh (28. 12. 2026, verze 5.6.0)

## Jak hudba funguje
- Banka 73 krátkých zvuků (`src/assets/samples.mp3`, 32 kHz mono, 104 s) a noty osmi skladeb (`src/music-notes.js`).
- Hra skladbu při prvním použití sama namíchá do stereo smyčky a přehrává ji dokola; mezi skladbami prolíná podle
  místa a dění (nabídka, průzkum, surf, sopka/kaňon/duny, noc a ledovce, aréna, finále, vítězství).

## Co ukázalo měření (původní stav)
| Zjištění | Hodnota |
|---|---|
| Délka smyčky | 16 taktů, 28–53 s (vítězná 8 taktů, 19 s) |
| Hlasitost po taktech | rozdíl jen 2–3 dB: žádné ztišení ani gradace |
| Stereo | korelace kanálů 0,96–0,97, tedy skoro mono |
| Příbuznost skladeb | hlavní téma, průzkum a surf sdílejí 55–61 % not na stejných dobách; aréna a finále 68 % |
| Skutečně různé skladby | čtyři: rodina hlavního tématu (4 skladby), Červená země, noční, aréna + finále |
| Nástroje | bicí 23–45 % síly, melodii nesou krátká drnknutí; táhlé hlasy jen 1–16 % |

Hráč tak při průzkumu, který zabere většinu času, slyší 38 vteřin stejné hudby pořád dokola, stejně nahlas.

## Co se změnilo v 5.6.0 (`src/music-form.js`)
Nic se neskládalo znovu – jen se určuje, které nástroje ve kterých taktech hrají.
- **Dvojnásobná forma** (56–107 s): klidné skladby mají úvod bez bicích, plnou část, ztišení bez bicích a basy
  a návrat s důrazem; akční skladby začínají naplno a uprostřed mají krátké nadechnutí. Melodie hraje pořád.
- **Dynamika**: úseky se teď liší o 3–6 dB; plné pasáže jsou stejně hlasité jako dřív (hlasitost se rovná podle nich).
- **Stereo**: nástroje jsou rozložené do stran (korelace 0,74–0,89; aréna 0,94), basa zůstává uprostřed.
- **Odlišení příbuzných skladeb**: průzkum má méně bicích a víc ploch, surf naopak úderněji.
- Přepínač `?hudba=puvodni` vrátí původní podobu pro porovnání.

## Co to nevyřeší (návrh na později)
1. **Nové skladby.** Čtyři různé motivy na celou hru je málo; chce to aspoň vlastní téma pro průzkum, vesnici
   a druhou kapitolu. To je skladatelská práce, kterou neumím ověřit poslechem – vhodné zadat člověku nebo
   hudebnímu nástroji a výsledek dodat ve stejném formátu not.
2. **Vrstvy podle dění.** Basa a bicí by se mohly přidávat při nebezpečí a mizet v klidu (teď je forma daná časem).
3. **Kvalita banky.** 56 kb/s mono mp3 je slyšet na činelech a dozvucích; lepší banka by pomohla všem skladbám.

## Co není ověřeno
Všechno výše je změřené, ne poslechnuté. Jestli nová stavba zní líp, posoudí jen ucho.
