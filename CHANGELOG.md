# Čo je nové v RigTracku

Zmeny po verziách, najnovšie hore. Rovnaký zoznam (bez technických poznámok o databáze) je aj v appke
v **Nastavenia → O aplikácii → Čo je nové**.

## Čo je nové

### 14.21 – 1. 1. 2027

- **Náklady a zisk v cenovej ponuke.** Pri technike od inej firmy zadáte, koľko za ňu platíte, a appka ukáže, koľko vám
  zo zákazky ostane. Počíta bez DPH a upozorní, keď pri niektorej položke náklad chýba. Klient to neuvidí.

### 14.20 – 28. 12. 2026

- **Upratať techniku z nákupov.** V Objednávkach prejdete kúpenú techniku po jednej a potvrdíte, či ju máte, máte jej
  menej, už ju nemáte alebo nebola pre vás. Appka ukáže nákupy aj kusy, ktoré sú na dobropise. Poslednú voľbu môžete
  vrátiť späť a pokračovať môžete kedykoľvek neskôr, aj na inom zariadení.
- Technicky: migrácia 0234 (tabuľka equipment_reviews).

### 14.19 – 28. 12. 2026

- **Štítky s čiarovým kódom.** Na stránke s QR štítkami techniky a cases si prepnete QR kód alebo Čiarový kód. Appka
  krátky kód vytvorí a rovno priradí, takže ho skener hneď spozná. Hodí sa pre čítačky, ktoré QR neprečítajú.

### 14.18 – 28. 12. 2026

- **Hromadné priradenie kódov.** V Technike cez Priradiť kódy vyberiete viac druhov techniky, napríklad káblov, a čipy
  alebo čiarové kódy im priraďujete za sebou. Na ďalší druh prejdete šípkou alebo naskenovaním jeho QR štítka.
- **Technika od inej firmy v cenovej ponuke.** Do ceny pridáte aj požičanú techniku, ručne alebo z eventu. Klient
  dodávateľa v ponuke neuvidí. Keď z ponuky vytvoríte event, požičaná technika sa zapíše aj tam.
- **Oprava:** keď sa kamera nespustila, tlačidlo Odfotiť QR kód nebolo v svetlom režime vidieť.
- Technicky: migrácia 0233 (stĺpec hired v tabuľke quotes).

### 14.17 – 28. 12. 2026

- **Čiarové kódy a RFID čipy.** Ku technike, jednotlivému kusu alebo case priradíte kód či čip, ktorý už na nich je.
  Skener ho potom spozná rovnako ako QR štítok pri hľadaní, balení, presune, inventúre aj v sklade.
- **Skenovanie čítačkou.** Čítačka čiarových kódov alebo RFID, ktorá píše ako klávesnica, funguje hneď po otvorení
  skenera. Kamera číta QR aj čiarové kódy a kód môžete aj napísať. RFID čipy samotný mobil neprečíta, treba na ne čítačku.
- **Sériové čísla.** Skener nájde techniku aj podľa sériového alebo inventárneho čísla, ak ho má len jedna.
- Technicky: migrácia 0232 (tabuľka item_codes).

### 14.16 – 28. 12. 2026

- **Viac faktúr a dobropisov naraz.** Do novej objednávky pretiahnete viac PDF faktúr z Thomannu alebo celý priečinok.
  Zoznam ukáže, čo je pripravené, čo treba skontrolovať a čo už v objednávkach je. Vybrané sa uloží naraz a dobropis sa
  pripíše k svojej faktúre.
- **Dobropisy pri nákupoch.** K objednávke pridáte dobropis z PDF alebo ručne. Cena nákupu sa o vrátenú sumu zníži,
  počty v technike sa nezmenia.
- **Nebolo pre nás.** Cez Upraviť môžete celý nákup alebo jednu položku aj po mesiacoch označiť, že nebola pre firmu.
  Technika z nej odíde z evidencie, suma sa prestane rátať do nákladov a pri nákupe ostane, kto a kedy ho upravil. Omyl
  sa dá vrátiť.
- **Pre koho sa kupovalo.** Vyberiete člena firmy, firmu alebo osobu z kontaktov, prípadne napíšete meno. Firma
  z kontaktov má nákupy pre ňu aj na svojej stránke.
- **Štatistiky nákupov po rokoch:** koľko sa minulo, z ktorého obchodu najviac, koľko stála doprava, koľko sa vrátilo
  dobropismi a ušetrilo zľavami. Súhrn je aj v Štatistikách a v ročnej správe. Klik na číslo otvorí nákupy, z ktorých je.
- V zozname objednávok sa dá filtrovať podľa obchodu, dopravy, dobropisu a zľavy. Zapnuté filtre vidno aj pri zatvorenom
  paneli.
- Opravy: import faktúry už nevynechá žiadny riadok a suma sedí s dokladom na cent, aj keď je na ňom zľava. Nákup ďalších
  kusov číslovanej techniky zvýši jej počet. Na vlastnom serveri (NAS) sa už načíta knižnica na čítanie PDF.
- Databáza: migrácie 0230 a 0231.

### 14.15 – 28. 12. 2026

- **Vlastnú techniku človeka už firma nezmaže úplne.** Keď admin alebo CEO zmaže techniku či case, ktorý patrí
  členovi tímu, zmizne len z tej firmy. Vlastníkovi ostane v Mojej technike a môže si ju dať do ktorejkoľvek svojej
  firmy alebo ju sám odstrániť.
- Platí to aj pri zmene vlastníka, zmazaní karty človeka, odchode z firmy a zrušení celej firmy.
- Oprava: zrušenie vlastného účtu už nezlyhá tomu, kto do firmy pridal techniku alebo case.
- Databáza: migrácia 0229.

### 14.14 – 28. 12. 2026

- **Technika požičaná od inej firmy priamo v evente.** V evente pribudla časť Požičané od iných firiem: od koho,
  čo, koľko kusov a prípadne cena, ktorá sa pridá do nákladov eventu. Keď vlastná technika nestačí, tlačidlo pri
  upozornení chýbajúce kusy predvyplní.
- Požičané veci sú v pack liste, vo vrátení po evente, na vytlačenom hárku aj v zmluve. Po akcii si odškrtnete,
  že ste ich vrátili dodávateľovi.
- Oprava: na mobile sa už tlačidlá neprekrývajú s nadpisom sekcie.
- Databáza: migrácia 0228.

### 14.13 – 28. 12. 2026

- **Dostupnosť techniky po dňoch.** V Technike pribudlo tlačidlo Dostupnosť: tabuľka ukazuje, koľko kusov je voľných
  v jednotlivé dni (2, 4 alebo 8 týždňov) podľa eventov, výpožičiek a servisu. Chýbajúce kusy sú červené a po kliknutí
  na číslo vidno, kde technika je.
- Databáza: migrácia 0227.

### 14.12 – 28. 12. 2026

- **Zľavy za dlhší prenájom.** V Nastaveniach si firma zadá stupne, napríklad od 3 dní 10 %. Zľava sa podľa počtu dní
  sama doplní do novej výpožičky, do riadkov cenovej ponuky aj do rýchlej ponuky a dá sa prepísať. Uložené doklady
  neskoršia zmena stupňov nemení.
- **Faktúra za nevrátené veci.** Jedným tlačidlom z výpožičky alebo z návratu po akcii vznikne predvyplnená faktúra
  s údajmi odberateľa a nákupnými cenami, ak sú pri technike zadané. Z výpožičky obsahuje všetko požičané (vrátené
  z nej vymažete), z akcie len to, čo chýba. Je bez DPH ako náhrada škody – overte si to s účtovníkom.
- Oprava: cenová ponuka sa na mobile už neroztiahne do strán.
- Databáza: migrácia 0226.

### 14.11 – 23. 12. 2026

- **Výber jazyka pri prvom otvorení.** Kto ešte nie je prihlásený a jazyk si nevybral, toho sa appka najprv opýta,
  či ju chce po slovensky alebo po anglicky. Voľba sa pamätá v prehliadači (aj keď niekto odmietne nepovinné
  ukladanie) a po prihlásení sa zapíše do účtu. Na stránkach na odkaz pre klientov sa nepýta.

### 14.10 – 23. 12. 2026

- **Anglické ukážky.** Anglická úvodná stránka a anglický README ukazujú snímky appky po anglicky, s ukážkovými
  údajmi.
- Oprava: **DJ hranie v mesačnom kalendári** sa v prvý deň ukazovalo dvakrát a v ďalších dňoch ako bežný event.
  Teraz je v každom dni raz, vo farbe DJ hraní.
- Oprava: v anglickej verzii sa prekladajú aj dosky v kalkulačke pódia, typy zariadení v synoptike, publikum na
  stage pláne, číslovanie políc a niekoľko ďalších popisov.

### 14.9 – 23. 12. 2026

- Oprava: **Ochrana pred zahltením.** Opakované odoslanie tej istej odpovede na pozvánku už neposiela ďalšie
  upozornenia, na jednu pozvánku ich príde najviac 10 a hlásení chýb sa dá odoslať najviac 10 za hodinu.
- Databáza: migrácia 0225. Spresnené blokovanie pri hádaní hesiel platí po novom nasadení funkcie `login`.

### 14.8 – 23. 12. 2026

- Oprava: **Prísnejšie prístupy medzi firmami.** Vlastnú techniku si do ďalšej firmy pripojí naozaj len jej majiteľ a
  kartu s kontom človeka založí správca len pre člena svojej firmy.
- Oprava: **Po odchode z firmy** už človek nevidí ani nemení svoju bývalú kartu a jeho profil ani zmeny jeho techniky
  sa medzi firmami ďalej neprenášajú.
- Databáza: migrácia 0224. Kto aktualizuje súborom `supabase/update-all.sql`, nech ho spustí znova – staršia verzia
  súboru pri migrácii vracala staré pravidlá (aj vynútenie dvojfaktorového overenia).

### 14.7 – 23. 12. 2026

- **Len to, čo máte voľné**: v input liste sa nedá vybrať mikrofón ani stojan, ktorého všetky kusy sú už použité.
  V tabuľke sa nadpočetné políčka zvýraznia červenou a list sa s nimi neuloží; požičaný mikrofón sa dá dopísať textom.
- **Druh stojana**: pri technike typu „Stojan na mikrofón“ vyberiete vysoký, nízky alebo klipsu. Keď nízky stojan
  nemáte, v input liste ho nepôjde vybrať. Firma bez zapísaných stojanov obmedzená nie je.

### 14.6 – 23. 12. 2026

- **Input list ako tabuľka**: tlačidlo **Upraviť ako tabuľku** otvorí všetky kanály naraz – píše sa priamo do políčok,
  Enter a šípky skáču ako v Exceli a všetko sa uloží jedným tlačidlom. Rovnako sa dajú upraviť výstupy a DMX patch.
- **Vkladanie z Excelu a Google tabuliek**: skopírované bunky sa vložia cez Ctrl+V. Riadok s nadpismi stĺpcov
  (napríklad Ch, Instrument, Mic) sa rozpozná a mikrofóny aj svetlá z vašej techniky sa priradia podľa názvu.
- **Veľkosť podľa pultu**: v tabuľke si vyberiete pult zo svojej techniky alebo počet kanálov a otvorí sa toľko
  riadkov. Pult pridaný k akcii sa vyberie sám a prázdne riadky sa neukladajú.
- **Mikrofón, ktorý nemáte v technike** (požičaný, kapelový), sa dá napísať textom a ukáže sa v zozname, pri tlači,
  v CSV aj na zdieľanej stránke.
- Databáza: migrácia 0223.

### 14.5 – 23. 12. 2026

- **Angličtina v celej appke**: preložené sú aj texty, ktoré v anglickej verzii ostávali po slovensky – hlásenia,
  vety poskladané z viacerých častí, dni a mesiace, výpis odmien, predaná technika a zoznam presetov.
- **Stránky na odkaz podľa jazyka príjemcu**: zdieľaný podklad (stage plán, input list, HF plán…) a dopyt na prenájom
  pre dodávateľa sa ukážu po anglicky, keď má príjemca prehliadač v angličtine. Ponuky, zmluvy, faktúry a ďalšie
  dokumenty na tlač ostávajú po slovensky.
- **Anglický popis projektu** na GitHube, slovenský je v README.sk.md.

### 14.4 – 22. 12. 2026

- **Vianočný pozdrav**: od 20. do 26. decembra appka po otvorení popraje pekné sviatky. Ukáže sa raz za Vianoce
  na každom zariadení, každý rok znova.

### 14.3 – 22. 12. 2026

- **Úprava viacerých položiek techniky naraz**: tlačidlo **Upraviť viac naraz** v Technike pridá zaškrtávacie
  políčka a označeným položkám zmeníte kategóriu, umiestnenie alebo vlastníka v jednom kroku. Spolu s filtrom sa dá
  označiť napríklad všetko z jedného skladu.
- **Ďalší ročník akcie bez šablóny**: keď nový event pomenujete ako ten minulý, stačí zaškrtnúť a po uložení sa
  k nemu pridá technika aj posádka z minula.

### 14.2 – 22. 12. 2026

- **Na mobile menej miesta hore**: z upozornení (profil, zariadenia, dvojfaktorové prihlásenie) je vidno len nadpis a
  podrobnosti sú po ťuknutí, takže obsah stránky začína vyššie.
- **Po kliknutí na odkaz sa stránka otvorí od začiatku**, nie odrolovaná tam, kde ste boli na predošlej. Tlačidlo späť
  sa správa ako doteraz.

### 14.1 – 22. 12. 2026

- **Klik na číslo v štatistikách ukáže práve to**: **Káble** otvoria Techniku len s káblami, „Kusov techniky (bez
  káblov)“ bez nich, „V servise“ len to v servise, „Prázdne cases“ len prázdne a „Moje úlohy po termíne“ len zmeškané
  úlohy. Na stránke Štatistiky sa dá kliknúť aj na stav, kategóriu, konektor kábla alebo konkrétnu techniku.
- **Filtre v Technike nezakrývajú zoznam**: panel s filtrami ostáva zavretý a zapnuté filtre vidno ako štítky, ktoré
  zrušíte jedným ťuknutím.
- **Nové filtre**: „Technika bez káblov“ a pri kábloch **Konektor**. Pri filtrovaní je pod nadpisom aj súčet kusov, pri
  kábloch aj metrov.

### 14.0 – 21. 12. 2026

- **Export pre Shure Wireless Workbench**: v HF pláne tlačidlo **WWB** stiahne frekvencie v textovom súbore, ktorý vo
  WWB naimportujete do Inclusion Group. Názvy kanálov tento import neprenáša.
- **Databáza techniky**: doplnené váhy pri Shure SM58 a Beta 58A a pribudli reproboxy QSC K12.2 a KS118.
- **Zásady ochrany súkromia** uvádzajú, že šifrované denné zálohy databázy sa uchovávajú 14 dní na GitHube.

### 13.19 – 21. 12. 2026

- **Komu ukázať odkazy na recenzie**: v Nastaveniach → Hodnotenie od klientov si admin vyberie, či odkazy na Google,
  Facebook a web uvidí **každý klient** (predvolene), alebo len ten, kto dal **4–5 hviezdičiek**. Google zakazuje
  cielene žiadať recenzie len od spokojných klientov.
- **Klientske stránky aj po anglicky**: stránka hodnotenia, pozvánka do posádky a prehľad pre klienta sa zobrazia po
  anglicky, ak má klient anglický prehliadač. Ponuky a zmluvy zostávajú po slovensky.
- **Meno a kontakt klienta sa mažú**: najneskôr 24 mesiacov po hodnotení sa automaticky vymažú meno, firma a kontakt
  vrátane upozornení; hviezdičky a text ostanú.
- Oprava: ak je v prehliadači prihlásený používateľ a otvorí klientský odkaz (napr. hodnotenie), stránka sa už nezasekne
  na „Načítavam…“.
- Databáza: migrácie 0220 a 0221.

### 13.18 – 21. 12. 2026

- **Zmazať hodnotenie od klienta**: admin (aj CEO) má pri evente v karte hodnotenia tlačidlo **Zmazať hodnotenie**.
  Zmaže sa natrvalo, starý odkaz prestane platiť a klientovi sa dá poslať nový. V histórii ostane, kto ho zmazal.
- **Klient si hodnotenie upraví** cez ten istý odkaz do 30 dní. Pri evente je potom „upravené“ s dátumom a tým, čo
  upravujú eventy, príde upozornenie. Firma text klienta prepísať nevie.
- **Kto hodnotil**: klient pri hodnotení napíše meno, e-mail alebo telefón a nepovinne firmu. Meno a firma sú pri
  hodnotení, kontakt vidia len tí, čo upravujú eventy.
- **Recenzia aj inde**: po odoslaní klient uvidí, že recenziu môže nechať aj na Google, Facebooku alebo vašom webe (len
  to, čo máte nastavené) – napíše novú, alebo svoj text skopíruje tlačidlom **Kopírovať text**.
- **Bezpečnosť**: odkaz na hodnotenie už z databázy neprečíta každý, kto vidí eventy, len ten, kto ich upravuje. Zásady
  ochrany osobných údajov sú doplnené.
- Databáza: migrácia 0219.

### 13.17 – 13. 12. 2026

- **Technika s DHCP sa pri prideľovaní IP vynechá**: zariadenie, ktoré má nastavené DHCP (v úprave techniky „DHCP“),
  pevnú adresu nedostane – adresu mu pridelí router. V návrhu sa dá pri každom kuse zaškrtnúť **DHCP** a uložením sa
  technika tak označí namiesto pridelenia IP.

### 13.16 – 13. 12. 2026

- **Demo doplnené o novinky 12.18–13.15**: ukážková firma má svetlo s dvoma počítadlami hodín a odčítaniami, sledovaný
  firmvér s kusom pozadu, MAC a IP pri technike s vlastnými pravidlami siete, pravidlá ukladania case a poradie
  nakladania, zostavu pultu X32 so stageboxom, rozpisku elektriny (Socapex na strechu, antoník pri réžii) a vec, ktorá
  na minulej akcii nešla a čaká na kontrolu. Existujúce ukážkové firmy sa doplnili samé.
- **Upozornenie na DHCP v pravidlách IP**: keď sa rozsah pravidla prekrýva s adresami, ktoré rozdáva router, pravidlá
  siete to povedia – tie adresy sa pri prideľovaní preskakujú.
- Databáza: migrácia 0218 (demo).

### 13.15 – 13. 12. 2026

- **Prideliť IP podľa pravidiel** (Siete → IP tabuľka): technika bez IP dostane prvú voľnú adresu z rozsahu svojho druhu
  – predvolene pulty .10–.19, zvuk .20–.49, bezdrôty .50–.69, DJ .70–.89, ostatné .90–.99, svetlo .100–.199, video
  .200–.229, IT .230–.249. Obsadené adresy, router a rozsah DHCP sa vynechajú, existujúce IP sa nemenia a uloží sa až
  po potvrdení návrhu.
- **Pravidlá siete**: firma si pri každej sieti upraví rozsahy, druh techniky a slová v názve (napr. pult|mix); bez
  nastavenia platia predvolené.
- Databáza: migrácia 0217 (pravidlá pri sieti).

### 13.14 – 13. 12. 2026

- **Sériové číslo zo štítku**: tlačidlo pri sériovom čísle techniky aj pri každom kuse odfotí štítok a doplní hodnotu
  za „S/N“, „Serial No.“ či „Sériové číslo“ (alebo z čiarového kódu). Bez popisu na štítku nehádame.
- **Hodiny z fotky displeja**: pri odčítaní počítadla odfotíte displej (napr. „Lamp hours 1234“) a RigTrack ponúkne nájdené
  čísla – vybrať treba vždy ručne. Nižší stav ako posledný zostane upozornený ako doteraz.
- Čítanie fotky beží celé v zariadení, fotka sa nikam neposiela ani neukladá. Segmentové LED displeje sa čítajú horšie.

### 13.13 – 13. 12. 2026

- **Čo nešlo na akcii** (akcia → Technika): po akcii označíte vec, ktorá nefungovala, ako mala – aj konkrétny kus
  a čo sa dialo (napr. svetlo po hodine zhaslo). Ponúkne sa technika z akcie, označiť môže ktokoľvek z firmy.
- **Kontrola na sklade**: pri technike sa ukáže upozornenie a v Technike tlačidlo „Na kontrolu po akciách“ so zoznamom
  po akciách. Sklad zapíše, čo zistil, a zvolí „Funguje“ (záznam sa uzavrie) alebo „Do servisu“ (pokračuje ako žiadosť
  o servis). Na akcii vidno, čo čaká na kontrolu, čo je skontrolované a čo je v servise.
- Databáza: migrácia 0216 (odkaz žiadosti o servis na akciu, kontrolu môže robiť aj ten, kto upravuje techniku).

### 13.12 – 13. 12. 2026

- **MAC zo štítku**: tlačidlo „MAC zo štítku“ pri technike, pri zariadeniach členov aj hostí odfotí štítok a nájde na ňom
  MAC adresu (aj z čiarového kódu, kde to prehliadač vie). Pri viacerých adresách (Wi-Fi a LAN) ponúkne výber. Text sa
  číta priamo v zariadení – fotka sa nikam neposiela ani neukladá.
- **MAC zo zoznamu routera** (Siete → IP / MAC): vložte zoznam pripojených zariadení z routera alebo výpis `arp -a`
  a RigTrack ponúkne MAC k technike podľa IP alebo názvu. Zariadenia členov a hostí spozná a technike ich nepriradí.
- **Návod, kde nájsť MAC**, pri pridaní zariadenia rovno pre systém, na ktorom je appka otvorená (iPhone, Android,
  Windows, Mac), aj s tým, ako pre sieť akcie vypnúť súkromnú (náhodnú) adresu. Druh a názov zariadenia sa predvyplnia.

### 13.11 – 13. 12. 2026

- **Čistejší vzhľad**: stránka O aplikácii bez rady kariet s ikonami – krátke body a zoznam funkcií sú oddelené
  čiarami. Na úvodnej stránke zmizlo číslovanie skupín funkcií a šípka na tlačidle.
- Farebné pruhy na ľavom okraji nahradila farba ikony, bodka alebo podfarbenie: kalendár, úlohy, import techniky
  k eventu, výber techniky do racku a prekážky v nákladnom priestore vozidla.
- Ikony iskričiek nahradili ikony podľa významu (novinky, navrhnutie frekvencií, doplnenie údajov).

### 13.10 – 4. 12. 2026

- **Firmvér techniky** (Technika → Firmvér): sledované modely s najnovšou verziou a stránkou výrobcu, verzia
  firmvéru pri položke alebo po kusoch, koľko kusov je pozadu a tlačidlo „Všetky kusy na …“. Verzia aj v detaile techniky.
- **Týždenná kontrola stránky výrobcu**: RigTrack stránku pozrie raz za týždeň (alebo hneď tlačidlom), pri vyššom čísle
  verzie pošle upozornenie a navrhne ju – potvrdí ju človek. Len https stránky známych výrobcov.
- Stránky, ktoré sa načítavajú cez JavaScript alebo automatické čítanie blokujú, sa neobchádzajú – pri nich RigTrack
  raz za mesiac pripomenie ručnú kontrolu.

### 13.9.1 – 4. 12. 2026

- **Vyťaženie na štítku rozpisky**: pod fázami je celkový odber štítku v kW a najviac zaťažená fáza v ampéroch aj
  percentách (napr. „Spolu 10,0 kW · najviac na fáze L1: 17,4 A (54 %)“). Súhrn pri mieste v Elektrike ukazuje aj kW.

### 13.9 – 4. 12. 2026

- **Antoník v rozpiskách rozvodu**: malý rozvádzač s prívodom **CEE 16 / 32 / 63 A** a **3, 6, 9 alebo 12 zásuvkami
  230 V 16 A**. Fáza sa nepreťaží nad prívod (pri CEE 16 A najviac 80 % zo 16 A na fázu) – keď sa zaplní, pridá sa ďalší
  antoník. Štítok „Antoník 1, 2…“ s prívodom, fázami a čo je v ktorej zásuvke.

### 13.8.1 – 4. 12. 2026

- **Harting 16-pin** v rozpiskách rozvodu: 6 okruhov po 16 A ako Socapex, štítky „Harting 1, 2…“.

### 13.8 – 4. 12. 2026

- **Rozpisky rozvodu elektriny**: pri mieste v Elektrike eventu (strecha, rampy…) sa volí rozvod – **Socapex** (6
  okruhov po 16 A), **230 V zásuvky 16 A** alebo **400 V CEE 16 / 32 / 63 A** – a nepovinné označenie rozvádzača.
  RigTrack rozdelí svetlá na okruhy a fázy sám: od najväčšieho odberu na najmenej zaťaženú fázu, okruh najviac do 80 %.
- **Štítky na tlač / PDF**: pre každý Socapex, rozbočku alebo CEE zásuvku štítok s fázami L1–L3 (percentá zaťaženia),
  okruhmi (fáza, ampéry z 16 A, percentá) a čo je v ktorom okruhu („2× Ukážkový wash“), voľné okruhy označené.
- Upozornenie na svetlo, ktoré sa nezmestí do jedného okruhu, a zoznam svetiel cez externý dimmer.
- Sekcia Elektrika je celá aj po anglicky.

### 13.7 – 4. 12. 2026

- **Zálohy databázy každý deň**: šifrovaná záloha (role, schéma, dáta) sa robí denne namiesto raz týždenne a drží sa
  14 dní – 14 bodov obnovy namiesto 4.
- Záloha sa po vytvorení skontroluje (dáta firiem, techniky, eventov a cases, schéma, veľkosť) – prázdna alebo
  neúplná záloha skončí chybou, nie „úspechom“. Supabase CLI má pevnú verziu.

### 13.6 – 4. 12. 2026

- **Nákres zapojenia pultu a patch sheet**: tlač input listu (aj PDF) má po uložení zostavy pultu X32 / M32 novú
  časť **Zapojenie pultu a stageboxov** – nákres pult ↔ stageboxy na AES50 A/B (Cat5e STP), pri Ultranete osobné mixy
  P16, a pri každom zariadení počet použitých vstupov a výstupov.
- Pod nákresom **patch sheet** pre pult a každý stagebox: ktorý vstup je ktorý kanál (s 48V) a čo ide z ktorého
  výstupu – stereo výstup ako L a R. Na tlač sa dostanete aj priamo zo „Zostava pultu“.

### 13.5 – 4. 12. 2026

- **Rýchlejšie prvé načítanie**: pri otvorení appky sa sťahuje o približne 16 % menej (z 378 na 319 kB). Časť Reactu
  potrebná len na PDF export HF plánu a synoptiky sa už nesťahuje hneď, ale až pri exporte.

### 13.4 – 4. 12. 2026

- **Návrat v pláne nakladania**: v sekcii Nakladanie sa prepína **Cesta na event** / **Návrat**. Pri návrate sa pri
  každom kuse odškrtáva „vrátené“ (pri vozidle „Vrátené X z Y“) – sú to tie isté odškrtnutia ako vo fáze Návrat v pack
  liste.
- Upozornenie **„Na event sa naložilo, ale ešte sa nevrátilo“** so zoznamom kusov a vozidlom, v ktorom išli – aby na
  mieste nič neostalo.

### 13.3 – 2. 12. 2026

- **Zdieľanie plánu nakladania**: v sekcii Nakladanie je „Uložiť verziu na zdieľanie“ a pod ňou odkaz pre šoféra
  alebo posádku (rovnako ako pri harmonograme či stage pláne – príjemca, platnosť, zrušenie, kto a kedy otvoril).
  Príjemca bez prihlásenia vidí každé vozidlo s nákresom zhora a z boku, poradie nakladania s miestom („pri dverách“,
  „pri kabíne“) a čo sa nezmestilo. Tlačidlom **Tlačiť / PDF** si ho vytlačí alebo uloží ako PDF.
- Uložiť verziu môže len ten, kto upravuje eventy; server snímku prečistí a obmedzí jej veľkosť.
- Migrácia `0214_loading_shares.sql`.

### 13.2 – 2. 12. 2026

- **Pravidlá ukladania pri case**: v úprave case pribudlo „Pri nakladaní do auta“ – **Nič navrch** (krehké, šikmé
  veko), **Len na podlahu** (ťažký, na kolieskach) a **Neotáčať** (ostane natočený, ako sú zapísané rozmery). Plán
  nakladania ich dodrží; pri „Upraviť všetky naraz“ sa prenesú na celú sadu.
- **Odškrtávanie v poradí nakladania**: pri každom kuse v pláne je políčko „naložené“ a pri vozidle „Naložené X z Y“.
  Sú to tie isté odškrtnutia ako v pack liste vo fáze Nakladanie – vidí ich celý tím a odškrtnúť môže posádka eventu.
- Migrácia `0213_case_load_rules.sql`.

### 13.1 – 2. 12. 2026

- **Zostava pultu X32 / M32**: v input liste pribudlo tlačidlo **Zostava pultu** – model pultu (X32, Compact, Producer,
  Rack, Core, M32 Live, M32R, M32C), stageboxy na AES50 A a B (S16, SD16, DL16, S32, DL32) s menom ako v stĺpci
  Stagebox a osobné mixy P16. Zostava sa ukladá k eventu pre celý tím.
- **Routing vstupov**: zo stageboxu a čísla vstupu v input liste sa vypočíta routing vstupov pultu (4 bloky po 8) aj
  zdroj každého kanála; phantom ide na predzosilňovač stageboxu, kde mikrofón naozaj je.
- **Zásuvky výstupov**: každý výstup z output listu sa dá dať na výstup pultu alebo stageboxu (stereo na dve).
  Scéna dostane zdroje výstupov (Mix, Main, Matrix) a routing AES50 – stagebox využije voľný blok výstupov pultu
  alebo slotov P16 (tie sa nechajú, ak sú zapojené osobné mixy).
- Pred stiahnutím scény je vidno výsledný routing, zmenené riadky a varovania (obsadená zásuvka, vstup mimo rozsahu,
  neznámy mix). Formát overený na scénach z pultov X32 aj M32.
- Migrácia `0212_event_console_setups.sql`.

### 13.0 – 2. 12. 2026

- **Poradie nakladania pre celý tím**: pri každom case a technike na evente sa dá zvoliť **Pri dverách** (naloží sa
  posledné a na mieste alebo na ďalšom evente sa vyloží prvé – napr. pódium či hliník), **Pri kabíne** (vyloží sa
  posledné) alebo Hocikde. Voľby sa ukladajú k eventu, vidí ich celá posádka a meniť ich môže, kto upravuje eventy.
- **Pevné vozidlo**: kus sa dá priradiť ku konkrétnemu vozidlu; ak sa doň nezmestí, plán to povie, namiesto aby ho
  presunul inam. Aj výber vozidiel, s ktorými sa počíta, sa ukladá pre tím.
- **Pohľad z boku** popri 3D a pohľade zhora a **pruh využitia nosnosti** pri každom vozidle.
- V zozname poradia je pri kuse značka „Pri dverách“ / „Pri kabíne“ a „pevné vozidlo“.
- Migrácia `0211_event_loading_prefs.sql` (dovtedy sa voľby neukladajú; staršie „vykladá sa najskôr“ z prehliadača sa
  prevezme ako „Pri dverách“).

### 12.19.1 – 2. 12. 2026

- **Nedokončené overenie svieti na červeno**: kto pri termíne vozidla klikne na **Overiť**, ale nepotvrdí ho tlačidlom
  **Overené**, uvidí pri termíne červené upozornenie „Overenie nie je dokončené“. Vydrží aj po obnovení stránky a zmizne
  až po potvrdení dátumu. Rovnaké upozornenie so zoznamom takých termínov je aj na Prehľade.

### 12.19 – 2. 12. 2026

- **Overenie termínov vozidla**: pri STK, emisnej kontrole a PZP tlačidlo **Overiť** otvorí overenie na stkonline.sk
  rovno s EČV vozidla, pri diaľničnej známke kontrolu na eznamka.sk (EČV sa skopíruje, stačí ho vložiť). Stránky majú
  CAPTCHA a nemajú verejné API, preto overuje človek.
- Po overení **Overené** potvrdí dátum platnosti a pri termíne sa malým ukáže „overené 2. 12. 2026 · meno“. Kto a kedy
  overil, zapíše server; po ručnej zmene dátumu je termín znova neoverený. Nezadané termíny sa dajú doplniť priamo
  po overení.
- Migrácia `0210_vehicle_deadline_checks.sql`.

### 12.18 – 1. 12. 2026

- **Viac počítadiel hodín pri každej technike** (svetlo, zvuk aj iná): v úprave techniky sa dá pomenovať hlavné
  počítadlo (napr. Beh hlavy) a tlačidlom **Pridať kolónku** doplniť ďalšie (napr. Výbojka). Zosilňovač alebo svetlo
  s jedným počítadlom má len jednu kolónku.
- **Odčítanie všetkých počítadiel naraz**: každé má svoju kolónku s posledným stavom, prázdne sa preskočia a novú
  kolónku pridáte aj priamo pri odčítaní. Rovnako pri Odčítať hodiny všetkým. Odčítania sa uložia všetky, alebo žiadne.
- Pri evidencii po kusoch vidno posledný stav každého počítadla pri každom kuse, graf sa dá prepnúť na iné počítadlo.

### 12.17 – 28. 11. 2026

- **Káble z rackov v pack liste akcie**: pod technikou je súhrn káblov zo všetkých rackov akcie podľa typu a dĺžky
  (napr. 6× speakON NL4 1 m), aby sa pri nakladaní nezabudli. Šablóny sa nepočítajú.
- Káble sa dajú odškrtnúť; odškrtnutie sa pamätá v danom zariadení (káble nemajú vlastné kusy v sklade).

### 12.16 – 27. 11. 2026

- **Zdieľaný rack ukazuje aj káble**: príjemca odkazu vidí zoznam prepojení (odkiaľ, kam, typ kábla, dĺžka, popis)
  a súhrn na balenie (napr. 4× speakON NL4 1 m) z poslednej uloženej verzie.
- Názvy portov (Vstup, Výstup, Zásuvka, Anténa, Sieť…) sú v anglickom rozhraní po anglicky.
- Migrácia `0209_shared_rack_links.sql`.

### 12.15 – 27. 11. 2026

- **Zapojiť automaticky** v editore racku: voľné porty sa pospájajú podľa bežnej praxe – napájanie každého
  zariadenia do najbližšej zásuvky PDU / rozvádzača, anténny rozbočovač do HF prijímačov (A do A, B do B), in-ear
  vysielače do kombinéra, prijímače do vstupov mixu / stageboxu, mix / stagebox do procesora a procesor do
  zosilňovačov (bez procesora rovno do zosilňovačov), zvyšné výstupy do in-ear a sieť do switchu.
- Hotové prepojenia ostanú, pridajú sa len nové; počet sa ukáže a Späť ich vráti naraz.

### 12.14 – 27. 11. 2026

- **Prepojenia a káble v racku**: pri vybranom zariadení časť Prepojenia – vyberiete jeho port a ponúknu sa len
  voľné porty iných zariadení, ktoré sa dajú spojiť (výstup do vstupu, napájanie do zásuvky, anténa do antény…).
  Typ kábla (XLR, speakON NL4, napájací, sieťový, BNC, DMX, video) a dĺžka podľa vzdialenosti v U sa doplnia samé,
  dajú sa zmeniť, aj s popisom.
- **Káble nakreslené zozadu** farebne podľa typu, v detaile racku zoznam káblov a súhrn na balenie
  (napr. 4× speakON NL4 1 m). V PDF racku sú káble so súhrnom tiež.
- Prepojenia sa ukladajú spolu s osadením (jedna verzia, Späť / Znova vracia aj káble), kópia racku do akcie
  a šablóny ich berie so sebou. Odobratie zariadenia zruší aj jeho káble.
- Migrácia `0208_rack_links.sql`.

### 12.13 – 27. 11. 2026

- **Prístroje v racku nakreslené**: predný aj zadný panel podľa druhu – zosilňovače s mriežkou, LED a displejom,
  zozadu ventilátory, speakON, XLR, etherCON a powerCON; HF prijímače a in-ear vysielače s displejmi podľa počtu
  kanálov a anténami BNC; stageboxy s radmi XLR; procesory, mixy, anténne rozbočovače, nabíjačky, napájanie,
  switche a DMX prevodníky. Doplnky tiež (záslepka, mriežka, police, patch panel, PDU so zásuvkami, šuplík, lampa).
- **Pohľad zozadu ukáže aj zadné panely** prístrojov osadených spredu (zrkadlovo), pod tým, čo je osadené zozadu.
- V PDF racku sú kresby panelov svetlo pod názvom, aby ostal čitateľný aj čiernobielo.

### 12.12 – 27. 11. 2026

- **Knižnica prístrojov v editore racku**: karta Knižnica s kategóriami (stageboxy, mixy, zosilňovače, procesory,
  HF prijímače, in-ear vysielače, antény a rozbočovače, nabíjačky, napájanie, sieť, video, svetlo), výberom výrobcu
  a vyhľadávaním. Navrchu Môj materiál (technika firmy), pod ním modely z databázy techniky.
- **Údaje do racku v databáze techniky**: bežné zosilňovače, HF prijímače, in-ear vysielače, stageboxy, procesory,
  rackové mixy, anténne rozbočovače, nabíjačky, rozvádzače, switche a DMX prevodníky majú výšku v U, šírku,
  hmotnosť, príkon a hĺbku podľa výrobcov (neoverené – v zozname je to vidieť).
- Technika firmy bez zadanej výšky v U, hmotnosti alebo príkonu ich v racku vezme z rovnakého modelu v databáze –
  zadané pri technike majú prednosť.

### 12.11 – 26. 11. 2026

- **Súhrn racku hore**: v editore aj v detaile racku štyri čísla – prístroje (a koľko doplnkov), obsadené U
  z celkovej výšky, hmotnosť s obsahom a koľko prístrojov nemá zadanú hmotnosť, príkon vo W a prúd v A pri 230 V.
- Prúd pri 230 V je aj v súhrne v PDF racku.

### 12.10.3 – 26. 11. 2026

- **Cases a racky na jednej stránke**: bez prepínača – racky 19" sú v Cases a racks hneď pod zoznamom cases
  s tlačidlom Nový rack. Návrat z racku vráti stránku na racky.

### 12.10.2 – 26. 11. 2026

- **Cases a racky spolu**: v menu je jedna položka Cases a racks. Na jej stránke sa prepína medzi Cases a Racky 19";
  položka ostáva zvýraznená aj v rackoch. Kto vidí len racky, dostane sa k nim tou istou položkou.

### 12.10.1 – 26. 11. 2026

- **2FA v autentifikátore ako RigTrack**: pri zapnutí dvojfaktorového prihlásenia sa účet v aplikácii
  (Google Authenticator, Microsoft Authenticator…) uloží pod názvom RigTrack namiesto adresy stránky.
  Už pridaný účet sa dá premenovať priamo v autentifikátore alebo 2FA vypnúť a znova zapnúť.

### 12.10 – 26. 11. 2026

- **Zobraziť heslo**: pri prihlásení, vytvorení účtu a zmene hesla je v poli s heslom ikona oka – ukáže napísané
  heslo a druhým kliknutím ho znova skryje.
- **Nová úvodná stránka**: krátky nadpis so stage plánom, funkcie v štyroch skupinách (sklad a technika, akcie,
  podklady k akcii, firma), väčšie ukážky synoptiky a HF plánu a postup v troch krokoch.
- **Prepísané README** a všetky snímky obrazovky nanovo z ukážkovej firmy v novom vzhľade.

### 12.9 – 26. 11. 2026

- **Pokojnejší vzhľad**: neutrálna grafitová škála farieb vo svetlom aj tmavom režime – tmavý režim už nemá modrý nádych,
  hlavné tlačidlá sú v tmavom režime svetlé a jantárová farba zostala na výbere, odkazoch a dôležitých veciach.
  Svetlý jantár v texte je tmavší, aby bol dobre čitateľný.
- Písmo v rozhraní polotučné namiesto tučného; popisky skupín (zoznam techniky, oprávnenia, novinky, harmonogram)
  bez veľkých písmen a riedenia. Tlačové dokumenty (faktúry, zmluvy, tlače) ostávajú bez zmeny.
- Úvodná stránka: funkcie ako prehľadný zoznam v dvoch stĺpcoch namiesto mriežky kartičiek, bez zvýraznených častí nadpisu.
- Ukazovatele priebehu (balenie, rozpočet ponuky) sa posúvajú plynulejšie aj na slabších telefónoch.

### 12.8.5 – 26. 11. 2026

- Oprava: keď sa po novej verzii stránka sama obnovuje, už sa neukáže „Niečo sa pokazilo“ ani sa neuloží falošné
  hlásenie chyby (napr. pri otvorení Novinky v Safari) – namiesto toho „Načítavam novú verziu RigTracku…“.

### 12.8.4 – 24. 11. 2026

- **Káble kúpené hotové**: pri „Kto káble vyrobil“ nová voľba „Kúpené hotové“ – v detaile sa ukáže „kúpené hotové“
  a do štatistiky „kto spravil najviac káblov“ sa nerátajú.
- „Upozorniť, keď ostane (ks)“ sa pýta len pri spotrebnom materiáli (druh alebo kategória označená ako spotrebná);
  ak je hranica už vyplnená, pole ostane.
- Oprava: po nahratí alebo zmazaní fotky techniky sa hneď obnoví aj zoznam a upozornenie „Doplňte údaje k technike“
  (predtým ešte hlásilo chýbajúcu fotku).

### 12.8.3 – 24. 11. 2026

- Pri technike sa výška do racku (U), šírka v racku, zadné uchytenie a hĺbka pýtajú len pri technike, ktorá do racku
  môže ísť – nie pri hliníku, pódiu, kábloch a spotrebnom materiáli. Ak už je U vyplnené, polia ostanú.

### 12.8.2 – 24. 11. 2026

- **Výrobca zo zoznamu značiek**: pri úprave techniky „Vybrať zo zoznamu značiek“ už nezmaže výrobcu a model – značku
  sa pokúsi nájsť sama (aj podľa názvu, napr. „Avolites Quartz“ → Avolites), model ponechá a pribudne tlačidlo
  „Vrátiť pôvodné“.
- Oprava: odkaz na produkt v Thomanne podľa čísla artiklu (správny tvar adresy).
- Oprava: upozornenie „Doplňte údaje k technike“ hlási chýbajúcu kategóriu len vtedy, keď firma kategórie používa.

### 12.8.1 – 24. 11. 2026

- **Silnejšie heslá**: pri vytvorení účtu a pri novom hesle je pod políčkom zoznam požiadaviek (aspoň 10 znakov, malé
  a veľké písmeno, číslica, symbol) so zaškrtnutím splnených. Slabé heslo sa ani neodošle a chyba presne povie, čo
  chýba. Rovnaké pravidlá platia aj v Supabase Auth.

### 12.8 – 23. 11. 2026

- **Demo firma s podkladmi akcie**: ukážkový festival má rack 19", input / output list s insertmi a farbami, stage plán,
  synoptiku, HF plán, site plán a harmonogram s dvoma pódiami (všetko s verziou 1), turné s druhou zastávkou a dopyt na
  prenájom s odpoveďou jednej požičovne. Doplní sa aj do existujúcich demo firiem.
- **Úvodná stránka a README**: nové funkcie „Podklady k akcii“ a „Prenájom a turné“, ukážky stage plánu, HF plánu
  a synoptiky, v README nový modul Podklady k akcii.
- Editor synoptiky: kresba sa prispôsobí šírke stĺpca, text je čitateľnejší.
- Oprava: opakované spustenie súboru `update-all.sql` už nespadne, keď sú v databáze novšie druhy dokumentov.
- Technické: migrácia 0206 (demo s podkladmi akcie).

### 12.7 – 23. 11. 2026

- **Verzie harmonogramu**: v harmonograme akcie tlačidlo „Uložiť verziu“ – číslovaná snímka celého harmonogramu.
- **Zdieľanie harmonogramu** odkazom pre kapely, klub alebo produkciu (ako pri ostatných podkladoch akcie): príjemca
  vidí poslednú uloženú verziu po dňoch a pódiách, zmenené časy sú zvýraznené a odstránené položky vypísané. Pri prvom
  zdieľaní sa verzia uloží sama.
- Technické: migrácia 0205 (verzie a zdieľanie harmonogramu).

### 12.6 – 23. 11. 2026

- **Site plán akcie**: v detaile akcie (Technika) nová časť Site plán – mapa OpenStreetMap s vyhľadaním miesta. Značky
  (pódium, FOH, rozvádzač, generátor, vykládka, vstup, stan, WC, bar, zdravotníci, delay veža, popis) sa dajú ťahať.
- **Trasy káblov** (elektrina, audio, sieť, DMX, voda): klikáte body po zemi, dĺžka sa počíta zo súradníc, s rezervou
  v percentách. K trase sa vyberie kábel z techniky (s dĺžkou) a vypočíta sa počet kusov; **Káble do techniky akcie**
  ich doplní do pack listu.
- **PDF** (A4 na šírku) s hlavičkou firmy, ostrou mapou, mierkou, legendou a dĺžkami trás. Verzie a zdieľanie odkazom.
- Ochrana súkromia: doplnené mapové dlaždice OpenStreetMap (prehliadač načíta obrázky mapy pre zobrazené miesto).
- Technické: migrácia 0204 (site plány akcií).

### 12.5 – 23. 11. 2026

- **Harmonogram akcie**: v prehľade akcie nová časť Harmonogram – get-in, stavba, soundcheck, otvorenie brán,
  vystúpenia, prestavby, pauzy, curfew a demontáž s časom od – do po dňoch (aj cez polnoc). Upozorní na prekryv na
  pódiu a na krátku prestavbu (menej ako 15 min). Tlač na A4.
- **Festivalový režim**: pri položke sa zadá pódium – pódiá sa v harmonograme aj v tlači zobrazia vedľa seba.
- **Turné**: nová stránka Turné (z Eventov) – séria akcií so zastávkami podľa dátumu. Pri akcii sa vyberie, do ktorého
  turné patrí. **Kopírovanie podkladov** medzi zastávkami: input / output list, stage plán, synoptika, HF plán (bez
  frekvencií – miesto je iné) a harmonogram (posunutý podľa dátumu akcie).
- Technické: migrácia 0203 (harmonogram, turné).

### 12.4 – 23. 11. 2026

- **Dopyty na prenájom**: v detaile akcie (Technika) nová časť Dopyty na prenájom – vyberiete, čo chýba (z techniky akcie
  s predvyplneným počtom, koľko chýba oproti vlastným kusom, alebo vlastné položky), termín a poznámku a pridáte
  dodávateľov z kontaktov alebo nových. Každý dostane vlastný odkaz (aj e-mailom).
- **Odpoveď dodávateľa bez prihlásenia**: po riadkoch koľko kusov má a cenu za kus za celé obdobie, s poznámkou a správou;
  odpoveď môže meniť, kým je dopyt otvorený. Vidí len vašu firmu, termín, miesto a položky – nie klienta ani ostatných
  dodávateľov.
- **Porovnanie**: tabuľka položky × dodávatelia, najlacnejší pri každej položke, súčty, pokrytie a najlacnejší
  kompletný dodávateľ. Pri každom dodávateľovi stav (neotvoril / otvoril / odpovedal), zrušenie odkazu, uzavretie dopytu.
- Technické: migrácia 0202 (dopyty na prenájom).

### 12.3 – 23. 11. 2026

- **HF frekvenčný plán akcie**: v detaile akcie (Technika) nová časť HF plán – bezdrôtové kanály (mikrofóny, IEM, iné)
  s pásmom vysielača a frekvenciou, voliteľne z techniky akcie. Kontrola odstupu nosných, intermodulácií 3. rádu (2 aj 3
  vysielače) a voliteľne 5. rádu, frekvencií mimo pásma a v TV kanáloch vysielaných v mieste akcie (UHF 21–48,
  470–694 MHz, kanál 8 MHz).
- **Návrh frekvencií**: kanálom bez frekvencie navrhne kompatibilné frekvencie (zamknuté a zadané ostanú), s krokom
  25 kHz. Spektrum s TV kanálmi, nosnými a intermodulačnými produktmi.
- **PDF** (A4 na šírku) s hlavičkou firmy, spektrom a tabuľkou kanálov, **CSV** export, verzie a zdieľanie odkazom.
  Výpočet je pomôcka – pred akciou overte spektrum skenom na mieste.
- Technické: migrácia 0201 (HF plány akcií).

### 12.2 – 23. 11. 2026

- **Synoptika akcie**: v detaile akcie (Technika) nová časť Synoptika – blokové zapojenie signálu. Uzly: pult, stagebox,
  rack, zosilňovač, reproduktor, procesor, zdroj, sieť, elektrina, video, svetlo; pridať sa dajú aj z techniky a rackov
  akcie. Prepojenia so signálom (analóg, AES50, Dante, MADI, AES/EBU, Ethernet, optika, DMX, video, elektrina), káblom,
  dĺžkou a počtom – každý signál má inú čiaru, čitateľné aj čiernobielo.
- **Súhrn káblov** (kusy a metre podľa typu) a upozornenia: prepojenie bez dĺžky, uzol bez prepojenia.
- **PDF A4 alebo A3** na šírku s hlavičkou firmy z Nastavení, kresbou a súhrnom káblov. Každé uloženie je nová verzia;
  synoptika sa dá zdieľať odkazom.
- Technické: migrácia 0200 (synoptiky akcií).

### 12.1 – 23. 11. 2026

- **Stage plán akcie**: v detaile akcie (Technika) nová časť Stage plán – pôdorys pódia zhora v mierke (šírka a hĺbka
  v metroch, mriežka 1 m, publikum dole). Položky: bicie, rizer, gitarový a basový aparát, klávesy, spevák, mikrofón,
  monitor, sidefill, IEM, DI, stagebox, elektrina, hudobník, DJ stôl a popis. Ťahanie myšou aj prstom, šípky, otáčanie,
  rozmer, duplikovanie.
- **Prepojenie s input listom**: k položke sa vyberie kanál – na pláne sa ukáže jeho názov a „CH 5“, v PDF legenda kanálov.
- **PDF A4 alebo A3** na šírku v presnej mierke (1 : 25, 1 : 50…) s mierkou, hlavičkou s logom, názvom a kontaktom firmy
  z Nastavení, verziou a poznámkou. Každé uloženie je nová verzia; stage plán sa dá zdieľať odkazom ako rack a input list.
- Sekcie zdieľania majú vlastný názov (racku / input listu / stage plánu).
- Technické: migrácia 0199 (stage plány akcií).

### 12.0 – 23. 11. 2026

- **Zdieľanie dokumentov akcie**: pri racku a pri input / output liste akcie nová časť Zdieľanie – odkaz len na čítanie
  pre konkrétneho príjemcu (napr. technik klubu, prenajímateľ) s nepovinnou platnosťou do dátumu. Odkaz sa dá kedykoľvek
  zrušiť; pri každom vidno, koľkokrát a kedy ho príjemca otvoril a ktorú verziu videl.
- **Stránka pre príjemcu** (bez prihlásenia): hlavička s logom, názvom a kontaktom firmy z Nastavení, akcia, termín a miesto,
  posledná uložená verzia dokumentu a tlač / PDF. Riadky zmenené od jeho poslednej návštevy sú zvýraznené a odstránené
  vypísané. Príjemca vidí len to, čo je v dokumente – nič iné z firmy.
- Technické: migrácia 0198 (odkazy na dokumenty a záznam zobrazení).

### 11.19 – 23. 11. 2026

- **Scéna Behringer X32 / M32**: v input liste tlačidlo „Scéna X32 / M32“ – vyberiete scénu (.scn) uloženú z pultu
  na USB a RigTrack do nej zapíše mená a farby kanálov 1–32, phantom 48 V podľa routingu vstupov (lokálne vstupy,
  stagebox na AES50 A / B) a mená busov z výstupov („Mix 3“ → bus 3). Pred stiahnutím ukáže presne zmenené riadky;
  ostatné nastavenia scény (zisk, EQ, dynamika, routing) ostanú bez zmeny. Mená sa skrátia na 12 znakov bez
  diakritiky. Súbor sa spracuje len v prehliadači, nikam sa neposiela.

### 11.18 – 23. 11. 2026

- **Input / output listy akcie**: patch zvuku je teraz input list – pri kanáli aj insert (napr. gate, comp) a farba
  na pulte. Nová časť **Výstupy** (wedge, IEM, sidefill, PA, sub, delay, fill, nahrávanie, efekt) s mixom, cieľom
  na stageboxe, technikou a stereo.
- **Varovania**: rovnaký vstup stageboxu na viacerých kanáloch, kondenzátorový mikrofón bez phantomu, viac kanálov
  ako má pult na akcii, viac kusov techniky v liste, než má firma. Súhrn stojanov podľa druhu.
- **CSV a rider**: export vstupov aj výstupov do CSV (otvorí ho Excel), import CSV a návrh input listu z PDF ridera –
  vždy najprv náhľad, potom „Nahradiť“ alebo „Pridať za koniec“. Mikrofóny sa skúsia nájsť v technike.
- **Do techniky akcie** doplní mikrofóny, DI a monitory z listu do pack listu; **Uložiť verziu** robí číslované snímky
  listu. Tlač input listu má verziu, stĺpec Insert a tabuľku výstupov.
- Technické: migrácia 0197 (výstupy akcie, insert a farba kanála, verzie input listu).

### 11.17 – 23. 11. 2026

- **Racky 19" (3. časť) – PDF**: v detaile racku tlačidlo PDF – A4 na výšku, hlavička s logom, názvom a kontaktom
  firmy z Nastavení, akcia, dátum a verzia, predok a zadok v mierke vedľa seba, tabuľka (U, strana, zariadenie,
  sériové číslo, kg, W), súhrn, varovania a poznámky. Čitateľné aj čiernobielo (doplnky šrafované).
- **Šablóny rackov**: „Uložiť ako šablónu“ (napr. FOH rack, Amp rack) a pri šablóne „Vložiť do akcie“ – vznikne
  kópia racku k akcii a jej kusy sa pridajú do techniky akcie (pack list, rezervácia v termíne). Pri evente nová časť
  Racky so zoznamom a pridaním zo šablóny; pri racku k akcii „Pridať kusy do pack listu akcie“.
- Technické: migrácia 0196 (šablóny rackov a väzba na akciu).

### 11.16 – 23. 11. 2026

- **Racky 19" (2. časť) – editor osadenia**: v detaile racku „Upraviť osadenie“. Vľavo technika zo skladu (aj po
  kusoch #1, #2), modely z databázy techniky s výškou v U a doplnky (záslepka, polička, ventilácia, patch panel, PDU,
  šuflík, lampa) s hľadaním a filtrami zvuk / svetlo / video / napájanie / sieť. Ťuknutím sa pridá na prvé voľné
  miesto, myšou sa dá aj potiahnuť. Presun ťahaním (na dotykovom displeji po podržaní), predok a zadok, polovičné a
  tretinové zariadenia vedľa seba, duplikovanie, odobratie, späť / znova (aj Ctrl+Z / Ctrl+Y). Farba podľa druhu.
- **Varovania** (nič neblokujú): prekrytie, presah, zariadenie hlbšie ako rack, predok a zadok spolu hlbšie, obsah
  nad nosnosť, ťažké kusy vysoko (ťažisko), zadné uchytenie, príkon bez PDU alebo nad PDU, prázdne U bez záslepky.
- **Súhrn**: obsadené a voľné U, hmotnosť obsahu aj s rackom, príkon, počet položiek – aj v detaile racku.
- Uloženie je nová verzia; ak medzitým uložil niekto iný, appka upozorní namiesto prepísania.

### 11.15 – 23. 11. 2026

- **Záloha 25 % alebo 50 %**: pri zálohovej faktúre z prijatej ponuky sa vyberie výška zálohy – 25 %, 50 % alebo
  vlastné percento.
- **Doplňte údaje k pridanej technike**: kto pridal techniku a chýba jej fotka, výrobca a model alebo kategória,
  tomu sa hore ukáže výzva s odkazmi na úpravu (napr. pridané mikrofóny). „Neskôr“ ju skryje na 3 dni.

### 11.14 – 23. 11. 2026

- **Racky 19" (1. časť)**: nová položka Racky v menu – rack s názvom, typom (shock-mount flightcase, otvorený,
  stolový), výškou v U, hĺbkou, lištami, nosnosťou a vlastnou hmotnosťou, voliteľne k akcii a k fyzickému racku zo
  skladu, aj ako šablóna. V detaile predok a zadok po U (číslované zdola). Každé uloženie osadenia bude verzia
  (história zmien). Nové oprávnenia Racky (vidieť / upravovať / mazať).
- **Technika do racku**: pri technike výška v U, šírka (celá, 1/2, 1/3), hĺbka a či potrebuje zadné uchytenie;
  databáza techniky ich vie predvyplniť.
- Technické: migrácia 0195 (racky, osadenie, história verzií dokumentov).

### 11.13 – 23. 11. 2026

- **Dvojfaktorové prihlásenie (2FA)**: v Nastavenia → Účet sa dá zapnúť – QR kód do aplikácie v mobile (Google
  Authenticator, Microsoft Authenticator…) a overenie prvým kódom. Potom sa pri prihlásení zadáva aj 6-miestny kód.
  Chráni to aj databáza: bez kódu sa k dátam nedostane nikto, ani s vaším heslom a ani mimo appky. Kto 2FA nemá,
  pre toho sa nič nemení. Adminom a CEO bez 2FA appka odporučí zapnúť ho (upozornenie sa dá skryť).
- Technické: migrácia 0194 (2FA v databáze).

### 11.12 – 22. 11. 2026

- **Technika bez použitia 12 mesiacov** (Štatistiky → Technika): čo za posledný rok nebolo na žiadnom evente ani
  výpožičke – najdrahšie hore, s nákupnou cenou a kedy bolo naposledy použité. Kandidáti na predaj; nová technika
  a spotrebný materiál sa nerátajú.
- **Odkaz pre klienta**: pri evente „Vytvoriť odkaz“ – jedna stránka s logom, názvom, termínom a miestom akcie
  a s ponukami a zmluvami, ktoré ste klientovi zdieľali, po akcii aj hodnotenie. Odkaz sa dá kedykoľvek zrušiť.
- **Fotky pri poškodení po evente**: pri nahlásení „Poškodené“ vo Vrátení po evente sa dá odfotiť poškodenie; fotky
  sú pri škode v Škodách a úrazoch a vidí ich len ten, kto vidí samotnú škodu.
- Technické: migrácie 0192 (fotky pri škodách) a 0193 (odkaz pre klienta).

### 11.11 – 22. 11. 2026

- **Odozva pri skenovaní**: úspech = krátke pípnutie a vibrácia, chyba (nie je v pack liste, cudzí QR) = dve nízke
  pípnutia a dlhšia vibrácia, informácia = jemná vibrácia. Zvuk sa dá v skeneri stlmiť. (iPhone vibráciu z
  prehliadača nepodporuje, tam je len zvuk.)
- **Fotky poškodenia pri vrátení výpožičky**: pri poškodenom kuse „Odfotiť poškodenie“ – fotky sa uložia ako prílohy
  k servisnému záznamu, ktorý sa otvorí.
- **Cenová ponuka zo šablóny eventu**: v novej ponuke výber šablóny (napr. Ukážková svadba) – miesto sa predvyplní
  a technika sa doplní do časti ponuky tlačidlom „Pridať techniku z eventu“.

### 11.10 – 22. 11. 2026

- **Logo firmy na stránke hodnotenia**: klient vidí hore vaše logo (prispôsobené svetlému aj tmavému režimu) namiesto
  názvu; bez loga ostane názov. Sprístupní sa len aktuálne logo firmy, ktorá hodnotenie používa – úložisko ostáva
  súkromné.
- Technické: migrácia 0191 (logo na stránke hodnotenia).

### 11.9 – 22. 11. 2026

- **Rovnaké rozloženie aj pre ďalšie cases zo sady**: v úprave rozloženia sa pri sade rovnakých cases (napr.
  Blinder case #1, #2, #3) ukáže „Chcete ich poskladať rovnako?“. Vyberiete cases a rozloženie sa prenesie – časti,
  priehradky a poznámky, technika podľa názvu v rovnakom poradí (#1–#4 v prvom → #5–#8 v druhom).

### 11.8.3 – 22. 11. 2026

- **Rozloženie v case je v úprave nad tlačidlom Uložiť** (nie pod ním). Zmeny v rozložení sa ukladajú hneď a Enter
  v jeho poliach neodošle formulár case.

### 11.8.2 – 22. 11. 2026

- **„Naposledy“ pri účtoch je posledná aktivita**: doteraz to bol čas posledného prihlásenia heslom – kto ostal
  prihlásený, mal starý dátum (napr. demo založené deň po „poslednom prihlásení“). Platí pre pozvánky do dema, účty
  vo Vývojárovi a stav účtov členov v Nastaveniach.
- Technické: migrácia 0190 (posledná aktivita účtu).

### 11.8.1 – 22. 11. 2026

- **Hárok podľa rozloženia s fotkami**: v každej priehradke je pod názvom aj fotka techniky, ktorá v nej leží (pri
  viacerých veciach vedľa seba). Platí aj „Fotky bez bieleho pozadia“.

### 11.8 – 22. 11. 2026

- **Automatická záloha databázy**: každú nedeľu v noci GitHub Action stiahne celú databázu, zašifruje ju (AES-256)
  a uloží na 30 dní. Do verejného repozitára sa nikdy neukladá. Nastavenie je v README (dve tajomstvá v GitHube).

### 11.7 – 22. 11. 2026

- **Demo firma s novinkami 8.x–11.x**: programy a licencie, certifikácia, šablóna eventu, DJ hranie, náklady
  eventu, hodnotenie od klienta, zálohová a konečná faktúra, rozloženie v case, kontrola case po položkách a kto
  vyrobil káble. Existujúce demo firmy sa doplnili.
- **Úvodná stránka**: nové časti Ponuky a faktúry, Klienti a externisti, Ľudia a odmeny, Servis a kontroly a nové
  ukážky (rozloženie v case, faktúra, hodnotenie od klienta).
- **README**: doplnené moduly a nové snímky.
- Technické: migrácia 0189 (demo 11.7).

### 11.6 – 22. 11. 2026

- **Týždenný prehľad e-mailom**: v Nastavenia → Účet → E-mailové upozornenia si ho zapne každý. V pondelok ráno príde
  e-mail s akciami na najbližší týždeň, mojimi úlohami, faktúrami po splatnosti a servisom / revíziami – len to, čo
  človek vo firme smie vidieť. Keď nie je nič, e-mail nepríde.
- Technické: migrácia 0188 (týždenný e-mail) a Edge Function weekly-digest.

### 11.5 – 22. 11. 2026

- **Thomann v objednávkach**: keď v položke vyberiete techniku, ktorá má Thomann číslo, doplní sa ako kód tovaru.
  Objednávka z „Treba kúpiť“ ho má rovno a ak ho majú všetky položky, dodávateľ je Thomann (kódy sú odkazy).
- **Rýchlejšie spustenie**: spojenie so serverom sa nadviaže hneď pri otvorení stránky a skener QR, prihlásenie
  a úprava menu sa sťahujú až keď ich treba – úvodný balík je menší.

### 11.4 – 22. 11. 2026

- **Programy a licencie ako podkategória IT**: v Technike už nie sú samostatne pod zoznamom. Sú vo filtri Druh IT →
  Typ „Programy a licencie“, cez odkaz „IT › Programy a licencie“ nad zoznamom a pri hľadaní. Nový program pridáte aj
  cez Pridať → Druh IT → Typ „Program / licencia“.
- **Thomann – číslo artiklu pri technike**: dá sa zadať vo formulári techniky, aj keď sa nekupovalo v Thomanne;
  v detaile je odkaz na produkt. Z databázy techniky sa predvyplní.
- **Mobil – Technika**: Skenovať je len ikona, takže Skenovať, Plagát inventára a Pridať sú v jednom riadku.

### 11.3 – 22. 11. 2026

- **Kto káble vyrobil – výber zo zamestnancov**: namiesto písania mena je zoznam ľudí z tímu (zamestnanci aj
  brigádnici). Kto v tíme nie je, vyberiete „Iná osoba…“ a meno dopíšete. Platí pre „Všetky jeden človek“ aj „Rôzni
  ľudia“; staré zápisy s menom mimo tímu ostanú ako iná osoba.

### 11.2.1 – 22. 11. 2026

- **Mobil – hlavičky stránok**: tlačidlá (Skenovať, Plagát, Pridať…) sú pod nadpisom v riadku, nie v stĺpci vedľa
  neho.
- **Mobil – zoznam techniky**: názov má až dva riadky, stav je pod textom a „Dostupná“ sa na mobile nezobrazuje,
  aby mal názov miesto.

### 11.2 – 22. 11. 2026

- **Vytlačené zmizne z tlačovej fronty samo**: po vytlačení alebo stiahnutí (PDF, ZIP, PNG) sa z fronty zmaže to,
  čo sa práve vytlačilo – štítky a obsahy cases, QR štítky (technika, cases, miesta), páska, plagáty, IP / MAC
  tabuľky a patch listy. Ostatné vo fronte ostane; „Vytlačené – vyprázdniť“ funguje ako doteraz.

### 11.1 – 22. 11. 2026

- **Tlačiť všetko naraz → ZIP**: stiahne sa ZIP so zvlášť PDF – štítky cases, obsahy A4 a obsahy A5. Všetko je na
  A4: dva hárky A5 sú vedľa seba (alebo pod sebou) na jednej A4. Pribudli tlačové značky na rezanie (čiarky
  v rohoch štítkov a v predĺžení rezu medzi A5). Formát hárku z tlačovej fronty platí pre každý case zvlášť.
- **Veľkosť štítku case v %**: 100 % je doterajší štítok, posuvníkom alebo číslom ho zmenšíte či zväčšíte
  (20–145 %) a hneď vidíte rozmer v cm (napr. 15,6 × 12,7 cm). Na A4 sa ich zmestí toľko, koľko dovolí veľkosť.
  Na stránke štítku pribudlo tlačidlo „PDF na A4“.

### 11.0 – 22. 11. 2026

- **Zásady ochrany osobných údajov doplnené** (slovensky aj anglicky): hodnotenie akcie od klienta, odpoveď
  externistu na pozvánku do posádky a faktúry – aké údaje sa ukladajú, prečo a ako dlho. Platné od 22. 11. 2026.

### 10.19 – 22. 11. 2026

- **Rýchle delenie case**: pri pridaní alebo úprave časti rozloženia sú tlačidlá s náhľadom – bez delenia,
  polovica vedľa seba, polovica spredu a zozadu, tretiny, 2 × 2 a 2 × 3. Riadky a stĺpce sa dajú aj naďalej
  nastaviť ručne.

### 10.18 – 22. 11. 2026

- **Kontrola case po položkách**: pri „Skontrolované“ je zoznam obsahu – technika po kusoch sa odškrtáva, ostatná
  má počet s − a + (napr. 8 / 10). Chýbajúce sa samo zapíše do poznámky („Chýba: PAR #2, 2× SM58“) a uloží sa
  k kontrole.
- **Kontroly cases na karte zamestnanca**: ktoré cases člen kontroloval, kedy, kde stoja v sklade a čo chýbalo.
- **Rozloženie v case sa upravuje v úprave case**: v detaile sa už len zobrazuje (a len keď je zapísané).
- **Hárok s obsahom podľa rozloženia**: pri case s rozložením sa dá vybrať „Celkový zoznam“ alebo „Podľa
  rozloženia (šuplíky, priehradky)“ – na hárku je potom mriežka s číslami priehradiek a čo v nich je.
- Stránky pre klienta (hodnotenie, potvrdenie termínu) majú farby appky aj v tmavom režime, bez bieleho pásu.
- Po novej verzii sa appka s chybou „Failed to fetch dynamically imported module“ sama obnoví aj s offline
  úložiskom a nehlási to ako chybu. Opravené tlačidlá fotky na karte zamestnanca a zbytočná chyba pri zariadeniach.
- Technické: migrácia 0187 (kontrola case po položkách).

### 10.17 – 21. 11. 2026

- **Rozloženie v case – šuplíky a počty**: priehradky sa rozšírili na časti. Case alebo rack so šuplíkmi má každý
  šuplík ako vlastnú časť (napr. „Šuplík 1 – SM 57, 58“); šuplík s molitanom stačí ako 1 × 1 so zoznamom. Technika
  bez sledovania kusov sa rozkladá s počtom (napr. 6 z 10 mikrofónov v šuplíku 1, zvyšok v šuplíku 2) a appka ukáže,
  koľko ešte nie je zaradené. Časť sa dá premenovať, zmeniť jej mriežku alebo odstrániť; doteraz zapísané priehradky
  ostali.

### 10.16 – 21. 11. 2026

- **Priehradky v case**: v detaile case sekcia „Priehradky“ – case rozdelíte na mriežku (napr. 2 × 3 pri case na
  šesť svetiel) a ťuknutím na priehradku zapíšete, čo v nej je (technika po kusoch po jednotlivých kusoch, napr.
  PAR #3) a poznámku (napr. káble). „Rozložiť nezaradené do prázdnych“ dá kusy po jednom do voľných priehradok.
  Vidno aj, čo ešte nie je zaradené; mriežka sa dá neskôr zmeniť.
- Technické: migrácia 0186 (priehradky v case).

### 10.15 – 21. 11. 2026

- **Faktúry**: pri prijatej cenovej ponuke tlačidlá „Zálohová faktúra“ a „Faktúra“ – dodávateľ, odberateľ a cena sa
  doplnia z ponuky (pri cene s DPH sa prepočíta základ), záloha je 50 % a konečná faktúra sama odpočíta zaplatené
  zálohy. Položky, dátumy a splatnosť sa dajú upraviť. Číslo (zároveň variabilný symbol) pridelí systém v poradí za
  rok. Faktúra na tlač / PDF má IČO, DIČ, IČ DPH, zápis v registri, IBAN, základ a DPH po sadzbách. Vystavená sa už
  nemení – označíte ju ako zaplatenú alebo stornujete. Nový zoznam „Faktúry“ (v Cenových ponukách) ukazuje
  nezaplatené a po splatnosti; deň po splatnosti príde upozornenie. Pri vystavovateľovi v Nastaveniach pribudol IBAN
  a zápis v registri.
- Technické: migrácia 0185 (faktúry).

### 10.14 – 21. 11. 2026

- **Hodnotenie od klienta a recenzie na Google / Facebooku**: po skončení eventu je v jeho prehľade „Vytvoriť odkaz
  na hodnotenie“ – odkaz skopírujete alebo pošlete e-mailom organizátorovi. Klient bez prihlásenia raz dá 1–5
  hviezdičiek a poznámku. Kto dá 4–5, uvidí tlačidlá „Ohodnotiť na Google / Facebooku / našom webe“ (odkazy nastaví
  admin v Nastaveniach); kto dá menej, tomu sa poďakujeme a hodnotenie ostane len vám. Prichádza upozornenie,
  hodnotenie je v detaile eventu a priemer v Štatistikách.
- Technické: migrácia 0184 (hodnotenie od klienta, odkazy na recenzie).

### 10.13 – 21. 11. 2026

- **Externista potvrdí termín cez odkaz**: pri externistovi v posádke (napr. DJ alebo technik bez účtu) tlačidlo
  „Odkaz na potvrdenie termínu“. Cez odkaz bez prihlásenia vidí len názov akcie, termín, časy, miesto a svoju rolu
  a ťukne „Môžem“ alebo „Nemôžem“ s dôvodom. Odpoveď sa ukáže pri ňom v posádke a tým, čo upravujú eventy, príde
  upozornenie. Odpoveď sa dá zmeniť, kým event neskončil.
- Technické: migrácia 0183 (potvrdenie termínu cez odkaz).

### 10.12 – 21. 11. 2026

- **Inventúra skenovaním**: v Cases a racks tlačidlo „Inventúra“. Prejdete sklad s mobilom a naskenujete štítky
  cases a techniky (technika po kusoch po kusoch); appka priebežne ukazuje, čo je nájdené, čo chýba, čo je navyše
  a čo je práve vonku (na prebiehajúcom evente alebo vydanej výpožičke). Dá sa kontrolovať celý sklad alebo jedno
  miesto (aj naskenovaním štítku miesta). Rozpracovanú inventúru si prehliadač pamätá, výsledok sa stiahne do Excelu.

### 10.11 – 21. 11. 2026

- **Spotrebný materiál – upozornenie a objednávka**: keď zásoba s nastavenou hranicou („Upozorniť pri počte“, napr.
  gaffa pásky či batérie) klesne na hranicu, príde upozornenie tým, čo zapisujú objednávky – len raz, kým sa zásoba
  nedoplní. V zozname „Treba kúpiť“ je tlačidlo „Objednať“, ktoré otvorí novú objednávku s predvyplnenými riadkami
  (pripočítajú sa k existujúcej technike, počet tak, aby bola zásoba nad hranicou).
- Technické: migrácia 0182 (upozornenie treba dokúpiť).

### 10.10 – 21. 11. 2026

- **Výpis odmien za mesiac**: v Odmenách tlačidlo „Výpis za mesiac“ – zoznam odmien, bonusov a záloh člena za
  zvolený mesiac s akciou a poznámkou, súčty (zárobok, už vyplatené, zálohy) a koľko ostáva doplatiť, s miestom na
  podpisy. Dá sa vytlačiť alebo uložiť ako PDF. Admin vyberie člena, ostatní vidia len svoj výpis.

### 10.9 – 21. 11. 2026

- **Návratnosť techniky**: v detaile techniky s nákupnou cenou riadok „Návratnosť“ – koľko kus odhadom zarobil na
  odohraných eventoch a výpožičkách (podľa ceny prenájmu, pri výpožičke s dohodnutou cenou jej podiel) a kedy sa
  splatil, prípadne koľko ešte chýba. V Štatistikách nový rebríček „Návratnosť techniky“ (top 10 podľa % nákupnej
  ceny). Vidí to len ten, kto upravuje techniku.

### 10.8 – 21. 11. 2026

- **Šablóny eventov**: v detaile eventu „Uložiť ako šablónu“ uloží techniku (aj celé cases), posádku, časy, miesto
  a elektrinu pod názvom, napr. „Svadba – základ“. Pri novom evente vyberiete „Zo šablóny“ – údaje sa vyplnia a po
  uložení sa pridá technika aj posádka; doplníte len dátum, názov a klienta. Šablónu s rovnakým názvom prepíšete,
  nepotrebnú zmažete priamo vo výbere.
- Technické: migrácia 0181 (šablóny eventov).

### 10.7 – 21. 11. 2026

- **Náhrada zo skladu pri chýbajúcej technike**: keď technika v termíne eventu nestačí (je na inom evente, vo
  výpožičke alebo v servise), pri upozornení sa ukáže až 3 náhrady z vlastného skladu – rovnaký druh a kategória,
  v termíne voľné, najprv rovnaký model. Jedným ťuknutím sa pridajú na event v chýbajúcom počte.

### 10.6 – 20. 11. 2026

- **Predaná technika pre účtovníka**: v Štatistikách pri predanej technike odkaz „Pre účtovníka (tlač, Excel)“
  otvorí prehľad za vybraný rok – dátum, technika, výrobné a inventárne číslo, kupujúci, nákupná a predajná cena,
  rozdiel a súčty. Dá sa vytlačiť alebo uložiť ako PDF a stiahnuť do Excelu. Vidí ho len ten, kto upravuje techniku.

### 10.5 – 20. 11. 2026

- **Pripomienka vrátenia techniky**: deň po skončení eventu, ktorý mal techniku a vrátenie ešte nie je uzavreté,
  príde upozornenie posádke eventu a tým, čo upravujú eventy. Každý event sa pripomenie len raz.
- Technické: migrácia 0180 (pripomienka vrátenia techniky).

### 10.4 – 20. 11. 2026

- **DJ profil na karte človeka**: kto hrá na DJ hraniach, má v Zamestnancoch sekciu DJ – koľko hraní mal tento
  rok a spolu, koľko za hranie zarobil (podľa Odmien) a zoznam najbližších a odohraných hraní.
- **Jeho technika na hranie jedným ťuknutím**: pri DJ v „Kto hrá“ je tlačidlo „Pridať jeho techniku“ – jeho vlastný
  pult, slúchadlá a ďalšia technika, ktorá ešte nie je na evente, sa pridá naraz.

### 10.3 – 20. 11. 2026

- **Nakladanie podľa toho, čo sa vykladá skôr**: v Nakladaní pri evente označíte cases a techniku, ktoré sa na
  mieste vykladajú najskôr (napr. pódium alebo hliník). Naložia sa ako posledné, takže budú pri dverách. Voľbu si
  prehliadač pamätá pre každý event.

### 10.2 – 20. 11. 2026

- **Klient podpíše zmluvu cez odkaz**: pri uloženej zmluve tlačidlo „Odkaz na podpis pre klienta“ vytvorí tajný
  odkaz. Klient cez neho zmluvu bez prihlásenia prečíta, vytlačí alebo uloží ako PDF a raz ju podpíše prstom či
  myšou. Podpis sa uloží k zmluve a tomu, kto zmluvu uložil, príde upozornenie. Cez odkaz nevidno nič iné z firmy.
- **Zmluva z prijatej ponuky**: pri prijatej cenovej ponuke k eventu je tlačidlo „Pripraviť zmluvu“ – cena, DPH
  a údaje klienta sa doplnia samy.
- Technické: migrácia 0179 (podpis zmluvy cez odkaz).

### 10.1 – 20. 11. 2026

- **Predaná technika v štatistikách**: v Štatistikách → Technika je dlaždica „Predaná technika – zisk / strata“
  (koľko položiek, za koľko kúpené a za koľko predané) a zoznam predanej techniky s dátumom, kupcom, ziskom alebo
  stratou a porovnaním s hodnotou po odpisoch v deň predaja. Vidí ich ten, kto upravuje techniku.
- Hodnota techniky v štatistikách už nezapočítava vyradenú ani predanú techniku.

### 10.0 – 20. 11. 2026

- **Odmena za DJ hranie**: pri DJ hraní v časti „Kto hrá“ je pri každom DJ-ovi z firmy jeho odmena – koľko je
  zapísané a koľko ešte nevyplatené – a políčko na zapísanie odmeny. Odmena sa uloží do Odmien (ako odmena za
  akciu k tomuto hraniu) a započíta sa do Zisku z eventov. Vidí a zapisuje ju len ten, kto spravuje odmeny.

### 9.19 – 20. 11. 2026

- **Appka si pamätá, čo bolo vytlačené**: pri case je, kedy bol vytlačený hárok s obsahom, pri technike kedy QR
  štítok (a štítok na pásku). Zapíše sa pri tlači aj PDF – z case, z hromadnej tlače aj z tlačovej fronty.
- **Upozornenie na novú tlač**: keď sa obsah case po vytlačení hárku zmení (pridaná alebo odobratá technika, iný
  počet či čísla kusov), pri case svieti upozornenie s tlačidlom „Vytlačiť hárok“ a v Tlači zoznam „Treba vytlačiť
  znova“ s tlačidlom „Všetky do tlače“.
- Technické: migrácia 0178 (dátum a odtlačok obsahu pri vytlačených štítkoch).

### 9.18 – 20. 11. 2026

- **Ťahák pre osvetľovača**: pri DMX patch liste eventu tlačidlo „Ťahák pre osvetľovača“ pripraví A4 so všetkými
  svetlami eventu – mód, adresy z patchu, rozpis kanálov s ikonkami a predvolenými hodnotami, farby kolieska a gobá
  s obrázkami a DMX hodnotami. Vytlačíte ho alebo uložíte ako PDF (aj z mobilu).

### 9.17 – 20. 11. 2026

- **Zmluva s históriou a podpisom**: zmluvu k eventu teraz uložíte – dostane číslo (napr. Z2026-001) a ostane pri
  evente presne tak, ako bola uložená, aj keď sa event neskôr zmení. Uložené zmluvy sú v zozname nad formulárom,
  dá sa ich otvoriť, vytlačiť a podpísať prstom na mobile – za klienta aj za nás. Podpisy sa ukážu priamo v zmluve.
- Cena sa predvyplní z cenovej ponuky k eventu (prijatej, inak poslednej), aj s režimom DPH.
- Technické: migrácia 0177 (uložené zmluvy k eventu).

### 9.16 – 20. 11. 2026

- **Žiadosť o archívnu techniku**: kto upravuje eventy, môže pri technike eventu požiadať CEO o archívnu techniku
  (počet a prečo). CEO dostane upozornenie a pri evente žiadosť jedným ťuknutím schváli alebo zamietne – schválená
  technika sa sama pridá na event a žiadateľ dostane upozornenie. Nevybavenú žiadosť môže žiadateľ zrušiť.
- **Programy a licencie sú v Technike** ako vlastná skupina pod zoznamom (hľadanie ich zúži), nie ako samostatná
  stránka. Pri počítači sa ukážu programy, ktoré sú naň nainštalované.
- Po skončení alebo zrušení eventu sa pri ňom už neponúka rýchla ani cenová ponuka.
- Technické: migrácia 0176 (žiadosti o archívnu techniku).

### 9.15 – 20. 11. 2026

- **Nakladanie do dodávky presnejšie**: hmotnosť case = prázdny case a technika, ktorá v ňom ide. Do plánu sa
  počíta aj technika mimo cases, ktorá má rozmery boxu (repro, sub…) – každý kus zvlášť. Hore je spolu kg a m³.
- Opravené: rozmery case vo formulári (Šírka, Hĺbka, Výška) sa od 9.10 ukladali do iných stĺpcov, než s akými
  počíta sklad a nakladanie. Teraz sedia všade; rozmery case zapísané po 9.10 si skontrolujte.

### 9.14 – 20. 11. 2026

- **Predaná technika**: nový stav „Predaná“ s dátumom, kupcom a sumou. V zozname techniky sa neukazuje, ale je
  stále v Technike – tlačidlo „Predaná technika (N)“. Nikde sa už neponúka (eventy, výpožičky, plagáty…).
- **Archívna technika**: nový stav „Archívna“ – vidno ju v Technike, ale na event alebo výpožičku ju môže pridať
  len CEO firmy (vo firme bez CEO admin). Pravidlo stráži aj databáza.
- Technické: migrácia 0175 (stavy predaná a archívna, kontrola pri evente a výpožičke).

### 9.13 – 20. 11. 2026

- **Zmluva k eventu**: v detaile eventu tlačidlo „Zmluva“ pripraví vzor zmluvy o technickom zabezpečení podujatia
  alebo o prenájme techniky. Dodávateľ sa doplní z vystavovateľa cenových ponúk, objednávateľ z organizátora
  (obchodné meno, sídlo, IČO, konateľ), predmet z eventu (termín, miesto, časy, elektrina, technika). Doplníte cenu,
  DPH, zálohu, splatnosť, storno podmienky a ďalšie dojednania a vytlačíte ju alebo uložíte ako PDF (aj z mobilu).
  Je to vzor – pred podpisom ho skontrolujte. Nič sa neukladá.

### 9.12 – 20. 11. 2026

- **Plagát inventára trussu po sériách**: diely sa delia podľa série (napr. F34 a F34 P) – najprv rovné diely
  všetkých dĺžok spolu, potom rohy, T-čká a kríže tej istej série, a nakoniec adaptéry, základne a spojky.
  Predtým bola každá dĺžka samostatná časť.

### 9.11 – 20. 11. 2026

- **Farby a gobá priamo pri kanáloch**: v tabuľke kanálov sa riadok Color Wheel alebo Gobo rozklikne a dajú sa
  zapísať farby na koliesku (farba z palety alebo fotka, názov, DMX hodnota napr. „10–19“) a gobá (obrázok –
  fotka alebo z návodu, názov a DMX hodnota). Pri svetle s viacerými gobo kolieskami má každé svoje gobá.
- V detaile svetla sa farby kolieska aj gobá ukážu ako obrázky s DMX hodnotami.
- Samostatná časť „Farby“ s krúžkami R, G, B… vo formulári už nie je – miešanie farieb sa berie z kanálov
  (Red, Green, Blue…).
- GDTF súbor doplní aj gobá z gobo koliesok.

### 9.10 – 20. 11. 2026

- **Rozmery case a reprákov s obrázkom**: Šírka (zľava doprava), Hĺbka (spredu dozadu) a Výška (od zeme hore)
  s obrázkom, ako merať, a upozornením merať celý vonkajší rozmer vrátane guľových rohov a koliesok – kvôli
  skladaniu do dodávky. Pri case aj repráku sa dá zapísať, či sú rozmery s rohmi alebo bez, a kde sú kolieska
  (zospodu, vzadu, na boku); pri repráku aj výška spodku nad zemou.
- **Celková váha techniky pri evente** (technika × počet a prázdne cases). Pri case je hmotnosť teraz výslovne
  hmotnosť prázdneho case.
- Event po termíne sa už neukazuje ako „Plánovaný“, ale ako „Odohraný“.
- Technické: migrácia 0174 (rohy a kolieska pri cases).

### 9.9 – 20. 11. 2026

- **Kanály DMX módu ako tabuľka**: po zadaní počtu kanálov (napr. 10) sa ukáže tabuľka s 10 riadkami – čo kanál
  robí a predvolená hodnota. Obe sa vyberajú z rozbaľovacieho zoznamu (Dimmer, Pan, Shutter, Open, 50 %…) alebo sa
  dajú napísať cez „Iné – napísať…“; ikonka sa doplní podľa názvu. Celý zoznam z návodu sa dá vložiť naraz
  tlačidlom „Vložiť zoznam“.
- Opravené: formulár techniky na mobile už nepreteká do strany.

### 9.8 – 20. 11. 2026

- **Tlač z mobilu a tabletu**: na telefóne sa tlačová strana ukáže ako celá A4 (zmenšená), nie rozhádzaná podľa
  šírky displeja. Tlačidlo Tlačiť na mobile a tablete pripraví PDF a otvorí zdieľanie – odtiaľ sa dá vytlačiť
  (AirPrint), uložiť alebo poslať. Platí pre tlač eventu, výpožičky, patch listu, DMX, cenových ponúk, plagátu
  inventára, hárkov cases, QR štítkov, Wi-Fi, IP/MAC adries a hromadnú tlač.
- Pri suboch sú „horna“ a „slimák“ jedna voľba: Horna (slimák).

### 9.7 – 20. 11. 2026

- **DJ hrania**: pri evente sa dá zvoliť, či je to bežný event alebo DJ hranie niekoho z firmy. Nové DJ hranie
  založíte tlačidlom „DJ hranie“ v Eventoch. Namiesto posádky má časť „Kto hrá“ (ľudia sa pridávajú ako DJ).
- V kalendári majú DJ hrania vlastnú farbu a ikonku, dajú sa skryť alebo ukázať zvlášť a pri každom je, kto hrá.
  V zozname eventov a v detaile majú štítok DJ.
- Sekcia „DMX módy a farby“ je aj pri technike s viacerými kusmi (napr. 10 hláv v cases). Pri svetle bez zapísaných
  DMX módov ponúkne ich doplnenie.
- Technické: migrácia 0173 (druh eventu).

### 9.6 – 9. 11. 2026

- **DMX módy v detaile svetla**: nová sekcia „DMX módy a farby“ s prepínaním módov a prehľadnou tabuľkou kanálov.
  Pri každom kanáli je ikonka podľa toho, čo robí (stmievanie, shutter, farba, pozícia, gobo, prizma, zoom, efekty,
  rýchlosť, ovládanie), a farebné kanály (Red, Green, Blue…) majú bodku vo svojej farbe.
- Pri kanáli sa dá zapísať aj predvolená hodnota – za zvislú čiaru, napr. „Pan | 50 %“ alebo „Shutter | Open“.
  Pri zadávaní kanálov je náhľad tabuľky a upozornenie, keď počet riadkov nesedí s počtom kanálov módu.
- **Farby svetla**: z čoho svetlo mieša farby (R, G, B, W, A, UV, lime, CMY, CTO) a či má farebné koliesko – koľko
  farieb na ňom je a ich názvy s farbou. Farba sa doplní sama podľa názvu (napr. Tmavomodrá, CTO, Congo blue), dá sa
  vybrať aj z palety alebo pridať jedným ťuknutím zo zoznamu bežných farieb. Pri svetlách bez zadaných farieb ich
  appka odhadne podľa názvov kanálov.
- GDTF súbor svetla doplní aj farebné koliesko s farbami, miešanie farieb a predvolené hodnoty kanálov.
- V DMX patchi eventu sa pri svetle dá rozbaliť rozpis kanálov s konkrétnymi DMX adresami.

### 9.5 – 9. 11. 2026

- **Licencie programov**: v Technike je nové tlačidlo „Licencie programov“. Zapíšete, aké programy máte kúpené,
  edíciu, počet inštalácií, na koho účet, kedy ste ich kúpili, dokedy platia (alebo že sú trvalé), cenu a na ktorom
  počítači z techniky bežia. Licencie, ktoré čoskoro končia alebo už skončili, svietia hore.
- Licenčný kľúč vidí a mení len ten, kto smie upravovať techniku. Ostatní vidia len zoznam programov.
- **Certifikácie pri ľuďoch**: v detaile človeka v Zamestnancoch je nová sekcia Certifikácie (napr. práca vo výškach,
  elektro vyhláška) s tým, kto ich vydal, číslom preukazu a platnosťou. Pridá ich správca tímu alebo človek sám.
- Technické: migrácia 0172 (licencie programov a certifikácie).

### 9.4 – 8. 11. 2026

- **Zisk z eventov**: nová stránka v menu ukáže za rok alebo mesiac príjem bez DPH, náklady a zisk každého eventu
  s maržou a poradie klientov podľa zisku. Vidí ju len ten, kto spravuje peniaze firmy (Zapisovať a vyplácať odmeny).
- Pri evente (karta Doprava a peniaze) je **rozpis zisku**: príjem (zo zapísaných platieb, inak z prijatej či poslanej
  ponuky) mínus odmeny posádke, doprava (km × sadzba), výdavky, prenájom od partnerov, subdodávky a opotrebenie
  techniky. Ďalšie náklady sa dajú pridať aj s firmou, od ktorej sú.
- Nastavenie výpočtu: náklad na 1 km auta a koľko dní v roku je technika na akciách (na opotrebenie z nákupnej ceny).
- Technické: migrácia 0171 (náklady eventov a nastavenie zisku).

### 9.3 – 8. 11. 2026

- **Detail eventu na karty**: Prehľad, Technika, Posádka, Doprava a peniaze a Podklady – vždy vidíte len jednu časť
  namiesto dlhej stránky so všetkými sekciami.
- **Doprava: viac áut v jeden deň** – tlačidlo „Ďalšie auto v tento deň“. Každé auto má popis (napr. dodávka alebo
  meno šoféra), počet otočiek a vlastné „kde sa spalo“ – napríklad jedno auto sa vrátilo domov a druhé ostalo na akcii.
- Kalendár je prehľadnejší: hlavná cesta je „Kalendár v mobile“ (odber, ktorý sa aktualizuje sám). Jednorazové
  stiahnutie .ics je ako malý odkaz v tej istej sekcii a tlačidlo Google Kalendára v detaile eventu je preč, aby sa
  event v kalendári neukázal dvakrát.
- Technické: migrácia 0170 (viac záznamov dopravy v jeden deň).

### 9.2 – 8. 11. 2026

- **Program po dňoch už pri pridávaní eventu**: po zadaní dátumov od–do sa ku každému dňu dá vybrať, čo sa deje
  (stavba, event, balenie, cesta, voľno), časy od–do a poznámka. Appka navrhne stavbu prvý deň, event a balenie
  posledný deň. Kto ide ktorý deň, sa nastaví pri posádke.
- V detaile eventu už nie sú hore „Časy (prvý deň)“ – časy sú v programe po dňoch (pri evente bez programu ostávajú).
- Na počítači je **Miesto a elektrina vedľa Organizátora a firiem** (užší a širší stĺpec), na mobile pod sebou.
- Dátum narodenia pri človeku z firmy sa neuloží s nezmyselným rokom (napr. 19999 z preklepu).

### 9.1.2 – 8. 11. 2026

- Ukážková firma sa už nepočíta ako iná firma: človek zo vzorových eventov ukážky už nie je „v termíne v posádke
  inej firmy“ a technika nie je „na evente inej firmy“.
- Firmy a kontakty sú zarovnané: karty sa skladajú pod seba bez prázdnych miest, údaje firmy sú pod názvom a pri
  každom človeku je meno s číslom vľavo a tlačidlá vpravo v jednom riadku (na mobile „Do kontaktov“ len ako ikona).
- Technické: migrácia 0169 (kolízie bez ukážkovej firmy).

### 9.1.1 – 8. 11. 2026

- Kalendár v mobile: tlačidlo „Pridať do Google Kalendára“ otvorí potvrdenie odberu v tvare, ktorý Google prijme.
- Pri odkaze je vidieť, pre ktorú firmu je (pri viacerých firmách sa odkaz robí pre práve zvolenú).
- Upozornenie, že Google Kalendár načítava zmeny pomalšie (až raz za deň); iPhone a TickTick zhruba do hodiny.

### 9.1 – 8. 11. 2026

- **Kalendár v mobile** (Kalendár → Kalendár v mobile): vytvoríte si odkaz a pridáte ho do Google či Apple kalendára,
  Outlooku alebo TickTicku (Notion Calendar cez Google). Eventy, kde ste v posádke – alebo všetky eventy firmy –
  sa tam objavia samé a zmena termínu sa prejaví aj v mobile. Odkaz sa dá kedykoľvek zrušiť alebo vytvoriť nový.

### 9.0 – 8. 11. 2026

- **Elektrika po miestach**: v detaile eventu rozdelíte techniku podľa miest (strecha, predná a zadná rampa, svetlá na
  pódiu, predné svietenie, hlavný zvuk, odposluchy, kapela…). Ku každému miestu appka rozfázuje záťaž a odporučí
  prívod – minimálny aj optimálny (s rezervou 20 %), jednofázový aj trojfázový – a pri svetlách počet okruhov Socapexu.
- **Externý dimmer**: pri svetle bez DMX (halogénový fresnel, PAR, blinder) zaškrtnete „Stmieva sa externým dimmerom“.
  V elektrike eventu sa potom odporučí dimmer 230 V alebo 400 V, počet kanálov a prívod k nemu.
- **Elektrocentrály**: k eventu pridáte centrály – vlastné aj požičané od firmy z Kontaktov. Appka spočíta, koľko kVA
  treba (minimálne aj s rezervou) a či pridané centrály stačia.
- **Kontrola dostupnosti pri plánovaní**: keď na event pridáte viac kusov, než je v termíne voľných, appka napíše,
  koľko chýba a kde technika je (iný event, výpožička, servis) a ktoré prepojené firmy ju majú.
- **Hromadný presun skenovaním** (Cases → Hromadný presun): naskenujete viac cases a techniky za sebou a jedným
  ťuknutím ich uložíte na miesto v sklade, pridáte na event alebo pošlete do servisu. Štítok miesta nastaví cieľ.
- Appka sa na mobile pri prvom otvorení načíta rýchlejšie.
- Technické: migrácie 0166 (elektrika po miestach), 0167 (príprava kalendára do mobilu) a 0168 (doladenie) – `supabase/update-all.sql`;
  automatický test všetkých obrazovík v prehliadači (`npm run test:e2e`).

### 8.19 – 8. 11. 2026

- **Čo je nové po anglicky**: pri anglickej appke sú všetky verzie zmien v angličtine (aj s anglickým dátumom).
- **Právne stránky po anglicky**: Ochrana súkromia, Cookies a úložisko a Podmienky používania majú anglickú verziu
  (pri rozpore platí slovenská).

### 8.18.1 – 8. 11. 2026

- Vo Vývojár → Návrhy do katalógu a v Databáze techniky sú technické údaje modelu oddelené bodkou („Zosilňovač ·
  2 Ω 3500 W · …“) – predtým sa zliali do jedného slova.

### 8.18 – 8. 11. 2026

- **„Údaje z databázy techniky sú podľa mňa správne“**: pri technike s modelom z databázy, ktorý ešte nie je overený,
  sa dá zaškrtnúť, že údaje sedia. Vývojárovi sa to ukáže hore v Databáze techniky a overí to jedným klikom.
- **Zmenené údaje idú na kontrolu**: keď pri modeli z databázy zmeníte alebo doplníte technické údaje, po uložení sa
  zmena pošle vývojárovi – uvidí pôvodnú aj novú hodnotu a zmenu prijme do databázy pre všetkých alebo zamietne.
- **Čo overovať najskôr**: vývojár pri každom modeli vidí, koľko firiem a kusov ho používa, a môže zoradiť
  „Najpoužívanejšie vo firmách“.
- **Zoznam techniky si pamätá zoradenie** aj po zatvorení appky a na ďalších zariadeniach.

### 8.17.2 – 8. 11. 2026

- **Pulty na svetlá v databáze techniky**: MA Lighting (grandMA2 / grandMA3), Avolites, ChamSys, ETC, High End Systems
  (Hog), Obsidian (ONYX), Martin, Zero 88, LightShark, LSC, Strand, Jands, ADJ a ENTTEC, aj svetelný softvér.

### 8.17.1 – 8. 11. 2026

- **Ďalšie modely v databáze techniky**: zosilňovače (Powersoft, Lab.gruppen, Crown, Yamaha, QSC, d&b, L-Acoustics,
  MC² Audio, Linea Research, Electro-Voice, Behringer) s počtom kanálov a pri mnohých aj výkonom, DI a reamp boxy
  (Radial, BSS, Klark Teknik, Palmer, Behringer, Whirlwind, Countryman, ART), stojany K&M a Gravity, NovaStar
  (LED procesory, karty, optické prevodníky) a Blackmagic Design (prepínače ATEM, prevodníky, Videohub, HyperDeck).
- **IT**: všetky iPady a MacBooky, najpredávanejšie mobily, tablety a notebooky.

### 8.17 – 8. 11. 2026

- **Prepojenie firmy v kontaktoch aj bez IČO**: pri „Už majú firmu v RigTracku“ sa dá zadať ich kód na prepojenie
  (nájdu ho v Nastavenia → Prepojené firmy). Hľadanie podľa názvu už nezáleží na diakritike, bodkách ani „s.r.o.“
  či „a.s.“ – stále sa však musí zhodovať celý názov.
- **DJ technika v databáze techniky**: Pioneer DJ (CDJ, XDJ, DJM, DDJ, PLX, RMX, slúchadlá HDJ, monitory a PA boxy
  XPRS), AlphaTheta, Denon DJ (SC, Prime, MC, X a staršie DN) a Technics (SL-1200 / SL-1210 vrátane limitovaných
  edícií, SH mixy).
- **Digitálne pulty s údajmi**: DiGiCo, Allen & Heath, Midas, Yamaha a Soundcraft – počet kanálov, váha, fadery,
  sloty a rozširujúce karty (DMI, MY, CM-1, DN32).
- **Mikrofóny s frekvenčným rozsahom** (Shure, Sennheiser, AKG, Audix, Neumann, DPA, Audio-Technica, Electro-Voice,
  Beyerdynamic, Røde), **bezdrôty a in-ear** so zostavou prijímač + vysielače (Shure, Sennheiser, Wisycom,
  Audio-Technica), **stageboxy** s počtom vstupov / výstupov a protokolom a **procesory** dbx, Lake, XTA a Klark Teknik.
- **Technics Hi-Fi** (zosilňovače, receivery, CD, decky, tunery, reproduktory, slúchadlá) a **prenosky** (Ortofon,
  Shure, Audio-Technica, JICO, Stanton a ďalšie).

### 8.16.1 – 8. 11. 2026

- **Značka „Unknown“ v databáze techniky** pre techniku bez značky: bežné beamy (7R, 9R…), LED spoty, washe, pary,
  bary, blindre, stroboskopy, výrobníky hmly, spark machine a ďalšie efekty, boxy, suby, odposluchy, zosilňovače,
  mikrofóny, bezdrôty, stageboxy, stojany, truss, DI boxy, DJ a video technika. Vyberiete ju ako výrobcu a doplní sa
  aspoň typ.

### 8.16 – 8. 11. 2026

- **Výber značky a modelu z databázy pri každom druhu techniky**: okrem zvuku, svetiel, hliníka a pódia aj pri DJ
  technike, videu, IT, spotrebičoch, kábloch (DI boxy), spotrebnom materiáli a pri „Ostatné“.
- **Vyše 550 nových modelov v databáze techniky**: digitálne a analógové pulty (s počtom kanálov), mikrofóny
  (dynamické / kondenzátorové), bezdrôty a in-ear, stageboxy, zosilňovače, procesory, stojany, DI boxy, DJ technika
  (playery, mixy, gramofóny, kontroléry), kamery, gimbaly, statívy, objektívy, video prepínače, LED procesory,
  projektory, mobily, tablety, notebooky, sieťové prvky, kávovary, ohrievače a batérie, gaffer páska či náplne do
  výrobníkov hmly.
- Pri týchto modeloch sú zatiaľ základné údaje (najmä typ) – ostatné sa dopĺňajú postupne.

### 8.15 – 6. 11. 2026

- **L-Acoustics v spoločnej databáze techniky**: X, S (Syva, Soka), A, K (Kiva II, Kara II, K3, K2, K1), L2 / L2D
  a suby (SB, KS) s frekvenciami, max SPL, uhlom, meničmi, váhou a rozmermi, a zosilňovače LA12X, LA7.16 (i), LA4X, LA2Xi a LA1.16i.
- **Ktoré zosilňovače box poháňa**: pri boxe L-Acoustics je vidieť (pri výbere modelu aj v detaile techniky), že ide
  len na ich zosilňovače, na ktoré a koľko boxov zvládne jeden výstup a celý zosilňovač (napr. K2: LA12X 3 / 3,
  LA7.16 1 / 4, LA4X 1 / 1).
- **Pripomienka pri evente a výpožičke**: keď sú na nich boxy L-Acoustics a chýba ich zosilňovač – alebo je ich málo
  na počet boxov –, ukáže sa upozornenie. Funguje samo, netreba nastavovať pravidlo.
- U L-Acoustics „Active“ znamená bi-amp (2 kanály zosilňovača), nie vlastný zosilňovač – v databáze sú preto ako
  pasívne s bi-ampom.

### 8.14 – 6. 11. 2026

- **Databáza techniky načíta všetky modely** – predtým sa načítalo najviac 1 000, takže časť značiek a modelov
  pri výbere techniky chýbala.
- **Úprava modelu (Vývojár)**: všetky údaje, ktoré k druhu patria, aj prázdne, v mriežke vedľa seba; typy, zdroje
  a podobne sa vyberajú zo zoznamu; DMX módy po riadkoch (názov, počet kanálov, rozpis kanálov) namiesto surového
  zápisu. Tlačidlo Upraviť je rovnako veľké ako Overiť, „Overiť zobrazené“ je preč.
- V okne Vývojár je sekcia Databáza techniky len s návrhmi od firiem a odkazom na celú databázu.
- **Po novej verzii sa stránka sama obnoví**, keď stará otvorená verzia nenájde súbor inej stránky (doteraz sa
  ukázala chyba „Niečo sa pokazilo“).

### 8.13 – 5. 11. 2026

- **Vývojár → Celá databáza techniky** (samostatná stránka): filtre podľa druhu, značky, overenia a toho, či model
  má technické údaje, hľadanie a strany po 100 modeloch. Pri každom modeli úprava druhu, značky, modelu a jednotlivých
  technických údajov (pridať, zmeniť, odobrať), príznak „Údaje sú overené“ a zmazanie. „Overiť zobrazené“ overí
  naraz všetko, čo filtre ukazujú.
- Pri každom modeli je vidieť, **čo chýba** (podľa druhu – napr. pri boxe výkon, frekvencie, váha, rozmery), a filter
  „Neúplné / Úplné“.
- **Kód Thomann** (číslo artiklu) pri modeli – z neho vedie odkaz priamo na produkt v Thomanne.
- Stránka je len pre vývojára: komu to appka nedovolí, toho presmeruje preč aj pri ručne zadanej adrese.

### 8.12 – 5. 11. 2026

- **RCF v spoločnej databáze techniky** podľa katalógov Touring 2026 a Portable: line array HDL (50-A 4K, 30-A,
  28-A) a ich suby, KX, NXL / NXW, NX (aj monitory NX-SMA), ART 9 a ART MK5, EVOX, suby SUB 9000 / 8000 / AX / MK3
  a procesory DX – typ, výkon, frekvencie, max SPL, uhol, meniče, výhybka, váha a rozmery.

### 8.11 – 5. 11. 2026

- **Overené / neoverené údaje v spoločnej databáze techniky**: pri výbere modelu je vidieť, či údaje overil
  vývojár („údaje sú overené“), alebo ich treba skontrolovať. Všetko prevzaté z katalógov výrobcov a z Open Fixture
  Library je zatiaľ neoverené.
- **Vývojár → Databáza techniky**: filter Neoverené / Overené / Všetko, pri každom modeli jeho údaje a tlačidlo
  Overiť; „Overiť zobrazené“ overí naraz všetko, čo hľadanie ukazuje (napr. celú značku). Schválený návrh od firmy
  je overený hneď.
- **Global Truss podľa katalógu 2023** (Nemecko): rovné diely F14 až F54 vrátane čiernych a P verzií s kódom
  (napr. F34200), dĺžkou a váhou. Diely z amerického katalógu (iné kódy) sú odstránené.
- **Spojky Global Truss**: half coupler, swivel coupler a selflock háky s priemerom rúry a nosnosťou – pri svetlách,
  typ Klemy.
- **JBL EON700, EON ONE a PRX900**: typ, výkon, meniče, max SPL, frekvencie a uhol podľa katalógu 2026.

### 8.10.1 – 5. 11. 2026

- Výrobníky hmly (hazery) sú v spoločnej databáze techniky pri svetlách, nie pri spotrebičoch – pri svetle → typ
  Hazer ich nájdete medzi značkami.

### 8.10 – 5. 11. 2026

- **Hliník Global Truss a Duratruss v databáze techniky**: rovné diely F14, F23, F24, F31, F32, F33, F34, DT34P
  a DT44P s kódom, dĺžkou a váhou (napr. Global Truss → „F34 – 2 m (SQ-4112)“).
- **JBL 2026**: VRX900 (aj aktívne VRX932LAP a VRX918SP), VTX A, V, F a M, VTX suby (B15, B18, B28, S25, S28),
  SRX900 a PRX400 – typ, aktívny / pasívny, výkon, meniče, frekvencie, citlivosť, impedancia a uhol podľa katalógu.
- **Bezdrôtové systémy Shure**: BLX, GLX-D+, SLX-D, QLX-D a ULX-D – prijímač a frekvenčné pásmo.

### 8.9 – 5. 11. 2026

- **Hliník TAF v spoločnej databáze techniky**: vyše 300 rovných dielov (FT, HT, PT, TT, TC, FTR, GS…) s typom
  (1–4-point, ground support), dĺžkou a váhou z katalógu výrobcu – vyberiete napr. TAF → FT34-200 a vyplní sa samo.
- **Pódium Nivtec v databáze techniky**: dosky, vrchné stupne, nohy 20–200 cm (pevné, nastaviteľné, oceľové),
  schodnice a zábradlia s rozmerom a váhou. Pri pódiu sa teraz tiež vyberá značka a model.
- Z databázy sa pri hliníku dopĺňa aj dĺžka dielu.

### 8.8 – 5. 11. 2026

- **Vyše 650 svetiel v spoločnej databáze techniky** (Open Fixture Library, 138 výrobcov – Robe, Chauvet, ADJ,
  Cameo, Martin, Clay Paky a ďalší): pri svetle vyberiete značku a model a vyplní sa typ, zdroj svetla, príkon,
  váha a DMX módy s rozpisom kanálov. Údaje, ktoré už v databáze boli, ostali.
- V O aplikácii je uvedený zdroj údajov o svetlách.

### 8.7 – 5. 11. 2026

- **Nahrať GDTF súbor pri svetle**: súbor svetla z gdtf-share.com (rovnaký ako pre grandMA či Vectorworks) vyplní
  výrobcu, model, všetky DMX módy aj s rozpisom kanálov, príkon, váhu a zdroj svetla. Súbor sa číta len vo vašom
  prehliadači a nikam sa neposiela; model mimo databázy ide po uložení na overenie do spoločnej databázy techniky.

### 8.6.2 – 5. 11. 2026

- **Spoločná databáza techniky – údaje z listov výrobcu**: JBL VRX932LA-1, VRX928LA, VRX915M, SRX712M a VT4880
  (výkon, SPL, citlivosť, impedancia, frekvencie, uhol, výhybka, meniče, konektory, váha a rozmery) a zosilňovače
  Crown I-Tech 4000 / 6000 / 8000. Pri výbere modelu sa údaje vyplnia samy.
- Pri zosilňovačoch sa z databázy dopĺňa aj výkon pri 2, 4 a 8 Ω a v bridge.

### 8.6.1 – 5. 11. 2026

- **Nová verzia sa ponúkne na každej stránke** – aj pri prihlásení, výbere firmy, Návode či tlači (doteraz len vo
  vnútri firmy). Okno je nad všetkým ostatným, nič ho nezakryje, a do tlače sa nedostane.

### 8.6 – 5. 11. 2026

- **Angličtina aj tam, kde chýbala**: Prehľad (štatistiky), popisy modulov, Kancelária, hlášky pri ukladaní,
  počasie, pódium a ďalšie – vyše 400 textov navyše. Čo slovník pozná, sa v angličtine preloží všade, kde sa zobrazí.
- **Tlačidlo Aktualizovať** pri novej verzii fungovalo zle, keď vyšli dve verzie tesne po sebe – teraz prepne vždy
  (a keby nie, stránku obnoví samo).
- **Technika z databázy bez údajov**: keď model zo spoločnej databázy technické údaje ešte nemá (alebo len pár),
  hore sa ukáže, že údaje o ňom zatiaľ nie sú známe a treba ich doplniť ručne.

### 8.5 – 5. 11. 2026

- **Celá appka v angličtine**: po prepnutí na EN sú po anglicky všetky obrazovky – technika, cases, eventy,
  sklad, výpožičky, objednávky, vozidlá, servis, siete, kalkulačky, štatistiky, nastavenia, Návod a tipy aj hlášky.
  Anglický slovník sa stiahne len pri angličtine, slovenčinu nespomalí. Hárky na tlač, štítky, plagáty a cenové
  ponuky pre klientov ostávajú po slovensky.
- **Technika: výrobca a model hneď hore** pod druhom a názvom – model zo spoločnej databázy vyplní údaje nižšie
  ešte predtým, než sa k nim dostanete.

### 8.4 – 5. 11. 2026

- **Jazyk SK / EN** (1. časť): prepínač v Nastaveniach → Účet, na úvodnej stránke a pri prihlásení; jazyk sa uloží
  k účtu (na každom zariadení rovnaký). V angličtine je zatiaľ menu, Prehľad, Hľadať všade, skenovanie, prihlásenie,
  úvodná stránka a pätička; ďalšie časti appky pribudnú postupne, dovtedy ostávajú po slovensky. Hárky na tlač
  a štítky sú vždy po slovensky.
- Nový prehliadač bez zvoleného jazyka: slovenčina pre slovenský a český prehliadač, inak angličtina.

### 8.3 – 5. 11. 2026

- **Spoločná databáza techniky**: pri pridávaní techniky (zvuk, svetlá, video, DJ, hliník, IT, spotrebiče) najprv
  značka (napr. JBL), potom jej model – model z databázy doplní technické údaje. Na konci zoznamu „Iná značka / Iný
  model“: dopíšete vlastný, technika sa uloží firme a model ide ako návrh do databázy. Na začiatok asi 100 známych
  značiek a modelov.
- **Vývojár → Databáza techniky – návrhy na overenie**: rovnaký model od viacerých firiem je jeden riadok s počtom
  firiem; schváliť (aj s opravou značky, modelu a druhu) alebo zamietnuť s dôvodom; hľadanie a mazanie v katalógu.
- Do databázy idú len technické údaje modelu – nikdy sériové čísla, ceny, poznámky ani nič o firme.
- Nová migrácia: `0146` (je aj v `supabase/update-all.sql`).

### 8.2 – 5. 11. 2026

- **Úvodná stránka RigTracku** pre každého: čo appka vie, ukážky z ukážkovej firmy a ako začať, s tlačidlami
  Prihlásiť sa a Mám pozvánku (otvorí rovno vytvorenie účtu). Bez prihlásenia sa ukáže na hlavnej adrese, inak na
  /home; odkaz „Úvod“ je v pätičke.

### 8.1 – 5. 11. 2026

- **Plagát inventára – drobný údaj pri technike**: malým sivým písmom vedľa počtu reproduktor aktívny / pasívny,
  bezdrôtový systém a in-ear frekvencia (napr. 470–790 MHz) a svetlo LED, výbojka, halogén alebo laser.
- **Plagát inventára – čia technika**: zaškrtnete, či na plagáte má byť aj technika zamestnancov a technika
  zdieľaných (prepojených) firiem; technika zdieľanej firmy má vlastnú dlaždicu s názvom firmy.

### 8.0 – 3. 11. 2026

- **Hľadať všade** hore na Prehľade: jedno políčko cez techniku, cases, eventy, firmy, kontakty, úlohy, poznámky
  a miesta v sklade. Bez ohľadu na diakritiku, viac slov zúži výsledky, „#7“ nájde kus číslo 7 aj s tým, v ktorom case
  je. Enter otvorí prvý výsledok.
- **Skenovať QR** hore na Prehľade: kamera hneď, štítok techniky, case alebo miesta otvorí jeho detail.
- **Návod a tipy**: nová stránka s krátkymi „ako na to“ (sklad, sady cases, príslušenstvo, vrátenie po evente,
  tlač) a hľadaním v nej – odkaz v pätičke a v Nastaveniach → O aplikácii.

### 7.19.1 – 3. 11. 2026

- Príslušenstvo v obsahu sady: zmeny sa zapíšu až tlačidlom **Uložiť** (alebo Zrušiť). Poradie je priamo v zozname –
  príslušenstvo hore s číslom 1., 2., 3. a šípkami, ostatný obsah pod ním.

### 7.19 – 3. 11. 2026

- **Príslušenstvo naraz pre celú sadu cases**: na stránke sady (napr. K10 Case #1–#5) tlačidlo „Príslušenstvo
  v obsahu“ – zaškrtnete, čo je na hárku s obsahom príslušenstvo (lanko, hák, omega…), a platí to vo všetkých cases
  sady naraz.
- **Poradie príslušenstva** na hárku s obsahom sa dá meniť šípkami (na stránke sady aj pri hárku case); platí pre
  hárky všetkých cases.
- **Čísla kusov na hárku s obsahom**: pri technike evidovanej po kusoch (napr. svetlá) je pod názvom, ktoré kusy do
  case patria – napr. „#3, #4“.

### 7.18.1 – 3. 11. 2026

- Technika rozdelená do cases: časti sú zoradené podľa case (#1, #2, #3…), mimo case na konci.

### 7.18 – 3. 11. 2026

- **Dať do viacerých cases naraz**: pri technike počítanej na kusy (napr. háky, svorky) na stránke so všetkými časťami
  tlačidlo „Dať do viacerých cases“ – zaškrtnete cases, zadáte počet do každého a kusy mimo case sa rozdelia jedným
  klikom. Sama navrhne cases zo sady, kde technika ešte nie je, s rovnakým počtom ako v ostatných; kde už je, kusy
  sa pridajú k nej.

### 7.17 – 3. 11. 2026

- **Vrátenie po evente** v detaile eventu: čo sa pri odchode naložilo a pri návrate neodškrtlo. Pri každej veci
  **Strata** alebo **Poškodené** – zapíše sa rovno do Škôd a úrazov (s eventom a poznámkou). Tlačidlo **Uzavrieť
  vrátenie** uloží, kto a kedy ho uzavrel a čo chýbalo; event potom zmizne z „Ešte vonku“ na Prehľade. Uzavrieť môže
  posádka eventu alebo kto upravuje eventy, znova otvoriť len ten, kto upravuje eventy.
- Prehľad: klik na event v „Ešte vonku a vrátené“ otvorí rovno vrátenie v detaile eventu.
- Škody a úrazy: nový druh **Strata**.
- Nová migrácia: `0145` (je aj v `supabase/update-all.sql`).

### 7.16 – 3. 11. 2026

- **Hliník leží na Mieste spolu s cases**: samostatný druh „Hliník“ zmizol, je len Miesto. Pri mieste je tlačidlo
  „Hliník je na tomto mieste“ a potom „Otvoriť hliník“ so stohmi trussov; cases sa naň ukladajú ako doteraz.
  Existujúce miesta s hliníkom sa zmenili na Miesto samy.
- **Rozmery miesta v metroch**: v Upraviť plán pri mieste, miestnosti, stene a stĺpe zadáte dĺžku a šírku v m.
- **Uložiť case do regála bez výberu police**: tlačidlo „Uložiť sem“ už nie je sivé – bez zvolenej police sa case
  uloží na prvú policu, kde je miesto (case bez rozmerov počíta ako 60 cm). Platí aj pri skenovaní.
- **Plagát inventára na A4 aj A5**, na výšku aj na šírku (aj v tlačovej fronte).
- Nová migrácia: `0144` (je aj v `supabase/update-all.sql`).

### 7.15 – 3. 11. 2026

- **Rýchlejšia databáza**: pravidlá prístupu overujú prihláseného používateľa raz na dopyt namiesto pri každom
  riadku, pri čítaní sa kontroluje jedno pravidlo namiesto dvoch a pribudli indexy pre prepojenia tabuliek –
  zoznamy techniky, cases a eventov sa načítajú rýchlejšie, najmä keď dát pribúda. Oprávnenia sa nemenia.
- Upratanie bezpečnosti: interné funkcie databázy sa nedajú volať zvonku, rozšírenie na odosielanie push upozornení
  je vo vlastnej schéme.
- Vývoj: testy bežia asi 3,5× rýchlejšie, zostavenie stránky má pevnú verziu systému.
- Nová migrácia: `0143` (je aj v `supabase/update-all.sql`).

### 7.14 – 3. 11. 2026

- **Overenie, že nie ste robot** (Cloudflare Turnstile) pri prihlásení, registrácii a obnove hesla – chráni účty aj
  pred hádaním hesiel mimo appky. Väčšinou nič nepýta, len krátko overí prehliadač.
- Zásady ochrany súkromia a cookies doplnené o Cloudflare Turnstile.

### 7.13 – 3. 11. 2026

- **Demo firma doplnená**: plán skladu (regály s policami a paletami, palety na zemi, hliník, kancelária, brána, okno,
  stĺp), cases uložené na regáli a palete, hliník v stohoch, činnosti pred / na / po evente a bezdrôtový systém
  s vysielačmi. Existujúce demo firmy sa doplnili samy.
- README: nové snímky (plán skladu, regál spredu, hliník, plagát inventára, IP tabuľka), staré odstránené.
- Opravené staršie migrácie, aby sa `supabase/update-all.sql` dal znova spustiť aj na databáze s novými dátami.
- Nová migrácia: `0142` (je aj v `supabase/update-all.sql`).

### 7.12 – 3. 11. 2026

- **Registrácia**: potvrdenie „Mám aspoň 16 rokov a súhlasím s podmienkami používania“ (s odkazmi na podmienky a ochranu
  súkromia).
- **Podmienky používania**: časť Vek a postup na nahlásenie nezákonného obsahu alebo porušenia autorských práv.
- Doplňujúci právny audit (vek, sledovanie, e-maily, predplatné, autorské práva) – `docs/AUDIT-2026-11-doplnok.md`.

### 7.11 – 3. 11. 2026

- **Vlastné farby skladu** (Nastavenia → Sklad → Farby v pláne): regál, miesto, hliník, miestnosť, dvere, okno, stĺp a stena;
  „Predvolená“ vráti pôvodnú farbu.
- **Farba typu palety**: pri každom type palety vlastná farba v pláne (inak drevená hnedá, plastová čierna).
- Nová migrácia: `0141` (je aj v `supabase/update-all.sql`).

### 7.10.1 – 3. 11. 2026

- **Sada cases**: QR štítky, Obsahy a Štítky všetkých; tlačidlá „do tlače“ sú až na stránke tlače. „Pridať ďalší do sady“
  je sivý riadok pod posledným case. Späť z tlače vráti do sady.
- **Tlačiť všetko naraz**: pri obsahoch výber A4 / A5 a na výšku / na šírku; obsahy aj štítky sa dajú pridať do tlačovej
  fronty (obsahy s vybraným formátom).
- Z Tlače → „Otvoriť a tlačiť“ (obsah, štítok case, plagát, IP tabuľka) sa tlačidlom Späť vrátite do Tlače.

### 7.10 – 3. 11. 2026

- **Siete – pekná tlač IP tabuľky a MAC adries**: hlavička s firmou, sieťou a počtom, prehľadná tabuľka (duplicitné IP
  červené), dátum vygenerovania; A4 alebo A5, na výšku alebo na šírku; Tlačiť, PDF, PNG aj do tlačovej fronty (s formátom).
- Nová migrácia: `0140` (je aj v `supabase/update-all.sql`).

### 7.9 – 3. 11. 2026

- **Tlačová fronta si pamätá formát**: obsah case aj plagát sa pridajú s papierom a orientáciou, ako ich máte práve
  nastavené (napr. A5 na šírku); vo fronte je to vidno a tlač z fronty ich použije (aj hromadná, ak majú rovnaký formát).
- V appke už nie je názov výrobcu štítkovačky – všade len „Štítky“.
- Nová migrácia: `0139` (je aj v `supabase/update-all.sql`).

### 7.8.1 – 3. 11. 2026

- Sada cases (napr. 8× Beam 7R Case): **Obsahy všetkých** a **Štítky všetkých** naraz (jedna tlač / PDF) a obe aj do tlačovej
  fronty jedným klikom.

### 7.8 – 3. 11. 2026

- **Dátum vygenerovania** na každom hárku s obsahom case, štítku case a plagáte inventára (v PDF, PNG aj pri tlači).
- Hromadná tlač štítkov a obsahov bez hlavičky a pätičky prehliadača (dátum, adresa stránky, číslo strany).

### 7.7.3 – 3. 11. 2026

- **Štítok na pásku „Sieť (IP / MAC)“**: IP adresa s prefixom (napr. 2.1.0.1/8), MAC a názov. Zo Sietí → IP tabuľka sa otvára
  rovno tento štítok (predtým sa omylom ponúkla DMX adresa).

### 7.7.2 – 3. 11. 2026

- **Bez QR štítku** prehľadnejšie a bez omylov: pri každej položke zaškrtávacie políčko, „vybrať všetko“ po stĺpcoch,
  hľadanie; „Do tlače“ a „Už olepené“ pracujú len s vybranými (olepené sa ešte potvrdí). Pri technike je vidno, v ktorom
  je case; zoradené prirodzene (#1, #2 … #10).

### 7.7.1 – 3. 11. 2026

- Poznámka → úlohy: úlohy dostanú číslo podľa poradia riadkov (1., 2., 3. …) a v Úlohách sa tak aj zoradia (aj 2 pred 10).

### 7.7 – 3. 11. 2026

- **Bezdrôtový systém – návrh názvu a modelu**: z prijímača, vysielačov a kapsúl appka navrhne názov (napr. „Výrobca
  RX – 2× vysielač + kapsula, bodypack“) aj model; klik na návrh ho použije, inak sa nič nemení.
- V detaile techniky samostatné riadky **Prijímač** a **Vysielače** (vedľa Kapsúl).

### 7.6 – 3. 11. 2026

- **Siete – tlač**: IP tabuľka aj MAC adresy sa dajú vytlačiť (s nadpisom, firmou, sieťou a dátumom; tlačí sa to, čo je
  vyfiltrované).
- **Štítok pri IP tabuľke**: pri technike ikona štítku – páska Brother s IP / MAC; „Štítky na pásku“ pre všetku
  vyfiltrovanú techniku naraz.
- **QR kódy Wi-Fi na tlač** (Siete → QR kódy sietí na tlač): A4, výber sietí, heslo pod kódom voliteľne.

### 7.5.3 – 3. 11. 2026

- Oprava: v Tlač → Bez QR štítku sa zoznamy cases a techniky zobrazovali ako bodky.

### 7.5.2 – 3. 11. 2026

- Ochrana súkromia a Podmienky používania doplnené o prevádzkovateľa a kontakt na žiadosti k osobným údajom.

### 7.5.1 – 3. 11. 2026

- Činnosti: tlačidlo **Upraviť** (ceruzka) – zmena názvu s tlačidlom Uložiť a kto / ktoré roly k činnosti patria;
  Zavrieť.

### 7.5 – 3. 11. 2026

- **Tlač patch listov**: šablóny patch listov (zvuk aj DMX) sa dajú vytlačiť alebo uložiť do PDF (ikona tlačiarne pri
  šablóne). Patch list a DMX patch eventu sa dajú pridať do tlačovej fronty (Tlač → Patch listy eventov).
- Nová migrácia: `0138` (je aj v `supabase/update-all.sql`).

### 7.4 – 3. 11. 2026

- **Kanban úloh**: do strán sa dá posúvať ťahaním myšou aj za prázdny stĺpec alebo medzeru (karty sa presúvajú ako
  doteraz).

### 7.3 – 3. 11. 2026

- **Poznámka → úlohy** (ako v TickTicku): riadky dlhej poznámky prevediete na úlohy jedným klikom – vyberiete riadky,
  kategória sa predvyplní z nadpisu, ľudia z poznámky. Prevedené riadky z poznámky zmiznú (prázdna sa môže zmazať).
- Pri poznámke je tlačidlo **Upraviť** (netreba klikať na text).

### 7.2 – 3. 11. 2026

- **Komu činnosť patrí**: v Nastaveniach → Pripomienky a limity pri každej činnosti vyberiete ľudí alebo roly (napr.
  „Fotky na soc. siete“ → konkrétny človek, „Kontrola kabeláže“ → skladníci). Pri evente sa ponúknu na jedno kliknutie.
- Nová migrácia: `0137` (je aj v `supabase/update-all.sql`).

### 7.1.1 – 3. 11. 2026

- Ochrana súkromia, Cookies a Podmienky používania sú na PC v širokom zobrazení (nie úzke ako na mobile).

### 7.1 – 3. 11. 2026

- **Bezdrôtový systém – vysielače ako zoznam**: „Pridať vysielač“ – ručný (handka) aj bodypack, každý s modelom a počtom
  kusov; systém môže byť aj len prijímač bez vysielača. Doterajší jeden vysielač sa prevzal do zoznamu.

### 7.0 – 3. 11. 2026

- **Ochrana prihlásenia**: po 5 neúspešných pokusoch sa prihlasovanie na 5 minút zablokuje (rieši to server, odpočet
  pokračuje aj po obnovení stránky alebo v novej karte). Chráni aj pred skúšaním mnohých účtov z jednej siete.
- **Ochrana súkromia, Cookies, Podmienky používania**: nové verejné stránky (odkazy v pätičke).
- **Súhlas s ukladaním v prehliadači**: RigTrack nepoužíva cookies, analytiku ani reklamu; vaše nastavenia zobrazenia
  (vzhľad, filtre, rozloženie) sa uložia len so súhlasom. Zmeníte ho v pätičke „Nastavenia ukladania“.
- **Moje údaje** (Nastavenia → Účet): stiahnutie všetkých vašich osobných údajov a zmazanie účtu.
- Bezpečnosť: kontrola odkazov zadaných používateľmi, prísnejšia Content-Security-Policy, bezpečnostné hlavičky na
  serveri. Správa z auditu je v `docs/AUDIT-2026-11.md`.
- Nové migrácie: `0134`–`0136` (sú aj v `supabase/update-all.sql`) a Edge Function `login`.

### 6.12.2 – 3. 11. 2026

- **Moje zodpovednosti** na Prehľade: klik pri jednom druhu techniky (napr. len Beam 7R) otvorí techniku vyhľadanú
  podľa názvu, inak Kontroly; bez názvu zodpovednosti a bez opakovania rovnakých názvov.
- Prevádzkové hodiny, ktoré máte v „Moje zodpovednosti“, sa už neopakujú v upozorneniach hore.
- Oprávnenia: stĺpec Helper je pred „Len na čítanie“.

### 6.12.1 – 3. 11. 2026

- **QR štítky** vo farbách appky; štítky sú na bielom „papieri“ v šírke A4, takže veľkosť na obrazovke sedí s tlačou.
- QR štítky miest v sklade bez stien, okien, dverí, stĺpov a miestností.
- Z Tlače → „Tlačiť na A4“ sa tlačidlom Späť vrátite do Tlače, nie na techniku.
- **Bez QR štítku**: bez káblov a spotrebného materiálu; cases a technika vedľa seba.
- Tlačidlá „QR do tlače“ / „V tlači“ rovnako vysoké ako ostatné.

### 6.12 – 3. 11. 2026

- **Upraviť plán → Pridať**: hore Regál, Miesto, Paleta a zvlášť Stavba (miestnosť, dvere, okno, stĺp, stena). Pri
  mieste vyberiete, na čo je – cases a iné veci, alebo hliník.
- Čo je vybrané, sa dá **nakresliť ťahaním** v pláne (regál zvoleného typu, paleta, miesto, okno…), alebo tlačidlom
  pridať doprostred.
- **Dvere a okná** majú pevnú hrúbku – natiahnuť sa dajú len pozdĺž steny.
- Pri vybranom mieste už nie je Druh ani Poschodia (pridáva sa hore; police regála sú v poliach).

### 6.11 – 3. 11. 2026

- **Činnosti pred, počas a po evente**: každá činnosť má, kedy sa robí – pred eventom (nakladanie), na evente alebo
  po evente (vykladanie, kontrola a naskladnenie hliníka, kontrola kabeláže). V Nastaveniach aj pri evente sú
  zoskupené podľa toho; existujúcim sa to nastavilo podľa názvu a dá sa zmeniť.
- Nová migrácia: `0133` (je aj v `supabase/update-all.sql`).

### 6.10 – 3. 11. 2026

- **Bezdrôtový systém** (napr. Wisycom MRK960 + MTH410): okrem frekvencie a kapsúl aj **model prijímača**, **vysielač**
  (ručný mikrofón / bodypack / oba) a **model vysielača**. Ukáže sa v detaile aj v zozname techniky.
- V detaile techniky sú vidno **kapsule**, ktoré k mikrofónu pasujú.

### 6.9.1 – 3. 11. 2026

- Plagát inventára: všetky tlačidlá (tlačová fronta, Tlačiť, PDF, PNG) rovnakej farby.
- QR štítky: „QR do tlače“ je na bielej stránke čitateľné aj v tmavej téme.
- Páska Brother otvorená zo stránky QR štítkov sa tlačidlom Späť vráti na QR štítky, nie na techniku.

### 6.9 – 3. 11. 2026

- **Nastavenia → Pripomienky a limity**: pripomienky pri eventoch, činnosti, úrovne kontroly aj limity hodín a revízie
  sú na jednej záložke.
- **Zodpovedné osoby** už nemajú vlastné „odčítať hodiny / skontrolovať case každých … dní“ – kedy pripomenúť, určujú
  Úrovne kontroly (pri technike úroveň hodín, pri case úroveň kontroly).

### 6.8 – 2. 11. 2026

- **Upraviť plán → Pridať**: jedno miesto, kde vyberiete, čo pridať – regál (podľa typu), paletu (podľa typu), miesto /
  zónu, hliník, miestnosť, dvere, okno, stĺp alebo stenu. Pridá sa doprostred a posuniete ho ťahaním.
- **Dvere a okná na obvode skladu**: pridajú sa na stenu a pri posunutí k inej stene skladu sa k nej prichytia.
- **Miestnosť** (kancelária, dielňa…): v pláne obrys s názvom, nedá sa na ňu kliknúť – rovnako ako stĺp, stena, dvere
  a okno.
- **Hliník ako miesto v pláne**: klik naň otvorí stohy trussov (tlačidlo Hliník hore už nie je).
- **Typy paliet** v Nastaveniach → Sklad (predvolené EUR 120 × 80 drevená a plastová): paleta sa pridáva podľa typu;
  drevená je v pláne hnedá, plastová čierna.
- „Nastavenia skladu“ sú až v Upraviť plán (s oprávnením spravovať sklad).
- Pripomienky zodpovedným osobám (odčítať hodiny, skontrolovať case) idú podľa Úrovní kontroly.
- Nová migrácia: `0132` (je aj v `supabase/update-all.sql`).

### 6.7 – 2. 11. 2026

- **Plagát inventára** po novom: A4 **na výšku** alebo na šírku, čierno-sivý na bielom papieri (bez modrej). Nakreslí sa
  ako obrázok, takže náhľad sa vždy zmestí na obrazovku a tlač, **PDF** aj **PNG** vyzerajú rovnako. Veľa techniky
  pokračuje na ďalšej strane.
- Plagát sa dá pridať do **tlačovej fronty** (Tlač → Plagáty inventára).
- Svetlá na plagáte sa rozdelia na pohyblivé, statické, efektové, výrobníky a príslušenstvo; zvuk, video, DJ, IT a
  spotrebiče podľa typu, ostatné podľa kategórie.
- Nová migrácia: `0131` (je aj v `supabase/update-all.sql`).

### 6.6.2 – 2. 11. 2026

- Oprava: pri výbere z automatického dopĺňania prehliadača (napr. uložený text v políčku) appka hlásila chybu – zachytilo
  ju hlásenie chýb vo Vývojárovi.

### 6.6.1 – 2. 11. 2026

- Plagát inventára je vždy na bielom pozadí (na tlač na biely papier); svetlé logo sa na ňom prefarbí na čierno.

### 6.6 – 2. 11. 2026

- **Hliník v sklade** (Sklad → Hliník): miesto na trussy ako mriežka zhora – na každom políčku stoh dielov nastojato.
  Zhora vidno stohy vo farbe dielu s počtom kusov, spredu diely na sebe (farba podľa dĺžky, zadné rady bledšie) s
  výškou v metroch. Klik na políčko ukáže stoh: pridať diely navrch (aj viac kusov naraz), poradie hore / dole,
  vybrať, presunúť celý stoh. Zoznam trussov ukáže, koľko kusov je uložených z koľkých. Počet stĺpcov, radov a veľkosť
  políčka sa dá nastaviť (spravovať sklad).
- Nová migrácia: `0130` (je aj v `supabase/update-all.sql`).

### 6.5 – 2. 11. 2026

- **Plagát inventára** (Technika → Plagát inventára): technika jedného druhu na A4 na šírku – veľký počet kusov,
  rozmer, názov a fotka. Pódium sa rozdelí na platne a nohy / zábradlia / schody, hliník na rovné diely (zvlášť podľa
  série), rohy / T / kríže a základne. Rovnaká technika rozdelená do viacerých cases sa zráta dokopy, vyradená sa
  nepočíta. Nadpis, podnadpis, poznámky dole, tmavý alebo svetlý vzhľad a ktoré časti ukázať; tlač alebo PDF.

### 6.4 – 2. 11. 2026

- **Palety na zemi** v Sklade → Upraviť plán: „Pridať paletu“ s rozmerom (EUR 120 × 80, priemyselná 120 × 100,
  polovičná 80 × 60, štvrťová 60 × 40 alebo vlastný) a materiálom (drevená / plastová). Pridá sa doprostred, potom ju
  posuniete ťahaním a otočíte o 90°. Pri vybranej palete sa dá zmeniť rozmer aj materiál.
- Nová migrácia: `0129` (je aj v `supabase/update-all.sql`).

### 6.3 – 2. 11. 2026

- **Cases na paletách**: v pohľade spredu stoja cases na paletách, nie vedľa nich. Bez voľby sa poskladajú samy – na
  prvú paletu, kde je miesto, a keď je rad plný, na seba (ak to výška police dovolí). Čo sa nezmestí, ide vedľa paliet
  alebo svieti na červeno.
- **Klik na paletu** ju vyberie: vidíte, čo na nej leží, a case uložíte rovno na ňu. Pri každom case na polici sa dá
  zvoliť paleta ručne alebo nechať „auto“.
- **Rozmery case priamo v sklade** (ikona pravítka): spredu, dozadu a na výšku – bez nich appka nevie, koľko miesta case
  zaberá.
- Nová migrácia: `0128` (je aj v `supabase/update-all.sql`).

### 6.2.1 – 2. 11. 2026

- Aktualizované knižnice (React, React Router, Supabase, Vite, ikony, čítanie PDF a Excelu) – opravy chýb, bez zmien vo
  funkciách.

### 6.2 – 2. 11. 2026

- **Chyby v appke** pre vývojára: keď niekomu spadne stránka alebo nastane neošetrená chyba, appka ju sama uloží – kto,
  na ktorej stránke, v akej verzii a koľkokrát. Vývojár ich vidí pri výbere firmy v časti Vývojár → Chyby v appke,
  zoskupené, a môže ich označiť ako vyriešené.
- Nová migrácia: `0127` (je aj v `supabase/update-all.sql`).

### 6.1 – 2. 11. 2026

- **Typy regálov** v Nastaveniach → Sklad: regály, ktoré používate – názov, hĺbka, polia so šírkou, police s výškou a
  paletami. Tlačidlo „Rozmiestniť regály v sklade“ otvorí rovno úpravu plánu.
- **Úprava plánu**: „Pridať regál typu…“ ho pridá doprostred skladu, potom ho posuniete ťahaním. Vybrané miesto sa dá
  **otočiť o 90°** a už nakreslený regál nastaviť podľa typu.
- **Palety na polici**: rozložené, natesno zľava alebo natesno sprava – voľné miesto ostane na jednom kraji. Polica bez
  paliet = 0 paliet.
- **Pohľad spredu vedľa panelu**: na širokej obrazovke je regál vľavo a polica (čo na nej je, uložiť case) alebo úprava
  polí vpravo.
- Stĺp, stena, dvere a okno sa v pôdoryse nedajú kliknúť (upravujú sa v Upraviť plán).
- QR štítky miest v sklade sa dajú pridať do tlačovej fronty.
- Nová migrácia: `0126` (je aj v `supabase/update-all.sql`).

### 6.0.1 – 2. 11. 2026

- Regál spredu ako technický výkres: tenké stojky a nosníky, kóty výšky políc a šírky polí, drobné písmo rovnako veľké
  pri každom regáli, farby podľa svetlej / tmavej témy.
- Pri stĺpe, stene, dverách a okne už nie je „Uložiť sem case“.

### 6.0 – 2. 11. 2026

- **Nastavenia → Sklad**: rozmery skladu a všetky regály na jednom mieste – pri každom regáli polia (šírka), police
  (výška každej zvlášť), palety a hĺbka. Dĺžka regála na pláne sa podľa polí nastaví sama. Na stránke Sklad je tlačidlo
  „Nastavenia skladu“.
- **Nové oprávnenie „Spravovať sklad“** (rozmery, regály, police, palety) – dá sa dať role, skupine aj jednému človeku.
  Doteraz to patrilo pod „Spravovať kategórie“; kto mal tam výnimku, má ju aj pri sklade.
- Nová migrácia: `0125` (je aj v `supabase/update-all.sql`).

### 5.19 – 2. 11. 2026

- **Regál spredu**: klik na regál na pôdoryse prepne na pohľad spredu – stojky, nosníky, police, palety a cases ako škatule
  podľa ich rozmerov. Pri každej polici je jej výška a koľko cm ostáva voľných; čo sa na výšku nezmestí, je červené.
- **Polia regála**: regál sa skladá z polí (napr. 267 cm) a každé pole má vlastné police – každá inak vysoká, niekde 3,
  niekde 4. Pri polici sa dá zadať počet paliet; appka ukáže, koľko europaliet sa zmestí (267 cm = 3 palety + 27 cm).
  Nastaví sa tlačidlom „Upraviť polia a police“ (kopírovanie poľa jedným klikom).
- Case sa ukladá na konkrétnu policu konkrétneho poľa (klikom na policu, výberom alebo skenovaním); na pôdoryse
  sú polia regála vidieť ako deliace stojky.
- Nová migrácia: `0124` (je aj v `supabase/update-all.sql`).

### 5.18 – 2. 11. 2026

- **Tlačiť všetko naraz**: v tlačovej fronte jedno tlačidlo pre všetky štítky a obsahy cases – štítky po dvoch na A4,
  hárky s obsahom podľa vašich volieb hárku (A4/A5, na výšku/na šírku). Vytlačiť alebo stiahnuť ako jedno PDF.
- **Bez QR štítku**: tlačová fronta ukáže techniku a cases, ktoré ešte nemajú vytlačený QR – jedným klikom ich pridáte do
  tlače, alebo označíte, že už sú olepené. Vytlačené sa zapamätá pri „Vytlačené – vyprázdniť“.
- Nová migrácia: `0123` (je aj v `supabase/update-all.sql`).

### 5.17 – 2. 11. 2026

- **Vrátený case treba spočítať**: keď sa case vráti z eventu (naskenuje alebo odškrtne v pack liste – Návrat), appka
  pripomenie spočítať a skontrolovať obsah (napr. káblovku). Na stránke case svieti upozornenie a v **Kontrolách** je
  sekcia „Vrátené z eventu – spočítať obsah“, kým niekto neklikne Skontrolované.
- **Ešte vonku**: v Kontrolách aj na Prehľade (nový blok „Ešte vonku a vrátené“) je, čo sa z eventov, ktoré už skončili,
  naložilo, ale nevrátilo – s odkazom rovno do pack listu.

### 5.16 – 2. 11. 2026

- **Limity hodín**: napr. Výbojka 1 500 h alebo servis každých 500 h prevádzky. Upozorní pri nastavenom % (predvolene 90 %).
  Po výmene alebo servise sa zapíše stav počítadla a limit sa počíta odznova (funguje aj s vynulovaným počítadlom).
- **Revízie**: elektro revízia káblov, spotrebičov alebo akákoľvek pravidelná kontrola – interval v mesiacoch a koľko dní
  vopred upozorniť. Revízia sa zapisuje po kusoch alebo všetkým naraz, s výsledkom vyhovela / nevyhovela.
- Všetko sa nastavuje v **Nastavenia → Limity a revízie** (predvoľby jedným klikom) – pre druhy techniky, kategórie
  alebo vybranú techniku. Voliteľne vznikne aj úloha.
- Stav je pri technike (sekcia Limity a revízie, aj na prehľade skupiny) a v **Kontrolách**. Raz denne príde upozornenie
  tým, čo smú limity nastavovať, a zodpovedným za daný druh techniky.
- Nové oprávnenia: **Nastavovať limity hodín a revízie** a **Zapisovať výmeny, servis a revízie**.
- Nová migrácia: `0122` (je aj v `supabase/update-all.sql`).

### 5.15.1 – 2. 11. 2026

- **Text pod QR kódom na A4 podľa výberu**: zaškrtávacie políčka Názov, V ktorom case, Číslo / inventár, Firma –
  bez všetkých ostane len samotný QR. Voľba sa uloží k účtu.

### 5.15 – 2. 11. 2026

- **Do tlače priamo tam, kde sa tlačí**: QR štítky (technika aj cases) – „QR do tlače“ na stránke QR štítkov,
  páska Brother – „Páska do tlače“ na stránke štítkov na pásku, **štítok case** – „Štítok do tlače“ a **obsah case**
  – „Obsah do tlače“. Z detailov techniky a cases tlačidlo zmizlo.
- Tlačová fronta má nové skupiny Štítky cases a Obsah cases (každý sa otvorí a vytlačí zvlášť).
- V nastaveniach sú pri @todo a @toprint aj číselné kódy (31121800, 01001800).
- Nová migrácia: `0121` (je aj v `supabase/update-all.sql`).

### 5.14.1 – 2. 11. 2026

- **Vlastná veľkosť QR na A4**: „Vlastná (mm)“ – stranu QR zadáte v milimetroch (15–180 mm), písmo sa prispôsobí a na
  stranu sa zmestí toľko štítkov, koľko sa vojde. Dá sa nastaviť v Nastaveniach aj priamo pri tlači.
- **@toprint do čísla a dátumu**: v číselnom políčku 01001800, v dátume 1. 1. 1800.

### 5.14 – 2. 11. 2026

- **Tlač** (nová položka v menu): tlačová fronta štítkov. Pri technike, rozdelenej technike, case aj sade cases je
  tlačidlo **Do tlače**, pri svetlách aj **Páska do tlače**. Vo fronte sú štítky rozdelené (QR techniky, QR cases,
  pásky Brother) a jedným klikom sa vytlačia; „Vytlačené – vyprázdniť“ frontu vyprázdni.
- **QR štítky na A4 alebo Brother** (Nastavenia → Zoznamy → Tlač a kľúčové slová) a **veľkosť QR na A4**:
  20, 12, 6 alebo 2 na stranu – veľké štítky s veľkým písmom sa dobre skenujú aj iPhonom. Veľkosť sa dá zmeniť
  aj priamo pri tlači. Adresy, módy a odber idú vždy na pásku Brother.
- **@toprint**: napíšte do políčka (napr. pri čísle case) @toprint – vznikne úloha „Vytlačiť: …“ a QR štítok tej
  techniky alebo case sa pridá do tlačovej fronty. Do číselného políčka 01001800, do dátumu 1. 1. 1800.
- **Komu ukázať @todo a @toprint**: v nastaveniach vyberiete ľudí, ktorým sa úlohy priradia (inak tomu, kto
  kľúčové slovo napísal).
- Nová migrácia: `0120` (je aj v `supabase/update-all.sql`).

### 5.13 – 29. 10. 2026

- **Nový pohľad na sklad zhora**: betónová podlaha s mriežkou po 1 m, hrubé obvodové steny, rozmery skladu a mierka;
  regál ako police so stĺpikmi, počtom poschodí a pásikom obsadenosti, paleta s doskami, zóna prerušovanou čiarou,
  stĺp šrafovaný, dvere s oblúkom otvárania dovnútra a okno dvojitou čiarou. Vybrané miesto je zvýraznené.

### 5.12.1 – 29. 10. 2026

- **Logo firmy cez Ctrl+V** (Nastavenia → Firma → Logo a štítky na cases): skopírované logo stačí vložiť, nahrá sa
  rovnako ako cez tlačidlo (aj s odstránením jednofarebného pozadia).

### 5.12 – 29. 10. 2026

- **Presety zosilňovača – tlač a Excel**: pri digitálnom zosilňovači (napr. Crown) v detaile „Tlačiť / stiahnuť“ –
  tabuľka všetkých presetov (aj voľných), reprobox a poznámka; tlač na A4 alebo stiahnutie do Excelu (CSV).
- **Poznámky** (nová položka v menu): zdieľané firemné poznámky – nadpis, text, pripnutie hore, hľadanie a označenie
  ľudí z firmy; označený dostane upozornenie a nájde ich cez „Kde som označený“. Upraviť môže každý člen, zmazať
  autor alebo admin.
- **Sklad**: na plán sa dajú zakresliť stĺpy, steny / priečky, dvere / brány a okná; pri regáli výška poschodia
  a pri každom mieste poznámka. Pri poschodí appka z rozmerov cases ukáže obsadenosť plochy, koľko m² je ešte
  voľných a ktoré cases sa nezmestia na výšku.
- **Vývojár → Používatelia** ako prehľadná tabuľka (účet · naposledy v appke · firmy a role).
- Nové migrácie: `0118`, `0119` (opravná `0072` je aktualizovaná; všetko je aj v `supabase/update-all.sql`).

### 5.11 – 29. 10. 2026

- **Vývojár → Používatelia**: všetky účty – meno, e-mail, od kedy majú účet, kedy boli naposledy v appke (dnes, včera,
  pred X dňami), či potvrdili e-mail a v ktorých firmách sú s akou rolou (demo firmy označené). Vyhľadávanie podľa
  e-mailu, mena aj firmy. Vidí to len vývojár.
- Nová migrácia: `0117` (je aj v `supabase/update-all.sql`).

### 5.10 – 29. 10. 2026

- **Rýchlejšie načítanie appky**: hlavný súbor je 4× menší (Nastavenia a výber firmy sa sťahujú až pri otvorení,
  knižnice zvlášť – pri novej verzii ich prehliadač nesťahuje znova).
- **Ctrl+V s obrázkom funguje všade rovnako** (fotka techniky, case, sady, štítku).
- README: nové snímky hárku s obsahom case.

### 5.9 – 29. 10. 2026

- **Hárok s obsahom case: Tlačiť, PDF aj PNG** – tlač priamo z appky (strana podľa A4 / A5 a orientácie, bez okrajov),
  PDF so všetkými hárkami a PNG ako doteraz.
- **Voľby hárku sa ukladajú k účtu** (veľkosť, orientácia, rozloženie typov káblov, poradie, čo ukázať, DMX) –
  rovnaké na PC aj v mobile.
- **Odčítať hodiny všetkým aj pre ďalšie počítadlá** (napr. Výbojka): výber počítadla a „Pridať počítadlo“.
- **Pack list ako hárok obsahu**: case s číslom (Beam 7R Case #3) a pod ním čo v ňom má byť, príslušenstvo zvlášť.

### 5.8 – 29. 10. 2026

- **Viac počítadiel hodín** (napr. prevádzka a výbojka): štandardne jedno počítadlo, pri zápise odčítania tlačidlom
  **Pridať počítadlo** pridáte ďalšie s názvom (napr. Výbojka) a vyberiete, ktoré odčítavate. Posledný stav každého
  počítadla je v sekcii Prevádzkové hodiny, v histórii pri odčítaní názov počítadla. Prevádzkové hodiny (a pripomienky
  odčítania) sa riadia len hlavným počítadlom.
- Nová migrácia: `0116` (opravná `0072` je aktualizovaná; všetko je aj v `supabase/update-all.sql`).

### 5.7.2 – 29. 10. 2026

- Tlačidlo **DMX adresy** hore v detaile je pri každom svetle – aj bez „Evidovať každý kus zvlášť“ (kusy 1…počet).
  Takéto adresy prevezme aj DMX patch list eventu.

### 5.7.1 – 29. 10. 2026

- **DMX adresy kusov už nie sú vo formulári techniky** (ani pri úprave). Zadávajú sa v detaile svetla tlačidlom
  **DMX adresy**, alebo pri rozdelenej technike cez „DMX všetkým“.

### 5.7 – 29. 10. 2026

- **Rozpis kanálov pri DMX módoch** (nepovinné): pri svetle pod každým módom „+ Rozpis kanálov“ – riadok = kanál
  (Dimmer, Red, Green…). V detaile techniky sa rozpis rozbalí pri móde.
- **DMX na hárku s obsahom case**: keď je v case svetlo (nie príslušenstvo), dá sa zapnúť časť DMX – len módy
  (napr. A – 6 ch, D – 8 ch), alebo módy s rozpisom kanálov. Voľba sa zapamätá.
- Tlačidlo **Obsah** pri case (namiesto „Obsah A4“ – hárok je aj na A5 a na šírku).

### 5.6 – 29. 10. 2026

- **Hárok s obsahom case na šírku**: voľba Na výšku / Na šírku nad náhľadom (aj pri A5). Voľba sa zapamätá.
- **Upraviť všetky cases sady naraz – aj názov**: nový názov dostanú všetky cases sady a každý si nechá svoje číslo
  (napr. „Blinder 2×100 W #3“ → „Blinder 2×100 W Case #3“).
- **Patch listy – DMX adresy z techniky**: prehľad všetkých kusov svetiel so zapísanou adresou (podľa linky a adresy,
  prekrývanie červenou) a „Uložiť ako šablónu“.

### 5.5 – 29. 10. 2026

- **DMX patch list – Prevziať adresy z techniky**: linky, adresy a módy zapísané pri kusoch svetiel (aj neskôr, po
  vytvorení patch listu) sa prenesú do patch listu jedným tlačidlom. „Doplniť chýbajúce adresy“ najprv berie adresy
  z techniky a až potom čísluje za sebou.
- **Štatistiky** (namiesto „Čísla“): „Kusov techniky“ je bez káblov, pribudli dlaždice **Káble (ks)** a **Metrov káblov**.

### 5.4 – 29. 10. 2026

- **Fotka pre celú sadu cases**: na stránke sady (napr. 8× Wash 19×15W Case) kliknete na fotku hore alebo vložíte
  obrázok cez Ctrl+V – každý case sady dostane rovnakú fotku.
- **Jednoduchšie vkladanie kusov do case** na stránke techniky: pri každom kuse mimo case je výber „dať do…“ (presunie
  hneď) a tlačidlo **Rozložiť do sady** rozdelí voľné kusy do ďalších cases tej istej sady po rovnakom počte
  (napr. Wash Case #4 – #8 po 2 ks). Kusy v tom istom case sa spoja do jedného riadku.

### 5.3 – 28. 10. 2026

- **Triedenie techniky „Podľa kategórie / druhu“**: technika v skupinách (Svetlo, Zvuk, Hliník…) s nadpisom, v skupine podľa
  abecedy. Poradie skupín si každý nastaví v Nastavenia → Účet → **Poradie techniky (moje zameranie)**.
- **Do case priamo zo stránky techniky**: pri kusoch mimo case zaškrtnete kusy (alebo „Vybrať všetky mimo case“),
  vyberiete case a „Dať do case“. Časť „Mimo case“ je v zozname častí dole.

### 5.2.1 – 28. 10. 2026

- **Nová technika bez DMX adries kusov**: linka, adresa a mód pri jednotlivých kusoch sú až v úprave pridanej
  techniky (alebo hromadne cez „DMX všetkým“), nie pri pridávaní.

### 5.2 – 28. 10. 2026

- **Verzia softvéru** pri mixpulte na svetlá (napr. Titan v17.1, grandMA3 2.0) a verzia firmvéru pri prevodníku –
  vidno ju aj v zozname a v detaile techniky.
- **Kategória pri technike** sa vo formulári ukáže, len keď firma kategórie používa (alebo ich technika už má).
  Kategórie sa zakladajú v Nastavenia → Zoznamy.
- **Štítky na čiernu pásku**: pri štítkoch je vysvetlené, prečo je stiahnuté PNG čierne na bielom (tlačiareň ho
  vytlačí bielou na čiernu pásku).

### 5.1 – 28. 10. 2026

- **Farby druhov techniky** (Nastavenia → Zoznamy → Farby druhov techniky): farebný pruh v zozname pre Svetlo, Zvuk,
  Pódium, Truss… si nastavíte sami (alebo „Bez farby“). Platí pre techniku bez kategórie; farba kategórie má prednosť.
- **Fotky na hárku s obsahom case bez bieleho pozadia**: produktové fotky na bielom sa „vystrihnú“ a výrobok sedí
  priamo na karte. Dá sa vypnúť políčkom „Fotky bez bieleho pozadia“.
- Oprava: na hárku sa ukazujú fotky aj pri príslušenstve.
- Nová migrácia: `0115` (je aj v `supabase/update-all.sql`).

### 5.0 – 28. 10. 2026

- **Príslušenstvo pri akejkoľvek technike v case**: tlačidlo **Príslušenstvo** (zástrčka) majú v obsahu case všetky
  veci, nielen káble – napr. poistné lanká pri svetlách. Na hárku s obsahom je potom časť **Obsah** (napr. Beam 7R)
  a pod ňou **Príslušenstvo**. Nastavuje sa len v case (vo formulári techniky už políčko nie je).
- **Fotka pre všetky časti naraz**: na stránke rozdelenej techniky (napr. B-EYE K10 v 5 cases, XLR vo všetkých
  dĺžkach) stačí kliknúť na fotku alebo vložiť obrázok cez Ctrl+V.
- **Farby kategórií** sú v Nastavenia → Zoznamy → **Kategórie techniky a ich farby** (sekcia premenovaná, s popisom).
- **Karty na hárku**: pri málo položkách sú väčšie a vycentrované (2 vedľa seba, 1 cez celú šírku s fotkou vľavo
  a počtom vpravo); bez tabuľky káblov majú karty veľké fotky.
- **Hárok aj na A5**: voľba A4 / A5 nad náhľadom, PNG sa stiahne v zvolenej veľkosti (A5 pri 300 dpi).
- **Čo bude na hárku**: zaškrtávacie políčka nad náhľadom – Číslo case, QR kód, Celkom kusov, Hmotnosť, Kontroloval,
  Dátum. Napr. len QR bez čísla, alebo bez súhrnu dole. Voľba sa zapamätá.
- **Zoznam techniky** už nepíše „vyrobil …“ – je to pri jednotlivých dĺžkach kábla (rozbalený riadok aj stránka kábla)
  a v detaile. Rozbalené časti ukazujú počet vždy, aj „1 ks“.

### 4.20 – 28. 10. 2026

- **Variant kábla** (napr. stereo, silent jack): v úprave kábla nové pole **Variant** (prázdne = obyčajný). Na hárku
  s obsahom case ostane kábel v stĺpci svojho typu (Jack) a pod počtom je rozpis, napr. „7 KS – z toho 2× STEREO,
  1× SILENT“. Variant je aj v detaile kábla.

### 4.19 – 28. 10. 2026

- **Kábel ako príslušenstvo na hárku**: v obsahu case má každý kábel tlačidlo **Príslušenstvo** (zástrčka). Označený
  kábel (napr. jack v XLR case) nie je v tabuľke dĺžok, ale dole medzi príslušenstvom ako karta s fotkou a počtom.
  To isté sa dá zaškrtnúť v úprave kábla.

### 4.18.1 – 28. 10. 2026

- **Hárok s obsahom case**: svetlé farby (žltá, béžová, svetlozelená) už nemajú obrys – názov a dĺžka sú v tmavšom
  odtieni tej istej farby, farebný pruh ostáva v presnej farbe.
- **Poradie typov káblov** pri „Každý typ zvlášť pod sebou“ a „Každý typ na vlastnom hárku“: šípkami určíte, čo je
  hore a čo dole (alebo ktorý hárok je prvý). Poradie sa zapamätá.

### 4.18 – 28. 10. 2026

- **Nový vzhľad hárku s obsahom case (Flightcase content)**: hlavička s logom, názvom case a boxom s číslom case
  a QR kódom; nadpis „Káble podľa dĺžky“, farebný pruh a názov farby pri každej dĺžke, striedavé riadky a počty
  „20 KS“; príslušenstvo ako karty; dole súhrn – kusov spolu, hmotnosť a prázdne políčka Kontroloval a Dátum.
- **Viac typov káblov v jednom case** (napr. XLR a Jack): na hárku si vyberiete **V jednej tabuľke**, **Každý typ
  zvlášť pod sebou** (každý typ vlastná tabuľka s vlastnými farbami) alebo **Každý typ na vlastnom hárku** (stiahne
  sa viac PNG). Voľba sa zapamätá.
- Vlastný typ kábla, ktorý databáza ešte nepozná, ukáže zrozumiteľnú hlášku (treba spustiť `supabase/update-all.sql`).

### 4.17.1 – 28. 10. 2026

- **Vlastný obsah štítku case – fotka cez Ctrl+V**: skopírovaný obrázok (z webu, snímka obrazovky) stačí vložiť
  na stránke štítku, nahrá sa ako fotka štítku.

### 4.17 – 28. 10. 2026

- **Vlastné typy káblov s farbami** (Nastavenia → Zoznamy → Farby dĺžok káblov): okrem XLR / DMX, powerCON a 230 V si
  pridáte vlastný typ, napr. „Káblovka“ – platí pre káble, ktorých „Konektor / typ“ obsahuje tento text.
- **Pri zadávaní kábla** je pod farbou dĺžky napísané, pre ktoré káble farba platí (všetky danej dĺžky, alebo len
  daný typ).
- Nová migrácia: `0114` (je aj v `supabase/update-all.sql`).

### 4.16 – 28. 10. 2026

- **Farby dĺžok káblov – spoločné ako predvolené**: platia pre všetky káble. Ak chcete pre niektorý typ iné, pridáte mu
  vlastné tlačidlom „Iné farby pre: XLR / DMX, powerCON, 230 V“ – stačí nastaviť len dĺžky, ktoré majú byť iné
  („Skopírovať spoločné farby“ ich pripraví na úpravu). „Zrušiť“ vráti typ na spoločné farby.
- **Predloha farieb**: „Doplniť predlohu“ nastaví 1 m zelená, 2 m žltá, 3 m červená, 5 m fialová, 8 m béžová,
  10 m modrá, 15 m oranžová. Rovnaká farba sa ponúkne aj pri zadávaní kábla s touto dĺžkou.
- **Hárok s obsahom case – príslušenstvo ako karty**: redukcie, adaptéry a ostatný obsah sú pod tabuľkou káblov
  ako karty s názvom, fotkou a počtom kusov (pri viac ako 18 položkách zoznam).

### 4.15 – 28. 10. 2026

- **Farby dĺžok káblov** (Nastavenia → Zoznamy → Farby dĺžok káblov): prepínač **Rovnaké pre všetky káble** alebo
  **Rozdielne pre XLR / DMX, powerCON a 230 V**. Pri rozdielnych má každý typ vlastné dĺžky s farbou a názvom farby; typ
  sa určí podľa konektora a dĺžky, ktoré typ nemá, dostanú spoločnú farbu. Pri zadávaní kábla aj na hárku s obsahom
  case sa použije farba podľa typu.
- **Káble – upraviť všetky dĺžky naraz** (napr. pridať fotku všetkým XLR): fotka, výrobca, konektor, kategória
  a poznámka sa prenesú, názov s dĺžkou, dĺžka, cena a kto kábel vyrobil ostanú pri každej dĺžke vlastné.
- **Nový case** už neponúka „Rovno do nich dať techniku“ – techniku pridáte v detaile case.
- Nová migrácia: `0113` (je aj v `supabase/update-all.sql`).

### 4.14 – 27. 10. 2026

- **Vývojár je pri výbere firmy** (dlaždica „Vývojár“ pod firmami) – už nie v Nastaveniach firmy, takže je dostupný
  aj bez otvorenej firmy.
- **Pozvánky do dema so stavom**: pri každom e-maile vidno, či sa už zaregistroval, kedy sa naposledy prihlásil a či
  si založil demo firmu.
- Nová migrácia: `0112` (je aj v `supabase/update-all.sql`).

### 4.13.1 – 27. 10. 2026

- **Blesk pri skenovaní QR kódov**: tlačidlo „Blesk“ hore vedľa „Zavrieť“ zapne baterku telefónu – v tme sa štítky
  čítajú ľahšie. Ukáže sa tam, kde to telefón a prehliadač dovolia (Android Chrome; na iPhone zatiaľ väčšinou nie).

### 4.13 – 27. 10. 2026

- **Pozvať len do dema** (Nastavenia → Vývojár): pozvaný e-mail sa smie zaregistrovať, ale nevidí žiadnu firmu –
  po prihlásení si otvorí vlastnú demo firmu.
- **Push upozornenia – nastavenie** sa skontroluje samo; keď je všetko nastavené, kroky s kľúčmi sa skryjú.
- **Štítky techniky v case**: na štítku je aj case, v ktorom kus je (napr. #3 a #4 → „Beam case #2“) – na páske
  aj na QR štítkoch. Na páske sa dá vypnúť v „Upraviť obsah štítkov“.
- **Filter „Mimo cases“** ukáže aj zvyšné kusy techniky, ktorej časť je v case (napr. 4 z 8 mimo case).
- **Háky, klemy a iné príslušenstvo svetiel** už nemajú „Sedí s Capture“ ani „Kópia čoho“.
- Nová migrácia: `0111` (opravná `0072` je aktualizovaná; všetko je aj v `supabase/update-all.sql`).

### 4.12.2 – 26. 10. 2026

- **Štítky na pásku – nový vzhľad** v štýle appky (aj tmavý režim): voľby v jednej karte, „Ako tlačiť“ zbalené,
  náhľady pások s menom, komu štítok patrí, dĺžkou a PNG.
- **Štítky cases** bez volieb pre techniku (DMX adresa, módy, odber, váha) a zoradené #1, #2 … #8.
- **Len QR kód** bez prázdneho miesta za ním – štítok je presne taký dlhý ako QR.

### 4.12.1 – 26. 10. 2026

- **Art-Net / sACN node**: každý port má universe pre Art-Net aj pre sACN zvlášť (napr. port 1 = Art-Net 0,
  sACN 9); „Všetkým rovnaká“ a „Za sebou od“ pre zvolený protokol. V detaile „Art-Net 1–4 → U0 · sACN 1 → U9 …“.

### 4.12 – 26. 10. 2026

- **Art-Net / sACN node** (svetlá → typ „Prevodníky (DMX / sieť)“): aktuálne zapnuté protokoly (Art-Net, sACN
  alebo oba), počet výstupov a ktorý port posiela ktorú universe – aj pri oboch protokoloch po portoch.
  Rýchle tlačidlá „Všetkým rovnaká“ (splitter, napr. porty 1–4 = universe 0) a „Za sebou od“ (9, 10, 11 …).
  V detaile „1–4 → U0“, na tlači DMX patch listu pri každej linke, z ktorého nodu a portu ide.

### 4.11 – 26. 10. 2026

- **Vybrať z case = spojiť späť**: keď kusy vyberiete z case (krížik), spoja sa s tou istou technikou mimo case
  (napr. omylom 2 ks do case a späť → znova 10 ks v jednom riadku).
- **Spojiť časti mimo case**: na prehľade skupiny techniky tlačidlo, ktoré spojí rozdelené časti mimo case do jednej
  – kusy, čísla kusov aj história (eventy, výpožičky, servis, hodiny) sa prenesú.
- **Sada cases**: v obsahu case je hlavný prvok štítku tučne, vedľajší normálne a technika bez označenia menšia a sivá.
- Nová migrácia: `0110` (je aj v `supabase/update-all.sql`).

### 4.10 – 26. 10. 2026

- **DIP prepínače pri svetlách**: vo formulári svetla „DMX adresa sa nastavuje“ – displejom / v menu, alebo
  DIP prepínačmi (8, 9, 10 alebo 12) s poznámkou (napr. „10. prepínač = mód“). Pri takom svetle appka ukáže,
  **ktoré prepínače zapnúť**: pri „DMX všetkým“ pri každom kuse, na tlači DMX patch listu (stĺpec DIP ON)
  a na štítku „Moja DMX adresa“ (DIP ON: 1, 5).

### 4.9.1 – 26. 10. 2026

- **Aktualizácia databázy jedným súborom**: `supabase/update-all.sql` – všetky migrácie od 0086 po najnovšiu
  a opravné 0071 a 0072; vložiť celý do Supabase → SQL Editor a spustiť (aj opakovane bez chýb).
- **Oprava 0070** už pri opätovnom spustení nesprístupní heslá ani adresy Wi-Fi.
- **Pack list**: naskenované jednotlivé kusy (QR kusu) sa ukladajú aj **bez signálu** a odošlú sa, keď sa chytí sieť.
- **README**: nové snímky – technika po kusoch, kanban úloh, DMX patch list, štítky na pásku.

### 4.9 – 26. 10. 2026

- **Technika vo vlastnom obale** (napr. reprobox v obale): vo formulári „Má vlastný obal (nie case)“ a aký obal.
  Taký kus nie je v cases, ale ani sa nehlási ako „mimo case“; v zozname „v obale“, v detaile riadok Obal.
- **Taška** pri cases (vedľa case a racku) – napr. taška na stojany; filter „Len tašky“, „Taška je prázdna“.
- Nová migrácia: `0109`.

### 4.8 – 26. 10. 2026

- **IP a MAC adresy stráži databáza** (oprávnenie „Vidieť IP a MAC adresy“): IP a MAC techniky sú v chránenej
  tabuľke, adresy Wi-Fi sietí (IP rozsah, gateway, DHCP) sa čítajú len s oprávnením, zariadenia hostí tiež.
  Kto oprávnenie nemá, adresy nevidí a pri úprave techniky či siete ich ani nezmaže.
- **Štítky na pásku**: pri tlači z PC má každý štítok **svoju dĺžku** (bez prázdneho konca pásky).
- **Firmy a kontakty**: v zozname právna forma (OZ, s.r.o. …) a štatutár / konateľ.
- **Pack list – QR jednotlivých kusov**: naskenovaný kus (Beam 7R #7) sa zapíše („naskenované 7/16 ks“); keď sú
  všetky kusy, položka sa odškrtne sama. Kus v case, ktorý je v pack liste celý, povie „naskenujte QR case“.
- Upratanie kódu (lint bez upozornení).
- Nové migrácie: `0107`, `0108` (opravné `0071` a `0072` sú aktualizované).

### 4.7.2 – 26. 10. 2026

- Štítky na pásku sú dostupné cez **QR štítky → Na pásku Brother** (tlačidlá v detailoch techniky a cases odstránené).

### 4.7.1 – 26. 10. 2026

- **Štítky na pásku**: pri každom štítku jeho **dĺžka v mm** (na nastavenie v tlačiarni / aplikácii);
  na štítok „Moja DMX adresa“ sa dá zapnúť aj **odber (W / A)** – predvolene vypnutý.

### 4.7 – 26. 10. 2026

- **Obsah štítkov na pásku si nastavíte**: „Upraviť obsah štítkov“ – pri každom druhu zapnete / vypnete jednotlivé
  údaje (QR kód, názov, číslo kusu, kategória, názov firmy; linka, adresa, mód, kanály; W, A, kg; pri case kategória,
  rack v U, firma). Kategória a firma sú predvolene vypnuté. Uloží sa k účtu (PC aj mobil).
- **Farba pásky**: biela (čierny text) alebo čierna (biely text) – náhľad ukazuje, ako bude štítok vyzerať.

### 4.6.1 – 26. 10. 2026

- **Demo firma** ukazuje novinky od 4.0: DMX adresy pri každom kuse svetla, príkon a váhu (štítky na pásku),
  zvukový aj DMX patch list na festivale, šablóny patch listov, občianske združenie medzi firmami a zapnuté
  „Našli ste…“ pri QR. Existujúce demo firmy sa doplnia samé.
- **Upozornenia** (celý zoznam): pri zlúčenej technike počet kusov („Beam 7R (16 ks)“).
- Nová migrácia: `0106` (opravné `0071` a `0072` sú aktualizované).

### 4.6 – 26. 10. 2026

- **QR bez účtu – „Našli ste…“**: kto naskenuje QR štítok fotoaparátom a nemá účet, uvidí názov veci (aj číslo kusu),
  názov firmy a kontakt (telefón na klik, e-mail, web) – ak to admin zapne v Nastaveniach → Firma → Údaje o firme
  („QR štítok bez prihlásenia ukáže Našli ste…“). Predvolene vypnuté; ostatné údaje ostávajú skryté.
  Ľudia z firmy majú na tej istej stránke „Som z firmy – prihlásiť sa“ a po prihlásení sa otvorí daná vec.
- Nová migrácia: `0105` (opravné `0071` a `0072` sú aktualizované).

### 4.5 – 26. 10. 2026

- **Štítky na pásku (Brother P-touch, napr. PT-D460BT)**: páska 9 / 12 / 18 mm, pre každý kus zvlášť –
  **QR + názov** (Beam 7R #3), **moja DMX adresa** (L1 · A017 · mód), **DMX módy** svetla a **odber a váha**
  (W, A pri 230 V, kg). Tlač z PC cez ovládač (každý štítok na vlastnú „stranu“ veľkosti pásky), alebo **PNG**
  do aplikácie Brother iPrint&Label v mobile. Aj pre **cases a racky** (QR + názov s číslom + kategória).
  Tlačidlo „Štítky na pásku“ je v detaile techniky, na prehľade skupiny, pri case, pri sade cases a pri QR štítkoch.
- **Príkon svetla**: pri zadaní wattov sa ukáže prúd pri 230 V (stačí zapísať watty zo štítku svetla).

### 4.4 – 26. 10. 2026

- **DMX patch list pri evente** (nová sekcia v detaile eventu): linka, adresa od–do, počet kanálov, mód a svetlo
  z techniky. **Zo svetiel eventu** – naplní sa zo svetiel na evente s ich predvolenou linkou, adresou a módom
  (chýbajúce adresy doplní za sebou); kontrola prekrytia adries a presahu 512; **tlač / PDF** po linkách
  s počtom použitých kanálov.
- **Šablóny patch listov** zvuku aj DMX: pri evente **Uložiť ako šablónu** a **Zo šablóny** jedným klikom.
- **Patch listy** (nová karta): všetky šablóny na jednom mieste – vytvoriť, upraviť riadky (kanály / svetlá),
  premenovať, zmazať.
- Záloha obsahuje aj DMX patch listy a šablóny.
- Nová migrácia: `0104` (opravné `0071` a `0072` sú aktualizované).

### 4.3.1 – 26. 10. 2026

- **Pohľad na jeden kus** (QR alebo klik na #1): namiesto počtu kusov „Kus #1 · v tejto časti spolu 2 ks“,
  prevádzkové hodiny len tohto kusu a zápis odčítania rovno preň.

### 4.3 – 26. 10. 2026

- **Cases ako technika**: sada rovnakých cases má vlastný prehľad – klik na riadok (šípka vpravo rozbalí v zozname).
  Pri každom case čo je vnútri (aj čísla kusov) a kontrola; **Upraviť všetky naraz**, **QR štítky všetkých**,
  **Skontrolované všetky** a **Pridať ďalší do sady**.
- **Kus techniky**: QR alebo klik na kus (#1) ukáže len ten kus, s odkazom na celú časť.
- **DMX všetkým naraz** (prehľad skupiny svetiel): linka, adresa a mód pri každom kuse; **Rozpočítať adresy**
  podľa kanálov módu (1, 17, 33…), upozornenie na prekročenie 512.
- **Oprávnenia sietí** (Nastavenia → Oprávnenia → Siete): vidieť siete, vidieť IP a MAC adresy, vidieť heslá Wi-Fi
  (stráži databáza), správa sietí (prihlásenie do routerov).
- **Kontroly – oprávnenie** „Vidieť aj veci, za ktoré zodpovedajú iní“; bez neho len moje.
- **Wi-Fi firmy**: sieť môže patriť k technike, alebo byť sieťou firmy (sídlo, kancelária, sklad).
- **Právna forma** pri firmách a kontaktoch a v „Ponuka pre“: s.r.o., a.s., živnosť, občianske združenie (OZ),
  nadácia, obec; podľa nej konateľ / štatutár / predseda… (v PDF ponuky aj štatutár).
- **Upozornenia**: technika sa ráta v kusoch („Beam 7R (16 ks)“); po **Do úloh** upozornenie zmizne, kým je úloha
  otvorená.
- **Cenové ponuky**: nápoveda o vystavovateľoch sa neukazuje, keď sú nastavení.
- Nové migrácie: `0102`, `0103` (opravné `0071` a `0072` sú aktualizované).

### 4.2.1 – 26. 10. 2026

- **Svetlá – DMX pri každom kuse** (nepovinné): pri evidencii po kusoch ku každému kusu predvolená linka (universe),
  DMX adresa a mód (výber z DMX módov svetla). V detaile pri kuse „linka A · adr. 017 · mód 16ch“.

### 4.2 – 26. 10. 2026

- **Kontroly** (nová karta): na jednom mieste cases a racky na kontrolu, technika na odčítanie prevádzkových hodín
  a servis. Predvolene len to, za čo zodpovedáte (Nastavenia → zodpovednosti); po vypnutí „Len to, za čo zodpovedám“
  aj veci ostatných. Rozdelená technika (napr. 8× Beam v cases) je jeden riadok – odkaz na prehľad, kde odčítate
  hodiny všetkým naraz.
- **Hromadná úprava techniky**: Zrušiť aj Uložiť vráti na prehľad skupiny (nie na jednu časť).
- **Celý názov case s číslom** (Beam 7R Case #4) v detaile techniky, vo výbere case vo formulári a v sklade.

### 4.1.2 – 26. 10. 2026

- **Zariadenia z profilu v ďalšej firme**: keď ich máte zapísané v inej firme, už sa neukazuje červené „Chýbajú
  vaše zariadenia“, ale „Vaše zariadenia z profilu v tejto firme ešte nie sú“ s tlačidlom **Pridať aj sem**.
- **„Doplňte svoje údaje“** sa už neukazuje, keď máte vyplnený profil (údaje sa do karty zapíšu z profilu).

### 4.1.1 – 26. 10. 2026

- **Odčítať hodiny všetkým**: na prehľade skupiny techniky (napr. Beam 7R v 8 cases) jeden dátum a pri každom
  kuse stav počítadla – uloží sa naraz, prázdne sa preskočia.
- V zozname techniky pod šípkou už nie je „Upraviť všetky naraz“ (je na prehľade skupiny).

### 4.1 – 26. 10. 2026

- **Oprava QR kódov**: QR viedol na adresu bez priečinka appky (…github.io/equipment/…), takže fotoaparát
  v mobile otvoril cudziu 404. Nové štítky vedú správne – **QR štítky treba vytlačiť znova**.
- **Upozornenia**: rovnaké sa zlúčia („Beam 7R (8×) – prevádzkové hodiny…“, klik otvorí prehľad všetkých častí);
  pri každom **Do úloh** – vznikne moja úloha s vysokou (červenou) prioritou a odkazom.
- **Môj panel na mobile**: na Prehľade v mobile už nie sú bloky pod sebou – je tam tlačidlo **Môj panel**
  (samostatná karta). PC a mobil majú **vlastné rozloženie** blokov.
- **Blok Čísla si nastavíte**: kusy techniky, v servise, kusy mimo case, prázdne cases, eventy do 30 dní,
  výpožičky, moje úlohy, po termíne, na doplnenie.

### 4.0 – 26. 10. 2026

Veľká verzia: technika a cases po kusoch, úlohy ako tabuľa, vlastný Prehľad. Spolu s 3.19–3.20:

- **Prehľad skupiny techniky**: klik na zoskupený riadok (napr. Beam 7R alebo XLR) otvorí stránku so všetkými
  kusmi #1…#16 – pri každom, v ktorom case je (odkaz na case), stav, časti a dĺžky; odtiaľ **Upraviť všetky naraz**
  a **QR štítky všetkých**. Šípka vpravo v zozname rozbalí časti priamo v zozname.
- **QR pre každý kus**: technika po kusoch má na štítkoch vlastný QR pre každý kus (Beam 7R #7). QR nájde kus,
  aj keď ho presuniete do iného case. Štítky cases majú aj číslo (Beam 7R Case #4).
- **Tlač bez hlavičky a pätičky prehliadača** (dátum, adresa, číslo strany) – QR štítky, ponuky, listy, event.
- **Zosilňovač digitálny**: **ID zosilňovača** (napr. HiQnet / ID v sieti; pri viacerých kusoch „#1: 101, #2: 102“).
- **Mimo case** sa ráta v kusoch („37 kusov techniky nie je v žiadnom case“) s tým, o čo ide; technika s „Nepatrí
  do case“ sa nezobrazí ani vo filtri „Mimo cases“.
- **Demo firma** ukazuje novinky: sadu cases s číslami, rack 12U, svetlá po kusoch v cases, digitálny zosilňovač
  s ID a presetmi, XLR v dĺžkach, prázdny case, úlohy s prioritami a úlohu „Doplniť“ (aj existujúce demo firmy).
- **Mobil**: v obsahu case je celý názov techniky (stav a tlačidlá sú pod ním).
- Nové migrácie: `0101` (opravné `0071` a `0072` sú aktualizované).

### 3.20 – 26. 10. 2026

- **Kanban úloh podľa čohokoľvek**: stĺpce podľa stavu, priority, kategórie, človeka alebo termínu. Presunom karty
  sa zmení stav, priorita, kategória alebo riešiteľ (termín sa mení v úlohe).
- **Filter a triedenie úloh**: stav (aj hotové), priorita, kategória, kto, termín (po termíne, dnes, do 7 dní…),
  hľadanie; triedenie podľa dôležitosti, termínu, priority, názvu alebo najnovšie. Zapamätá sa.
- **Doplniť**: tlačidlo s počtom úloh z @todo / 31121800 – jedným klikom len to, čo treba doplniť.
- **Upraviť všetky naraz** (technika) namiesto počtu a čísel jednej časti ukazuje súhrn „16 ks v 8 častiach (#1–#16)“.

### 3.19.7 – 26. 10. 2026

- **Duplikovať techniku**: tlačidlo v detaile techniky otvorí formulár novej techniky predvyplnený údajmi
  (aj s kópiou fotky) – upravíte, čo treba, a uložíte. Sériové a inventárne číslo, MAC, IP, case a čísla kusov sa
  nekopírujú.
- **Káble v jednom riadku**: všetky dĺžky jedného typu (napr. XLR 1 m … 25 m) sú v zozname techniky pod jedným
  riadkom „XLR · 1, 2, 3 … 25 m · 151 ks“; po rozbalení jednotlivé dĺžky od najkratšej.

### 3.19.6 – 26. 10. 2026

- **Upraviť všetky naraz** – technika: po rozbalení rozdelenej techniky (napr. Beam 7R v 8 cases) jeden formulár
  pre všetky časti. Názov, výrobca, model, kategória, parametre, poznámka, fotka a ďalšie spoločné údaje sa prenesú
  do všetkých; počet, čísla kusov, case, sériové a inventárne čísla a stav ostanú pri každej časti.
- **Upraviť všetky naraz** – cases: pri sade rovnakých cases rozmery, hmotnosť, kategória na štítku, case / rack (U),
  priorita kontroly, vlastník a poznámka pre všetky naraz.

### 3.19.5 – 25. 10. 2026

- **Pridať do case** podľa druhu techniky: technika len na počet má „10 / 10 ks“ a Pridať; technika po kusoch
  rovno čísla kusov na výber (#13 #14 …, aj „Všetky“) – bez počtu.
- **Technika v jednom riadku** je po rozbalení zoradená: najprv kusy mimo case, potom cases podľa čísel kusov
  (Case #1, #2 … #8).

### 3.19.4 – 25. 10. 2026

- **Pridať techniku do case** ponúka len techniku, ktorá ešte nie je v žiadnom case. Presun z iného case
  je na zaškrtnutie „Aj technika, ktorá už je v inom case“; pri technike vidno aj čísla kusov a celý názov case (#).

### 3.19.3 – 25. 10. 2026

- **Technika v jednom riadku**: technika rozdelená do cases (napr. 12 ks v sklade a po 2 ks v cases) je v zozname
  techniky pod jedným riadkom – „16 ks · 12 mimo case · 4 v 2 cases“; po kliknutí sa rozbalí, ktoré kusy sú
  v ktorom case.
- **Obsah case** ukazuje aj čísla kusov („Beam 7R · 2 ks · #1, #2“).

### 3.19.2 – 25. 10. 2026

- **Duplikovať case**: tlačidlo v detaile case vytvorí ďalší kus sady s ďalším číslom (Case 3 → Case 4) –
  rovnaké rozmery, hmotnosť, kategória, case / rack (aj U), umiestnenie, vlastník, priorita kontroly, poznámka
  a fotka (aj fotka na štítku). **Technika sa nekopíruje** – nový case je prázdny.
- **Prázdny case**: upozornenie v detaile (s tlačidlom Pridať techniku), štítok „prázdny“ v zozname a pruh
  „Prázdne cases a racky“, ktorý ich jedným klikom vyfiltruje.

### 3.19.1 – 25. 10. 2026

- **Do case presné kusy**: pri pridávaní techniky do case „Vybrať čísla“ – zvolíte napr. #7 a #8 a do case idú
  presne tie; zvyšok si nechá svoje čísla. Doteraz odtrhnutá časť dostala znova #1, #2.
- **Technika**: pri rozdelenej technike vidno čísla kusov a v ktorom case sú („#7, #8 · v Beam 7R Case #4“).
- **Úloha z čísla a dátumu**: do číselného políčka (kg, ks…) sa „@“ napísať nedá – napíšte **31121800**;
  do dátumu zadajte **31. 12. 1800**. Vznikne úloha „Doplniť: …“ ako pri @todo a hodnota sa vymaže.
- Nová migrácia: `0100` (opravné `0071` a `0072` sú aktualizované).

### 3.19 – 25. 10. 2026

- **@todo v ľubovoľnom políčku**: napíšete `@todo` (alebo `@addtodo`) napr. do Hmotnosti a vznikne úloha
  „Doplniť: Hmotnosť – názov techniky“ s odkazom späť na formulár. Dá sa použiť viackrát, aj pri jednej veci.
- **Úlohy**: farebná priorita (sivá bez priority, modrá nízka, žltá stredná, červená vysoká – farby si zmeníte
  v Nastaveniach → Účet), filter podľa priority, človeka a textu a **zobrazenie Kanban** (presúvanie medzi stĺpcami).
- **Prehľad**: stĺpec na kraji je stále – Moje úlohy (aj keď žiadne nemáte), **kalendár mesiaca**, **čísla**;
  „Upraviť tento stĺpec“ – zapnete, vypnete a zoradíte bloky (uloží sa k účtu).
- **Case alebo rack**: pri racku výška v **U** (napr. 12U), filter „len racky“. Rovnaké cases sú v zozname pod
  jedným riadkom („4× case“); po rozkliknutí Case #1, #2… aj s tým, ktoré kusy sú vnútri. V detaile „… #4“.
- **Štítok**: tlačidlo „Z názvu case“ pri vlastnom obsahu štítku.
- **Technika, ktorá nepatrí do case** (zaškrtnete vo formulári) sa už nehlási ako „mimo case“.
- **Štatistiky a zoznam cases** rátajú **kusy** (20 káblov pod jednou položkou = 20 kusov).
- **Upozornenia na prevádzkové hodiny a servis** vidí len ten, kto za danú techniku zodpovedá (ak je určený).
- **Platiteľ DPH**: IČ DPH sa ukáže až po zaškrtnutí „Platiteľ DPH“ (firma, partneri, s.r.o. / živnosť, ponuka).
  Kontakt vystavovateľa je v troch políčkach – telefón, e-mail, web (web je aj v PDF).
- Nové migrácie: `0098`, `0099` (opravné `0071` a `0072` sú aktualizované).

### 3.18.1 – 25. 10. 2026

- **PDF cenovej ponuky** v rozložení bežnej firemnej ponuky: „CENOVÁ PONUKA“ s číslom, vpravo dodávateľ
  (IČO, DIČ, telefón, e-mail), „Ponuka pre:“, dátum vystavenia, podujatie, miesto a termín dodania služby,
  časti „A. …“ s riadkom „Cena za časť A“, celková cena, ZHRNUTIE a „Vyhotovil“.

### 3.18 – 25. 10. 2026

- **Cenová ponuka odkazom**: „Odkaz pre klienta“ vytvorí adresu, cez ktorú si klient ponuku pozrie bez prihlásenia,
  vytlačí ju a **potvrdí alebo odmietne** (aj s poznámkou). Stav ponuky sa zmení sám a príde vám upozornenie.
- **Event z ponuky**: jedným klikom vznikne event s názvom, miestom a klientom z ponuky; technika vybraná zo skladu
  v cenách sa pridá na event.
- **S.r.o. / živnosť pri firme** (Nastavenia → Firma → Vystavovanie ponúk): zaškrtnete, ako firma vystavuje, a
  vyplníte údaje; v ponuke sú tlačidlá len pre to, čo je zapnuté.
- **Ponuka**: „Vyhotovil“ jedným klikom ja alebo CEO; klienta uložíte do Firiem a kontaktov; zoznam v časti sa dá
  klikať z vlastnej techniky; **nový dizajn PDF** ako klasický doklad (dodávateľ / odberateľ, tabuľka, podpis).
- **Zosilňovač analógový / digitálny**; pri digitálnom počet presetov (pri známych modeloch sa navrhne sám) a
  zoznam presetov s prepojením na reprobox – v detaile reproboxu vidno, v ktorom zosilňovači má preset.
- **Siete → MAC adresy**: pri zariadeniach členov je označené, či ide o Wi-Fi alebo LAN (ethernet) kartu.
- **Pripnuté firmy** sa pamätajú pri účte – rovnaké na každom zariadení.
- **Skontrolovať aktualizácie** v Nastaveniach → Účet a v O aplikácii.
- Nové migrácie: `0097` (opravné `0071` a `0072` sú aktualizované).

### 3.17.1 – 25. 10. 2026

- Technická údržba: formulár techniky je rozdelený na menšie časti (Svetlo, Zvuk, Video zvlášť), takže ďalšie
  úpravy sú rýchlejšie a bezpečnejšie; funkcia na posielanie push upozornení má automatické testy.

### 3.17 – 25. 10. 2026

- **Cenové ponuky** (nový modul v menu; aj z detailu eventu tlačidlom „Cenová ponuka“): hlavička s číslom a dátumom,
  podujatie, miesto a termín dodania, **Ponuka pre** (dá sa vybrať z Firiem a kontaktov) a **časti A, B, C…**
  aj s podčasťami **A1, A2** – popis, zoznam (odrážky), „Cena zahŕňa“ a cena.
- **Cena časti tromi spôsobmi**: napíšete sumu (alebo text, napr. „podľa dopytu“), poskladáte ju **z techniky zo
  skladu** (kusy × dni × cena prenájmu) alebo z **vlastných položiek** (doprava, technik…) – aj kombinovane.
- **Max. rozpočet**: hore stále vidno súčet, koľko ostáva a lištu; pri výbere techniky je vidno, čo je nad rozpočet.
- **Vystavovatelia**: jedna firma môže ponuky vystavovať za viac subjektov (napr. s.r.o. a živnosť) – vyberiete pri
  ponuke; neplatiteľ DPH má ceny bez DPH. Ceny s DPH, + DPH alebo bez DPH.
- **Zhrnutie** a **celková (zvýhodnená) cena**, poznámky a „Vyhotovil“; **šablóny častí** na opakované použitie;
  **Náhľad a tlač / PDF** na A4 s logom firmy; stav ponuky (koncept, poslaná, prijatá, odmietnutá).
- **Oprávnenia** v Nastaveniach → Oprávnenia → Cenové ponuky: kto ich vidí, kto ich vytvára a upravuje a kto maže
  (predvolene skladník vidí a upravuje, mazať len admin).
- Pôvodná ponuka z eventu podľa cenníka ostáva ako „Rýchla ponuka“.
- Nové migrácie: `0096` (opravné `0071` a `0072` sú aktualizované).

### 3.16 – 25. 10. 2026

- **Pack list bez signálu**: odškrtnutie sa ukáže hneď; bez siete sa uloží do telefónu a odošle sa samo, keď sa
  chytí signál (hore „Čaká na odoslanie: 3“, pri položke „čaká na odoslanie“). Posledný načítaný pack list sa
  pamätá, takže sa dá otvoriť aj offline.
- **Nastavenia → Vývojár** (vidí len vývojár aplikácie): Stav databázy, sprievodca nastavením push upozornení
  a žiadosti o novú firmu sú na jednom mieste.

### 3.15 – 25. 10. 2026

- **Plán pódia Nivtec k eventu**: v kalkulačke pódia vyberte event a „Uložiť plán k eventu“ – uloží sa celé zadanie
  (rozmery, výška, schody, plachta, zábradlie, molo, rizery). Ukladá sa aj pri „Pridať diely na event“.
- V **detaile eventu** je karta „Pódium 8 × 5 m“ so súhrnom; „Otvoriť plán a tlač“ otvorí kalkulačku s načítaným
  plánom (nákres, poradie dosiek, nohy, tlač). Pri inom evente sa uložený plán dá načítať tlačidlom.
- Uložiť plán ide aj vtedy, keď diely ešte nie sú priradené k technike.
- Nové migrácie: `0095` (opravné `0071` a `0072` sú aktualizované).

### 3.14 – 25. 10. 2026

- **Zakladanie nových firiem so schválením**: novú firmu založí len správca aplikácie (vývojár) alebo ten, komu to
  povolí. Ostatní namiesto „Vytvoriť novú firmu“ pošlú **žiadosť** (názov a poznámka) a vidia, že čaká na
  schválenie. Správca dostane upozornenie a v Nastaveniach žiadosť schváli alebo zamietne; žiadateľovi príde
  upozornenie a po schválení si firmu založí sám. Demo firma a založenie firmy partnerovi ostávajú bez zmeny.
- Nové migrácie: `0094` (opravné `0071` a `0072` sú aktualizované). Správcu (vývojára) zapíšete v SQL Editore
  do tabuľky `app_developers` – kým tam nikto nie je, zakladať firmy môže každý.

### 3.13 – 25. 10. 2026

- **História cenových ponúk**: na stránke ponuky „Uložiť ponuku“ uloží presnú kópiu (riadky, sumy, DPH) s číslom
  v rámci roka (napr. 2026/012). V zozname „Uložené ponuky“ je dátum, suma a stav (koncept, poslaná, prijatá,
  odmietnutá); „Zobraziť“ otvorí uloženú verziu presne tak, ako bola, a dá sa vytlačiť.
- **Vlastná technika vo viacerých firmách**: zmena pôvodnej položky (názov, počet, parametre) sa do kópií
  v iných firmách prenesie sama – tlačidlo „Dorovnať kópie“ ostalo len pre istotu.
- Nové migrácie: `0093` (opravné `0071` a `0072` sú aktualizované).

### 3.12 – 25. 10. 2026

- **Mesačný výkaz dochádzky** (Dochádzka, pre admina): za zvolený mesiac po ľuďoch hodiny na firme, doma
  a na eventoch (z výkazov pri evente), hodinové sadzby a navrhovaná odmena.
- **Hodinové sadzby** na firme, doma a na evente sa zadajú priamo v tabuľke; vidí ich len admin a daný človek.
- **Zapísať do Odmien**: odmena sa pridá jedným klikom aj s rozpisom („Dochádzka 10/2026 – firma 8 h, …“);
  pri už zapísanej je „v Odmenách“.
- **Export do Excelu** pre účtovníka: hárok Súhrn (hodiny a odmeny po ľuďoch) a Záznamy (každý deň zvlášť).
- Nové migrácie: `0092` (opravné `0071` a `0072` sú aktualizované).

### 3.11 – 25. 10. 2026

- **Môj kalendár** („Vyberte firmu“ → Môj kalendár): všetky akcie zo všetkých firiem, kde ste v posádke, po
  mesiacoch, s farbou firmy; akcie, ktoré sa prekrývajú, sú červené („Prekrýva sa s …“). Ťuknutím sa otvorí event.
- **Posádka eventu**: kto je v termíne v posádke inej firmy, je v skupine „V inej firme“ (s dátumom) a vo výbere
  „– v inej firme“; firma sa nedozvie kde.
- **Technika eventu**: pri vlastnej technike zdieľanej s inou firmou sa odpočítajú kusy, ktoré sú v termíne na
  evente tej firmy, s upozornením.
- Nové migrácie: `0091` (opravné `0071` a `0072` sú aktualizované).

### 3.10 – 25. 10. 2026

- **Zvonček s upozorneniami** v hlavičke: počet neprečítaných, zoznam upozornení zo všetkých firiem (aj bez
  zapnutého push), ťuknutím sa otvorí event / úloha (pri inej firme sa firma prepne sama), „Všetko prečítané“
  a „Zmazať prečítané“.
- **Nové upozornenia**:
  - posádke, keď sa eventu zmení termín alebo miesto, alebo keď sa zruší,
  - tomu, kto event založil, keď niekto z posádky odmietne (aj s dôvodom),
  - posádke hodinu pred stretávkou,
  - tomu, kto výpožičku založil, keď je po termíne (raz za týždeň).
  Stretávky a výpožičky kontroluje plánovač `pg_cron` v Supabase (každých 15 minút).
- Nové migrácie: `0090` (opravné `0071` a `0072` sú aktualizované).

### 3.9.1 – 25. 10. 2026

- Firmy a kontakty: nové nápovedy v poliach Názov a Obchodné meno.

### 3.9 – 25. 10. 2026

- **Zodpovedné osoby** (Nastavenia → Oprávnenia → Zodpovedné osoby, pre admina): napr. „Svetlá“ – všetka technika
  druhu svetlo, „Zvuk“ alebo „Case LED“ – konkrétne case; kto za ne zodpovedá (aj viac ľudí) a čo má robiť:
  odčítať prevádzkové hodiny každých N dní, skontrolovať case každých N dní.
- Zodpovedný vidí na **Prehľade** „Moje zodpovednosti“ – čo je po termíne (napr. odčítať hodiny 16 svetiel),
  s odkazom do Techniky alebo Cases.
- **Upozornenie na mobil** príde ráno, keď je niečo po termíne (najviac raz za týždeň za úlohu) – ak je v Supabase
  zapnutý plánovač `pg_cron` a nastavený push.
- V detaile **case** aj **techniky** je „Zodpovedá: Jano (Svetlá)“.
- Nové migrácie: `0089` (opravné `0071` a `0072` sú aktualizované).

### 3.8 – 25. 10. 2026

- **Push upozornenia – sprievodca** (Nastavenia → Účet, pre admina): kľúče sa vygenerujú v prehliadači, odkazy
  vedú rovno na správne miesta v Supabase, kód funkcie sa skopíruje jedným tlačidlom a namiesto Database
  Webhooku stačí jeden SQL príkaz. Tlačidlo „Skontrolovať nastavenie“ ukáže, čo ešte chýba.
- **Firmy a kontakty**:
  - pri firme **obchodné meno** (oficiálny názov, ak sa líši od toho, ako firmu voláte), **IČ DPH** a **CEO / konateľ**,
  - voľba **RigTrack: Nepoužívajú / Už majú firmu v RigTracku / Založiť im firmu**; existujúcu firmu nájde podľa
    IČO, názvu alebo obchodného mena a sama ponúkne prepojenie – už sa neponúka zakladať firmu, ktorá existuje,
  - ľudí pri firme sa dá **upravovať** a majú aj **dátum narodenia**.
- **Logo firmy**: pri nahratí sa dá vypnúť odstránenie pozadia a v nastavení zvoliť zobrazenie – automaticky,
  pôvodné farby bez podložky, s bielou podložkou, vždy biele alebo vždy čierne (s náhľadom na svetlom aj tmavom).
- **Vyberte firmu**: firmu si pripnete špendlíkom – pripnuté sú hore.
- Nový kábel: aj prvá dĺžka má dĺžku v názve („XLR 5 m“, „XLR 10 m“), nevznikne „XLR“ a vedľa „XLR 1 m“.
- Nové migrácie: `0088` (opravné `0071` a `0072` sú aktualizované).

### 3.7.6 – 24. 10. 2026

- Pódium Nivtec: zrušené samostatné „Chcem lišty na okraje“ – „Chcem plachtu“ pridá na zvolené strany
  plachtu aj lišty, na ktoré sa vešia.

### 3.7.5 – 24. 10. 2026

- **Kto káble vyrobil**: „Všetky jeden človek“ (len meno, platí pre všetky dĺžky a kusy) alebo „Rôzni ľudia“ –
  pri každej dĺžke kto koľko kusov (napr. 5 m: Jano 2, Fero 8), s počtom kusov bez výrobcu. Viac kusov, ako
  má dĺžka, sa uložiť nedá. Predtým sa pri viacerých dĺžkach rovnakí výrobcovia skopírovali ku každej.
- Delay a LED kalkulačka majú upozornenie „Vo fáze vývoja“ ako Pódium.

### 3.7.4 – 24. 10. 2026

- Nový kábel: dĺžky a počty kusov sú v jednom zozname (Dĺžka – Kusov); „Pridať dĺžku“ pridá ďalší riadok
  a každá dĺžka sa uloží ako samostatná položka. Dĺžka už nie je vo formulári dvakrát.

### 3.7.3 – 24. 10. 2026

- **Zručnosti v Mojom profile** (napr. Avolites, GrandMA, Crown, práca vo výškach): zadávajú sa ako štítky,
  s návrhmi pri písaní, a prenesú sa do kariet zamestnanca vo všetkých firmách. Na karte aj v zozname Ľudia
  sú ako štítky; hľadanie v Ľuďoch nájde aj podľa zručnosti.
- Nové migrácie: `0087` (opravné `0071` a `0072` sú aktualizované).

### 3.7.2 – 24. 10. 2026

- Karta zamestnanca: so zapnutým „Brať údaje z osobného profilu“ sú telefón, e-mail, narodeniny, meniny,
  vodičák aj sociálne siete hneď zamknuté – menia sa v Mojom profile. Po vypnutí sa dajú upraviť v danej firme.

### 3.7.1 – 24. 10. 2026

- Opravené: údaje z Môjho profilu (telefón, e-mail, narodeniny, meniny, vodičák, sociálne siete) sa znova
  prenášajú do kariet zamestnanca vo všetkých firmách; pri spustení `0086` sa všetky karty raz dorovnajú.

### 3.7 – 24. 10. 2026

- **Na PC širšie a prehľadnejšie**: „Vyberte firmu“ s firmami v mriežke a dlaždicami Môj profil, Moja technika,
  Moje zariadenia a Moje štatistiky; širšie sú aj O aplikácii a Čo je nové (s bočným zoznamom verzií).
  Na Prehľade sú Moje úlohy na PC v stĺpci na kraji. Demo firma je pri vlastných firmách len malý odkaz.
- **Môj profil – fotka**: nahrá sa do vašej karty zamestnanca vo všetkých firmách naraz (aj pomocníkom).
- **Moja technika**: vlastnú techniku aj vlastný case / rack pridáte priamo z „Vyberte firmu“ – do jednej
  alebo do všetkých svojich firiem; „Upraviť“ otvorí položku vo firme.
- **Moje zariadenia → „Aj do techniky“**: výkonný notebook či tablet sa dá dať na event ako vaša technika.
- **Moje štatistiky**: filter podľa firmy, roka a mesiaca; akcie a dni na akciách, odpracované hodiny
  (eventy, firma, doma), odmeny a priemer na akciu, jazdy a kilometre, graf po mesiacoch, čo ste robili
  najčastejšie, najčastejší klienti a miesta.
- **Siete**: hore prepínač Wi-Fi siete / IP tabuľka / MAC adresy (IP zoradené podľa čísel).
  **Zariadenia hostí** (napr. hosťujúci zvukár): meno a priezvisko, kontakt, zariadenie, MAC, pevná IP
  (s návrhom voľnej) a dokedy platí – vidí ich len kto upravuje techniku.
- **Cases**: viac case naraz ide vždy (aj bez šablóny) a rovno sa do nich rozdelí technika – napr. 8 case
  po 2 svetlá zo 16. V detaile case pri technike s viac kusmi zvolíte, koľko kusov dať dnu (zvyšok ostane).
  V zozname cases sa ukáže fotka case, inak fotka hlavného prvku štítku alebo techniky vnútri.
  Na štítku pribudli kategórie Truss a Stage.
- **Technika po kusoch**: stĺpce Sériové číslo, Dátum nákupu a nové **Odkiaľ kúpené**; inventárne číslo pri
  kuse odpadlo (kus označuje jeho číslo #1, #2…). Dátum nákupu dole sa pri evidencii po kusoch neukazuje.
- Filtre v Technike a Cases: triedenie vľavo, vedľa „Viac filtrov“.
- Opravené: sociálne siete z profilu sa znova prenášajú do kariet zamestnanca.
- Nové migrácie: `0086` (opravné `0071` a `0072` sú aktualizované).

### 3.6 – 24. 10. 2026

- **Moja technika vo viacerých firmách** („Vyberte firmu“ → Moja technika): technika, ktorej vlastníkom ste vy,
  sa dá jedným klikom pridať aj do ďalšej vašej firmy – bude tam ako vaša vlastná technika (dá sa dať na event).
  Pri každom kuse vidno, v ktorých firmách je; „Aktualizovať kópie“ prenesie zmeny (názov, počet, parametre)
  a z firmy sa dá aj odobrať.
- Nové migrácie: `0085` (opravné `0071` a `0072` sú aktualizované).

### 3.5 – 24. 10. 2026

- **Push upozornenia na mobil** (Nastavenia → Účet → Upozornenia na mobil): upozornenie príde, keď vás niekto
  pridá do posádky eventu alebo vám priradí úlohu – aj keď appku nemáte otvorenú. Zapína sa na každom
  zariadení zvlášť, tlačidlom „Poslať skúšobné“ overíte, že chodia. Na iPhone len z appky pridanej na plochu.
- **Môj profil – sociálne siete**: Instagram, Facebook, TikTok, LinkedIn, YouTube a web sa zadajú raz a prenesú
  sa do kariet zamestnanca vo všetkých firmách.
- **„Vyberte firmu“**: firmy sú znova hlavné; Môj profil, Moje zariadenia a Moje štatistiky sú malé tlačidlá
  vedľa nadpisu (s odkazom späť na firmy).
- **Nivtec**: poradie stavania ide po radoch – najprv celý zadný rad, potom ďalšie smerom dopredu.
- Nové migrácie: `0084` (opravné `0071` a `0072` sú aktualizované). Nastavenie push je v časti
  „Push upozornenia na mobil – nastavenie“.

### 3.4 – 24. 10. 2026

- **Nivtec – plán pódia**: na nákrese má každá doska číslo (poradie stavania od dosky 1) a rozmer a modré bodky
  ukazujú, v ktorých rohoch ktorej dosky je noha – roh bez bodky leží na nohe susednej dosky. Dá sa vypnúť.
- **Tlačiť / PDF** pri pódiu: vytlačí sa nákres so zoznamom dielov (bez menu a ovládania).
- **Káble – kto ich vyrobil**: pri kábli sa zapíše, kto ho spravil, aj rozdelene (z 10 XLR spravil 8 Jano
  a 2 Fero). V Štatistikách → Ľudia je rebríček, kto spravil najviac káblov.
- **Štatistiky → Technika**: koľko metrov káblov máte podľa konektora (XLR, predlžovačky…).
- **Vlastník techniky**: správca tímu vie vo výbere vlastníka rovno pridať človeka bez účtu (napr. brigádnika).

### 3.3 – 24. 10. 2026

- **Faktúra ku kusom techniky**: v objednávke pri položke „Už to mám v technike – len prepojiť“ vyberiete
  techniku a kusy (napr. `1-4`). Počet kusov v technike sa nezmení, nákup sa len priradí.
- Prepojiť sa dá aj **dodatočne** pri staršej objednávke („Prepojiť s technikou, ktorú už mám“) a prepojenie
  sa dá zrušiť.
- **Detail techniky**: pri každom kuse vidno „faktúra (dodávateľ, dátum)“ alebo „bez faktúry“; pri nákupoch
  ktoré kusy pokrývajú a či je k nim faktúra.
- Nové migrácie: `0083` (opravné `0071` a `0072` sú aktualizované).

### 3.2.1 – 24. 10. 2026

- **„Vyberte firmu“ prehľadnejšie**: hore sú tlačidlá Firmy, Môj profil, Moje zariadenia a Moje štatistiky –
  ukáže sa vždy len vybraná časť. Pri nevyplnenom profile svieti na tlačidle bodka.

### 3.2 – 24. 10. 2026

- **Kto šoféroval** (detail eventu, pod Dopravou): ku každému dňu sa zapíše šofér (člen alebo externista), auto,
  smer (tam, späť, tam aj späť) a kilometre – prázdne km sa dopočítajú podľa vzdialenosti zo skladu. Šofér
  z posádky sa môže zapísať aj sám.
- **Karta zamestnanca**: nová sekcia „Šoféroval“ – kde, kedy, akým autom a koľko km spolu.
- **Štatistiky → Ľudia**: rebríček šoférov podľa najazdených km (aj s počtom jázd) za zvolený rok.
- Nové migrácie: `0082` (opravné `0071` a `0072` sú aktualizované).

### 3.1 – 24. 10. 2026

- **Moje štatistiky (všetky firmy)** na obrazovke „Vyberte firmu“: pri každej firme koľko akcií máte v zvolenom
  roku, koľko ste zarobili, koľko hodín odpracovali (eventy aj firma / doma) a súčty za celý čas aj za všetky firmy.
- **Stránka O aplikácii**: čo RigTrack vie, ako začať a ako narába s vašimi údajmi. Odkaz je v pätičke –
  na prihlásení, pri výbere firmy aj v appke.

### 3.0 – 24. 10. 2026

- **Môj profil pre všetky firmy** (obrazovka „Vyberte firmu“): meno, telefón, e-mail, narodeniny, meniny, vodičák
  a adresa domov sa zadávajú raz. Do karty zamestnanca v každej firme sa prepíšu samy – aj v novej firme hneď
  po vstupe. Kým profil nie je vyplnený (meno a telefón), appka to pripomína.
- **Karta zamestnanca – „Brať údaje z osobného profilu“**: predvolene zapnuté; po vypnutí sa karta v danej firme
  upravuje samostatne, po zapnutí sa znova dorovná s profilom.
- **Moje zariadenia pre všetky firmy**: mobil, notebook či tablet s MAC adresou sa zapíše naraz do všetkých
  firiem; pri zariadení vidno, v ktorej firme chýba, a jedným klikom ho tam doplníte. Siete a IP adresy ostávajú
  pre každú firmu zvlášť.
- Adresa domov z profilu sa prenesie aj do dochádzky (práca doma).
- Nové migrácie: `0081` (opravné `0071` a `0072` sú aktualizované).

### 2.19 – 24. 10. 2026

- **Klienti a ich história**: firma v „Firmy a kontakty“ má vlastnú stránku – počet akcií, prvá, posledná
  a najbližšia akcia, tržby z akcií (pre toho, kto vidí príjmy), zoznam všetkých akcií (ako organizátor aj
  partner) s odkazom na ponuku a výpožičky (podľa IČO alebo mena).
- Rátajú sa aj staršie akcie, kde je firma len napísaná ako organizátor.
- V zozname firiem je pri každej počet akcií a dá sa zoradiť podľa názvu, počtu akcií alebo poslednej akcie.
  V detaile eventu je pri firme odkaz „História“.
- Objednávky: Štatistiky už nie sú dvakrát – ostalo tlačidlo vedľa „Pridať“.

### 2.18 – 23. 10. 2026

- **Dochádzka aj mimo eventov**: na Prehľade „Začať na firme“ a „Začať doma“ – začať sa dá na mieste (do 300 m
  od adresy skladu, resp. domova), potom Prestávka, Čakám a Končím ako pri evente.
- **Adresa domov** (Nastavenia → Účet → Dochádzka): vidí ju len človek sám a ten, kto spravuje tím.
- **Stránka Dochádzka** (v menu): moje časy za 7 dní, mesiac alebo 3 mesiace so súčtom; kto spravuje tím, vidí
  všetkých, filtruje podľa človeka a časy vie opraviť alebo zmazať.
- **Štatistiky → Odpracované hodiny** rátajú eventy aj prácu na firme a doma.
- Nové migrácie: `0080` (opravné `0071` a `0072` sú aktualizované).

### 2.17 – 23. 10. 2026

- **Skupiny ľudí v oprávneniach** (Nastavenia → Oprávnenia): vytvoríte skupiny (napr. Šoféri, Zvukári), pridáte
  do nich členov a v tabuľke má každá skupina vlastný stĺpec. Člen skupiny smie to, čo jeho rola, a navyše
  všetko, čo má skupina zaškrtnuté. Výnimka pre jedného člena má stále prednosť.
- **Formulár techniky prehľadnejší**: pri „Evidovať každý kus zvlášť“ sa kusy (inventárne a sériové číslo,
  dátum nákupu) ukážu hneď pod tým a počet kusov sa zadáva len raz – vlastné čísla kusov sú schované
  v „Kusy majú iné čísla?“.
- Skupiny polí (Zvuk, Svetlo, Sieť…) sa dajú kliknutím na nadpis zbaliť a appka si to pamätá. **Sieť** sa ukáže
  až po zaškrtnutí „Zariadenie je v sieti“ a **Servis** po zaškrtnutí „Pravidelný servis“.
- Nové migrácie: `0079` (opravné `0071` a `0072` sú aktualizované).

### 2.16 – 23. 10. 2026

- **Zosilňovače**: výkon pri 2 Ω, 4 Ω a 8 Ω na kanál, bridge 4 Ω a 8 Ω a krajina výroby.
- **Údaje po kusoch**: pri technike evidovanej po kusoch má každý kus vlastné inventárne a sériové číslo aj dátum
  nákupu (vo formulári „Údaje po kusoch“, v detaile pri Kusoch). Vyhľadávanie v Technike nájde aj tieto čísla.
- **Prevádzkové hodiny po kusoch**: pri odčítaní sa vyberie kus (napr. každý zosilňovač má svoje počítadlo),
  prehľad posledného stavu každého kusu a graf pre zvolený kus.
- **Sklad – skenovanie**: „Skenovať“ ukáže, kde naskenovaný case alebo technika leží (označí miesto na pláne).
  Pri vybranom mieste „Uložiť sem skenovaním“ ukladá cases jeden za druhým. Miesta (regály) majú vlastné
  QR štítky – naskenovanie ukáže, čo na nich leží.
- **Sklad – hľadanie podľa čísla**: case nájdete aj podľa označenia, čísla na štítku a **starých čísel**
  (nové pole pri case).
- **QR kód ako PNG**: pri QR štítkoch sa dá stiahnuť samotný QR kód bez textu (jeden aj všetky).
- V „Čo je nové“ v appke sa už nezobrazujú technické poznámky o databáze.
- Nové migrácie: `0078` (opravné `0071` a `0072` sú aktualizované).

### 2.15 – 23. 10. 2026

- **Činnosti pri eventoch** (Nastavenia → Pripomienky, len admin): vlastný zoznam, napr. nakladanie, vykladanie,
  kontrola a naskladnenie hliníka, kontrola kabeláže – jedným klikom predvolené, dajú sa pridať, preusporiadať
  aj vypnúť.
- **Kto čo robil** (detail eventu): ku každej činnosti sa zapíšu ľudia – členovia aj externisti. Človek z posádky
  sa môže zapísať aj sám („Robil(a) som“).
- **Štatistiky → Ľudia**: odpracované hodiny podľa ľudí (z výkazov času aj dochádzky) a pri každej činnosti
  rebríček, kto ju robil najčastejšie – za zvolený rok.
- Nové migrácie: `0077` (opravné `0071` a `0072` sú aktualizované).

### 2.14 – 23. 10. 2026

- **Stretávka pri evente** (detail eventu → Stretávka a dochádzka): dátum, čas a miesto – na firme (sklad),
  na mieste akcie, hotel alebo iná adresa (predvyplní sa) a polomer, v ktorom sa príchod uzná (predvolene 300 m).
- **Dochádzka podľa polohy** (dobrovoľná – zapína si ju každý v Nastaveniach → Účet → Dochádzka): okolo času
  stretávky sa na Prehľade ukáže karta s tlačidlom **Som tu**, ktoré sa odomkne, keď ste na mieste. Čas príchodu
  dá server, poloha sa nikam neukladá.
- **Prestávka a Čakám** (napr. keď sa na niekoho čaká): čas sa nepočíta, kým nekliknete Pokračovať.
  **Končím** dochádzku sám zapíše do výkazu času eventu (prestávky a čakanie sa odpočítajú).
- **Prehľad pre vedúceho**: kto kedy prišiel, či bol príchod overený polohou, prestávky, čakanie a odpracovaný čas.
  Vedúci vie časy aj minúty opraviť – výkaz sa opraví s nimi.
- Nové migrácie: `0076` (opravné `0071` a `0072` sú aktualizované).

### 2.13.2 – 20. 10. 2026

- **Oprava: Moje zariadenia sa nedali pridať ani upraviť** (chyba „Nepodarilo sa uložiť“) – appka posielala MAC
  ethernet / LAN pod nesprávnym názvom stĺpca.
- **Hodnota techniky bez odpisov**: pri technike je len nákupná cena (za kus a spolu), v Štatistikách súčet
  nákupných cien celkom a podľa kategórií.
- Opravná migrácia `0072` je upratanejšia (netreba ju spúšťať znova, ak už prebehla bez chyby).

### 2.13.1 – 20. 10. 2026

- **Pódium bez zdvojených polí**: značka dosiek je teraz vo „Výrobca / značka“ (s ponukou Nivtec, Bütec, Litec)
  a všeobecná Kategória sa pri pódiu nezobrazuje – typ (dosky, nohy…) ju nahrádza. Doteraz zadaná značka sa pri
  úprave sama presunie do Výrobcu.

### 2.13 – 19. 10. 2026

- **Kedy nemôžem** (Kalendár): každý si sám zapíše, kedy nemôže (dovolenka, škola…). V kalendári pribudol druh
  „Kto nemôže“, takže vidno, kto kedy chýba.
- **Dostupnosť posádky v evente**: nad výberom posádky je prehľad, kto v termíne môže, kto nemôže (aj prečo) a kto je
  na inom evente. Vo výbere „Kto“ je to pri mene a po zvolení vyskočí upozornenie.
- **Podpis na mobile pri výpožičke**: v detaile výpožičky sú Podpisy – pri odovzdaní aj vrátení sa podpíše
  vypožičiavateľ aj firma prstom na mobile. Podpisy sa vytlačia na zapožičacej listine (PDF).
- Nové migrácie: `0075` (opravné `0071` a `0072` sú aktualizované).

### 2.12 – 19. 10. 2026

- **QR štítky**: v detaile techniky aj case je tlačidlo „QR štítok“ a v Cases „QR štítky“ (všetky naraz, 3 v rade
  na A4). Na flight case štítku je QR kód vpravo hore, dá sa vypnúť. QR je obyčajný odkaz: fotoaparát v mobile
  otvorí detail aj bez appky.
- **Skenovanie**: tlačidlo „Skenovať“ v Technike a v Cases otvorí kameru a naskenovaný štítok otvorí detail.
  V **pack liste** sa naskenovaný case alebo technika rovno odškrtne – stačí prechádzať popri cases s mobilom.
- **Hodnota techniky**: pri technike sa dá zadať nákupná cena za kus a za koľko rokov sa odpíše (predvolene 4).
  Detail ukazuje hodnotu dnes (pri evidencii po kusoch podľa dátumu nákupu každého kusu), Štatistiky celkovú
  hodnotu a hodnotu podľa kategórií. Ceny vidí len ten, kto môže techniku upravovať.
- **História kusu**: v detaile techniky pribudla „História zmien a škody“ – kto čo menil (presun, stav, počet…)
  a zapísané škody, spolu s eventami, výpožičkami, servisom a nákupmi, ktoré tam už boli.
- Bez nových migrácií.

### 2.11 – 19. 10. 2026

- **Pack list** (detail eventu → Pack list): pri nakladaní a pri návrate posádka odškrtáva cases a voľnú techniku,
  vidno kto a kedy odškrtol a čo sa ešte nevrátilo. Odškrtávať môže každý, kto je v posádke eventu.
- **Cenová ponuka** (detail eventu → Ponuka): technika s cenami prenájmu × dni, doprava podľa km, obsluha, zľava
  a DPH, s hlavičkou firmy – na tlač alebo do PDF. Nastavenia ponuky si prehliadač pamätá.
- **Harmonogram pre posádku** (detail eventu → Pre posádku): prehľad na mobil – kam ísť (navigácia), ktoré dni ideš
  ty, program po dňoch, kto ide s telefónmi, organizátor a odkazy (rider, lightplot…).
- **Čo nesmieš, to nevidíš**: v menu aj na prehľade sa ukazujú len moduly, ku ktorým máte oprávnenie. Helper navyše
  nevidí kalkulačky, siete, kanceláriu ani štatistiky.
- Nové migrácie: `0074` (opravné `0071` a `0072` sú aktualizované).

### 2.10.1 – 19. 10. 2026

- **Nastavenia sa dajú zbaliť** – klik na nadpis sekcie ju zbalí / rozbalí a prehliadač si to pamätá.
- **Tabuľka oprávnení na mobile**: názov oprávnenia ostáva pri posúvaní do strany viditeľný a je tam návod, že sa
  tabuľka posúva prstom.

### 2.10 – 19. 10. 2026

- **Úrovne kontroly** (Nastavenia → Pripomienky): žiadna / malá / stredná / veľká a po koľkých dňoch sa pri každej
  kontroluje. Platí pre **cases a racky** (úroveň „žiadna“ = bez kontroly) aj pre prevádzkové hodiny.
- **Prevádzkové hodiny** (zosilňovače, svetlá a iné): zaškrtnete „Sledovať prevádzkové hodiny“ a zvolíte úroveň
  kontroly; v detaile techniky **graf**, ako hodiny rastú, a priemer hodín za mesiac.
- **Výbojka / halogén**: kedy sa naposledy menila a stav počítadla pri výmene – detail ukáže, koľko hodín odvtedy
  nabehala.
- **Úlohy po evente** môžu mať riešiteľov – napr. soc media maker dostane „Fotky na soc. siete“ po každej akcii.
- Opravné migrácie 0071 a 0072 obsahujú aj tieto zmeny.

Nové migrácie: `0073`.

### 2.9.3 – 19. 10. 2026

- **Oprava kontrol hodnôt a funkcií**: `0072_repair_checks_functions.sql` nastaví všetky kontroly hodnôt (check
  constraints) a funkcie databázy na aktuálnu verziu – napr. „violates check constraint event_payments_method_check“
  pri demo firme. Vygenerované z výslednej schémy, dáta nemení, dá sa spustiť aj viackrát (po 0071).

Nové migrácie: `0072`.

### 2.9.2 – 19. 10. 2026

- **Oprava celej databázy jedným súborom**: `0071_repair_all_columns.sql` doplní každý chýbajúci stĺpec vo všetkých
  tabuľkách aj s oprávneniami (napr. „column vat of relation event_payments does not exist“ pri demo firme).
  Je vygenerovaná z výslednej schémy, existujúce dáta nemení a dá sa spustiť aj viackrát.

Nové migrácie: `0071`.

### 2.9.1 – 19. 10. 2026

- **Oprava Wi-Fi sietí** („Siete sa nepodarilo načítať“): migrácia `0070` založí alebo doplní tabuľky sietí, ak 0055
  nebola spustená alebo prebehla v staršej verzii. Dá sa spustiť aj viackrát. Hláška pri Sieťach ukáže aj technický dôvod.
- Kontrola databázy odhalí aj staršiu verziu 0055 a 0052.

Nové migrácie: `0070`.

### 2.9 – 19. 10. 2026

- **Kamery**: snímač full frame / APS-C alebo akčná kamera a či má HDMI výstup.
- **Stojany** na repráky a na mikrofóny (Zvuk → skupina Stojany).
- **Oprava demo firmy** („column networks of relation member_devices does not exist“): migrácia `0069` doplní
  chýbajúce stĺpce zariadení a vlastníkov, ak 0052 / 0059 prebehli len čiastočne. Dá sa spustiť aj viackrát.

Nové migrácie: `0069`.

### 2.8 – 19. 10. 2026

- **Nové druhy techniky**: **IT** (mobil, tablet / iPad, notebook, počítač, router / sieť) a **Spotrebiče**
  (kávovar, chladnička, rýchlovarná kanvica, ohrievač – s príkonom).
- **Video**: aj kamery, statívy, objektívy a gimbaly.

Nové migrácie: `0068`.

### 2.7 – 19. 10. 2026

- **DJ technika**: rok a krajina výroby, farba a stav (nový / výborný / dobrý / opotrebovaný / poškodený).
- **Kábel bez „sady“**: pri novom kábli tlačidlo „Pridať ďalšiu dĺžku“ – každá dĺžka sa uloží ako samostatná položka.
- **Eventy**: klient a organizátor sú jedno (zadáva sa organizátor); nahrávanie dokumentov zrušené (ridery cez odkazy,
  staré dokumenty ostávajú); tlačidlo Pódium z eventu preč; kalendár len „Add to Google kalendár“.
- **Upozornenia** sú hore v appke ako zbaliteľný pruh (nie samostatná stránka v menu).
- **Chýbajúce migrácie** vidí len vývojár (Prehľad, Nastavenia → Stav databázy); ostatným sa pri funkcii ukáže
  „kontaktujte vývojára aplikácie“.
- **DMX dip switch**: aj otočené prepínače (ON dole).

### 2.6 – 19. 10. 2026

- **Svetlá – typ v skupinách**: pohyblivé (beam, wash, spot, hybrid), statické (LED PAR, LED bar), efektové
  (blinder, strobo, pixel line, laser, špeciálne efekty), profilové / divadelné (profil, fresnel), výrobníky
  (dymostroj, hazer, fazer) a **príslušenstvo** (háky, klemy, klapky, prevodníky, mixpult na svetlá, licenčné
  kľúče, kvapaliny) – príslušenstvo bez príkonu, zdroja a DMX.
- **Truss**: 1- / 2- / 3- / 4-point, ground support, príslušenstvo, stojany / lifty; pri 1–4-point tvar (rovný,
  roh, T, kríž, kocka, kruh) a dĺžka dielu.
- **Pódium**: dosky (značka – napr. Nivtec originál – a veľkosť) alebo príslušenstvo.
- **Video**: typ sa vyberá zo zoznamu (LED panel, LED procesor, TV, monitor, projektor) namiesto zaškrtávania.
- **Príkon (W)** sa pýta len tam, kde má zmysel (svetlá, aktívne PA, zosilňovače, procesory) a v zozname techniky
  sa už neukazuje – je v detaile.

### 2.5 – 19. 10. 2026

Podrobnejšia technika:

- **Zvuk – skupina PA**: Line array (LA systém), Live / portable PA (vrch), Monitor, Sub (basák), Mixpult, Zosilňovač,
  Procesor / DSP a Stagebox. Pri PA (vrch, monitor, sub, LA) údaje z katalógového listu: aktívny / pasívny,
  výkon continuous / program / peak, impedancia, LF a HF driver, max SPL continuous a peak, citlivosť, frekvenčný
  rozsah a odozva, vyžarovací uhol, výhybka, **bi-amp**, konektory a hniezdo na stojan; pri sube konštrukcia
  (priamy / horna / slimák) a vlastný delay.
- **Mixpult**: analógový / digitálny, počet kanálov, pri digitálnom karta (Dante, MADI…). **Stagebox**: karta / protokol.
- **Mikrofón**: káblový / bezdrôtový, dynamický / kondenzátorový (kondenzátorový v patch liste sám zapne 48 V);
  pri bezdrôtovom kapsule, ktoré pasujú (aj „Nová kapsula“). **Bezdrôtový systém a in-ear**: frekvenčný rozsah.
- **Káble**: typ Kábel / Redukcia / **DI box** (aktívny / pasívny) – DI box sa ponúka aj v patch liste.
- **Váha (kg)** pri každej technike.
- **DMX dip switch**: prepínač 9 / 10, ON hore / OFF dole, poradie (prepínač 1 vľavo alebo vpravo).

### 2.4 – 19. 10. 2026

- **DMX dip switch** v Kalkulačkách: adresa → ktoré prepínače zapnúť (aj s hodnotami 1 + 4 + 32…), klikom na
  prepínače späť na adresu, 9 alebo 10 prepínačov; adresy pre rad svetiel (štart, kanálov na svetlo, počet) aj
  s prechodom do ďalšieho univerza a dip nastavením pre každé svetlo.
- **Nová technika**: v „Druh“ je aj **Sada káblov** a **Kapsula k mikrofónu** (otvoria svoj formulár); „Pridať“
  v Technike je znova jedno tlačidlo.

### 2.3 – 19. 10. 2026

Upratanie aplikácie:

- **Kalkulačky** sú jedna položka menu – Pódium Nivtec, Delay subov a LED stena, so záložkami medzi nimi.
- **Objednávky**: záložky Objednávky | Štatistiky | **Wantlist** (Wantlist už nie je samostatne v menu; kto nemá
  objednávky, otvorí z menu rovno Wantlist).
- **Servis**: záložky Záznamy | **Žiadosti o servis** | **Servisní technici** (už nie samostatne v menu; kto nemá
  servis, otvorí z menu svoje žiadosti).
- **Žiadosti o servis aj pre autá** – pri aute tlačidlo „Nahlásiť poruchu“, vo formulári výber auta.
- V evente sa v „Elektrika – fázy“ dá vyskúšať aj iná prípojka (napr. 32 A namiesto 16 A) bez úpravy eventu.

Nové migrácie: `0067`.

### 2.2 – 19. 10. 2026

- **Rozfázovanie elektriky v evente** (sekcia „Elektrika – fázy“): technika eventu sa rozdelí na L1–L3 (aj 2 fázy
  alebo 1) čo najrovnomernejšie, s ohľadom na iné zaťaženie fáz; ukáže kW a A na fázu oproti prípojke eventu
  (CEE 16 / 32 / 63 / 125 A, zásuvka) – preťažená fáza je červená – a čo ide na ktorú fázu. Technika bez zadaného
  výkonu sa vypíše, aby sa dala doplniť.
- **Ročná správa** už nie je v menu: hore sa ukáže len 31. 12. a 1. 1. (dá sa zavrieť), inak je v Štatistikách.
- **Kancelária bez cien**: zapisuje sa len kto, čo a koľko kúpil; štatistiky v kusoch a baleniach.

### 2.1 – 19. 10. 2026

- **Patch list zvuku** pri evente: kanál, čo na ňom ide, stagebox a vstup, zdroj – mikrofón z techniky, bezdrôtový
  mikrofón s kapsulou, DI box alebo port (XLR / madona alebo jack) – stojan, phantom 48 V a poznámka. Ďalší kanál
  sa predvyplní (kanál +1, rovnaký stagebox, ďalší vstup), duplicitné kanály appka označí, patch sa dá načítať
  z iného eventu. **Tlač / PDF** na A4 so súhrnom, čo pripraviť (mikrofóny, kapsule, DI, káble, stojany).

Nové migrácie: `0066`.

### 2.0 – 19. 10. 2026

Veľká verzia: RigTrack už nie je len pre jednu firmu – firmy sa dajú prepojiť a spolupracovať.

- **Prepojené firmy** (Nastavenia → Prepojené firmy): prepojenie kódom firmy, druhá strana potvrdí. Každá firma sama
  zvolí, čo zdieľa:
  - **techniku** – u partnera sa ukáže v Technike (Viac filtrov → Firma: naša / naša aj prepojených / len partner),
    bez cien, sériových čísel a poznámok;
  - **kontakty** – vo Firmy a kontakty zaškrtnete pri firme „Zdieľať s prepojenými firmami“; partner ich vidí
    v sekcii „Od prepojených firiem“ a môže si ich skopírovať;
  - **spoločné eventy** – v detaile eventu „Spoločný event s firmami“: vy zapíšete, čo dodáte, oni čo dodajú
    (aj prenájom techniky); partner vidí event, termín, miesto a program v Eventoch.
- **Nové druhy techniky**: **Video** (LED panel s pixel pitchom – pixely sa dopočítajú, obrazovka TV / monitor /
  projektor s rozlíšením a uhlopriečkou, LED procesor s počtom CH, čipom, ovládaním USB / Ethernet a vstupmi
  HDMI / DVI / SDI / DisplayPort / VGA) a **DJ technika** (mix, player, gramofón, all-in-one konzola, konzola na PC).
- **LED kalkulačka**: **rozfázovanie elektriky** (okruhy 16 A po stĺpcoch rozdelené na L1–L3, aj na 2 fázy alebo 1,
  s ohľadom na iné zaťaženie fáz), **pixel mapa (PNG)**, **nastavenie Novastar** (výstupy, štartovacie X / Y) a
  **slicy pre Resolume Arena** na stiahnutie; panel P3.9 500×1000 podľa vašich údajov (12,5 kg, 275 W).
- **Technika**: „Pridať“ je ponuka (technika, sada káblov, kapsule); Siete / IP sú len v menu; na mobile sú
  „Viac filtrov“ a triedenie rovnako veľké vedľa seba.

Nové migrácie: `0065`.

### 1.19 – 19. 10. 2026

- **Ročná správa** (menu → Ročná správa): eventy a dni po mesiacoch, kto bol na koľkých akciách, najčastejší klienti,
  kúpená technika, servisy, škody a úrazy, hotové úlohy; s oprávnením aj peniaze (príjmy, nákupy, kancelária, odmeny,
  príjmy − výdavky). Kto ju vidí a kto v nej vidí peniaze, nastaví admin v Oprávneniach. Dá sa vytlačiť.
- **Import a export v Nastaveniach**: export všetkého (ZIP) alebo jedného modulu (Excel), **obnova zo zálohy** (doplní
  chýbajúce záznamy, existujúce nezmení) a import / export techniky z Excelu (presunuté z Techniky). Záloha obsahuje
  aj kapsule, žiadosti o servis, kanceláriu, škody a úrazy a úlohy po evente.
- **Partnerské firmy**: v Firmy a kontakty tlačidlo „Založiť im firmu v RigTracku“ (údaje IČO, DIČ, adresa sa prenesú,
  vy ste admin a pozvete ich ľudí); keď si niekto zakladá vlastnú firmu, appka mu navrhne údaje, ktoré o ňom majú
  firmy, kde je zapísaný ako kontakt.
- LED kalkulačka predvolí procesor z vašej techniky.

Nové migrácie: `0064`.

### 1.18 – 19. 10. 2026

- **Rola helper** (brigádnik na pomoc): vidí len eventy, kde je v posádke, techniku a cases len prezerá, úlohy, tím
  a návrhy; žiadosti o servis posiela a vidí len svoje. Kontrolu cases mu admin povolí novým oprávnením
  „Kontrolovať obsah cases“ (platí pre všetky roly).
- **LED kalkulačka**:
  - **viac stien naraz** (Stena 1, 2, 3…, každá iný rozmer a panel) a súčet za všetky;
  - **LED panely zo skladu** – v technike zaškrtnite „LED panel“ (rozmer, pixely, váha, príkon); kalkulačka ukáže
    máme / treba a pri chýbajúcich vyberiete **subdodávateľa** z Firmy a kontakty;
  - **hliník podľa dielov v technike** (truss s dĺžkou) – koľko dielov akej dĺžky treba a máme;
  - **procesor** (napr. Novastar 4 / 6 / 8 / 16 výstupov alebo váš z techniky – „LED procesor“): zapojenie portov
    po stĺpcoch, koľko procesorov treba a **rozloženie stien do Full HD vstupov** (viac stien v jednom obraze,
    čo sa nezmestí, ide na HDMI 2 ako druhý obraz);
  - **nákres steny** (panely, truss, veže, motory, rozmery) so stiahnutím ako obrázok.

Nové migrácie: `0062` (samostatne), potom `0063`.

### 1.17 – 19. 10. 2026

- **LED kalkulačka** (menu → LED kalkulačka): z rozmeru steny počet panelov (zaokrúhliť na najbližší / nikdy väčšia /
  nikdy menšia), skutočný rozmer a m², rozlíšenie a pomer strán, porty procesora, váha, príkon, prúd a počet 16 A okruhov.
  Podľa stavby – zavesená na truss s motormi, hliníková brána od zeme alebo stohovaná na zemi – spočíta hliník
  z dielov, ktoré máte (3 / 2 / 1 / 0,5 m), spoje s kónusmi, čapmi a závlačkami, rohové kocky a podstavy, závesné lišty,
  úväzy, topy (2 nekonečné oká), shackle, závesné body a záťaž na bod s upozornením na prekročenú nosnosť motora.
  Panely aj materiál na lištu / bod / spoj sa dajú upraviť, nastavenie si appka pamätá.

### 1.16 – 19. 10. 2026

- **Úlohy** – viac ľudí na jednu úlohu, kategórie (web, soc. siete…), filter podľa kategórie; **úlohy po evente**
  (šablóny, ktoré sa po skončení akcie založia samé) a upozornenie na úlohy, ktoré visia viac ako mesiac.
- **Kancelária** – voda, káva, poháre, cukor, mlieko, čaj…: zásoba, kto čo kúpil (aj veľkosť balenia, napr. 1 kg kávy)
  a štatistiky (kto koľko minul, čoho sa koľko kúpilo).
- **Škody a úrazy** – zápis s človekom, eventom, technikou, nákladmi a kto platí; štatistiky po ľuďoch. Úrazy vidí
  len admin, dotknutý a ten, kto ich zapísal.
- **Sociálne siete** na karte zamestnanca; meno v profile a na karte sa zosynchronizuje.
- **Nová firma** prevezme tvoje osobné údaje (telefón, narodenie, vodičák…) z predošlej firmy.
- **Stav databázy** v Nastaveniach (a upozornenie adminovi na Prehľade) – ktoré migrácie chýbajú.
- Oznam o novej verzii s odkazom na Čo je nové; názov firmy na Prehľade; logo v Čo je nové vedie na Prehľad;
  filtre techniky sú všetky pod „Viac filtrov“; pri chybe demo firmy sa ukáže presný dôvod.

Nové migrácie: `0061`.

### 1.15 – 19. 10. 2026

- **Veľký filter techniky** – druh, typ zvuku, vlastník, výrobca, upozornenia (servis, dokúpiť, hodiny), zhoda s Capture,
  rok nákupu, s IP / MAC, s odkazmi; triedenie (názov, naposledy upravené, dátum nákupu, počet kusov). Filter ostane po návrate z detailu.
- **Technika** – dátum nákupu celej položky aj po kusoch, odkazy (návod, fixtúra, firmvér…), pri svetlách „kópia čoho“
  a či sedí s Capture (áno / čiastočne / nie + prečo).
- **Kapsule k mikrofónom** – vlastný zoznam (Technika → Kapsule), na evente sa vyberá, ktoré a koľko idú.
- **Cases a racks** – priorita kontroly (vysoká 14 dní / bežná 60 / nízka 180), „Na kontrolu“, filter (kontrola, priorita,
  umiestnenie, vlastník, kategória, obsah) a triedenie.
- **Objednávky** – kto objednal, „nie pre nás“ (pre koho), „nepridávať nič do techniky“, „bez faktúry“; filter, triedenie
  (dátum, pridané, cena) a **štatistiky** (po mesiacoch, dodávatelia, kto objednával).
- **Žiadosti o servis** – poruchu nahlási ktokoľvek (aj z detailu techniky), servis mení stav a odpíše; ostatní vidia svoje.
- **Kontakt z telefónu** – pri firmách a organizátorovi „Z telefónu“ (Android) alebo zo súboru .vcf (iPhone: Zdieľať kontakt).

Nové migrácie: `0060`.

### 1.14.1 – 19. 10. 2026

- **Kontrola databázy** – `supabase/check-migrations.sql` vypíše, ktoré migrácie databáza má a ktoré chýbajú
  (nič nemení). Chýbajúce staršie (`0020`–`0048`) sú v `supabase/upgrade/`, novšie v `supabase/migrations/`.
- Pridanie a úprava techniky aj case fungujú aj na databáze bez migrácie `0052` (vlastník sa vtedy neuloží);
  pri chybe sa ukáže presný dôvod.

Nové migrácie: žiadne.

### 1.14 – 19. 10. 2026

- **Viacdňové eventy** – program po dňoch (stavba, event, balenie, cesta, voľno) s časmi a poznámkou; pri každom
  dni kto z posádky ide (klikom na meno).
- **Firmy a kontakty** – nový adresár organizátorov a partnerov: skupina s IČO, DIČ a adresou a ľudia s číslami
  (každý sa dá uložiť do kontaktov); pri evente organizátor (aj viac firiem) a spolupracujúce firmy, či používajú RigTrack.
- **Rider, lightplot a odkazy** – pri evente odkazy so štítkom (rider, lightplot, stage plot, zmluva, fotky…),
  odporúčame zdieľaný priečinok v Google Disku.
- **Doprava a kilometre** – adresa akcie, km zo skladu **vypočítané z mapy** (alebo ručne), trasa v Google Mapách;
  po dňoch koľko áut, koľko otočiek, kde sa spalo a km navyše; spolu km za event.
- **Osobný výkaz** – pri evente si každý zapíše čas od–do, prestávky a výdavky (palivo, jedlo, ubytovanie…);
  vidí ich len on a admin / CEO.
- **Údaje o firme** v Nastaveniach – obchodné meno, IČO, DIČ, IČ DPH, sídlo, CEO, kontakt a **adresa skladu**.
- **Zariadenia** – notebook a pod. môže mať aj druhú MAC (ethernet / LAN); pri sieti sa vyberie Wi-Fi alebo kábel.
- **Organizátor vo formulári eventu** sa vyberá z Firmy a kontakty alebo sa založí nový (uloží sa do adresára);
  starý textový organizátor sa dá jedným klikom uložiť do adresára.
- Premenované: **Nákupy → Wantlist**, **Cases → Cases a racks**.

Nové migrácie: `0059`.

### 1.13 – 19. 10. 2026

- **Úvodný dotazník** – nový člen sa po prihlásení vyplní telefón, e-mail, fotku, pozíciu a narodeniny;
  všetko sa zapíše do jeho karty v Zamestnancoch.
- **Karta zamestnanca** – dátum narodenia, meniny a skupiny vodičského preukazu (klikacie).
- **Narodeniny a meniny** – upozornenie hore pre kolegov (oslávencovi blahoželanie) a v Kalendári.
- **Chýbajúce zariadenia** – kým člen nezapíše mobil, tablet / iPad a notebook s MAC, svieti mu hore červené
  upozornenie; výnimku (napr. nemá tablet) dá v jeho karte len admin.
- **Novinky vo firme** – nový event a priradenie do posádky sa ukážu hore všetkým, s tlačidlom **Prečítané**.
- **Potvrdenie účasti** – člen v posádke eventu klikne **Môžem / Nemôžem** (a napíše prečo); ostatní to vidia.
- **E-mail pri novom evente** – admin / CEO si ho zapne v Nastaveniach → Účet (Edge Function `notify-new-event`).
- **Aplikácia na ploche** – návod pre iPhone, Android aj počítač, kde sa dá aj tlačidlo Nainštalovať
  (v Nastaveniach → Účet a na mobile na Prehľade).
- **Demo firma** má viac: zamestnancov, zariadenia, Wi-Fi siete, servisných technikov, servis, odmeny, príjmy
  a vlastnú techniku zamestnanca.
- **Databáza v jednom súbore** – `supabase/baseline.sql` (stav po `0058`) pre novú inštaláciu; nové migrácie od `0059`.

Nové migrácie: `0057`, `0058`.

### 1.12 – 19. 10. 2026

- **Siete** – nový modul: Wi-Fi siete firmy (napr. router ku každému mixu) s heslom, IP rozsahom, gateway,
  IP správy, modelom routera a **DHCP** rozsahom; **QR kód na pripojenie** a načítanie siete z QR kódu;
  prihlásenie do správy routera vidí len ten, kto smie upravovať techniku.
- **Všetky IP a MAC adresy** techniky aj zariadení členov v jednej tabuľke, podľa sietí, s prefixom (/24),
  DHCP, upozornením na rovnakú IP a návrhom voľnej IP (mimo DHCP rozsahu).
- **Zariadenia členov** (mobil, notebook, iPad) nie sú technika: pri každom Wi-Fi siete s IP a MAC, dajú sa upraviť;
  skladník a admin ich zapíšu aj za iného a vidia ich v karte zamestnanca.
- **Kto má účet** – admin vidí pri členoch aj pozvánkach, či človek má účet, potvrdený e-mail a kedy sa naposledy prihlásil.
- **Len na pozvánky** – účet si vytvorí len e-mail s pozvánkou (treba zapnúť hook v Supabase, pozri nižšie).
- **Rola CEO** – rovnaké práva ako admin.
- **Vlastná technika a cases / racky zamestnancov** – vlastník pri technike aj case, „Patrí: …“ v zozname a detaile.
- **Karta zamestnanca** – každý člen ju má automaticky; zariadenia, vlastná technika, minulé eventy a pre admina /
  vedúceho prehľad za rok: na koľkých eventoch bol a nebol, dni na akciách, role a zárobky.
- **Technika podľa druhu** – zvuk, svetlo, stage, pódium, káble…: DMX módy len pri svetlách, káble a spotrebný
  materiál bez siete a servisu, prázdne údaje sa v detaile neukazujú; IP s prefixom a voľba „IP z DHCP“.
- **Delay kalkulačka** – vlastný delay subu (hornový / slimák) pri technike aj v kalkulačke, pri každom sube zvlášť
  a čo nastaviť v procesore; započíta sa aj pri zarovnaní s topmi.
- Klik na **RigTrack** vedie na Prehľad; v spodnej lište na mobile je **Prehľad vždy prvý**.
- Opravené „vaša verzia“ v Čo je nové (1.1 vs 1.11); úprava techniky ukáže presný dôvod, ak sa nenačíta.

Nové migrácie: `0052`, `0053` (spustiť samostatne pred `0054`), `0054`, `0055`, `0056`.

### 1.11 – 18. 10. 2026

- **Servisní technici** – adresár ľudí a servisov pre techniku aj autá (firma, telefón, e-mail, adresa, na čo sú).
  Vyberajú sa pri servise techniky, pri zázname auta a ako **stály servis** auta.
- **Do kontaktov** – organizátor eventu, zákazník výpožičky, servisný technik aj zamestnanec sa dá jedným klikom
  uložiť do telefónu (.vcf).
- **Do kalendára** – event aj výpožička sa pridá do telefónu / Outlooku (.ics) alebo rovno do Google Kalendára;
  v Kalendári export všetkých eventov a výpožičiek naraz.
- **Zbaľovanie sekcií** – technika, posádka, počasie, fotky, dokumenty… pri evente, výpožičke, aute, technike
  aj zamestnancovi sa dajú zbaliť kliknutím na nadpis; prehliadač si to pamätá.
- **Počasie** – klik na deň ukáže hodinovú predpoveď (dážď, vietor), odkazy na Windy a Meteoblue.
- **Delay kalkulačka** – zarovnanie topov a subov, delay veža, **cardioid** (za sebou, vedľa seba v rade, stack),
  **end-fire**, rovný rad a **arc delay**; teplota vzduchu, výber subu z techniky s rozmermi boxu,
  odhad dopredu / dozadu podľa frekvencie, nákres zhora.
- **Rozmery boxu** pri reproboxoch, suboch a odposluchoch.
- **Moje zariadenia** – každý si v Nastaveniach → Účet zapíše mobil, notebook či iPad s MAC adresou;
  admin a skladník ich vidia v tabuľke IP / MAC.
- **Zmazanie firmy** – admin v Nastaveniach natrvalo zmaže firmu so všetkými údajmi aj súbormi (potvrdí sa názvom).
- **Čo je nové** – klik na „RigTrack v…“ v pätičke otvorí prehľad zmien po verziách.

Nové migrácie: `0049`, `0050`, `0051`.

### 1.10.3 – 18. 10. 2026

- V pätičke je už len „Nahlásiť chybu“; zoznam „Hlásenia chýb“ je tlačidlo na stránke hlásenia (a admin ho má aj v Upozorneniach).
- Nasadenie na GitHub Pages vidí premenné Supabase aj z prostredia github-pages a bez nich sa zastaví s jasnou chybou.

Nové migrácie: žiadne.

### 1.10.2 – 18. 10. 2026

- Nainštalovaná aplikácia sama hľadá novú verziu (pri návrate do aplikácie a každú hodinu) a ponúkne „Aktualizovať“.

Nové migrácie: žiadne.

### 1.10.1 – 18. 10. 2026

- „Hlásenia chýb“ už nie sú v menu, ale v pätičke vedľa „Nahlásiť chybu“.

Nové migrácie: žiadne.

### 1.10 – 18. 10. 2026

- **Nahlásenie chyby** – odkaz „Niečo nefunguje? Nahlásiť chybu“ pod každou stránkou: popis, voliteľný
  screenshot (aj Ctrl+V); stránka, verzia, firma a prehliadač sa priložia samy.
- **Hlásenia chýb** (odkaz v pätičke) – autor vidí svoje, admin firmy hlásenia svojej firmy, vývojár aplikácie všetky.
  Admin a vývojár menia stav (nové / rieši sa / vyriešené / nebude sa riešiť) a píšu odpoveď autorovi.
- Nové hlásenia sú v **Upozorneniach** a prídu **e-mailom** vývojárovi a adminovi firmy
  (Supabase Edge Function `notify-bug-report` + Resend – návod v časti Nahlasovanie chýb).

Nové migrácie: `0048`.

### 1.9 – 18. 10. 2026

- **Nasadenie na GitHub Pages** – pri každom pushe do `main` sa appka otestuje, zbuilduje a nasadí na
  `https://<používateľ>.github.io/RigTrack/` (návod v časti Nasadenie).
- Appka vie bežať v podpriečinku (adresy, ikonky, PWA, odkazy z e-mailov); priamo otvorená podstránka funguje.

Nové migrácie: žiadne.

### 1.8 – 17. 10. 2026

- **Miesto a elektrina pri evente:** interiér / exteriér / oboje, elektrická prípojka (zásuvka 230 V,
  CEE 16 / **32** / 63 / 125 A päťpól, generátor, bez prípojky), počet prípojok a poznámka. Kým prípojka
  nie je zistená, detail eventu to zvýrazní. Je to aj v tlači eventu.
- **Počasie pri akcii vonku:** predpoveď z Open-Meteo na dni eventu (do 16 dní dopredu) – teploty, dážď,
  nárazy vetra – a upozornenia na búrku, dážď, silný vietor (truss, plachty) a mráz. Miesto sa hľadá podľa
  „Miesta pre počasie“, inak podľa miesta konania.

Nové migrácie: `0047`.

### 1.7.1 – 17. 10. 2026

- Kalkulačka pódia už nezobrazuje rámik s tipmi; doska, ktorou začať stavať, je označená na pôdoryse (1).
- Vývojový server sa po zmene verzie v `package.json` reštartuje sám, takže pätička ukazuje aktuálnu verziu.

Nové migrácie: žiadne.

### 1.7 – 17. 10. 2026

- **Zamestnanci** – nový modul: tím s fotkou, pozíciou, telefónom, e-mailom, zručnosťami a poznámkou,
  stav na dnes (voľný / na evente / nemôže), **kedy nemôže** (dovolenka, škola…) a najbližšie eventy.
  Členovia sa zobrazujú sami, brigádnici bez účtu sa dajú pridať menom. Svoju kartu a svoje „kedy nemôžem“
  si upraví každý sám; ostatných spravuje ten, kto má nové oprávnenie Zamestnanci – spravovať.
- V posádke eventu sa ukáže, keď niekto v termíne nemôže.
- **Pódium Nivtec:** na pôdoryse je označená doska, ktorou začať stavať (1), a pero sa kreslí podľa otočenia
  dosiek (dlhšou stranou dozadu: pero dozadu a doprava, začína sa vľavo vzadu; dlhšou stranou dopredu:
  pero dozadu a doľava, začína sa vpravo vzadu). V kalkulačke sa dá vybrať, ktorými menšími doskami doplniť
  zvyšok (napr. len 2 × 0,5 m alebo len 1 × 0,5 m); doska 2 × 0,5 m pribudla medzi predvolené.

Nové migrácie: `0046`.

### 1.6 – 17. 10. 2026

- **Balíky techniky** – v Nastaveniach → Balíky sa poskladajú sady z celých cases a techniky s počtami
  (napr. „Malý zvukový balík“, „Veľký svetelný balík“), zoradené podľa kategórie.
- Pri evente aj výpožičke sa balík pridá jedným klikom; počty sa pripočítajú k tomu, čo už je vybrané,
  a technika, ktorá už je v pridanom case, sa nepridá druhýkrát.
- Balíky sú aj v zálohe firmy.

Nové migrácie: `0045`.

### 1.5 – 17. 10. 2026

- **Pripomienky aj pri výpožičkách** – rovnaké pravidlá sa ukazujú pri vytváraní a úprave výpožičky.
- **Koľko treba:** pravidlo môže chcieť aspoň jeden kus, alebo **daný počet na každý kus** (napr. 4 repráky =
  4 káble NL4). Pripomienka napíše, koľko chýba, a tlačidlo **Pridať 3 ks** pridá presne toľko
  (pri technike, ktorá už je vybraná, počet navýši).

Nové migrácie: žiadne.

### 1.4 – 17. 10. 2026

- **Pripomienky pri eventoch** – v Nastaveniach → Pripomienky sa zadajú pravidlá „keď je na evente X,
  pripomeň Y“ (podľa techniky, kategórie, case, druhu, typu zvuku alebo textu v názve). Napr. zosilňovač →
  kabeláž NL4, svetlá → case s hákmi. Keď na evente chýba, pri technike sa ukáže pripomienka
  s tlačidlom **Pridať** (alebo výber techniky) a **Netreba**.
- Pravidlá sú aj v zálohe firmy.

Nové migrácie: `0044`.

### 1.3 – 15. 10. 2026

- **Štatistiky:** okrem toho, čo chcem vidieť, sa dá aj **preskladať poradie** – sekcie aj jednotlivé
  štatistiky šípkami hore/dole; „Pôvodné poradie“ ich vráti.
- **Pódium Nivtec** (vo vývoji):
  - **molo** – výbežok z pódia (strana, poloha, šírka, dĺžka) v rovnakej výške, so spoločnými nohami
    s pódiom, voliteľnou plachtou a otvorom v plachte, lištách a zábradlí pódia;
  - **rizery** – jeden alebo viac (napr. pre bicie), rozmer, výška, poloha na pódiu, **pevné na nohách alebo
    na kolieskach**, voliteľná plachta vo výške rizera;
  - v nastavení Nivtec pribudla noha s kolieskom pre pojazdné rizery.

Nové migrácie: žiadne.

### 1.2 – 15. 10. 2026

- **Štatistiky → Peniaze** s výberom roka:
  - pre firmu (kto má oprávnenie): príjmy z akcií s DPH aj bez, odmeny členom, koľko zostáva po odmenách,
    príjmy podľa mesiacov, koláč podľa spôsobu platby, podľa členov a podľa role na evente;
  - pre každého: **moje zárobky**, koláč podľa role (osvetľovač, zvukár…), najlepšie mesiace a zárobky podľa rokov.
- Widgety, na ktoré člen nemá oprávnenie, sa v štatistikách ani neponúkajú.

Nové migrácie: žiadne.

### 1.1 – 15. 10. 2026

- **Export do Excelu** v Koši (zmazané záznamy, aj s filtrom druhu) a v Histórii zmien
  (kto, kedy a čo zmenil – celá história, nielen posledných 200 záznamov, podľa zvoleného filtra).

Nové migrácie: žiadne.

### 1.0 – 15. 10. 2026

Prvá ucelená verzia. Oproti predošlým priebežným verziám pribudlo:

- **Technika:** DMX módy svetiel, typy zvuku (mixpult, mikrofón, reprobox…), druhy Hliník / truss
  a Pódium, farebný prúžok podľa kategórie, tabuľka **IP / MAC adries** s hľadaním a kontrolou duplicít.
- **Excel:** export a import techniky a cases v jednom súbore – hárok na každú kategóriu, prázdna šablóna
  s vysvetlivkami, náhľad a kontrola chýb pred zápisom.
- **Eventy:** organizátor, popis a časy, fotky, **tlač A4 / PDF** s checklistom techniky,
  **príjmy z akcie** (hotovosť / účet / faktúra cez firmu, s DPH aj bez), **import techniky z Capture**
  (Equipment Report v HTML alebo PDF), upozornenie na case bez kontroly obsahu.
- **Pódium Nivtec** (vo vývoji): kalkulačka dosiek, nôh, schodov, líšt, plachiet, zábradlia, výstuh
  a príslušenstva s pôdorysom a pridaním na event.
- **Objednávky:** nákupy z bazárov (Bazoš, Kleinanzeigen, Willhaben, eBay…) a fotka nákupu.
- **Fotky** ku cases a k položkám „kúpiť / chceme časom“.
- **Demo firma** pre každého používateľa s resetom do pôvodného stavu.
- **Záloha celej firmy** ako ZIP s Excelmi.
- Číslo verzie v pätičke a v nastaveniach.

Potrebné migrácie: do `0043`.
