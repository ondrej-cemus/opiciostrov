# Plán vývoje 4.2.4 → 5.0 „Živý svět“

Pravidla: jedna verze = jedna oblast, vlastní větev a pull request, `npm run build`, `npm run build:single`, `npm test`
a regresní test ke každé opravě. Do `main` (= nasazení) jen na pokyn.

| Verze | Oblast | Stav |
|---|---|---|
| 4.2.1 | Přechod na Vite, oddělené soubory | nasazeno |
| 4.2.2 | Obnova hudby po výpadku, automatické testy | nasazeno |
| 4.2.3 | Kolize s vozidly, zoom kamery | nasazeno |
| 4.2.4 | Plynulý pohyb (interpolace), plynulé otáčení turistů, brzdění vozidel, diagnostika F3 | nasazeno |
| 4.2.5 | Oprava: nízká kamera u altánu zakrývala hráče, zoom pod střechou měnil jen číslo | nasazeno |
| 4.2.6 | Fyzika světa a kolize NPC (sdílený systém překážek, 1 106 scénářů) | nasazeno |
| 4.2.7 | Chování turistů, správců a zvířat, ustupování vozidlům | nasazeno |
| 4.2.8 | Kamera: bez skoků u stromů a altánů, předvídání překážek, plynulé přepínání pohledů | nasazeno |
| 4.3.0 | Grafický základ: výškový opar, teplé slunce a chladné stíny, nálady 14 oblastí, obrysové světlo postav, kontaktní stíny | nasazeno |
| 4.4.0 | Detailní prostředí 1/6 – terén: barevná variabilita, svahy, pěšiny, zemina pod vegetací, vlhký písek, zrnění | nasazeno |
| 4.4.1 | Detailní prostředí 2/6 – stromy a rostliny: kroužky a paty palem, nepravidelné koruny, suky, kapradiny, květiny a keříky na všech ostrovech, padající listí | nasazeno |
| 4.4.2 | Detailní prostředí 3/6 – kameny: natočení a odstíny, tmavý spodek, úlomky, světlá hrana, mech / sníh / písek podle ostrova | nasazeno |
| 4.4.3 | Oprava: krajní hroty krystalů a čedičových věží mají kolizi (579 hrotů) | nasazeno |
| 4.4.4 | Detailní prostředí 4/6 – domky a altány: trámy, vzpěry, krokve, spoje, prkna, stupňovitá střecha s hřebeny, strop, lucerna, lavičky, bedny a sudy | nasazeno |
| 4.4.5 | Detailní prostředí 5/6 – vozidla: karoserie s detaily, otevřená okna s řidičem a cestujícími, kola s disky, která se točí a zatáčejí, kontakt s terénem | nasazeno |
| 4.4.6 | Detailní prostředí 6/6 – voda: stopa za surfem a plavcem, kruhy a větší rozstřik při vstupu do vody, tři odstíny hloubky, měkká hrana u břehu | nasazeno |
| **4.7.1** | **Regulátor hlídá cukání (podíl pomalých snímků), lehčí voda, místo v diagnostice – po prvním měření z telefonu** | **vývoj** |
| 4.7.0 | Výkon a adaptivní grafika: úrovně Nízká–Ultra, režim Automaticky s regulátorem (předsunuto před 4.5.0 a 4.6.0 rozhodnutím z 23. 12. 2026) | nasazeno |
| 4.6.0 | Uživatelský zážitek a HUD – etapa rozdělená na kroky; vychází jako 4.8.x, protože provoz už má 4.7.1 | rozpracováno |
| 4.8.0 | 4.6 krok 1 – HUD podle situace (průzkum / interakce / souboj), oprava popisků diagnostiky | nasazeno |
| 4.8.1 | Vzhled opice: kožich, šála, čepice, brýle, ozdoba, batůžek; výběr před hrou i během ní (vloženo na přání 23. 12. 2026) | nasazeno |
| 4.8.2 | 4.6 krok 2 – minimapa a kompas | nasazeno |
| 4.8.3 | 4.6 krok 3 – deník úkolů a navigace | nasazeno |
| 4.8.4 | 4.6 krok 4 – inventář, ukládání a záloha | nasazeno |
| 4.8.5 | 4.6 krok 5 – nastavení a foto režim | nasazeno |
| 4.8.6 | 4.6 krok 6 – interaktivní návod | nasazeno |
| 4.8.7 | 4.6 krok 7 – rozložení na mobilu (poslední krok etapy 4.6) | nasazeno |
| 4.5.0 | Animace, emoce a souboje – etapa rozdělená na kroky; vychází jako 4.9.x | rozpracováno |
| 4.9.0 | 4.5 krok 1 – živá opice: mrkání, pohled, dýchání, přenášení váhy, ocas, šála | nasazeno |
| 4.9.1 | 4.5 kroky 2–5 najednou – emoce, příprava útoku šelmy, kritický zásah, reakce podle druhu, odměna po štítcích | nasazeno |
| 4.9.2 | Oprava: sklopená hlava a nasčítaný pohyb těla (chyba z 4.9.0) | nasazeno |
| 5.0.0 | Živý svět – závěrečná revize 16 oblastí, dokumentace architektury a porovnání, doplnění minutí a prostorového zvuku | nasazeno |
| 5.0.1 | Diagnostika zmizelé opice – řádek „Opice“ v diagnostice, hra beze změny | nasazeno |
| 5.1.0 | Studie grafiky – Three.js 0.188, zpracování obrazu za přepínačem `?obraz=`, výchozí vzhled beze změny | nasazeno |
| 5.2.0 | Strážci – každý má podpis a druhou fázi (`src/duel.js`) | nasazeno |
| 5.3.0 | Vesnice roste – stavby za banány a materiál, výhody, průvodce Pírko (`src/town.js`) | nasazeno |
| 5.4.0 | Výzvy – časovka na každém ostrově, medaile, denní výzva, těžší svět (`src/trials.js`) | nasazeno |
| 5.4.1 | Měření záseků – čas kódu hry a příčiny pomalých snímků v diagnostice, hra beze změny | nasazeno |
| 5.4.2 | Regulátor grafiky pozná, že ubírání cukání nepomáhá, a kroky vrátí | nasazeno |
| 5.4.3 | Klidnější stíny – první páka regulátoru proti cukání, s vyhodnocením účinku | nasazeno |
| 5.4.4 | Diagnostika: po čem snímky vypadávají a práce prohlížeče po snímku, hra beze změny | nasazeno |
| 5.5.0 | Druhá kapitola „Sklopená světla“, 1. část: osm majáků a úlomky čoček | nasazeno |
| 5.5.1 | Druhá kapitola, 2. část: běh s lucernou a finále | nasazeno |
| 5.5.2 | Čepice za finále, pevná loď, téma „Co dál“ v návodu, úspornější přepis ukazatelů | nasazeno, uzavřeno |
| 5.5.3 | Zmizelá opice (samooprava pózy) a hra jako výřez po přiblížení stránky na iPhonu | nasazeno |
| 5.5.4 | Celá obrazovka na telefonu (tlačítko, automaticky při startu, ikona na plochu) a vrstvený řev | nasazeno |
| 5.6.0 | Revize hudby: delší forma se ztišením a návratem, širší stereo; řev jako model hlasu | nasazeno |
| 5.6.1 | Pohled z očí až poslední v pořadí a s upozorněním, že opice není vidět | vývoj |
| 5.0 | Živý svět – integrace a revize | plán |
