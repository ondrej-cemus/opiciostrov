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
| P1 | Kamera může v úzké mezeře mezi podlahou altánu a okrajem střechy zakrýt nohy hráče (4 z 22 320 testovaných poloh, altán X 7, Z 22) | kamera | PLÁNOVÁNO |
| P2 | Na dvou úzkých plošinách (X −25,7 Z −5 a X −32 Z 29) se hráč může propadnout do plošiny | 4.2.6 | OVĚŘENO testem |
| P1 | Skoky kamery u stromů (hlášeno 5,18 m u X 0, Z 12,1) a u domků (až 0,47 m za snímek) | 4.2.7 | PLÁNOVÁNO |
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
