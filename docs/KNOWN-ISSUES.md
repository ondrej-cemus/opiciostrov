# Známé problémy

Priorita: P0 = nejvyšší. Cílová verze podle ROADMAP.md.

| Priorita | Problém | Cílová verze | Stav |
|---|---|---|---|
| P0 | Turisté a zvířata procházejí kameny, stromy, sloupky, altány a sebe navzájem | 4.2.6 | OPRAVENO (OVĚŘENO testy) |
| P2 | Hráč dál prochází velkými dekorativními kameny (jsou nízké; kolize by mohla zablokovat trasy kampaně) | kamera/fyzika | K ROZHODNUTÍ |
| P2 | Vzdálená zvířata stála v kameni nebo skále | 4.2.7 | OPRAVENO (OVĚŘENO testem) |
| P2 | Vozidla kvůli čekání na turisty jezdila pomaleji | 4.2.7 | OPRAVENO – turisté ustupují (179 m za minutu) |
| P3 | Obcházení velkých staveb je jednoduché (podél zdi), bez plánování trasy (A*); turisté se proto drží do 9 m od svého místa | později, pokud bude potřeba | OVĚŘENO |
| P2 | Z plánu 4.2.6 megapromptu zatím chybí: čekání turistů na autobus, focení hráče z dálky, plížení a výpad tygra, výhružný postoj gorily, vlnivý pohyb hada (animace patří do 4.5.0; plížení by změnilo obtížnost) | 4.5.0 / k rozhodnutí | PLÁNOVÁNO |
| P3 | Rozhodování AI se zatím neřídí vzdáleností od hráče (zátěž je malá: AI + fyzika ≈ 0,4 ms na snímek v softwarovém testu) | 4.7.0 | NEOVĚŘENO na GPU |
| P1 | Pohyb končetin postav (animace) se mění v rytmu fyziky 60 Hz; poloha a natočení už jsou plynulé | 4.2.6 | PLÁNOVÁNO |
| P3 | Ve 3 z 22 320 poloh u altánu X 7, Z 22 zakrývá podlaha nohy hráče – přirozený zákryt (hráč stojí na nižší zemi těsně za zvýšenou podlahou) | — | PONECHÁNO |
| P2 | Na dvou úzkých plošinách (X −25,7 Z −5 a X −32 Z 29) se hráč může propadnout do plošiny | 4.2.6 | OVĚŘENO testem |
| P1 | Skoky kamery u stromů a altánů (naměřeno až 16,95 m za snímek) | 4.2.8 | OPRAVENO (OVĚŘENO testem: nejvýš 0,71 m) |
| P3 | Kmen stromu přímo mezi kamerou a hráčem zakryje hráče nejvýš na 0,35 s, pak se kamera plynule přesune před něj (stromy jsou sloučené do jednoho modelu, nejdou jednotlivě zprůhlednit) | 4.4.0 | VĚDOMÝ KOMPROMIS |
| P2 | Při rychlém vběhnutí pod střechu nebo za stěnu může kamera na pár snímků (do 0,3 s) projít překážkou, než se stáhne | — | VĚDOMÝ KOMPROMIS místo skoku |
| P3 | Na strmém srázu (ostrovy s altány na kopci) kamera ještě poskočí až o 0,71 m (14 z 64 800 snímků) | později | OVĚŘENO |
| P1 | Bez WebGL hra visí na načítací obrazovce bez vysvětlení | 4.6.0 | PLÁNOVÁNO |
| P1 | Automatika výkonu snižuje jen rozlišení (až na 49 % pixelů), úrovně kvality nejsou zapojené | 4.7.0 | PLÁNOVÁNO |
| P1 | Softwarový ovladač Windows („Microsoft Basic Render Driver“) není rozpoznán → zbytečné MSAA | 4.7.0 | NEOVĚŘENO – ověří F3 panel |
| P2 | Test kampaně v CI jednou ze tří běhů zamrzl (lokálně 4/4 prošlo) | průběžně | SLEDOVAT |
| P2 | Hvězdy svítí v noci i před korunovací (příběh tvrdí opak) | 4.3.0 | PLÁNOVÁNO |
| P2 | Logika příběhu: motiv Šera, „souboj“ vs. pomoc strážcům, přesvědčení = souboj | 5.0 | PLÁNOVÁNO |
| P2 | `user-scalable=no` brání přiblížení prsty | 4.6.0 | PLÁNOVÁNO |
| P2 | Chybí meta popis, náhled pro sdílení, favicon, PWA; Pages ukazuje `http://` (pozice vázané na adresu) | 4.6.0 | PLÁNOVÁNO |
| P3 | `game.js` 7 925 řádků – dělit do modulů postupně při práci na dané oblasti | průběžně | PLÁNOVÁNO |
| P3 | Přepočet matic všech 1 123 objektů každý snímek (statické lze zmrazit) | 4.7.0 | PLÁNOVÁNO |
| P3 | Nepoužité `inVehicle()` a proměnná `old` v `ai()` | 4.2.5 | PLÁNOVÁNO |

## Po 4.3.0

| Priorita | Problém | Stav |
|---|---|---|
| P2 | Vzhled 4.3.0 je posouzen jen ze softwarově kreslených snímků (SwiftShader); na skutečné GPU a monitoru neviděn | NEOVĚŘENO |
| P2 | Noc a zatmění s novým světlem ověřeny jen dvěma záběry vesnice | RIZIKO |
| P3 | Kontaktní stíny jsou i pod stromy stojícími ve stínu altánu nebo jiného stromu (stín se sčítá) | známý kompromis |
| P3 | Oblasti nemají nové vlastní orientační body; používají stávající stavby a terén | PLÁNOVÁNO 4.4.0 |
| P3 | Vertex ambient occlusion nezaveden – stejný účel plní kontaktní stíny (levnější, přesnější umístění) | rozhodnutí |

## Po 4.4.3

| Priorita | Problém | Stav |
|---|---|---|
| P1 | Do krajních hrotů krystalů a čedičových věží šlo vejít | OPRAVENO 4.4.3 (OVĚŘENO testem: 0 průchodů z 81; širší běh 0 z 269) |
| P3 | 29 krajních hrotů je bez kolize, protože stojí u předmětu, brány, přistání nebo plošiny | známý kompromis |
| P3 | Ostatní vícedílné ozdoby ostrovů (houby, stromy háje, kaktusy) mají dál jednu kolizi uprostřed – neprověřeno, zda do nich jde vejít | NEOVĚŘENO |

## Po 4.7.0

| Priorita | Problém | Stav |
|---|---|---|
| P1 | Úrovně grafiky a výchozí volba režimu Automaticky nejsou ověřené na žádné skutečné grafické kartě | NEOVĚŘENO |
| P2 | Regulátor míří na 60 FPS. Na displeji s 50 Hz nikdy „nepřidá“ (nedosáhne 95 % cíle), na 30 Hz bude trvale ubírat | RIZIKO |
| P2 | Změna rozlišení stínové mapy a přepočet podrostu při přepnutí úrovně může způsobit krátké zaseknutí | NEOVĚŘENO |
| P3 | Přepínač kvality byl mrtvý kód (proměnná `quality` napevno 3) | OPRAVENO 4.7.0 |
| P3 | Na Ultra se postavy kreslí do 62 m, ale simulují se jen do 52 m – vzdálenější stojí | známý kompromis |

## Po 4.8.0

| Priorita | Problém | Stav |
|---|---|---|
| P2 | Popisek místa v diagnostice říkal „u vody“ ve vesnici a „nabídka“ v pauze | OPRAVENO 4.8.0 (OVĚŘENO testem) |
| P2 | HUD podle situace je posouzen jen ze softwarově kreslených snímků; čitelnost na telefonu na slunci neviděna | NEOVĚŘENO |
| P3 | Šipka nebezpečí ukazuje jen nejbližší útočící zvíře; lidé (lovci, hlídači) ji nespouštějí | známý kompromis |
| P3 | Souboj nemá ukazatel zdraví protivníka nad jeho hlavou mimo dosavadní zobrazení – beze změny, patří do 4.5.0 | PLÁNOVÁNO |
| P3 | Na dotyku zůstává v nabídce akce slovo „Akce“ místo klávesy; ikony tlačítek přijdou s krokem rozložení na mobilu | PLÁNOVÁNO |

## Po 4.8.1

| Priorita | Problém | Stav |
|---|---|---|
| P2 | Vzhled opice je posouzen jen ze softwarově kreslených snímků; na skutečné GPU a telefonu neviděn | NEOVĚŘENO |
| P3 | Náhled používá druhý malý WebGL kontext, který po prvním otevření zůstává do zavření stránky; když ho zařízení nedovolí, volby fungují bez náhledu | známý kompromis |
| P3 | Vzhled se neukládá do zálohy v souboru ani do uložené pozice – na jiném zařízení se nastaví znovu | známý kompromis |
| P3 | Batůžek u stříbrohřbeté formy (stupeň 8) částečně zapadá do hrbu; cípy šály jsou pod batůžkem schované | známý kompromis |
| P3 | V deníku, filmových scénách a portrétech (kreslené 2D obrázky) je opice dál ve výchozím vzhledu | NEOVĚŘENO – neprocházel jsem všechny scény |

## Po 4.8.2

| Priorita | Problém | Stav |
|---|---|---|
| P1 | Šipka cíle na minimapě vedla při vedlejší výzvě k hlavnímu cíli | OPRAVENO 4.8.2 (OVĚŘENO testem) |
| P2 | Pás kompasu a nové značky jsou posouzené jen ze softwarově kreslených snímků | NEOVĚŘENO na telefonu |
| P3 | Na obrazovkách s výškou do 375 px (telefon naležato) pás kompasu není; sever je jen na minimapě | známý kompromis |
| P3 | Minimapa se dál celá překresluje každý snímek HUD; cena není změřená | NEOVĚŘENO |
| P3 | Velká mapa (Mapa souostroví) nemá sever ani měřítko | PLÁNOVÁNO (krok deník a navigace) |

## Po 4.8.3

| Priorita | Problém | Stav |
|---|---|---|
| P2 | Značka cíle v obraze není schovaná za terénem ani stavbami – ukazuje směr i přes kopec | známý kompromis (záměr: hráč má vědět kam) |
| P2 | Značka cíle může ležet pod prvky HUD při horním okraji; horních 19 % obrazu se proto nezobrazuje | známý kompromis |
| P3 | Věty „Proč“ jsou obecné podle stavu výpravy, ne psané zvlášť pro každý ostrov | PLÁNOVÁNO |
| P3 | Vzhled posouzen jen ze softwarově kreslených snímků | NEOVĚŘENO na telefonu |

## Po 4.8.4

| Priorita | Problém | Stav |
|---|---|---|
| P3 | Popisy předmětů v `src/inventory.js` jsou psané ručně podle kódu hry; při změně chování předmětu je nutné upravit i popis (test hlídá jen banán) | RIZIKO |
| P3 | Obrazovka se dál jmenuje „Inventář“, tlačítko v HUD „Batoh“ | známá nejednotnost |
| P3 | Štítek „nejnovější“ se řídí časem zařízení při uložení; po posunu hodin může označit jinou pozici | známý kompromis |

## Po 4.8.5

| Priorita | Problém | Stav |
|---|---|---|
| P2 | Přepnutí pohledu v Nastavení se nezaškrtlo | OPRAVENO 4.8.5 (OVĚŘENO testem) |
| P2 | V režimu focení nešla na dotyku měnit výška kamery ani posouvat záběr | OPRAVENO 4.8.5 (OVĚŘENO testem; na skutečném telefonu NEOVĚŘENO) |
| P3 | Režim focení nemá stažení dvěma prsty pro přiblížení; slouží k tomu tlačítka | PLÁNOVÁNO |
| P3 | Režim focení neumí změnit denní dobu ani pózu opice | PLÁNOVÁNO |
| P3 | Lišta nástrojů focení zabírá spodní střed obrazu; dá se skrýt (H / Skrýt lištu) | známý kompromis |

## Po 4.8.6

| Priorita | Problém | Stav |
|---|---|---|
| P2 | Hráč, který hru už zná, uvidí výcvik při první nové hře po aktualizaci (klíč `opiceVycvik` ještě nemá); jde přeskočit jedním klepnutím | známý kompromis |
| P3 | Výcvik neučí šplhání, surf, kluzák ani batoh – jen prvních šest základů | PLÁNOVÁNO |
| P3 | Krok „Seber banán“ neukazuje, kde nejbližší banán je | PLÁNOVÁNO |
| P3 | Výcvik posouzen jen ze softwarově kreslených snímků; ovládání dotykem na skutečném telefonu NEOVĚŘENO | NEOVĚŘENO |

## Po 4.8.7

| Priorita | Problém | Stav |
|---|---|---|
| P1 | Dotyková tlačítka byla na telefonu vysoká jen 29–42 px | OPRAVENO 4.8.7 (hlavní 40–52 px; OVĚŘENO měřením v testu, na skutečném telefonu NEOVĚŘENO) |
| P2 | Vedlejší tlačítka naležato jsou vysoká 29–33 px – méně než obvyklých 44 px; víc se na výšku nevejde | známý kompromis |
| P3 | Tlačítka nemají ikony, jen text | PLÁNOVÁNO |
| P3 | Rozmístění tlačítek si hráč nemůže upravit (velikost, levák/pravák) | PLÁNOVÁNO |
| P3 | Stránka nepoužívá viewport-fit=cover, takže na telefonech s výřezem zůstávají okraje prohlížeče – bezpečné, ale ne přes celý displej | známý kompromis |

## Po 4.9.0

| Priorita | Problém | Stav |
|---|---|---|
| P3 | Oživení má jen hráčova opice; opice a postavy ve světě nemrkají ani se nedívají | PLÁNOVÁNO |
| P3 | Vyšší formy bez ocasu (stupeň 5 a výš) nemají pohyb ocasu – ocas nemají | záměr |
| P3 | Náhled ve Vzhledu opice nemrká (stojí, jen se otáčí) | PLÁNOVÁNO |
| P3 | Posouzeno ze softwarově kreslených snímků; plynulost pohybu očí a šály v běhu na skutečném zařízení NEOVĚŘENO | NEOVĚŘENO |
| P2 | Testy: otevření hry se občas zdrželo o 45–60 s (CI u 4.8.7, lokálně u 4.9.0) | PŘÍČINA NALEZENA v 4.9.1: test před tím odkrokoval stovky softwarově kreslených snímků a zahltil GPU proces prohlížeče, takže další stránka čekala. Chyba testovacího prostředí, ne hry. Tři dotčené testy kreslení vypínají (nevyhodnocují ho) a pomocník zpoždění nad 20 s vypíše. OVĚŘENO měřením (45,7 s → viz CHANGELOG) |

## Po 4.9.1

| Priorita | Problém | Stav |
|---|---|---|
| P2 | Souboj je snazší než před 4.9.1 (útoku se dá vyhnout, kritické zásahy). O kolik, není změřeno hraním – jen ověřena pravidla | NEOVĚŘENO |
| P2 | Souboj se strážci ostrovů (vlastní obrazovka v Deníku) se nezměnil; změny platí jen pro šelmy ve světě | záměr |
| P3 | Hráčův úder dál nemá přípravu (zásah je okamžitý) – ponecháno kvůli odezvě ovládání | záměr |
| P3 | Emoce má jen hráčova opice; šelmy nemají výraz, jen postoj | PLÁNOVÁNO |
| P3 | Lev a tygr mají stejnou reakci na zásah | známý kompromis |
| P3 | Vykřičník ukazuje jen jednu šelmu, i když se chystají dvě | známý kompromis |

## Po 4.9.2

| Priorita | Problém | Stav |
|---|---|---|
| P1 | Hlava opice se při pohledu na cíl u země sklopila až o 1,95 rad (chyba z 4.9.0) | OPRAVENO 4.9.2 (OVĚŘENO testem na čtyřech snímkových frekvencích) |
| P2 | Hlavní stránku drží síť GitHub Pages až 10 minut v mezipaměti; po nasazení tak adresa bez parametru chvíli ukazuje předchozí verzi. Ověření po nasazení od 4.9.2 kontroluje i adresu bez parametru | známé chování hostingu |

## Stav po 5.0.0 – co zůstává otevřené

| Priorita | Problém | Stav |
|---|---|---|
| P1 | Verze 4.8.0–5.0.0 nikdo neviděl na skutečném telefonu ani grafické kartě | NEOVĚŘENO – potřebuje člověka |
| P1 | Zmizelá opice na telefonu (5.0.0, Mali-G615): stín je vidět, postava ne. V testech nezopakováno (pohledy, kmen před kamerou, 7,5 min náhodné hry, úprava vzhledu). Od 5.0.1 řádek „Opice“ v diagnostice | NEOVĚŘENO – příčina neznámá, čeká se na diagnostiku z dalšího výskytu |
| P1 | 5.1.0: cena zpracování obrazu (`?obraz=1–3`) na skutečné grafické kartě a telefonu není změřená; v testech jen softwarové kreslení | NEOVĚŘENO – potřebuje člověka |
| P2 | 5.1.0: režim focení kreslí bez zpracování obrazu; pod surfem je na vodě tmavší kruh od zastínění koutů; jeden soubor je o 134 kB větší | známé meze studie |
| P1 | 5.2.0: obtížnost soubojů se strážci (více sluncí, druhá fáze) nikdo nehrál; čísla jsou návrh. Zvlášť hvězdné zkoušky bez chyby s podpisem | NEOVĚŘENO – potřebuje člověka, nejlépe i dítě |
| P1 | 5.3.0: ceny staveb a síla výhod jsou odhad, nikdo je nehrál. Hráč s dohranou hrou koupí vše naráz | NEOVĚŘENO – potřebuje člověka |
| P2 | 5.3.0: staveniště je asi 55 m od místa startu, mimo náves; jinde na ostrově není volné místo pro čtyři parcely | známá mez |
| P1 | 5.4.0: hranice medailí vychází z robota, ne z člověka; u dvou původních tratí jsou odhad. Těžší svět nikdo nehrál | NEOVĚŘENO – potřebuje člověka |
| P2 | 5.4.0: denní výzva se řídí hodinami zařízení a dá se obejít jejich přestavením; nové tratě jsou jednodušší než ruční | známá mez |
| P1 | Telefon (Mali-G615): 4–23 % snímků vypadne, i když kód hry skončí včas. Vyloučeno měřením: kód hry (0–1,3 %), množství grafiky (cuká i při 22 voláních), překreslení stínů (5.4.3: 6 % → 8 %). Další podezřelý: práce prohlížeče po přepisu ukazatelů (10× za vteřinu); od 5.4.4 to diagnostika měří | NEVYŘEŠENO – čeká na diagnostiku z telefonu |
| P2 | Telefon u vody: zadrhávání změřené ve 4.7.0, po odlehčení vody ve 4.7.1 nezměřeno | NEOVĚŘENO |
| P2 | Obtížnost souboje po 4.9.1 při skutečném hraní | NEOVĚŘENO |
| P2 | `game.js` má ≈ 9 100 řádků a stovky sdílených proměnných | technický dluh |
| P3 | Zvířata nereagují na sebe navzájem ani na vozidla; emoce má jen hráčova opice | PLÁNOVÁNO |
| P3 | Prostorový zvuk mají jen zvuky šelem | PLÁNOVÁNO |
| P3 | Dvě úzké plošiny, kde se hráč propadá; 29 bočních výčnělků bez kolize | známé od 4.4.3 |
| P3 | Regulátor plynulosti cílí jen na 60 FPS | známé od 4.7.0 |
| P3 | Tlačítka na dotyku jsou jen textová; rozmístění nejde upravit | PLÁNOVÁNO |
| P2 | Testy: po testu dlouhého běhu (10 minut hry v rychlém sledu) trvá v CI zavření prohlížeče 30 s (lokálně 0,1 s) a sdílený prohlížeč po něm 4 minuty neotevřel další stránku. Test proto běží ve vlastním prohlížeči. Příčina NEZJIŠTĚNA; týká se testovacího prostředí, ve hře při běžném hraní nepozorováno | NEOVĚŘENO – sledovat |
| P2 | 5.5.0: odměny za úlomky a majáky (5 a 40 banánů) i rozmístění úlomků jsou odhady; schůdnost ověřil robot, zábavnost nikdo | po hraní | NEOVĚŘENO |
| P3 | 5.5.0: úlomky leží volně na zemi se sloupkem světla, nejsou schované; hledání může být příliš snadné nebo jednotvárné | po hraní | NEOVĚŘENO |
| P3 | 5.5.0: cena majáků a paprsku na telefonu není změřená (navíc nejvýš 1 věž, 1 lampa, 1 paprsek a 6 dílů úlomků v záběru) | po měření na telefonu | NEOVĚŘENO |
| P3 | 5.5.0: po rozsvícení všech osmi majáků nic nenásledovalo | 5.5.1 | OPRAVENO (OVĚŘENO testem) |
| P3 | 5.5.0: maják je vidět jen do 100 m (paprsek do 130 m), aby z domovské vesnice nepřidal volání kreslení; z větší dálky se neukáže | po měření na telefonu | K ROZHODNUTÍ |
| P2 | 5.5.1: limit lucerny (22–30 s) vychází z robota, který zná nejkratší cestu; člověk ji hledá podle šipky. Jestli je limit příliš přísný nebo volný, nikdo nezkoušel | po hraní | NEOVĚŘENO |
| P3 | 5.5.1: lucernu nezhasí zásah šelmy ani pád, jen voda a čas; běh je tedy hlavně o cestě | po hraní | K ROZHODNUTÍ |
| P3 | 5.5.1: loď v přístavu byla bez kolize a finále nedávalo čepici do Šatníku | 5.5.2 | OPRAVENO (OVĚŘENO testem) |
| P1 | 5.5.2: úspornější přepis ukazatelů je oprava naslepo; příčina cukání na telefonu (Mali-G615) není potvrzená | po diagnostice z telefonu | NEOVĚŘENO |
| P3 | Zkouška skutečného modelu stromu (Blender, 17 634 trojúhelníků, 1,3 MB): vypadá líp, ale 101 listnatých stromů by přidalo přes 1,7 milionu trojúhelníků; majitel cestu zamítl 26. 12. 2026 | – | UZAVŘENO, NEDĚLAT |
| P1 | Zmizelá opice (hlášeno 5.0.0 na Androidu, 5.5.2 na iPhonu): následek opraven v 5.5.3 samoopravou pózy; původ neplatného čísla neznámý, čeká na řádek „póza opravena“ z telefonu | po diagnostice z telefonu | OPRAVENO NÁSLEDEK, PŘÍČINA NEZNÁMÁ |
| P1 | 5.5.3: návrat stránky z přiblížení na iPhonu (Safari) není ověřen na skutečném zařízení | po vyzkoušení na iPhonu | NEOVĚŘENO |
| P2 | 5.5.4: celá obrazovka na iPhonu jde jen přes ikonu na ploše; uložená hra se do ní nepřenese sama | omezení iPhonu | ZNÁMÉ OMEZENÍ |
| P3 | 5.5.4: řev byl podle majitele „děsně marnej“ (síla pod 400 Hz, na telefonu neslyšitelná); nahrazen v 5.6.0 | 5.6.0 | NAHRAZENO |
| P2 | 5.6.0: nová stavba hudby a nový řev jsou ověřené jen měřením, ne poslechem | po poslechu | NEOVĚŘENO |
| P2 | Hudba: jen čtyři skutečně různé motivy na celou hru; nové skladby jsou skladatelská práce (viz docs/MUSIC.md) | k rozhodnutí | NÁVRH |
| P3 | 5.6.0: delší skladby berou dvojnásobek paměti a míchají se dvakrát déle; na telefonu neměřeno | po měření na telefonu | NEOVĚŘENO |
| P2 | „Zmizelá opice“ má dvě příčiny: neplatné číslo v póze (5.5.3, samooprava) a nechtěný pohled z očí (5.6.1, pořadí a upozornění) | 5.6.1 | OPRAVENO (OVĚŘENO testem) |
