# Známé problémy

Priorita: P0 = nejvyšší. Cílová verze podle ROADMAP.md.

| Priorita | Problém | Cílová verze | Stav |
|---|---|---|---|
| P0 | Turisté a zvířata procházejí kameny, stromy, sloupky, altány a sebe navzájem | 4.2.5 | PLÁNOVÁNO |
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
