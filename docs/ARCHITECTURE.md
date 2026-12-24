# Architektura hry – stav 5.0.0

Opičí ostrov je prohlížečová 3D hra v čistém JavaScriptu nad Three.js 0.160. Nemá server ani účet; vše běží
v prohlížeči a ukládá se do `localStorage`.

## Sestavení a nasazení

| Co | Jak |
|---|---|
| Vývoj | `npm run dev` (Vite), testy na portu 5199 s háčkem `window.__inspect` (jen při `OPICE_TEST=1`) |
| Webová verze | `npm run build` → `dist/` (HTML + JS + CSS + písmo + hudební banka) |
| Offline verze | `npm run build:single` → `dist-single/index.html` (jeden soubor, 2,18 MB) |
| Testy | `npm test` (Playwright + Chrome se softwarovým kreslením): projekt `hra` (vývojový server) a `build` (hotové buildy) |
| Nasazení | sloučení do `main` → GitHub Actions → GitHub Pages (opiciostrov.cz). Hlavní stránku drží hosting až 10 min v mezipaměti |
| Kontrola PR | workflow `testy.yml` spouští celou sadu na každém PR |

## Moduly

`src/game.js` (≈ 9 100 řádků) drží stav hry, svět, herní smyčku a obrazovky. Od 4.3.0 se nová logika píše do
samostatných modulů **bez závislosti na Three.js a DOM**, aby šla testovat sama; `game.js` je jen propojuje.

| Modul | Od verze | Odpovědnost |
|---|---|---|
| `game.js` | – | stav, svět, fyzika hráče, AI, kamera, obrazovky, ukládání, zvuk, herní smyčka |
| `behavior.js` | 4.2.7 | rozhodování turistů a zvířat (klid, toulání, vyhýbání) |
| `obstacles.js` | 4.2.6 | kolize postav s překážkami a mezi sebou, výška země |
| `graphics.js` | 4.3.0 | mlha, nálady 14 oblastí, okrajové světlo, kontaktní stíny |
| `terrain-detail.js` | 4.4.0 | barvy terénu, cesty, zrno |
| `vegetation.js`, `rocks.js`, `huts.js`, `vehicles.js` | 4.4.1–4.4.5 | díly podrostu, kamenů, altánů a vozidel (jen data dílů) |
| `water-fx.js` | 4.4.6 | stopa za surfem a plavcem, kruhy na hladině |
| `quality.js` | 4.7.0 | úrovně grafiky a regulátor plynulosti |
| `diagnostics.js` | 4.2.4 | panel F3 a text „Kopírovat diagnostiku“ |
| `hud-mode.js` | 4.8.0 | režimy HUD, série zásahů, šipka nebezpečí, nabídka akce |
| `look.js` | 4.8.1 | vzhled opice: volby, barvy, díly doplňků |
| `navigation.js` | 4.8.2 | azimuty, pás kompasu, sever |
| `journal.js` | 4.8.3 | „Teď / Kam / Proč“, značka cíle v obraze |
| `inventory.js` | 4.8.4 | karty batohu, stáří uložené hry |
| `photo.js` | 4.8.5 | ohnisko a posun kamery při focení |
| `tutorial.js` | 4.8.6 | interaktivní výcvik |
| `alive.js` | 4.9.0 | mrkání, pohled, dýchání, váha, ocas, šála |
| `emotion.js` | 4.9.1 | nálady a výraz obličeje |
| `fight.js` | 4.9.1 | pravidla souboje se šelmou |
| `sound-space.js` | 5.0.0 | strana a hlasitost zvuku podle polohy |

Styly jsou v `src/styles/` (11 souborů); pozdější soubory přepisují dřívější, `touch.css` je poslední.

## Herní smyčka

1. `graphics.frame()` – regulátor plynulosti vyhodnotí poslední snímek.
2. Fyzika v pevném kroku 60 Hz (`physics`), i několikrát za snímek; mezi kroky se **vykreslená poloha interpoluje**.
3. AI turistů, zvířat a vozidel (`ai`), simulují se jen postavy do pevné vzdálenosti (`a.sim`), nezávisle na úrovni grafiky.
4. Animace hráče: `animate` → `heroMotion` (vyhlazení) → `heroAlive` (oživení a emoce jako **přídavky**, které se
   před dalším vyhlazením odečtou – viz chyba 4.9.2).
5. Kamera (`camera`), značka cíle, HUD (obnovuje se zpomaleně, ne každý snímek).
6. Kreslení; stínová mapa se obnovuje jen každý N-tý snímek podle úrovně.

## Pravidla, která kód dodržuje

- **Původní data světa se nemění**: `loot`, `walls`, `platforms`, `relics`, `trees`, `animals`. Nové kolize jsou
  v `sideWalls`, nová data v oddělených strukturách. Otisk světa hlídá `tests/hra/svet.spec.js`.
- **Uložené pozice formátu v2** a původní klíče `localStorage` zůstávají. Nové volby mají vlastní klíče:
  `opiceGrafika`, `opiceVzhled`, `opiceVycvik`, `hudWaypoint`, `hudCompass`, `hudCalm`.
- **Kreslení**: statické díly se slučují do InstancedMesh po polích 44 m; dekorace se přidávají do existujících dávek;
  hráčova opice má vlastní sloučenou geometrii (přebarvení nezmění opice ve světě); oči, ústa a obočí jsou jedna
  instancovaná síť. Rozpočet volání kreslení ve vesnici hlídají tři testy (≤ 274).
- **Náhoda ve vzhledu je deterministická** (hash z polohy nebo času), nikdy `Math.random`.
- **Co mění hru, je vypsané** v `docs/GAME-DESIGN.md` (pravidla souboje, HUD); čistě vzhledové moduly to mají v záhlaví.
- **Každá opravená chyba má test**, který na starém kódu selže.

## Kde co hledat

| Chci změnit | Soubor |
|---|---|
| sílu nebo rytmus útoku šelmy, kritický zásah | `src/fight.js` (`FIGHT`) |
| výraz opice | `src/emotion.js` (`FACES`) |
| úrovně grafiky | `src/quality.js` (`LEVELS`, `STEPS`) |
| texty výcviku | `src/tutorial.js` (`STEPS`) |
| popisy předmětů | `src/inventory.js` (`ITEMS`) |
| velikost dotykových tlačítek | `src/styles/touch.css` |
| náladu ostrova | `src/graphics.js` (`MOODS`) |
