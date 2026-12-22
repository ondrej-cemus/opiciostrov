# Opičí ostrov

3D hra v prohlížeči (Three.js 0.160.0) s českým rozhraním. Běží na [opiciostrov.cz](https://opiciostrov.cz).

## Požadavky

- Node.js 20.19+ nebo 22.12+ (build na GitHubu používá Node 22)
- npm
- pro testy prohlížeč Google Chrome (`npx playwright install chrome`)

## Příkazy

| Příkaz | Co dělá |
|---|---|
| `npm ci` | Nainstaluje závislosti přesně podle `package-lock.json` |
| `npm run dev` | Spustí lokální vývojový server s okamžitým obnovováním |
| `npm run build` | Sestaví web do `dist/` (samostatné soubory s otiskem v názvu) |
| `npm run build:single` | Sestaví jeden soubor `dist-single/index.html`, který funguje i otevřený z disku |
| `npm run preview` | Spustí lokálně hotový web z `dist/` |
| `npm test` | Spustí všechny testy (asi 2 minuty) |
| `npm run test:hra` | Jen herní testy (fyzika, kampaň, úkoly, savy, plynulost…) |
| `npm run test:build` | Jen kontrola hotových buildů (web i offline soubor) |

## Struktura

```
index.html              markup stránky (menu, HUD, panely)
src/main.js             vstupní bod: načte styly a hru
src/game.js             herní kód (zatím jeden soubor, do modulů se bude dělit postupně)
src/music-notes.js      noty a rozdělení hudební banky
src/assets/samples.mp3  hudební banka (vzorky nástrojů, 32 kHz mono)
src/assets/ostrov-display.woff2  písmo Lilita One s českým rozšířením
src/styles/             CSS (game.css + doplňky pro arénu, souboje, film a výzvy)
public/CNAME            vlastní doména pro GitHub Pages
tests/hra/              herní testy – běží proti vývojovému serveru s ručním krokováním snímků
tests/build/            kontrola hotových buildů tak, jak je dostane hráč
tests/saves/            uložené pozice z verzí 4.0 a 4.1.1 pro kontrolu kompatibility
LICENSES/               licence písma (SIL OFL 1.1) a Three.js (MIT)
```

## Nasazení

Po každém pushi do větve `main` workflow `.github/workflows/pages.yml` sestaví web a nasadí `dist/` na GitHub Pages.

V nastavení repozitáře musí být **Settings → Pages → Source: GitHub Actions**. V režimu „Deploy from a branch“ by GitHub servíroval nesestavený `index.html` a web by nefungoval.

## Dokumentace

`docs/` obsahuje plán (ROADMAP), změny (CHANGELOG), technický audit, výkon, známé problémy a herní návrh.
Diagnostika výkonu ve hře: **F3** (nebo Nastavení → Diagnostika výkonu).

## Testy

Herní testy otevřou hru na vývojovém serveru (`OPICE_TEST=1`). Jen v tomto režimu se do hry připojí
`window.__inspect`, přes který testy čtou a mění vnitřní stav. Do buildů pro hráče se nedostane.
Snímky se v herních testech kreslí jen na pokyn testu (`tick`), takže výsledky jsou opakovatelné.

Testy kreslí softwarově (SwiftShader). Čísla o výkonu z nich proto nejsou měřením skutečné grafické karty.
U každého pull requestu se testy spustí automaticky (workflow `.github/workflows/testy.yml`).

Většina testů vychází z původních testů ve větvi `codex-zdroje`. Upravené jsou tak, aby počítaly
s filmovými záběry přidanými ve 4.2.0.

## Uložené pozice

Pozice se ukládají v `localStorage` prohlížeče pod doménou hry (klíče `opice`, `best` a další). Formát je `v: 2`. Názvy klíčů a formát se nesmí měnit bez převodu, jinak by hráči o pozice přišli.

## Historie

Do verze 4.2.0 se hra sestavovala Python skripty, které upravovaly předchozí verzi kódu. Původní zdroje a skripty zůstávají pro archiv ve větvi `codex-zdroje`. Od verze 4.2.1 je zdrojem tento projekt.
