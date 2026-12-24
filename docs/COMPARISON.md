# Porovnání: původní verze 4.2.0 a výsledná 5.0.0

Čísla jsou změřená; kde měření chybí, je to řečeno. Výkon je z Chromu se softwarovým kreslením (SwiftShader),
**ne ze skutečné grafické karty**.

## Projekt

| | 4.2.0 (21. 12. 2026) | 5.0.0 |
|---|---|---|
| Podoba | jeden soubor `index.html`, 5 040 řádků, 2 077 653 B | projekt s buildem: `game.js` + 19 modulů (≈ 11 900 řádků JS), 11 souborů stylů |
| Offline verze v jednom souboru | ano (to byla celá hra) | ano, `dist-single/index.html`, 2 184 288 B (+5 %) |
| Automatické testy | žádné v repozitáři | 42 souborů testů, 125 testů, běží na každém PR |
| Dokumentace | žádná | 8 dokumentů v `docs/` |
| Nasazení | ruční nahrání souboru | sloučení do `main` → automatické nasazení |

## Chyby opravené cestou (každá má test)

| Chyba | Opraveno |
|---|---|
| Trhaný pohyb nad 60 Hz: při 144 Hz se 58 % snímků vykreslilo na stejném místě | 4.2.4 – 0 % při 30–240 Hz |
| Turisté a zvířata procházeli překážkami (922 vzorků za minutu) a sebou navzájem (339) | 4.2.6 – 0 |
| Postavy v karoserii vozidel (580 vzorků) | 4.2.6 – 0 |
| Skok kamery při přepnutí do vlastních očí; paměť chování postav po nové hře | 4.2.8 |
| Opice procházela krystaly a dalšími bočními výčnělky | 4.4.3 |
| Šipka cíle na minimapě vedla při vedlejší výzvě jinam než text | 4.8.2 |
| Dotyková tlačítka vysoká 29–42 px | 4.8.7 – hlavní 40–52 px |
| Sklopená hlava opice (chyba zavedená ve 4.9.0) | 4.9.2 |

## Co hráč dostal navíc

| Oblast | 4.2.0 | 5.0.0 |
|---|---|---|
| Grafika | jednotná mlha, ploché barvy terénu | nálady 14 oblastí, okrajové světlo, kontaktní stíny, detail terénu, podrost, detail kamenů, altánů a vozidel, stopy na vodě |
| Výkon | jedna úroveň | 4 úrovně + automatický regulátor, diagnostika F3 |
| HUD | vše vidět pořád | režimy průzkum / interakce / souboj, pás kompasu, značka cíle v obraze, šipka nebezpečí |
| Navigace | šipka s názvem a vzdáleností | + kompas, sever na mapách, deník „Teď / Kam / Proč“ |
| Postava | pevný vzhled | volba kožichu, šály, čepice, brýlí, ozdoby a batůžku; mrkání, pohled, dýchání, emoce |
| Souboj se šelmou | okamžitý zásah bez varování | ohlášený útok, kterému jde uhnout; kritický zásah; reakce podle druhu; minutí; odměna po štítcích |
| Začátek hry | jedna řádka s klávesami | interaktivní výcvik o šesti krocích |
| Batoh | seznam tlačítek | karty s popisem a zdrojem předmětu |
| Focení | otáčení a přiblížení | + ohnisko, posun, výška tlačítky, skrytí opice, mřížka |
| Mobil | deset stejných tlačítek | čtyři velká hlavní u palce, šest vedlejších |
| Zvuk | všechny zvuky ze středu | zvuk šelmy má stranu a vzdálenost |

## Výkon (softwarové kreslení, vesnice)

| Měření | 4.2.3 (nejstarší změřená) | 5.0.0 |
|---|---|---|
| Volání kreslení na snímek | 190–267 | 223 (Nízká) / 231 (Střední) / 269 (Vysoká) / 306 (Ultra) |
| Trojúhelníky na snímek | 225–385 tis. | 289 tis. / 342 tis. / 427 tis. / 452 tis. |
| Objekty ve scéně | 1 123 | 2 170 |
| Geometrie / textury / shadery na GPU | 135 / 2 / 26 | 120 / 2 / 33 |
| Únik paměti | 18,10 → 18,25 MB za minutu (bez úniku) | 10 minut hry: objekty, geometrie, shadery a prvky stránky beze změny; halda 86 → 73 MB |

Objektů ve scéně je zhruba dvakrát víc (detail prostředí), ale díky slučování do dávek jich na Vysoké kreslí hra
stejným počtem volání jako původní verze. Úroveň Nízká kreslí méně než původní verze.

Skutečná zařízení (měření hráče, 4.7.0–4.7.1): telefon Mali-G615 – vesnice 60 FPS, u vody 56 FPS s občasným
zadrháváním (po odlehčení vody ve 4.7.1 **nezměřeno**); notebook Intel Arc 140V – 59,8 FPS při surfu.

## Co se nezměnilo (záměrně)

Svět a jeho souřadnice, rozmístění předmětů, příběh, 24 pečetí, 8 strážců a jejich souboje, vedlejší výzvy,
hudební banka, formát uložených pozic v2, ovládání klávesnicí, myší, dotykem i gamepadem.

## Co zůstává neověřené

Vše od 4.8.0 bylo posouzeno na softwarově kreslených snímcích a testy. Na skutečném telefonu a grafické kartě
to musí vidět člověk; totéž platí pro to, jak hra zní a jak je souboj obtížný při skutečném hraní.
