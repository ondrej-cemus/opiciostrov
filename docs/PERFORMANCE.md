# Výkon a plynulost

Všechna čísla jsou z Chromu se softwarovým vykreslováním (SwiftShader) – **nejsou měřením skutečné grafické karty**.
Skutečné GPU změří hráč přes diagnostiku F3 (od 4.2.4) a tlačítko „Kopírovat diagnostiku“.

## Výchozí stav 4.2.3 (OVĚŘENO)
| Měření | Hodnota |
|---|---|
| Alokace v herní smyčce | ≈ 85 B / snímek |
| Halda JS po 1 min hry | 18,10 → 18,25 MB (bez úniku) |
| Geometrie / textury / programy na GPU | 135 / 2 / 26 → po 1 min 136 / 2 / 26 |
| Draw calls / trojúhelníky (vč. stínů) | 190–267 / 225–385 tis. na snímek |
| Nejdražší JS (CPU profil) | `updateMatrixWorld` (1 123 objektů scény) |

## Plynulost – vykreslené polohy (test `tests/hra/plynulost.spec.js`)
Procento snímků, ve kterých se pohybující objekt vykreslil na stejném místě jako snímek předtím.

| Displej | 4.2.3 hráč | 4.2.3 auto | 4.2.3 nejhorší NPC | 4.2.4 hráč | 4.2.4 auto | 4.2.4 nejhorší NPC |
|---|---|---|---|---|---|---|
| 30 Hz | 0 % | 0 % | 0 % | 0 % | 0 % | 0 % |
| 60 Hz | 0 % | 0 % | 0 % | 0 % | 0 % | 0 % |
| 75 Hz | 19,8 % | 19,8 % | 20,2 % | 0 % | 0 % | 0 % |
| 90 Hz | 33,1 % | 33,1 % | 33,8 % | 0 % | 0 % | 0,75 % |
| 120 Hz | 49,7 % | 49,7 % | 49,7 % | 0 % | 0 % | 0 % |
| 144 Hz | 58,2 % | 58,2 % | 58,2 % | 0 % | 0 % | 0 % |
| 165 Hz | 63,4 % | 63,4 % | 63,4 % | 0 % | 0 % | 0 % |
| 240 Hz | 74,8 % | 74,8 % | 74,8 % | 0 % | 0 % | 0 % |

Zpětné kroky turistů a zvířat (ve 4.2.3 až 945 za 1,5 s při 90 Hz) → ve 4.2.4 **0** při všech frekvencích.
Rychlost hráče při všech frekvencích v rozmezí 6,11–6,24 m/s (odchylka od 60 Hz < 2 %).
Fyzika skoku je při 60 a 144 Hz totožná (test „fyzika nezávisí na obnovovací frekvenci“).

## Kolize turistů a zvířat (test `tests/hra/kolize-npc.spec.js`)
Minuta simulace vesnice (hráč prochází kolem altánů, ve 20. sekundě se turisté leknou), vzorek každých 0,1 s:

| Měření | 4.2.5 | 4.2.6 |
|---|---|---|
| Vzorky s postavou v pevné překážce | 922 | 0 |
| Výrazné překryvy dvou postav | 339 | 0 |
| Vzorky s postavou v karoserii vozidla | 580 | 0 |

Scénáře „dojdi za překážku“: 1 106 (stromy 380, sloupy a totemy 216, zdi a plošiny 198, kameny 312; chůze, útěk, zvíře):
0 průchodů překážkou, 1 095 dorazilo k cíli (99,0 %).

## Skoky kamery (test `tests/hra/kamera-skoky.spec.js`, 60 Hz, pohledy Za zády, Přes rameno, Široký záběr, Z výšky)
Pohyb kamery za jeden snímek navíc proti pohybu hráče.

| Scénář | 4.2.7 nejhorší | 4.2.7 skoků nad 50 cm | 4.2.8 nejhorší | 4.2.8 skoků nad 50 cm |
|---|---|---|---|---|
| Chůze kolem stromů (60 000 snímků) | 16,95 m | 791 | 0,51 m | 3 |
| Otáčení u stromů (19 000) | 15,18 m | 259 | 0,35 m | 0 |
| Chůze u altánů (64 800) | 16,85 m | 1 158 | 0,71 m | 14 |
| Otáčení u altánů (61 560) | 4,28 m | 880 | 0,35 m | 0 |

## Grafický základ 4.3.0 (test `tests/hra/grafika.spec.js`)

| Údaj | Hodnota | Stav |
|---|---|---|
| Volání kreslení ve vesnici (pohled Za zády) | 271 → 272 (+1 za kontaktní stíny) | OVĚŘENO |
| Trojúhelníky tamtéž | 359 620 → 373 410 (+13 790) | OVĚŘENO |
| Další průchody kreslení (post-processing) | žádné | OVĚŘENO |
| Sestavené programy shaderů | 26, všechny bez chyby; 20 s výškovým oparem | OVĚŘENO |
| Alokace ve smyčce snímků z nálady oblastí | žádné `new`, pole ani funkce ve volaném kódu | OVĚŘENO |
| Dopad na FPS na skutečné grafické kartě | neměřeno | NEOVĚŘENO |

Opar a obrysové světlo přidávají pár operací na pixel do stávajících shaderů. Na integrované AMD Radeon (klcs02)
hra 4.2.7 běžela s hardwarovou akcelerací; FPS se tam nepodařilo změřit (panel prohlížeče byl skrytý).

## Detailní prostředí 4.4.0–4.4.1 (testy `teren.spec.js`, `vegetace.spec.js`)

| Údaj (vesnice, pohled Za zády) | 4.3.0 | 4.4.0 terén | 4.4.1 vegetace | 4.4.2 kameny | 4.4.4 altány | 4.4.5 vozidla | Stav |
|---|---|---|---|---|---|---|---|
| Volání kreslení | 272 | 272 | 272 (+1, když padá listí) | 272 (+1) | 272 (+1) | 274 (+1) | OVĚŘENO |
| Trojúhelníky | 373 410 | 373 410 | 413 090 | 421 230 | 425 918 | 435 590 | OVĚŘENO |
| FPS na skutečné grafické kartě | – | – | – | – | – | neměřeno | NEOVĚŘENO |

## Úrovně grafiky 4.7.0 (testy `kvalita.spec.js`, `kvalita-hra.spec.js`)

| Parametr | Nízká | Střední | Vysoká (dosavadní) | Ultra |
|---|---|---|---|---|
| Strop poměru pixelů (DPR) | 0,8 | 1 | 1,6 | 2 |
| Nejvíc vykreslených pixelů | 1,3 mil. | 2,6 mil. | 6,2 mil. | 8,3 mil. |
| Stínová mapa / obnova po snímcích | 512 / 4 | 1024 / 3 | 1024 / 2 | 2048 / 1 |
| Dohled (mlha, vzdálené dekorace) | 96 m | 130 m | 166 m | 200 m |
| Dohled drobných objektů (podíl) | 0,30 | 0,32 | 0,34 | 0,40 |
| Hustota podrostu | 35 % | 70 % | 100 % | 100 % |
| Částice | 40 % | 70 % | 100 % | 100 % |
| Voda: příbojová pěna a kaustiky | ne | ano | ano | ano |
| Padající listí, stopa za surfem, kontaktní stíny, stíny kol | ne | ano | ano | ano |
| Dohled postav (vykreslení) | 34 m | 44 m | 52 m | 62 m |
| Volání kreslení ve vesnici | 223 | 231 | 269 | 306 | 
| Trojúhelníky ve vesnici | 288 637 | 342 319 | 426 544 | 452 341 |

Volání kreslení a trojúhelníky jsou OVĚŘENO (softwarové kreslení, stejný záběr). Skutečné FPS jednotlivých úrovní
na reálných grafických kartách a správnost výchozí volby v režimu Automaticky jsou **NEOVĚŘENO** – to ukáže až
diagnostika (F3) z počítače a telefonu hráče.

Regulátor (simulované průběhy FPS, OVĚŘENO): při trvalých 44 FPS z 60 ubírá jeden krok za 3 s, rozlišení se dotkne
až po 24 s; po zotavení je plné rozlišení zpět do 6 s a vše do 60 s; při kmitání se rozestupy pokusů o návrat
prodlužují z 15 s na 63 s.

## Měření na skutečných zařízeních

| Datum | Zařízení / GPU | Verze, režim | Místo | FPS | P95 / P99 | 1 % low | Volání / trojúhelníky | Rozlišení |
|---|---|---|---|---|---|---|---|---|
| 23. 12. 2026 | telefon, Mali-G615 MC2 (Android, Chrome 159) | 4.7.0, Automaticky → Střední | vesnice (podle počtu postav) | 60 | 16,8 / 16,8 ms | 59,5 | 111 / 262 545 | 433 × 814, DPR 1 z 2,81 |
| 23. 12. 2026 | tentýž | 4.7.0, Automaticky → Střední | u vody (sdělení hráče) | 56,1 | 33,3 / 33,4 ms | 29,9 | 53 / 81 641 | 433 × 814, DPR 1 z 2,81 |
| 22.–23. 12. 2026 | klcs02, AMD Radeon Graphics (integrovaná) | 4.2.7 a 4.7.0 | – | neměřeno (skrytý panel) | – | – | – | 1024 × 768 |

Všechna čísla v tabulce jsou OVĚŘENO (zkopírovaná diagnostika hráče). Výklad druhého řádku (shader moře) je PŘEDPOKLAD.

## 5.0.0 – závěrečná měření (softwarové kreslení)

Dlouhý běh (test `revize.spec.js`, 10 minut herního času s pohybem, skoky, údery a změnami vzhledu):

| Měření | Po 1. minutě | Po 6. minutě | Po 11. minutě |
|---|---|---|---|
| Objekty ve scéně | 2 162 | 2 170 | 2 170 |
| Geometrie na GPU | 110 | 120 | 120 |
| Textury / shadery | 2 / 33 | 2 / 33 | 2 / 33 |
| Prvky stránky | 137 | 137 | 137 |
| Halda JS | 79 MB | 86 MB | 73 MB |

Deset geometrií mezi 1. a 6. minutou jsou doplňky vzhledu (ukládají se podle volby, nejvýš 170 kombinací).

Jeden pohled z každého ostrova (úroveň Vysoká, 640×360):

| Ostrov | Volání kreslení | Trojúhelníky |
|---|---|---|
| Opičí ostrov (vesnice) | 274 | 441 951 |
| Sopka Křikloun | 91 | 120 117 |
| Mrazivé štíty | 190 | 156 343 |
| Kvetoucí háj | 190 | 208 312 |
| Rudé kaňony | 100 | 131 902 |
| Perlová laguna | 102 | 157 683 |
| Houbový les | 106 | 170 718 |
| Jantarové duny | 233 | 269 871 |
| Křišťálový hřbet | 97 | 114 427 |

Vesnice je nejnáročnější místo hry; ostatní ostrovy kreslí zhruba třetinu až dvě třetiny.

## 5.1.0 – studie grafiky

| Co | 5.0.1 | 5.1.0 | Stav |
|---|---|---|---|
| Jeden soubor (`dist-single/index.html`) | 2 184 288 B | 2 318 714 B (+134 kB) | OVĚŘENO |
| Dlouhý běh 10 min, halda po úklidu paměti | neměřeno tímto způsobem | 53 → 54 → 54 MB | OVĚŘENO (softwarové kreslení) |
| Cena úrovní obrazu 1–3 na skutečné GPU a telefonu | – | – | NEOVĚŘENO |

Zpracování obrazu přidává průchody přes celou obrazovku: úroveň 1 dva, úroveň 2 navíc rozmazání záře v pěti
zmenšených krocích, úroveň 3 navíc dva průchody zastínění. Softwarové kreslení v testech o ceně na GPU nic neříká.

## Skutečná zařízení, 25. 12. 2026 (měřil uživatel)

| Zařízení | Verze | Místo | FPS | P99 | Pomalých | Volání / trojúhelníky | Kvalita |
|---|---|---|---|---|---|---|---|
| Intel Arc 140V, 2560×1347 | 5.4.0 | Kvetoucí háj, souš | 59,8 | 17 ms | 0,3 % | 65 / 108 tis. | Vysoká |
| Mali-G615 MC2, 433×814 | 5.4.0 | Mrazivé štíty, surf | 56,2 | 33,4 ms | 6,7 % | 89 / 119 tis. | Střední, ubráno 3/11 |
| Mali-G615 MC2, 433×814 | 5.4.0 | otevřené moře, surf | 57,7 | 33,4 ms | 4,0 % | 22 / 42 tis. | Střední, ubráno 7/11 |
| Mali-G615 MC2, 433×814 | 5.4.1 | otevřené moře, surf | 55,7 | 33,4 ms | 7,7 % | 23 / 42 tis. | Střední, ubráno 4/11 |

5.4.1 na telefonu: kód hry průměr 5,88 ms, P99 11,3 ms (AI + fyzika 0,9 · kreslení 2,2 · ukazatele 2,55 · panel 0,7);
pomalé snímky: hra pomalá 0 %, vypadlé při včasné hře 7,7 %.
| Mali-G615 MC2, 433×814 | 5.4.2 | otevřené moře, surf, noc | 48,6 | 50 ms | 20,7 % | 23 / 43 tis. | Střední, ubráno 4/11 |
| Mali-G615 MC2, 433×814 | 5.4.2 | totéž o 2 s dřív | 47,9 | 50 ms | 22,7 % | 53 / 78 tis. | Střední, ubráno 3/11 |

5.4.2 na telefonu: kód hry průměr 6,3–6,9 ms, P99 15,7 ms; hra pomalá 1,3 %, vypadlé 19,3–21,3 %.
Dvě hodnoty volání kreslení na stejném místě (23 a 53) odpovídají snímku bez překreslení stínové mapy a s ním.
| Mali-G615 MC2, 433×814 | 5.4.3 | Mrazivé štíty, souš | 55,0 | 33,4 ms | 9,0 % | 79 / 106 tis. | Střední |
| Mali-G615 MC2, 433×814 | 5.4.3 | Mrazivé štíty, souš | 56,2 | 33,4 ms | 6,7 % | 42 / 73 tis. | Střední, ubráno 3/11 |

5.4.3 na telefonu: klidnější stíny nepomohly (6 % → 8 %); hra pomalá 0 %, vypadlé 6,7–9 %; kód hry 6–6,8 ms.

## 5.5.2 – zápisy ukazatelů do stránky (test, SwiftShader, 2 s stání)

| Co | 5.5.1 | 5.5.2 |
|---|---|---|
| Přepis řádku pod kompasem | 20 | 0 |
| Zápis popisku navigace | 20 | 0 |
| Překreslení malé mapy | 20 | 10 |

Je to počet zápisů, ne čas. Dopad na vypadlé snímky na skutečném telefonu je NEOVĚŘENO.

## 27. 12. 2026 – iPhone (Apple GPU, Safari iOS 18.7, 402 × 714, Střední), verze 5.5.2, souš, pauza

61,7 FPS · P95 17 ms · P99 29 ms · pomalých snímků 2 % · kód hry 1,89 ms · hra pomalá 0 % · vypadlé 2 % ·
prohlížeč po snímku 1,22 ms (po přepisu ukazatelů 2,4 ms, jinak 0,56 ms) · po přepisu ukazatelů vypadlo 0 %.
Jiné zařízení než dřívější měření (Mali-G615), přímé srovnání s nimi není možné.
