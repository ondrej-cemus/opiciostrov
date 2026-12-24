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


# Závěrečná revize 5.0

Každá oblast z plánu: čím je ověřená a co zůstává. „Test“ = automatický test v `tests/`, který běží na každém PR.

| # | Oblast | Stav | Čím ověřeno | Co zůstává |
|---|---|---|---|---|
| 1 | Atmosféra každého ostrova | OVĚŘENO na snímcích | `grafika.spec.js` (14 nálad), přehled 9 ostrovů ze snímků 5.0.0 | Posouzeno softwarovým kreslením, ne na skutečné GPU |
| 2 | Přirozenost pohybu | OVĚŘENO | `plynulost.spec.js` (30–240 Hz), `ziva-opice.spec.js`, `revize.spec.js` (póza v mezích) | Jak pohyb působí, posoudí jen člověk |
| 3 | Chování turistů a zvířat | OVĚŘENO | `chovani.spec.js`, `zvirata.spec.js`, `kolize-npc.spec.js` | – |
| 4 | Vzájemné reakce postav | ČÁSTEČNĚ | vyhýbání a úlek turistů (`kolize-npc`, `chovani`) | Zvířata nereagují na sebe navzájem ani na vozidla; emoce má jen hráč |
| 5 | Doprava | OVĚŘENO | `vozidla.spec.js`, `vozidla-detail.spec.js` | – |
| 6 | Navigace | OVĚŘENO | `navigace.spec.js`, `denik.spec.js` | Značka cíle je vidět i přes kopec (záměr) |
| 7 | Kamera | OVĚŘENO | `kamera.spec.js`, `kamera-skoky.spec.js`, `strecha.spec.js` | – |
| 8 | Fyzika | OVĚŘENO | `parkour.spec.js`, `plynulost.spec.js` (nezávislost na frekvenci), `kvalita-hra.spec.js` (stejná na všech úrovních) | Dvě úzké plošiny, kde se hráč propadá (viz KNOWN-ISSUES, od 4.4) |
| 9 | Souboje | OVĚŘENO pravidla | `emoce-souboj.spec.js`, `revize.spec.js` (minutí), `kampan.spec.js` (strážci) | Obtížnost při skutečném hraní NEOVĚŘENA |
| 10 | Grafika | OVĚŘENO | `grafika`, `teren`, `vegetace`, `kameny`, `krystaly`, `altany`, `voda` | Lehká voda na Nízké působí pravidelně |
| 11 | Soundtrack a prostorové zvuky | ČÁSTEČNĚ | hudba: `smoke.spec.js` (hraje bez chyb); prostorový zvuk: `revize.spec.js` (výpočet strany a hlasitosti) | Prostorový zvuk hra do 5.0.0 neměla; nově ho mají jen zvuky šelem. Jak hra zní, NEOVĚŘENO (nelze poslechnout) |
| 12 | Uživatelské rozhraní | OVĚŘENO | `hud`, `rozlozeni` (25 velikostí), `dotyk`, `batoh`, `nastaveni-foto`, `vycvik`, `vzhled` | Vzhled od 4.8.0 neviděn na skutečném telefonu |
| 13 | Průchodnost kampaně | OVĚŘENO | `kampan.spec.js`: 24 pečetí, 8 strážců, prohraný pokus, finále, korunovace, 8 hvězd, znovunačtení | Test hraje „dokonale“; neříká nic o zábavnosti |
| 14 | Ukládání | OVĚŘENO | `prenos.spec.js`, `smoke.spec.js` (import pozice 4.1.1), `kampan.spec.js` (odmítnutí poškozených dat) | – |
| 15 | Výkon | OVĚŘENO softwarově | `kvalita.spec.js`, `kvalita-hra.spec.js`, rozpočet volání kreslení ve třech testech | Telefon u vody po 4.7.1 nezměřen; regulátor cílí jen na 60 FPS |
| 16 | Dlouhodobá stabilita | OVĚŘENO | `revize.spec.js`: 10 minut hry, počty objektů, geometrií, shaderů a prvků stránky beze změny | Delší běh (hodiny) a skutečné zařízení NEOVĚŘENO |

## Nálezy revize

| Nález | Řešení |
|---|---|
| Chybělo viditelné minutí při uhnutí výpadu | doplněno v 5.0.0 |
| Hra neměla žádný prostorový zvuk | doplněno pro zvuky šelem; hudba a ostatní zvuky záměrně ne |
| Obrazovka „Inventář“ vs tlačítko „Batoh“ | sjednoceno na „Batoh“ |
| Náhled vzhledu nemrkal | opraveno |
| Chyba typu „sklopená hlava“ by se mohla opakovat u jiného kloubu | obecný test pózy při všech druzích pohybu |
| Objektů ve scéně je dvakrát víc než ve 4.2.3 (1 123 → 2 170) | zaznamenáno; počet volání kreslení se díky dávkám nezvýšil |
| `game.js` dál roste (7 925 → ≈ 9 100 řádků) | nová logika jde do modulů; rozdělení `game.js` samotného zůstává dluhem |
