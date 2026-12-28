# Změny

## 5.6.1 – „zmizelá opice“ z omylu: pohled z očí (vývoj)
Hlášení z telefonu 28. 12. 2026 (Adreno 830, Samsung Internet): opice není vidět. Diagnostika: „pohled Vlastní
oči · rameno 0,00 m“, hodnoty platné, žádná oprava pózy. Nebyla to chyba vykreslení, ale pohled z očí, ve kterém
se opice schválně nekreslí – a ten byl hned druhý v pořadí, takže stačilo jedno klepnutí na Pohled.

**Změněno**
- Tlačítko Pohled (C) střídá pohledy v pořadí Za zády → Přes rameno → Široký záběr → Z výšky → Vlastní oči.
  Seznam pohledů a uložené nastavení se nemění, jen pořadí střídání.
- V pohledu z očí hra napíše „Pohled z očí · opice není vidět · zpět tlačítkem Pohled (C)“ a řádek pod kompasem
  to drží po celou dobu.

**Měření z téhož telefonu (5.6.0, Ultra, 720 × 1560):** 60 FPS, P99 16,8 ms, 0 % pomalých snímků, po přepisu
ukazatelů 0 % vypadlých. Jiné zařízení než to, na kterém hra cukala (Mali-G615).

## 5.6.0 – revize hudby a nový řev (nasazeno 28. 12. 2026)
Podrobná revize hudby s čísly a návrhem je v `docs/MUSIC.md`.

**Hudba**
- Skladby hrály 28–53 s stejné hudby dokola, stejně nahlas (rozdíl 2–3 dB) a skoro mono (korelace 0,97).
- Z týchž not se teď staví **dvojnásobná forma** (56–107 s): úvod bez bicích, plná část, ztišení a návrat
  s důrazem; akční skladby začínají naplno. Melodie hraje celou dobu, nic nového se neskládalo.
- Hlasitost úseků se liší o 3–6 dB, plné pasáže jsou stejně silné jako dřív. Nástroje jsou rozložené do stran
  (korelace 0,74–0,89), basa zůstává uprostřed.
- Průzkum má méně bicích a víc ploch, surf je úderněji – tyhle skladby sdílely přes polovinu not.
- `?hudba=puvodni` přehraje původní podobu. Přehrávač ukazuje nové délky.

**Řev**
- Řev z 5.5.4 (pilové tóny pod dolní propustí) měl sílu hlavně pod 400 Hz, kde reproduktor telefonu nehraje:
  zbylo z něj tiché bzučení. Nový se počítá jako hlas – nepravidelné rázy hlasivek, chrapot, hrudník a ústa jako
  pět rezonancí, dech, zkreslení, krátká ozvěna. Zhruba polovina síly leží nad 400 Hz. Větší opice řve hlouběji
  a déle (1,7 až 2,25 s). Počítá se jednou pro každou velikost a pak se jen přehrává.

**Co nevím**
- Jak to zní. Hudbu i řev jsem měřil (hlasitost, spektrum, stereo), neposlouchal. Posoudit je může jen ucho.
- Dvojnásobná skladba zabere v paměti dvojnásobek (kolem 20 MB místo 10 MB) a míchá se dvakrát déle;
  na telefonu neměřeno.

## 5.5.4 – celá obrazovka na telefonu a pořádný řev (nasazeno 27. 12. 2026)

**Přidáno**
- **Celá obrazovka.** Tlačítko „Celá obrazovka“ v hlavní nabídce a v pauze. Na dotykovém zařízení se hra přepne
  sama při stisku HRÁT nebo POKRAČOVAT; kdo ji tlačítkem vypne, tomu se sama nezapíná (volba se pamatuje).
- **iPhone.** Safari na iPhonu stránku na celou obrazovku přepnout neumí. Tlačítko tam ukáže návod
  Sdílet → Přidat na plochu; hra spuštěná z ikony běží bez lišt prohlížeče. K tomu přibyla ikona hry
  a popis aplikace (`manifest.webmanifest`), takže jde přidat na plochu i na Androidu.
- **Řev.** Místo jednoho klesajícího pípnutí vrstvený zvuk: dva rozladěné hlasy, spodní tón, drsnost, zkreslení
  a šum dechu. Větší opice řve hlouběji, déle a hlasitěji. Změřeno vykreslením zvuku: průměrná hlasitost
  0,008 → 0,085 (mimino) až 0,126 (dospělá), špička 0,44–0,51, bez přebuzení. Recept je v `src/roar.js`.

**Co nevím**
- Jak řev zní vedle hudby na telefonu a jestli není moc hlasitý – to pozná jen ucho.
- Přidání na plochu na iPhonu a automatické přepnutí na Androidu jsem na skutečném telefonu nezkoušel.
- Uložená hra se na iPhonu do verze z ikony nepřenese sama (Safari a ikona mají oddělené úložiště);
  návod na to upozorňuje a odkazuje na kód zálohy.

## 5.5.3 – zmizelá opice a hra jako výřez na iPhonu (nasazeno 27. 12. 2026)
Hlášení z iPhonu (Safari, iOS 18.7, 402 × 714) 27. 12. 2026: opice zmizela, hra zabírala jen levý pruh obrazovky
a ukazatele byly useknuté. Diagnostika 5.5.2 k tomu ukázala „hodnoty NEPLATNÉ (tělo)“.

**Opraveno**
- **Zmizelá opice.** Póza opice se vyhlazuje z předchozího snímku, takže jediné neplatné číslo v ní zůstalo
  napořád a opice byla neviditelná až do nového načtení. Hra teď po každém snímku čísla pózy zkontroluje;
  při neplatném vrátí model do klidové pózy a pokračuje. Opice se tak nejvýš na jeden snímek „narovná“.
- **Hra jako výřez.** iPhone dovolí stránku přiblížit prsty i přes zákaz v hlavičce a v přiblíženém stavu hlásí
  jen velikost výřezu; hra podle toho zmenšila herní plochu do rohu. Teď velikost počítá i s měřítkem přiblížení,
  gesto přiblížení odmítá, stránku nejde posunout a po přiblížení požádá prohlížeč o návrat na měřítko 1.

**Diagnostika**
- Řádek „Opice“ nově říká, kolikrát hra pózu opravila a co bylo první neplatnou hodnotou (název, režim pohybu,
  čas), např. „póza opravena 1× (poprvé: rychlost=NaN · chůze · čas 12.0 s)“.

**Testy**
- Test majáků závisel na datu: ve dnech s denní výzvou „Nasbírej 40 banánů“ přičetl 30 banánů navíc a spadl
  (27. 12. 2026 i na nezměněné verzi 5.5.2). Test si teď denní výzvu označí za splněnou; hra se nemění.

**Co nevím**
- Odkud se neplatné číslo vzalo. Náhodný test na 60 000 snímků (dotyk, nulové i dlouhé snímky, změny velikosti,
  cestování, pauza, vývoj postavy) ho nevyvolal. Oprava řeší následek; příčinu ukáže nový řádek diagnostiky.
- Návrat z přiblížení na iPhonu nejde tady vyzkoušet (testy běží v Chrome). Ověřit se dá jen na iPhonu.

## 5.5.2 – dluhy druhé kapitoly a úspornější ukazatele (nasazeno 25. 12. 2026, etapa uzavřena 26. 12. 2026)

**Opraveno / doplněno**
- Finále druhé kapitoly odemkne v Šatníku slíbenou **čepici strážce majáku**. Bez finále se při načtení sundá.
- Loď v přístavu je pevná, nedá se jí proplout (jen po finále; původní překážky světa se nemění).
- Návod má nové téma **„Co dál“**: vesnice, tratě a medaile, majáky, úlomky, lucerna a cestování.

**Ukazatele (proti cukání na telefonu – PŘEDPOKLAD, na telefonu neověřeno)**
- Řádek pod kompasem se při každém průchodu ukazatelů (10× za vteřinu) přepisoval, i když se nezměnil. Teď se zápisy
  jen pamatují a do stránky jde jeden zápis, a jen při změně.
- Popisek navigace se přestal přepisovat stejnou hodnotou; prázdná zpráva se nemaže znovu.
- Malá mapa se kreslí 5× za vteřinu místo 10×. Přímá volání (po akci hráče) ji kreslí hned.
- Změřeno v testu za 2 vteřiny stání: přepisy řádku 20 → 0, zápisy popisku 20 → 0, překreslení malé mapy 20 → 10.
  Jestli to ubere vypadlé snímky na telefonu, ukáže až diagnostika z telefonu (řádky z 5.4.4).

## 5.5.1 – druhá kapitola „Sklopená světla“, 2. část: lucerna a finále (nasazeno 25. 12. 2026)
V 5.5.0 stačilo s celou čočkou stisknout u majáku Akci a po osmém majáku se nestalo nic.

**Změněno**
- Maják se už nerozsvítí klávesou. S celou čočkou je potřeba donést oheň: na druhém konci ostrova je ohniště,
  kde si opice vezme lucernu, a musí ji donést k majáku včas a suchou nohou. Ve vodě (i na surfu) lucerna zhasne,
  po limitu dohoří; pak se jde znovu od ohniště. Maják s celou čočkou ukáže šipkou k ohništi.
- Limit je 1,9násobek času testovacího robota (stejné pravidlo jako bronz u časovek): 22–30 s podle ostrova,
  cesta měří zhruba 100–130 m. Cestování a časovka lucernu zruší.

**Přidáno**
- Finále: po osmém majáku scéna „Světla k vlnám“, 100 banánů, na noční obloze trvale svítí Severka (na severu)
  a u domovského ostrova kotví loď. Finále jde přehrát ze stránky Majáky. Děda Banán na ně reaguje.
- Ohniště je na mapě, jakmile je čočka celá.

**Technicky**
- `src/lights.js`: `PITS` (pevná místa ohnišť, vybrala je `planPit`), `LANTERN_PAR` (změřené časy robota),
  `lanternWet`, `finaleDue`, `finish`. Uložená hra má navíc `lights.done`; finále bez osmi majáků se odmítne.
- Hry z 5.5.0 se načtou beze změny: rozsvícené majáky zůstávají rozsvícené, a pokud už svítí všech osm, finále
  se spustí samo.
- Severka je jeden výraz ve stínovači oblohy, loď jeden model viditelný do 110 m až po finále.

**Zatím chybí:** slíbená čepice do Šatníku za finále (odměnou jsou banány, Severka a loď).

## 5.5.0 – druhá kapitola „Sklopená světla“, 1. část: majáky a úlomky čoček (nasazeno 25. 12. 2026)
Příběh končil větou, že se světla majáků obrátí k moři. Majáky ale ve světě nestály a po korunovaci zbývaly jen
hvězdné zkoušky. Kapitola to dohání na stávajících ostrovech, bez nových soubojů.

**Přidáno**
- Osm majáků, jeden na každém z ostrovů 1–8 (pruh v barvě ostrova). Jsou pevnou překážkou a jsou vidět na mapě.
- Do korunovace svítí v noci **vzhůru** – příčina příběhu je teď ve světě vidět. Na dveřích je vzkaz
  „Sklopte světla k vlnám“ (klávesa Akce).
- Po korunovaci jsou lampy vyhaslé. Na každém ostrově leží tři úlomky čočky (sloupek světla je ukazuje z dálky);
  sbírají se doběhnutím. Se třemi úlomky jde maják klávesou Akce rozsvítit a v noci pak svítí **k moři**.
- Stránka „Majáky“ v pauze (po korunovaci): stav každého majáku a navigace k němu. Děda Banán o majácích mluví.
- Rozhledna ve vesnici ukazuje nesebrané úlomky na mapě.
- Odměny: 5 banánů za úlomek, 40 za rozsvícený maják (celkem 440). Jsou to **odhady**, nikdo je nehrál.

**Technicky**
- Pravidla a rozmístění v `src/lights.js` (čistý modul). Rozmístění je pevné: vybrala ho funkce `planSite` ze schůdné
  pevniny u místa přistání, mimo sbírané věci, místa s akcí, tratě časovek a revíry šelem; test ho hlídá.
- Uložená hra má nové pole `lights`; starší hry se načtou s výchozím stavem. Postup před korunovací a rozsvícený
  maják bez úlomků se při načtení odmítne.
- Původní data světa (`loot, walls, platforms, relics, trees, animals`) beze změny; kolize majáků jsou ve
  vedlejším seznamu jako u vesnice. Tratě časovek z 5.4.0 zůstaly přesně stejné (test).

**Zatím chybí (5.5.1):** běh s lucernou a finále po rozsvícení všech osmi majáků.

## 5.4.4 – po čem snímky vypadávají (nasazeno 25. 12. 2026)
Měření z telefonu (Mali-G615, 5.4.3, souš): „klidnější stíny nepomohly (6 % → 8 %)“, vypadlých 6,7–9 %, hra pomalá
0 %. Předpoklad z 5.4.3, že vypadávají snímky s překreslením stínové mapy, se tedy **nepotvrdil**. Páka zůstává
(sama se vrátila), příčina je jinde. Hra samotná se v této verzi nemění.

**Doplněno do diagnostiky**
- „Prohlížeč po snímku“: jak dlouho prohlížeč po kódu hry přepočítává a překresluje stránku (průměr, P99, zvlášť po
  snímku s přepisem ukazatelů a po ostatních). Měří se zprávou poslanou na konci snímku.
- „Po čem snímky vypadávají“: podíl vypadlých snímků po snímku s přepisem ukazatelů (běží 10× za vteřinu),
  po snímku s překreslením stínů a po ostatních.

**Opraveno**
- Panel diagnostiky s přibývajícími řádky zakryl ovládání pod sebou (zachytil existující test: tlačítko v Nastavení
  nešlo stisknout). Text panelu už nezachytává dotyky; na nízké obrazovce se ořízne, aby tlačítka panelu zůstala
  vidět, a „Kopírovat“ dál zkopíruje celý text.

## 5.4.3 – klidnější stíny proti cukání (vývoj)
Měření z telefonu (Mali-G615, 5.4.2, otevřené moře, noc): 48 FPS, pomalých snímků 21–23 %, z toho „hra pomalá“
1,3 % a „vypadlé“ 19–21 %; kód hry 6,3–6,9 ms. Dva snímky po sobě na stejném místě: 23 a 53 volání kreslení
(43 a 78 tisíc trojúhelníků). Rozdíl je překreslení stínové mapy, které na Střední běží každý třetí snímek, i když
se nic nemění. Nejméně vypadlých snímků (2,7 %) bylo dřív naměřeno ve stavu, kdy byly stíny ubrané.

**PŘEDPOKLAD:** vypadlé snímky jsou ty, ve kterých se překresluje stínová mapa (průchod navíc na grafické kartě,
který se do času kódu hry nepočítá). Potvrdit to může jen telefon, proto si to hra ověří sama.

**Změněno**
- Regulátor grafiky má novou páku „klidnější stíny“ (stínová mapa 2× a 4× řidčeji). Při cukání ji zkusí jako první,
  před jakýmkoli ubráním vzhledu, a po každém stupni vyhodnotí účinek. Když pomůže, zůstane; když ne, vrátí ji
  a pokračuje běžnými kroky (ty se od 5.4.2 také vyhodnocují).
- Po minutě bez cukání zkusí stíny vrátit; když se cukání vrátí, páku znovu utáhne a další pokus čeká dvakrát déle.
- S klidnějšími stíny se nezkouší vyšší úroveň grafiky.
- Diagnostika v řádku „Grafika“ ukáže stav páky a výsledek zkoušky, např. „klidnější stíny pomohly (21 % → 4 %)“.

**Cena:** stíny pohybujících se postav se při klidnějších stínech obnovují 10× nebo 5× za vteřinu místo 20×.

## 5.4.2 – automatika pozná marné ubírání (vývoj)
Měření z telefonu (Mali-G615, 5.4.1, otevřené moře): kód hry 5,9 ms na snímek (P99 11,3 ms), pomalých snímků 7,7 %,
z toho „hra pomalá“ 0 % a „vypadlé, i když hra skončila včas“ 7,7 %. Cukání tedy nevzniká v kódu hry ani
z množství grafiky, a regulátor kvůli němu přesto ubíral kvalitu (4–9 kroků z 11) bez účinku.

**Změněno**
- Regulátor grafiky: když ubírá jen kvůli cukání (průměr FPS je dobrý), po třech krocích vyhodnotí účinek.
  Pokud podíl pomalých snímků neklesl aspoň o 30 %, kroky vrátí a cukání 2 minuty přehlíží; po každém dalším
  marném pokusu se přestávka zdvojnásobí (nejvýš 16 minut). Skutečně nízký průměr FPS řeší dál jako dřív.
- Diagnostika v řádku „Grafika“ ukáže „cukání ponecháno: ubírání nepomohlo (N×)“.

**Testy**
- Nový test regulátoru; test 4.7.1 kontroluje ubrání po 6 s místo po 35 s (po 35 s už regulátor nově ví,
  že ubírání u neměnného cukání nepomáhá, a kroky vrátil).

## 5.4.1 – měření záseků (vývoj)
Telefon (Mali-G615) má na otevřeném moři 4 % pomalých snímků i při 22 voláních kreslení. Množstvím grafiky to tedy
není; z dosavadní diagnostiky nešlo poznat, kde zásek vzniká. Hra samotná se nemění.

**Doplněno**
- Diagnostika: čas kódu hry na snímek (průměr, P99) a jeho části – AI + fyzika, kreslení (odeslání scény),
  ukazatele (přepis HUD) a samotný panel diagnostiky.
- Diagnostika: pomalé snímky podle příčiny – „hra pomalá“ (kód hry před pomalým snímkem zabral přes 80 % obvyklého
  intervalu) a „vypadlé, i když hra skončila včas“ (prohlížeč, skládání obrazu, grafická karta).

**Opraveno**
- Řádek „Opice“ psal při surfu a klouzání „režim chůze“.

## 5.4.0 – Výzvy (vývoj)
Časovku měly jen dva ostrovy z devíti, bez medailí; denní výzva nebyla. Pravidla jsou v novém modulu `src/trials.js`.

**Doplněno**
- Sedm nových časovek, jedna na každém ostrově bez ruční trati (Sopka, Mrazivé štíty, Kvetoucí háj, Rudé kaňony,
  Houbový les, Jantarové duny, Křišťálový hřbet). Dohromady 9 tratí. Každá má 5 bran na souši a závěr na surfu.
  Trať hledá program po metrové mřížce (obchází překážky, hlídá sklon), start je u místa přistání.
- Medaile bronz / stříbro / zlato na všech 9 tratích, jednorázově 10 / 20 / 40 banánů.
  Nové tratě: limit = 1,9 × čas testovacího robota, stříbro 1,45 ×, zlato 1,2 ×.
  Změřené časy robota (běh s výdrží, 1. úroveň): 18,7 · 20,7 · 16,8 · 19,4 · 17,2 · 25,5 · 19,7 s.
- Denní výzva podle data (poraž 3 šelmy / nasbírej 40 banánů / získej medaili na určené trati), odměna 30 banánů
  a +5 za každý další den v řadě (nejvýš 55).
- Těžší svět po korunovaci (přepínač ve Výzvách): šelmy vydrží 1,5× víc, koušou 1,5× silněji, za poraženou +4 banány.
- Stránka „Výzvy a odměny“: denní výzva, všechny tratě s medailemi a rekordy, navigace k totemu.

**Změněno**
- Původní dvě tratě dostávají medaile také; jejich hranice jsou podíl limitu (stříbro 85 %, zlato 72 %) – ODHAD,
  robot je neumí projet (skok, klouzání).
- Odstraněna mrtvá větev s `LuminanceFormat` (v Three.js 0.188 neexistuje; build na ni upozorňoval).

**Proti návrhu**
- Nových tratí je sedm, ne šest: ostrovů bez trati bylo sedm.
- Denní výzva „kamínky“ vypuštěna: hra nemá počítadlo nasbíraných kamínků, jen stav batohu.

## 5.3.0 – Vesnice roste (vývoj)
Banány dosud sloužily jen k evoluci a nikdy se neutrácely; materiál byl jen střelivo. Teď je za co stavět.
Pravidla a ceny jsou v novém čistém modulu `src/town.js`.

**Doplněno**
- Rozpočet = nasbírané banány − utracené. Banány se neodečítají, evoluce se dál řídí nasbíranými.
  Starší uložené pozice tak mají rozpočet hned.
- Stavitel Bambus na louce jihovýchodně od vesnice, stránka „Vesnice“ (Pauza → Vesnice, nebo E u stavitele či stavby).
- Čtyři stavby, sedm stupňů, dohromady 750 banánů:
  - Dílna (40 + 10 kamínků, 120 + 25 kamínků): rána pěstí +15 % / +30 %, ze země o 1 / 2 kamínky víc.
  - Kuchyně (40 + 2 kokosy, 120 + 5 kokosů): zdraví +10 % / +20 %, banán léčí 4 / 5 místo 3.
  - Rozhledna (80 + 15 kamínků + 3 kokosy): mapa a minimapa ukazují nevykopané poklady.
  - Pelíšek průvodce (100 + 4 kokosy, 250 + 8 kokosů): papoušek Pírko létá s hráčem a útočící šelmu klovne a
    omráčí (jednou za 12 s na 0,8 s; 2. stupeň jednou za 7 s na 1,2 s).
- Každá parcela je ve světě vidět: staveniště, pak stavba. Všechny stavby jsou jeden sloučený model (jedno volání).
- Navigace ke staviteli, značka stavitele na mapě, jednorázové upozornění, až je na první stavbu.

**Změněno**
- Nejvyšší zdraví v uložené pozici smí být 1 800 (dřív 1 500) kvůli kuchyni.

**Beze změny**
- `walls`, `loot`, `platforms`, `relics`, `trees`, `animals`. Parcely jsou stálé překážky v doplňkovém seznamu
  (na každé vždy něco stojí), původní seznam překážek se nemění.

**Proti návrhu**
- Přístav vypuštěn: rychlé cestování na ostrovy s nalezenými pečetěmi už ve hře je (Souostroví → Cestovat).
- Krejčovna vypuštěna: vzhled opice je volný a ukládá se k zařízení, ne k pozici.
- Průvodce je součástí této verze (původně 5.3.1).

## 5.2.0 – strážci: podpis a druhá fáze (vývoj)
Souboj se strážcem je minihra ve třech drahách. Dosud se strážci lišili jen málo; teď má každý vlastní pravidlo,
které se objeví od druhé fáze (od poloviny potřebných sluncí). Pravidla jsou v novém čistém modulu `src/duel.js`.

**Změněno**
- Potřebná slunce: Šero 7 → 9, Uhlík 4 → 6, Jinovatka 4 → 6, Poupě 6 → 7, Rezák 4 → 6, Perla 3 → 5,
  Klobouček 4 → 6, Skarab 5 → 7, Třpytka 4 → 6. Hvězdná zkouška zůstává 6 bez chyby. Štíty zůstávají 3.
- Uhlík: krajní dráha po dopadu trnu jednu vlnu hoří a nejde do ní vstoupit (nikdy prostředek, nikdy po zásahu).
- Jinovatka: sněhová clona, vlna je vidět až od 42 % pádu.
- Poupě: druhé slunce je falešné, od 62 % pádu se rozpadne na okvětí.
- Rezák: řev, světla přeletí přes dvě dráhy.
- Perla: příliv k přeskočení přichází častěji.
- Klobouček: dvojitý odraz, slunce dopadne o dvě dráhy dál.
- Skarab: zásah trnem zhasne jedno chycené slunce (ne pod začátek fáze).
- Třpytka: zrcadlo, ohlášené vlny jsou do 68 % pádu stranově obráceně.
- Šero: tři fáze; ve druhé každou druhou vlnu a ve třetí každou vlnu si půjčuje clonu, falešné slunce, zrcadlo,
  řev a dvojitý odraz. Jeho původní druhá fáze začíná od 3 sluncí místo od 4.
- Začátek fáze ohlásí nápis a tón; nápověda po prohře popisuje druhou fázi.

**Beze změny**
- První fáze každého souboje (obsah i pohyb vln), ukládání, příběh, pořadí. Poražení strážci zůstávají poražení.

**Testy**
- `strazci.spec.js`: pravidla každého podpisu a souboj s Uhlíkem ve hře (prohra, nápověda, výhra, hořící dráha).
- Pomocná funkce hvězdných zkoušek v `kampan.spec.js` teď volí pravé slunce, ne první dráhu bez trnu.

## 5.1.0 – studie grafiky: novější Three.js a zpracování obrazu (vývoj)
Studie, ne hotová grafika: výchozí vzhled hry se nemění. Nový obraz se zapíná jen adresou `…/?obraz=1|2|3`.

**Změněno**
- Three.js 0.160 → 0.188. Obraz je na čtyřech porovnávaných scénách shodný s 5.0.1. `PCFSoftShadowMap` v nové
  verzi zanikl (měkké stíny jsou součástí `PCFShadowMap`).

**Doplněno**
- `src/postfx.js`: úroveň 1 = barvy (sytost, kontrast, teplejší světla, ztmavené rohy), 2 = + záře světlých míst,
  3 = + zastínění koutů z hloubky (poloviční rozlišení, rozmazání podle hloubky). Při chybě se vypne samo.
- Diagnostika ukazuje úroveň obrazu, je-li zapnutá. Ladění hodnot adresou `&ladeni={…}`.
- Test `obraz.spec.js`. Test dlouhého běhu čte haldu až po vynuceném úklidu paměti a má přísnější mez (8 MB místo 25).

**Zjištěno**
- Tónování (ACES, AgX, Neutral) obraz zhoršilo: scéna je malovaná pro obraz bez tónování, světlé pastelové plochy
  zešednou a vzdálené ostrovy splynou s mlhou. Zůstává vypnuté.
- Hotové zastínění koutů (GTAO/SSAO) v Three.js 0.188 pro WebGL chybí, proto vlastní jednoduché.

## 5.0.1 – diagnostika zmizelé opice (vývoj)
Hlášení z telefonu (5.0.0, Mali-G615, Mrazivé štíty): na obrazovce je stín opice, opice ne. Chybu se v testech
**nepodařilo zopakovat**, příčina není známá. Hra samotná se proto nemění.

**Doplněno**
- Diagnostika (F3 / tlačítko) má řádek „Opice“: viditelná, ve scéně, vykreslena v posledním snímku, počet viditelných
  dílů, pohled, délka ramene kamery a hranice skrytí, výška nad terénem, režim pohybu, měřítko, platnost hodnot.
- Test `diagnostika-opice.spec.js`: řádek odpovídá skutečnosti za zády, ve „Vlastních očích“ a při neplatné hodnotě v těle.

## 5.0.0 – živý svět: závěrečná revize
Revize všech 16 oblastí z plánu je v `docs/TECHNICAL-AUDIT.md` (oddíl „Závěrečná revize 5.0“). Nové dokumenty:
`docs/ARCHITECTURE.md` (finální architektura) a `docs/COMPARISON.md` (porovnání 4.2.0 a 5.0.0).

**Doplněno**
- Minutí: když hráč výpadu šelmy uhne, objeví se nad opicí „Vedle!“ (bod etapy 4.5.0, který ve 4.9.1 chyběl).
- Prostorový zvuk (`src/sound-space.js`): zvuk chystající se a zasažené šelmy má stranu a hlasitost podle polohy
  vůči kameře. Ostatní zvuky a hudba beze změny.
- Náhled ve Vzhledu opice mrká.
- Obrazovka batohu se jmenuje „Batoh“ stejně jako tlačítko v HUD (dřív „Inventář“).

**Nové testy (`tests/hra/revize.spec.js`)**
- Póza opice při všech druzích pohybu (stání, chůze, běh, skoky, zatáčení, plavání, dřep pod střechou, mávání,
  emoce) zůstává v mezích a čísla konečná – obecná pojistka proti chybě typu „sklopená hlava“.
- Dlouhý běh: 10 minut herního času bez růstu počtu objektů, geometrií, shaderů a prvků stránky.
- Prostorový zvuk, minutí, název batohu, mrkání náhledu.

**Beze změny**: svět, příběh, pečeti, strážci, ukládání, obtížnost.

## 4.9.2 – oprava sklopené hlavy (vývoj)
- Chyba z 4.9.0 (hlášená snímkem): když se opice dívala na cíl u země (banán), hlava se sklopila až o 1,95 rad
  místo nejvýš 0,38 rad a vypadala zlomeně. Stejně se nasčítával poskok, záklon a náklon těla z emocí a přenášení
  váhy (tělo až 1,5 místo nejvýš 1,0; záklon 0,82 místo 0,16).
- Příčina: přídavky z oživení a emocí se každý snímek přičítaly k už vyhlazované póze, takže se v ní hromadily.
- Oprava: přídavky se před vyhlazením základní pózy odečtou a po něm znovu přičtou (`pose.extra`).
- Test `tests/hra/ziva-opice.spec.js` hlídá meze sklonu hlavy a pohybu těla při 30, 60, 144 a 240 snímcích za
  vteřinu; na kódu 4.9.1 selže (hlava 1,951), po opravě projde (hlava 0,38).

## 4.9.1 – emoce a čitelný souboj (etapa plánu 4.5.0, kroky 2–5 najednou; vývoj)
Na přání jsou zbývající kroky etapy 4.5.0 v jedné verzi. Nové moduly `src/emotion.js` a `src/fight.js`.

**Emoce opice (jen vzhled)**
- Výraz obličeje: obočí je nově pohyblivé (součást stejné instancované sítě jako oči a ústa – volání kreslení beze
  změny). Čtyři nálady: úlek (šelma se chystá zaútočit), bolest (zásah), radost (vítězství, nová forma),
  soustředění (během souboje). Silnější nálada přebije slabší.
- Tělo: při úleku opice nadskočí a zvedne ruce, při radosti poskakuje.

**Souboj – změny, které mění hru**
- Šelma útok ohlásí: 0,38 s se krčí, nad ní bliká vykřičník, pak vyrazí. Kdo mezitím uhne z dosahu (2,3 m),
  zásah nedostane. Zásah šelmu z přípravy vyruší. Síla zásahu (12 + 2 × druh) a odstup útoků (1,23 s) se nemění;
  první zásah přichází o 0,38 s později než dřív.
- Kritický zásah: každý třetí zásah v sérii dává 1,5× poškození a šelmu na 0,9 s omráčí.
- Dopad na obtížnost: souboj je o něco snazší (útoku se dá vyhnout, série se vyplácí). Čísla viz GAME-DESIGN.

**Souboj – vzhled**
- Reakce na zásah podle druhu (sedm různých pro osm druhů; lev a tygr sdílejí jednu).
- Kritický zásah: větší oranžové číslo s vykřičníkem, větší záblesk, zvuk. Omráčená šelma se chvěje.
- Ukazatel zdraví protivníka bliká pod 30 % a hlásí omráčení. Počítadlo série má tři stupně a při zásahu pulzuje.
- Vítězství: odměna naskakuje po štítcích (+8 banánů, +20 XP, +4 kamínky, +1 kokos – odpovídá skutečné odměně).

Už dřív hotové z etapy 4.5.0 (beze změny): stopa úderu, záblesk zásahu, čísla poškození, ukazatel zdraví
protivníka, obrazovka vítězství.

## 4.9.0 – živá opice (etapa plánu 4.5.0, krok 1; vývoj)
- Číslo verze: etapa plánu 4.5.0 vychází jako 4.9.x, protože provoz už má 4.8.7.
- Nový modul `src/alive.js`. Vše je jen vzhled hráčovy opice; pohyb, kolize ani souboj se nemění.
- Mrkání (jednou za zhruba 3 s, občas dvojité) a pohyb očí. Mrká i opice na titulní obrazovce.
- Pohled: hlava i oči se otáčejí za nejbližším zajímavým cílem – útočící šelma má přednost před postavou s úkolem,
  turistou a banánem. Za záda se opice nedívá. Bez cíle oči občas těknou stranou.
- Dýchání hrudníkem; po delším běhu je dech rychlejší a hlubší a pomalu se uklidní.
- Přenášení váhy: po chvíli stání se opice pomalu přehupuje z nohy na nohu.
- Ocas zůstává při zatáčení pozadu a při běhu se pokládá dozadu; cípy šály vlají podle rychlosti.
- Oči a ústa hráčovy opice jsou jedna instancovaná síť, takže počet volání kreslení se nezměnil (dřív byla
  samostatná jen ústa). Opice ve světě mají oči dál sloučené s hlavou.
- Už dřív hotové z etapy 4.5.0 (beze změny): plynulý rozběh a zastavení, pokrčení při dopadu, náklon v zatáčce.

## 4.8.7 – rozložení na mobilu (etapa plánu 4.6.0, krok 7; vývoj)
- Nový soubor `src/styles/touch.css`. Mění se jen styly; pořadí tlačítek v HTML, jejich funkce ani ovládání ne.
- Dotyková tlačítka: čtyři hlavní (Akce, Sběr, Skok, Útok) jsou velká a nejblíž palci, šest vedlejších menších nad
  nimi. Skok a Útok jsou úplně dole.
- Změřené velikosti (šířka × výška, px):

| Obrazovka | Dřív (všechna stejná) | Nově hlavní | Nově vedlejší |
|---|---|---|---|
| 360×640 | 77×29 | 86×52 | 56×40 |
| 390×844 | 84×39 | 94×52 | 61×40 |
| 412×915 | 89×42 | 99×52 | 65×40 |
| 740×360 | 64×32 | 116×40 | 77×29 |
| 844×390 | 64×35 | 116×43 | 77×31 |
| 915×412 | 64×37 | 116×45 | 77×33 |

- Kruh pohybu nastojato 106 → 119–124 px. Tlačítka Pauza / Mapa / Návod nastojato 33 → 38 px na výšku.
- Na nejnižších obrazovkách naležato (výška do 340 px) zůstává šířka skupiny tlačítek jako dřív, jinak by zasáhla
  do hlášek uprostřed.
- Tímto krokem je etapa plánu 4.6.0 (uživatelský zážitek a HUD) dokončená.

## 4.8.6 – interaktivní výcvik (etapa plánu 4.6.0, krok 6; vývoj)
- Nový modul `src/tutorial.js`: stavový automat výcviku o šesti krocích (rozhlédni se, projdi se, vyskoč, seber
  banán, udeř pěstí, otevři deník).
- Krok se splní jen tím, že ho hráč opravdu udělá; počítá se až od chvíle, kdy je krok na řadě. Cestování (skok
  polohy) se jako chůze nepočítá, pád z hrany se jako skok nepočítá.
- Text kroku se řídí zařízením (klávesnice a myš, dotyk, gamepad) a používá stejné názvy ovládání jako Návod.
- Výcvik se spustí jen v nové hře a jen dokud ho hráč nedokončil nebo nepřeskočil (klíč `opiceVycvik`). Pokračování
  uložené hry a volný průzkum ho nemají. Znovu jde spustit z Návodu tlačítkem „Spustit výcvik znovu“.
- Na telefonu naležato je rámeček výcviku dole mezi ukazateli a tlačítky, jinde pod navigací.
- Uložené pozice a obtížnost beze změny.

## 4.8.5 – nastavení a režim focení (etapa plánu 4.6.0, krok 5; vývoj)
- Nový modul `src/photo.js` (ohnisko, posun kamery tažením).
- Nastavení je rozdělené do čtyř skupin (Hra, Kamera, Zvuk, Grafika) s rychlou navigací nahoře. Posuvníky kamery
  ukazují hodnotu. Po změně volby stránka zůstane tam, kde hráč byl (dřív skočila nahoru).
- Nové volby „Co ukazuje obrazovka“: značka cíle v obraze, pás kompasu, skrývání ukazatelů v klidu. Výchozí stav
  je zapnuto; ukládají se do klíčů `hudWaypoint`, `hudCompass`, `hudCalm`.
- Nové tlačítko „Výchozí vzdálenost a zorné pole“ (dřív jen klávesa Home).
- Oprava: přepnutí pohledu v Nastavení se hned zaškrtne (dřív zůstalo zaškrtnutí na starém pohledu do znovuotevření).
- Režim focení: ohnisko 20–90°, tažení přepínatelné mezi otáčením a posunem, výška tlačítky (dřív jen Q/E, na
  dotyku nešla), skrytí opice, mřížka třetin (jen na obrazovce, do snímku se neukládá), nápověda podle zařízení.
- Po odchodu z focení je opice vždy vidět a herní kamera má své zorné pole.

## 4.8.4 – batoh a uložené hry (etapa plánu 4.6.0, krok 4; vývoj)
- Nový modul `src/inventory.js` (karty batohu, odehraný čas, stáří uložené hry).
- Batoh (Tab) je přepracovaný na karty: klávesa, název, počet, co předmět dělá a kde ho vzít. Prázdný předmět je
  ztlumený s poznámkou „Nemáš“. Výběr předmětu funguje stejně jako dřív.
- Popisy předmětů odpovídají skutečnému chování hry (slupka = šelma uklouzne, kokos = omráčení na 3 vteřiny,
  banán = +1 k evoluci a zdraví). Žádné herní číslo se nemění.
- Pod batohem přehled: forma, stupeň, odehraný čas a úkoly ve vesnici s barevným stavem.
- Uložené hry a zálohy: karta nově ukazuje formu opice, odehraný čas a stáří („před 3 dny“); nejnovější pozice má
  štítek „nejnovější“.
- Formát uložených pozic (v2) ani klíče se nemění. Přejmenování záloh existovalo už dřív a zůstává beze změny.

## 4.8.3 – deník úkolů a navigace (etapa plánu 4.6.0, krok 3; vývoj)
- Nový modul `src/journal.js` (věta „proč“, text „kam“, poloha značky cíle v obraze).
- Značka cíle přímo v obraze: žlutý kosočtverec se vzdáleností na místě, kde cíl leží. Zmizí, když je cíl za zády nebo
  mimo obraz (směr pak ukazuje kompas), blíž než 7 m a mimo hru (pauza, film, focení). V souboji je průhlednější.
- Deník výpravy má nahoře blok **Teď / Kam / Proč**: aktuální krok, vzdálenost a světová strana k cíli, jedna věta,
  proč na kroku záleží.
- Vedlejší výzva je v HUD pojmenovaná („Výzva · Perla“) místo obecného „Sleduj vybraný cíl“.
- Mapy, které se neotáčejí (Místní mapa, Souostroví), mají značku severu; Místní mapa ukazuje i cíl navigace.
- Příběh, úkoly ani obtížnost se nemění.

## 4.8.2 – minimapa a kompas (etapa plánu 4.6.0, krok 2; vývoj)
- Nový modul `src/navigation.js` (azimuty, pás kompasu, sever na minimapě).
- Pás kompasu nad navigací: světové strany S/V/J/Z se posouvají podle pohledu, žlutá značka ukazuje cíl; když je cíl
  mimo pás, šipka na okraji říká, kam se otočit. Na nejnižších obrazovkách (výška do 375 px) se pás nezobrazuje.
- Minimapa: písmeno „S“ na okraji ukazuje sever; značky se liší i tvarem (pečeť = kosočtverec, úkol = tečka s obrysem);
  útočící šelma je větší a má bílý okraj. Legenda velké mapy je doplněná.
- Oprava: šipka cíle na minimapě ignorovala cíl vedlejší výzvy a vedla k hlavnímu cíli, zatímco text navigace vedl
  k výzvě. Text, šipka i kompas teď berou cíl z jednoho místa (`navGoal`).
- Pás se překresluje jen při změně pohledu nebo cíle.

## 4.8.1 – vzhled opice (vývoj)
- Nová obrazovka **Vzhled opice** s otáčejícím se náhledem: z hlavní nabídky i z pauzy.
- Volby: barva kožichu (9; evoluce dál tmavne), barva obličeje a břicha (5), šála (zap/vyp + 10 barev),
  čepice (kšiltovka, slamák, kulich + barva), brýle (sluneční, kulaté + barva obrouček), ozdoba u ucha
  (květina, mašle + barva), batůžek (+ barva). Tlačítka „Náhodně“ a „Výchozí“.
- Výchozí vzhled je přesně dosavadní opice. Vše je dostupné hned, bez odemykání.
- Jen kosmetika: kolize, rychlost, souboj ani obtížnost se nemění.
- Ukládá se do nového klíče `opiceVzhled`; uložené pozice (v2) a původní klíče jsou beze změny. Vzhled platí pro
  všechny uložené hry v prohlížeči a nepřenáší se zálohou do souboru.
- Odměny ze Šatníku (Výzvy a odměny) a koruna mají přednost: zvolenou čepici schovají, Maska sopky i brýle.
- Hráčova opice má vlastní sloučenou geometrii, takže přebarvení nezmění opice ve světě.
- Každý doplněk je jedna sloučená síť = nejvýš +4 volání kreslení se všemi doplňky; s výchozím vzhledem +0.
- Pořadí kroků etapy 4.6 se posouvá o jedno číslo (minimapa a kompas je 4.8.2).

## 4.8.0 – HUD podle situace (etapa plánu 4.6.0, krok 1; vývoj)
- Číslo verze: etapa plánu se jmenuje 4.6.0, ale v provozu už je 4.7.1 (etapa 4.7.0 byla předsunuta). Aby číslo verze
  nešlo zpět, kroky etapy 4.6.0 vycházejí jako 4.8.x.
- Nový modul `src/hud-mode.js`: HUD má tři režimy – průzkum, interakce, souboj.
- Průzkum: když je plné zdraví i výdrž a nic se neděje, ukazatele zdraví/výdrže po 4 s zmizí a výbava ztlumí.
  Při zranění, zásahu, útočícím zvířeti do 16 m nebo neplném zdraví/výdrži jsou hned zpět.
- Interakce: nabídka akce se kreslí jako klávesa + stručný popis („E šplhat“); na dotyku se rozsvítí tlačítko Akce.
  Texty nabídek se nemění, mění se jen jejich podoba; čtečky obrazovky dostanou původní text.
- Souboj: vlastní zdraví je zvýrazněné, počítadlo série zásahů (od 2 zásahů, okno 2,5 s; jen ukazatel, poškození
  nemění), šipka ke zvířeti, které útočí mimo záběr.
- Obtížnost beze změny: žádné herní číslo (zdraví, poškození, rychlosti, dosahy) se nezměnilo.
- Oprava popisků diagnostiky z 4.7.1: „u vody“ jen při zemi pod 1,1 m (dřív i ve vesnici), v pauze „pauza · místo“
  místo „nabídka“.

## 4.7.1 – regulátor hlídá cukání, lehčí voda (vývoj)
- První měření ze skutečné grafické karty (telefon, Mali-G615 MC2, režim Automaticky → Střední, 433 × 814 px):
  ve vesnici 60 FPS, P99 16,8 ms (111 volání, 262 545 trojúhelníků); u vody 56,1 FPS, P95 33,3 ms, 1 % low 29,9 FPS
  při lehké scéně (53 volání, 81 641 trojúhelníků). Podezření: shader moře. Příčina není potvrzená.
- Regulátor nově hlídá i podíl pomalých snímků (nad 25 ms): 4 % a víc v okně = špatné okno, i když je průměr dobrý.
  Dřív by 56 FPS s cukáním prošlo jako „v pořádku“.
- Voda má tři stupně: plná (pěna, kaustiky), bez nich, lehká (bez zvlnění souřadnic a třetí vrstvy vln).
- Pořadí ubírání: úplně první krok je nově pěna a kaustiky vody, dál podle plánu (dekorace → efekty → částice →
  vegetace → stíny → rozlišení). Kroků je 11 místo 10.
- Diagnostika vypisuje místo (ostrov, souš / u vody / ve vodě / surf, souřadnice) a podíl pomalých snímků.
- Rozlišení úrovní se nemění; zvedne se až po měření, které ukáže rezervu u vody.

## 4.7.0 – výkon a adaptivní grafika
- Nový modul `src/quality.js`: čtyři úrovně grafiky (Nízká, Střední, Vysoká, Ultra) a režim **Automaticky** (výchozí).
  Vysoká má přesně hodnoty, se kterými hra běžela dosud.
- Automaticky: výchozí úroveň podle grafické karty (softwarové kreslení → Nízká, integrovaná a mobilní → Střední,
  samostatná karta → Vysoká; nikdy nezačíná na Ultra). Regulátor pak hlídá FPS po oknech 1,5 s.
- Pořadí ubírání při poklesu výkonu podle plánu: vzdálené dekorace → kosmetické efekty → částice → hustota vegetace →
  vzdálené stíny → až nakonec rozlišení (nejvýš na 72 %). Jeden zásek nic neubere; ubírá se po dvou špatných oknech.
- Návrat: po čtyřech dobrých oknech o jeden krok, rozlišení se vrací jako první a rychleji (do 6 s), takže obraz
  nezůstane rozmazaný. Když návrat kroku způsobí nový pokles, další pokus čeká dvakrát déle (proti kmitání).
  Při dlouhodobé rezervě regulátor zkusí vyšší úroveň.
- Nahrazuje dřívější regulaci, která při poklesu pod 30 FPS ubírala **jen rozlišení** a přepínač kvality neměla
  (proměnná `quality` byla napevno 3).
- Nastavení → Grafika: „Automaticky (doporučeno)“ a pod „Pokročilé“ ruční úroveň. Volba se ukládá do nového klíče
  `opiceGrafika`; uložené pozice a původní klíče se nemění. Adresa `?grafika=low|medium|high|ultra|auto` volbu přebije.
- Diagnostika (F3) ukazuje režim, úroveň a co je právě ubráno.
- Oprava nalezená testem: chování turistů záviselo na úrovni grafiky (simulace postav byla svázaná s dohledem
  vykreslování). Simulace má teď pevný dosah 52 m jako dřív; test porovnává polohy hráče, vozidel, turistů a zvířat
  na Nízké, Vysoké a Ultra po stejném vstupu – jsou shodné.
- Testy běží s `?grafika=high`, aby se starší měření dala porovnávat; testy buildu běží v režimu Automaticky
  (v CI softwarové kreslení → Nízká).

## 4.4.6 – detailní prostředí 6/6: voda
- Nový modul `src/water-fx.js`. Herní pravidla vody (plavání, surf, rychlosti) beze změny.
- Stopa za surfem: pěnové V za prknem, rozšiřuje se a do 3,4 s dozní (v testu 45 m dlouhá). Plavec má kratší a slabší.
- Vstup do vody: dva kruhy na hladině a víc kapek (21 → 34). Stojící plavec dělá občas kruh.
- Moře: tři odstíny podle hloubky (světlá mělčina, tyrkysová střední voda, tmavá hloubka), průhlednější mělčina,
  měkká hrana vody u břehu místo ostré čáry.
- Barva podle hloubky, pěna u břehů, příboj, kaustiky a odlesky slunce hra už měla – ponecháno, jen doladěno výše.
- Výkon: stopa a kruhy jsou jedna síť o 88 vrcholech, +1 volání kreslení jen když je co kreslit; na souši se
  nekreslí nic. Shader moře nemá žádnou novou smyčku.

## 4.4.5 – detailní prostředí 5/6: vozidla
- Nový modul `src/vehicles.js`. Autobus a 4 auta; kolizní rozměry vozidel (půlšířka 1,15 m, střecha 2 m) beze změny,
  na střechu se dá dál vyskočit a svézt.
- Karoserie: nárazníky, maska, zadní světla, značky, boční pruh, lemy podběhů, spáry dveří a kliky, zrcátka;
  auta mají zahrádku (nižší než 8 cm), autobus schůdek a ceduli linky na čele střechy. Každé auto má jinou barvu.
- Okna jsou otevřená a je vidět dovnitř: palubní deska, volant, sedadla, řidič v čepici; v autobusu pět řad sedadel,
  madlo a čtyři cestující ve slamácích (stejný styl jako turisté ve vesnici).
- Kola: pneumatika, disk a paprsky. Točí se přesně podle ujeté dráhy (poměr 1,00), stojící vozidlo jimi netočí.
  Přední kola se natáčejí do zatáčky (6–13° podle vozidla a místa na okruhu).
- Kontakt s terénem: každé kolo stojí na zemi pod sebou (odchylka 0 m), karoserie se podle kol mírně naklání
  (nejvýš 4°) a při brzdění předkloní.
- Výkon: všech 20 kol kreslí jedna instancovaná síť – volání kreslení ve vesnici 272 → 274 (kola + jejich stín),
  trojúhelníky 425 918 → 435 590 (+2,3 %). Rozpočet volání ve starších testech (kameny, altány) zvýšen z 272 na 274.
- Kompromis: kola průhledného vozidla (když zakryje kameru) se skryjí, místo aby zprůhledněla.

## 4.4.4 – detailní prostředí 4/6: domky a altány
- Nový modul `src/huts.js`. Všech 10 altánů (4 ve vesnici, 6 na Perlové laguně); původní zdi (1 625) a plošiny (323)
  beze změny, otisk rozložení světa sedí.
- Konstrukce: trámy po obvodu, vzpěry, krokve k vrcholu, spoje na hlavách a patách sloupů, prkna podlahy, čelní lišty.
- Střecha: tmavý okraj, světlejší vrchní stupeň, hřebeny po hranách, špička. Nově má strop – dřív byla zespodu
  průhledná a pod střechou bylo vidět nebe.
- Lucerna pod vrcholem střechy (nad hlavou).
- Vedle přízemních altánů lavička s košíkem (6×) a bedny se sudem (3×), kde je volné místo. Mají kolizi
  (v `sideWalls`) a stojí mimo osy průchodu altánem, takže stávající test průchodu domky dál prochází.
- Výkon: volání kreslení ve vesnici 272 → 272, trojúhelníky 421 230 → 425 918 (+1,1 %).

## 4.4.3 – oprava kolizí krystalů a čedičových věží
- Hlášeno snímkem z telefonu: opice stála uvnitř krajního krystalu na Křišťálovém hřbetu.
- Příčina: shluk tří hrotů měl kolizi jen u prostředního. Totéž čedičové věže na Sopce Křikloun. Chyba je původní.
- Oprava: 579 krajních hrotů (317 na sopce, 262 krystalů) má vlastní kolizi v nové struktuře `sideWalls`;
  původní `walls` (1 625) a otisk rozložení světa se nemění. Platí pro hráče, kameru, turisty i zvířata.
- 29 hrotů zůstalo bez kolize záměrně: stojí u sbíraného předmětu, brány, přistání nebo plošiny a zavřely by je.
- Nalezeno při opravě: turisté a zvířata se na strmém svahu mohli na okamžik zanořit do paty krystalu nebo kmene
  (až 0,31 m), protože kolize začínala až ve výšce jeho středu. Kmeny, krystaly a věže teď pro ně pokračují 2 m
  pod zem; test 1 066 scénářů: největší průnik 0,31 m → 0,004 m.
- Regresní test `krystaly.spec.js`: 81 pokusů dojít do hrotu ze čtyř směrů, 0 průchodů
  (bez opravy 84 průchodů z 89; širší běh před zkrácením testu: 0 z 269 proti 278 z 316). Druhý test: žádný předmět, brána, přistání ani postava není uvnitř nové kolize.

## 4.4.2 – detailní prostředí 3/6: kameny
- Nový modul `src/rocks.js`. Všech 1 029 kamenů: data (poloha, poloměr, výška) i kolize beze změny.
- Každý kámen je jinak natočený a má jeden ze čtyř odstínů (dřív všechny stejné a stejně otočené).
- Tmavší spodní část (kontakt se zemí), jeden až dva přilehlé úlomky (nepravidelná silueta), světlejší horní hrana.
- Podle ostrova mech, sníh, navátý písek, popel nebo námraza.
- Doplňky nepřesáhnou kolizní poloměr o víc než 20 cm (test na 400 kamenech).
- Výkon: 4 176 dílů ve stávajících dávkách – volání kreslení ve vesnici 272 → 272, trojúhelníky 413 090 → 421 230 (+2 %).

## 4.4.1 – detailní prostředí 2/6: stromy a rostliny
- Nový modul `src/vegetation.js`. Vše je ozdoba bez kolizí: počty stromů (350), zdí (1 625) a plošin (323)
  jsou stejné jako ve 4.4.0, otisk rozložení světa sedí, společný generátor náhody se nečerpá.
- Palmy (249): 3–5 kroužků na kmeni a rozšířená pata místo hladké tyče.
- Listnaté stromy (101): čtyři menší trsy a vrcholový trs v koruně (různá výška, velikost a barva), suky na kmeni.
  Kořenové náběhy a vítr v listí hra už měla – beze změny.
- Podrost na všech 9 ostrovech (dřív jen tráva kolem vesnice): 1 339 kapradin, 588 trsů květin, 361 keříků,
  barvy podle ostrova. Neroste na pěšinách, silnici, do 1,5 m od sbíraných předmětů, do 5 m od bran a přistání,
  u altánů ani ve vodě.
- Padající listí pod korunami v džungli, růžové okvětní lístky v Kvetoucím háji (56 bodů, pohyb ve vertex shaderu).
- Výkon: díly vstupují do stávajících dávek – volání kreslení ve vesnici 272 → 272 (+1 za listí, když padá),
  trojúhelníky 373 410 → 413 090 (+10,6 %).

## 4.4.0 – detailní prostředí 1/6: terén
- Nový modul `src/terrain-detail.js`. Mění jen barvy vrcholů terénu (347 136 vrcholů na 9 ostrovech);
  výšky, kolize, data světa ani společný generátor náhody se nemění.
- Barevná variabilita: velké skvrny teplejší a chladnější zeleně, drobné změny světlosti.
- Přechody materiálů: na strmých svazích prosvítá hlína (38 136 vrcholů).
- Vyšlapané pěšiny: 34 pěšin, 2 690 m. Doma z vesnice na pláž, na Gorilí horu a na oba pahorky;
  na ostatních ostrovech z místa přistání ke každé kamenné bráně a k altánům. Ve vodě a na strmém svahu mizí.
- Tmavší zemina pod stromy a u kamenů, vlhčí písek těsně u vody.
- Drobné nerovnosti: jemné zrnění barvy terénu ve stávajícím shaderu, do 75 m mizí. Žádné nové volání kreslení.
- Detail prostředí je rozdělen na šest kroků (4.4.0–4.4.5), viz `docs/ROADMAP.md`.

## 4.3.0 – grafický základ
- Nový modul `src/graphics.js`. Data světa se nemění, otisk rozložení i uložené pozice zůstávají.
- Výškový opar: vzdálené břehy, moře a údolí blednou do barvy obzoru, vrcholky zůstávají ostré. Počítá se
  ve společné mlze všech materiálů (i moře), bez dalšího průchodu kreslení. Nahrazuje dřívější opar jen na terénu.
- Světlo: teplejší slunce (+14 % jasu), chladnější a slabší světlo oblohy (−14 %) → hlubší, namodralé stíny.
- Nálady oblastí: 14 oblastí (vesnice, džungle, pláž, skály, 8 ostrovů, okolí kamenných bran, otevřené moře)
  má vlastní barvu oparu, slunce a odraženého světla od země a vlastní hustotu oparu. Přechod je plynulý
  (barva mlhy se za snímek změní nejvýš o 0,2 %), po cestování na jiný ostrov okamžitý.
- Obrysové světlo postav: jemné světlo oblohy na hranách modelů odděluje opičky od země a kmenů.
- Kontaktní stíny pod 1 379 stromy a kameny: jedna instancovaná síť, +1 volání kreslení, +13 790 trojúhelníků.
- ACES Filmic tone mapping porovnán (expozice 1,35) a NEPŘIJAT: vybělil písek a banány, posunul barvu opiček
  a neplatil by pro oblohu a moře (vlastní shadery). Hra dál kreslí bez tone mappingu.
- Nástroj `npm run snimky`: 19 referenčních záběrů ze stejných míst pro porovnání vzhledu mezi verzemi.

## 4.2.8 – kamera
- Tenké překážky (kmeny, sloupky altánů) už kameru nepřitahují skokem k hráči: rameno kamery je mine a kamera se
  jim plynule vyhne do strany. Když kmen zakrývá hráče déle než 0,35 s, kamera se před něj plynule přesune.
- Stěny, střechy, větve a terén: kamera se dívá 0,5 s dopředu podle pohybu hráče a otáčení pohledu a začne se
  přibližovat dřív, než jí překážka rameno přetne. Když to nestihne, stáhne se plynule (27 m/s), ne skokem.
- Přechod do nízkého pohledu pod střechou trvá vždy aspoň 0,7 s. Zdvih kamery nad svah je omezen na 24 m/s.
- Přepnutí pohledu (C) je plynulý přechod místo střihu (při zapnutém „omezit pohyb“ zůstává střih).
- Když by podlaha altánu zakryla nohy hráče, kamera se přiblíží.
- Největší skok kamery za snímek v testu: u stromů 16,95 m → 0,51 m, u altánů 16,85 m → 0,71 m.
- Oprava z revize: přepnutí do „Vlastních očí“ už kameru nepřenese k hráči v jediném snímku (5,9 m → nejvýš
  0,45 m za snímek); rameno se zkracuje po původním směru. Test přepínání nově pokrývá i pohled z vlastních očí.
- Oprava z revize: nová hra nebo změna režimu bez načtení stránky maže paměť chování turistů a zvířat, takže
  nikdo nepokračuje ve starém odpočinku nebo rozhovoru na místě narození. Regresní test v `chovani.spec.js`.

## 4.2.7 – chování turistů, správců a zvířat (vývoj)
- Nový modul `src/behavior.js`. Turisté se procházejí po vesnici mimo silnici, zastavují a rozhlížejí se,
  povídají si ve dvojicích tváří v tvář, odpočívají pod altánem a fotí zvířata. Po úleku pokračují v činnosti.
- Turisté ustupují jedoucímu vozidlu ke krajnici; provoz je zase plynulý (nejpomalejší vozidlo 93 → 179 m za minutu).
- Správci obcházejí čtyři body kolem stanoviště a na každém se rozhlédnou; pronásledování hráče beze změny,
  po ztrátě zájmu se vracejí na obchůzku.
- Zvířata v klidu podle druhu střídají odpočinek a toulání po území (lev a krokodýl hlavně odpočívají, hyena
  a prase jsou pořád v pohybu, krokodýl míří k vodě, gorila pozoruje hráče). Lov, útěk, zdraví a zásahy beze změny.
- Vzdálená zvířata už nestojí v kameni nebo skále. Detekce uváznutí u turistů. Paže turistů se hýbou podle činnosti.

## 4.2.6 – kolize turistů a zvířat (vývoj)
- Nový sdílený systém překážek (`src/obstacles.js`, mřížka 8 × 8 m): turisté, správci a zvířata už neprocházejí
  kmeny, sloupky altánů, zdmi, skalami, velkými kameny ani vozidly a nepřekrývají se navzájem.
- Postavy překážku obejdou (drží jednu stranu, dokud ji neminou) a pokračují k cíli; v koutě se vrátí na volné místo.
- Turisté nelezou do vody a na nízkou podlahu altánu vystoupí, místo aby v ní stáli po kolena.
- Vozidla počkají na turistu nebo zvíře před sebou (po 4 s se pomalu rozjedou) a nenajíždějí do sebe.
- Hráčovy kolize a původní data světa (`walls`, `trees`, `animals`…) se nemění; kameny jsou v novém poli `rocks`.

## 4.2.5 – oprava kamery u altánu (vývoj)
- Nízká „interiérová“ kamera platí jen pod střechou altánu (dřív až do 8,5 m a víc od středu) a ne pro hráče
  stojícího na zemi vedle podlahy – podlaha už nezakrývá polovinu postavy.
- Kolečko pod střechou nebo u stěny: když se kamera nemůže oddálit, číslo zoomu se nemění a hra napíše proč;
  přiblížení začne od skutečné vzdálenosti a je vidět hned.

## 4.2.4 – plynulý pohyb (vývoj)
- Hráč, turisté, zvířata a vozidla se vykreslují v mezipoloze mezi kroky fyziky (poloha i natočení
  nejkratší cestou). Na displejích 75–240 Hz zmizelo trhání (144 Hz: 58,2 % → 0 % opakovaných poloh).
  Fyzika dál běží v pevném kroku 60 Hz, výsledky skoků a soubojů jsou stejné.
- Po teleportu, cestě mezi ostrovy, načtení a evoluci se mezipoloha nepočítá (žádné „klouzání“).
- Turisté se otáčejí plynule a rozbíhají/zastavují postupně (dřív skokem).
- Vozidla se rozjíždějí a brzdí plynule a zastaví před hráčem dřív, než se ho dotknou.
- Diagnostika F3 (i tlačítkem v Nastavení): FPS, čas snímku, P95/P99, 1% low, kroky fyziky, čas AI,
  draw calls, trojúhelníky, aktivní NPC, rozlišení, DPR, kvalita, GPU a hardwarová akcelerace, kopírování.
- Oprava: hlavní nabídka nesmí sahat na hráče, který ještě neexistuje (zachyceno testem buildu).

## 4.2.3 – vozidla a kamera (vývoj, PR #3)
- Kolize s karoserií vozidel, zastavení před hráčem, jízda na střeše i v zatáčce, zprůhlednění.
- Zoom kolečkem ve všech pohledech, při míření, Home, uložení; oprava otočení po pauze a zachycení kurzoru.

## 4.2.2 – nasazeno
- Hudba se po výpadku sítě načte znovu; 22 automatických testů; CI na pull requestech.

## 4.2.1 – nasazeno
- Projekt s buildem (Vite): web s oddělenými soubory + offline soubor; Three.js z npm.
