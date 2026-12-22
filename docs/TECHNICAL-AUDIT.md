# Technický audit – Opičí ostrov 4.2.3 (výchozí stav pro 4.2.4)

Datum: 22. 12. 2026. Revize jen četla a měřila. Měřeno v Chromu se softwarovým vykreslováním (SwiftShader):
CPU a paměť platí, snímková frekvence na skutečné grafické kartě **NEOVĚŘENO**.

## Co je dobře (OVĚŘENO)
- Alokace v herní smyčce ≈ 85 B na snímek (51 kB za 600 snímků). Halda za minutu hry 18,10 → 18,25 MB, objekty na GPU stálé (135 → 136 geometrií).
- Uložené pozice: 1 500 náhodně poškozených souborů → 1 324 odmítnuto, 176 načteno, 0 pádů, 0 nečíselných hodnot.
- Uživatelský text (názvy záloh, import) se vždy escapuje. Žádné externí zdroje.
- ESLint: jen 2 nepoužité identifikátory. Pevný krok fyziky 60 Hz. Obnova WebGL kontextu.

## Zjištění
| # | Závažnost | Zjištění | Kde | Stav | Cílová verze |
|---|---|---|---|---|---|
| 1 | 🔴 | Turisté a zvířata ignorují překážky (kameny, stromy, sloupky, sebe navzájem) | `walk()`, `wildlifeStep()` | OVĚŘENO (kód + screenshot) | 4.2.5 |
| 2 | 🔴 | Trhaný pohyb nad 60 Hz – bez interpolace mezi kroky fyziky (144 Hz: 58,2 % opakovaných poloh) | `frame()` | OVĚŘENO testem | **4.2.4 – opraveno** |
| 3 | 🟠 | Turisté se natáčejí i rozbíhají skokem | `walk()` | OVĚŘENO | **4.2.4 – opraveno** |
| 4 | 🟠 | Bez WebGL hra visí na načítací obrazovce bez vysvětlení | `new WebGLRenderer` | OVĚŘENO | 4.6.0 |
| 5 | 🟠 | Úrovně kvality jsou mrtvý kód, automatika snižuje jen rozlišení (až na 49 % pixelů) | `quality`, `frame()` | OVĚŘENO | 4.7.0 |
| 6 | 🟠 | Detekce softwarového rendereru nezná „Microsoft Basic Render Driver“ → MSAA zůstává zapnuté | `hardwareAA()` | PŘEDPOKLAD (ověří F3 panel) | 4.7.0 |
| 7 | 🟡 | Test kampaně v CI jednou ze tří běhů zamrzl | GitHub Actions | OVĚŘENO | sledovat |
| 8 | 🟡 | Hvězdy svítí v noci už před korunovací | shader oblohy | OVĚŘENO | 4.3.0 |
| 9 | 🟡 | Logika příběhu: motiv Šera, „souboj“ vs. pomoc, přesvědčení = souboj | chronicle | OVĚŘENO | 5.0 |
| 10 | 🟡 | `user-scalable=no` brání přiblížení prsty | index.html | OVĚŘENO | 4.6.0 |
| 11 | 🟡 | Chybí meta popis, náhled pro sdílení, favicon, PWA; Pages ukazuje `http://` | index.html, Pages | OVĚŘENO / PŘEDPOKLAD | 4.6.0 |
| 12 | 🟡 | `game.js` má 7 925 řádků a stovky sdílených proměnných | src/game.js | OVĚŘENO | průběžně |
| 13 | ⚪ | Nejdražší JS práce je přepočet matic 1 123 objektů scény (statické objekty lze zmrazit) | three.js | OVĚŘENO (profil) | 4.7.0 |
| 14 | ⚪ | `hud()` opakuje `matchMedia` a lineární průchody každých 100 ms | `hud()` | OVĚŘENO | 4.6.0 |

Pozn. k bodu 11: uložené pozice jsou vázané na adresu. Hráči na `http://` a `https://` mají pozice odděleně –
před vynuceným HTTPS je potřeba vyřešit převod.

## Skóre (z 10)
Architektura 5 · Výkon a paměť 7 · Fyzika a kolize 5 · Kamera 6 · Ukládání 9 · Bezpečnost 8 · UI a přístupnost 6 ·
Zvuk 7 · Kompatibilita 5 · Příběh 7 · Testy a CI 7 · Web 4 · **celkem 6,3**
