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
