# Herní návrh – výchozí stav

**Žánr:** stylizovaná low-poly 3D akční adventura v prohlížeči, česky. Hráč je opička na souostroví.

**Příběh „Ukradený úsvit“:** krkavec Šero ukradl korunu slunce. Hráč sbírá 24 pečetí (3 na každém z 8 ostrovů),
získá 8 strážců jako spojence, odhalí Šerův motiv (majáky svítící vzhůru přezáří hvězdy) a ve finále obnoví
úsvit. Po korunovaci následuje 8 hvězdných zkoušek.

**Svět:** 8 ostrovů, vesnice s turisty, správci, vozidly a altány, divoká zvířata (gorila, tygr, lev, krokodýl,
had, prase…). Den a noc, zatmění slábne s postupem příběhem.

**Systémy:** 10 velikostí postavy (evoluce), skok, plachtění, šplhání a liány, surfování, jízda na střechách aut,
souboje se zvířaty, aréna se strážci, Opičí stezka (časovky), poklady, úkoly NPC, klobouky a perky, fotorežim,
5 pohledů kamery se zoomem, ukládání v2 se zálohami.

**Kritéria každé změny (z plánu 4.2.4–5.0):** hratelnost, uvěřitelnost světa, vizuální čitelnost, plynulost,
skutečná hodnota pro hráče.

**Neměnné:** souřadnice světa a rozmístění (`loot`, `walls`, `platforms`, `relics`, `trees`, `animals`),
příběh, 24 pečetí, vedlejší úkoly, arény, formát a klíče uložení v2, hudební banka, web i offline build,
ovládání klávesnicí, myší, dotykem i gamepadem.

## Výtvarný směr (4.3.0)

Stylizovaná nízkopolygonová grafika s plochými barvami. Hloubku dělá světlo a vzduch, ne textury:
teplé slunce proti chladným stínům, opar houstnoucí do dálky a k hladině, tmavé kotouče pod stromy a kameny.
Opičky si drží sytou hnědou a červený šátek; od pozadí je odděluje světlá hrana (obrysové světlo).
Tone mapping se nepoužívá (ACES po porovnání nepřijat – ubíral sytost bananům, písku a opičkám).

| Oblast | Kde | Opar | Slunce | Odraz od země | Orientační bod (stávající) |
|---|---|---|---|---|---|
| Turistická vesnice | domov, do 20–34 m od návsi | teplý krémový | zlatavé | okrový | altány, praporky, silnice |
| Tropická džungle | domov, husté stromy | zelenavý, hustší | měkké žluté | zelený | lanové mosty, koruny |
| Slunečná pláž | domov, do výšky 1,7 m | světlý, řidší | jasné bílé | pískový | břeh a příboj |
| Skalnaté oblasti | domov, nad 5 m | chladný modrošedý, řidší | čisté bílé | šedý | Gorilí hora |
| Vulkanický ostrov | Sopka Křikloun | rezavý, hustší | oranžové | tmavě červený | kráter, čedičové věže |
| Mrazivé štíty | ostrov 2 | ledově bílý | chladné | světle modrý | zasněžené hřebeny |
| Kvetoucí háj | ostrov 3 | narůžovělý | teplé | růžový | růžové koruny |
| Rudé kaňony | ostrov 4 | meruňkový | oranžové | cihlový | stolové hory |
| Tyrkysová laguna | Perlová laguna | tyrkysový, řidší | jasné | tyrkysový | zaplavený střed atolu |
| Houbový les | ostrov 6 | fialový, hustší | levandulové | fialový | obří houby |
| Jantarové duny | ostrov 7 | zlatý | zlaté | pískový | stupňovité pyramidy |
| Křišťálový hřbet | ostrov 8 | modrofialový | chladné | fialový | krystaly |
| Mystická oblast totemů | do 7–19 m od kamenné brány | fialový | fialkové | indigový | kamenná brána s drahokamem |
| Otevřené moře | mezi ostrovy | beze změny | beze změny | beze změny | – |

Přesné hodnoty jsou v tabulce `MOODS` v `src/graphics.js`. Nové orientační body (stavby, skály) 4.3.0 nepřidává –
patří do 4.4.0 „Detailní prostředí“.

## HUD podle situace (4.8.0)

HUD ukazuje jen to, co je v danou chvíli potřeba. Pravidla jsou v `src/hud-mode.js` (čistá logika, testovaná bez hry).

| Režim | Kdy | Co je vidět |
|---|---|---|
| Průzkum | výchozí | cíl, minimapa, výbava ztlumená; zdraví a výdrž jen když nejsou plné (po 4 s klidu zmizí) |
| Interakce | hra nabízí akci | klávesa + stručný popis; na dotyku svítí tlačítko Akce |
| Souboj | útočící zvíře do 16 m, zranění nebo zásah v posledních 6 s | zvýrazněné zdraví, série zásahů, šipka k útočníkovi mimo záběr |

Souboj má přednost před interakcí (nabídka akce zůstává vidět). Ukazatele nemění žádné herní číslo.

## Vzhled opice (4.8.1)

Hráč si opici upraví v hlavní nabídce nebo v pauze (tlačítko „Vzhled opice“). Data a výpočty jsou v `src/look.js`.
Pravidla: jen kosmetika (žádný vliv na hru), výchozí = původní opice, evoluce zůstává poznat (kožich tmavne i v jiné
barvě), odměny ze Šatníku a koruna mají přednost před zvolenou čepicí. Vše je dostupné od začátku.

## Souboj se šelmou (od 4.9.1)

Čísla jsou v `src/fight.js` (konstanta `FIGHT`) a hlídá je test `tests/hra/emoce-souboj.spec.js`.

| Pravidlo | Hodnota | Před 4.9.1 |
|---|---|---|
| Šelma zahájí útok do vzdálenosti | 1,85 m | stejné |
| Příprava útoku (šelma stojí, vykřičník) | 0,38 s | nebyla – zásah okamžitě |
| Dosah výpadu na konci přípravy | 2,3 m | – |
| Odstup útoků | 1,23 s | stejné |
| Síla zásahu | 12 + 2 × druh | stejné |
| Zásah hráče přípravu vyruší | ano | – |
| Kritický zásah | každý 3. v sérii (okno 2,5 s), ×1,5, omráčení 0,9 s | nebyl |

Emoce opice (`src/emotion.js`) jsou jen vzhled a hru nemění.

## Strážci: podpis a druhá fáze (od 5.2.0)

Souboj je minihra ve třech drahách: chytit slunce, uhnout trnům, přeskočit vlnu. První fáze je u každého strážce
jako dřív. Od poloviny potřebných sluncí začíná druhá fáze s podpisem strážce; finále má tři fáze po třetinách.

| Strážce | Podpis | Co hráč dělá jinak |
|---|---|---|
| Uhlík | Žhavá dráha | plánuje, kraj po trnu je vlnu nepřístupný |
| Jinovatka | Sněhová clona | čeká uprostřed, rozhoduje se pozdě |
| Poupě | Falešné slunce | nevěří prvnímu dojmu, čeká na rozpad |
| Rezák | Řev přes kaňon | sleduje dolet přes dvě dráhy |
| Perla | Příliv | častěji skáče |
| Klobouček | Dvojitý odraz | počítá dva skoky |
| Skarab | Slábnoucí paprsky | nesmí chybovat, zásah bere slunce |
| Třpytka | Zrcadlo | jde na opačnou stranu, než vidí |
| Šero | Ukradené triky | střídá triky poražených strážců |

Zásady: co kde dopadne, je vždy pravdivé a rozhoduje se podle něj; podpis mění jen to, jak a kdy je to vidět
(výjimka: hořící dráha a slábnutí mění pravidla). Každý podpis je ohlášen nápisem. Po zásahu hráče dráha nehoří.

## Vesnice roste (od 5.3.0)

Smysl: dát cíl sbírání po poslední evoluci a odměnit průzkum. Banány mají dvojí roli: nasbírané určují evoluci,
nasbírané minus utracené jsou rozpočet. Materiál (kamínky, kokosy) je druhá složka ceny, aby mělo smysl ho sbírat
i mimo souboj. Ceny a výhody jsou jen v `src/town.js`.

Zásady: stavba nikdy nevezme nic, co hráč už má (evoluce, pečeti); výhody se sčítají s dary strážců; průvodce
pomáhá, ale nebojuje za hráče (jen krátké omráčení útočící šelmy). Parcely leží mimo cesty, okruh aut, sbírané
věci a revíry šelem; test to hlídá.

## Výzvy (od 5.4.0)

Smysl: důvod vracet se na ostrovy a ke hře další den. Medaile i denní výzva platí banány, tedy rozpočtem vesnice.
Nové tratě jsou záměrně jednoduché (běh a surf): nikdo je ručně neprošel, proto je schůdnost i čas ověřen robotem
v testu. Těžší svět je dobrovolný a jen po dohrání; mění čísla souboje, ne chování šelem.

## Druhá kapitola „Sklopená světla“ (od 5.5.0)

Smysl: dát hře pokračování po korunovaci, které není další souboj, a ukázat ve světě to, o čem příběh jen mluvil.

| Stav | Kdy | Co maják dělá |
|---|---|---|
| Svítí vzhůru | do korunovace | noční paprsek k nebi, vzkaz na dveřích |
| Vyhaslý | po korunovaci, dokud chybí úlomky | tmavá lampa, na ostrově tři úlomky čočky |
| Svítí k moři | po rozsvícení | noční paprsek se pomalu kývá směrem od ostrova |

Zásady: úlomky se sbírají bez boje a bez časového tlaku; nic z kapitoly není potřeba k původnímu příběhu ani
k hvězdným zkouškám; odměnou je hlavně viditelná změna světa. Čísla jsou v `src/lights.js` (`REWARD`, `SITES`).

**Lucerna a finále (od 5.5.1).** Maják rozsvítí až donesený oheň: lucerna od ohniště na druhém konci ostrova,
na čas a bez vody. Je to záměrně opak časovek z 5.4.0, které končí surfem. Po osmém majáku přijde finále; trvalou
odměnou je Severka na noční obloze a loď u domova, tedy to, co slíbil konec první kapitoly.
