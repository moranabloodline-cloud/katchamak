# Draftopus — status projekta

> **2026-12-06 — Jednostavna prijava na sajtu.** Website Sign in i Create account uvek prikazuju formular za email/lozinku i Continue with Google, i kada već postoji vlasnička sesija. Google traži izbor naloga. Uspešna prijava se vraća na sajt; aplikacija ostaje zasebna Open app akcija. Regresije, build i TypeScript prolaze.

> **2026-12-06 — Povezivanje postojećih naloga.** Serverski potvrđen email može povezati samo jedan aktivan, jednoznačan i prethodno nepovezan legacy nalog. Originalni ID, licenca, Cloud i legacy način čuvanja ostaju isti. Suspendovani, obrisani, višeznačni i već povezani identiteti se odbijaju; promena se evidentira u auditu. Fokusirane regresije i build prolaze; ne menjaju se projekti ni licence.

> **2026-12-06 — Nalog na prodajnom sajtu.** Prijava i registracija sa `next=website` vraćaju na `https://draftopus.com/account`. First-party API daje provereni profil, licencu i Cloud status; odjava, Paddle portal i račun koriste isti nalog. Tokeni i rukopisi se ne prosleđuju sajtu. Testirani su CORS, privatni odgovori, nalog sa/bez licence, povratak sa potvrde emaila i odjava. Aplikacija se otvara zasebnim klikom na Open app. Produkcijski adapter zadržava prethodno isključene AI funkcije; GitHub izvor sadrži i ranije staging izmene.

> **2026-12-06 — Uklanjanje potvrđenog viška i dupliranja.** List i NoteTree koriste postojeće pomoćne funkcije za stablo; projekti i kolekcije dele ažuriranje ikonice/boje uz očuvan identitet neizmenjenih objekata; Membership deli prikaz redova detalja. Uklonjeni su nekorišćeni UI Separator i njegova direktna zavisnost. Build, puni/app TypeScript, ciljani lint i regresije prolaze. DOM pre/posle identičan u sintetičkom prikazu na 1440/390 px; screenshot provera blokirana nedostupnim Chromium-om. Bez promene šeme ili Cloud protokola.

[README.md](README.md) opisuje važeći postupak rada i objave, [PRODUCT_DIRECTION.md](PRODUCT_DIRECTION.md) aktuelne odluke, a [PADDLE-COMMERCE.md](PADDLE-COMMERCE.md) operativnu proveru naplate. Datirani zapisi dokumentuju stanje u trenutku izmene.

> **2026-12-06 — Očuvan naslov pri brisanju praznog reda.** Delete na praznom redu ispred naslova i Backspace na početku naslova uklanjaju samo prazan blok. Nivo H1–H6 i formatiranje naslova ostaju sačuvani. Regresioni testovi i provera u pregledaču pokrivaju brisanje slike pa praznog reda, kao i Undo i Redo.

> **2026-12-05 — Izolovani HTTPS AI staging.** Objavljen je zaseban testni sajt sa svojim D1/R2 skladištem i ličnom sintetičkom demo kopijom po testeru. Stvarni hosted OAuth/PKCE, SDK otkrivanje 17 alata, čitanje/upis, pre-edit recovery download i opoziv sa 401 su provereni. Ispravljeni su browser Origin/Referrer-Policy i Cloudflare D1 batch oblik, uz fokusirane regresije. Thomasu ne treba nova licenca ni Cloud kupovina; staging koristi posebnu ChatGPT prijavu i privremeni testni pristup. Produkcija 655 i njeno isključeno AI podešavanje ostaju netaknuti. [Staging adresa, dokazi i uputstvo](docs/ai-connectivity/STAGING.md).

> **2026-12-05 — Univerzalno AI povezivanje, priprema za Grok Bot.** Dodat je isključen preview `/api/mcp` sa 17 alata, projektnim OAuth dozvolama za čitanje/izmene, PKCE, rotacijom/opozivom tokena, CAS zaštitom, idempotentnim potvrdama i oporavkom. Connect Your AI koristi postojeću Developers stranu; stare komande su u Advanced Settings. Stari `/mcp` i Project API ostaju kompatibilni. Izolovani HTTP SDK/Inspector testovi, pakovani Worker, PostgreSQL/prilozi i regresije prolaze; desktop i 390 px prikaz vizuelno provereni. Stvarni Grok Bot, marketplace i produkcijska aktivacija nisu izvršeni. Nema izmene korisničkih projekata niti store šeme. Jedina nova DB promena je aditivna D1 migracija 0021, još neprimenjena u produkciji. [Kompletan izveštaj i predaja](docs/ai-connectivity/README.md).

> **2026-12-05 — Čuvanje po belešci.** Zapis biblioteke upućuje na pojedinačne projekte i dopune beleški. Izmena postojeće beleške ne prepisuje biblioteku. Stari zapisi se otvaraju u istom formatu i prelaze na novi raspored pri sledećoj podržanoj izmeni.

> **2026-12-05 — Čuvanje velikih biblioteka.** Granica za zapis biblioteke je 32 MiB. Izolovani projekat od 22 MiB prošao je čuvanje beleške sa slikom i Binder linkom, ponovno otvaranje i zaštitu revizije.

> **2026-12-05 — Originalne slike uz Gallery pregled.** Original se može pridružiti postojećoj slici i čuva se kao projektni prilog. U belešci se original učitava po potrebi uz sačuvan pregled.

> **2026-12-05 — Produkcijski Project API.** Developers prikazuje i kopira endpoint na `app.draftopus.com`. Postojeći ključ prihvataju oba objavljena domena. MCP veza za radni prostor koristi postojeću adresu.

> **2026-12-05 — Potvrda administratorskog brisanja.** Produkcijski zahtev sa važećim kodom sada prosleđuje D1 bazi pripremljene upite kao jednu transakciju. Regresioni test koristi isti sloj praćenja upita kao produkcija.

> **2026-12-05 — Administratorsko brisanje testnih naloga.** U produkciji je usklađena konfiguracija Sites ključa i Supabase verifikatora. Na novom označenom testnom nalogu potvrđeno je slanje koda administratoru. Kompletno brisanje, kao i zaštita vlasničkih i plaćenih naloga, provereni su u izolovanom testu.

> **2026-12-05 — Zastareli build i desktop kod.** Uklonjeni su Tailwind konfiguracija koju build više ne koristi, njen stari dodatak, dve nepovezane desktop funkcije i zastarele kopije dokumentacije. Skripta za backup kreira izlazni folder kada je potreban.

> **2026-12-05 — Čišćenje repozitorijuma.** Uklonjeni su radni snimci ranijih iteracija interfejsa, jednokratna skripta za njihovu obradu i nekorišćeni import iz Canvas migracije. Istorijski snimci dostupni su u Git istoriji.

> **2026-12-05 — Provera čuvanja i oporavka izdanja 649.** Na izolovanom projektu, Binder i Kanban su automatski sačuvali izmene po povratku veze. Posle zatvaranja prozora tokom prekida, Local recovery je vratio probni tekst i karticu u zasebne kopije.

> **2026-12-05 — Binder na pravom iPhoneu.** Safari 17 je u izdanju 648 pri fokusu uvećavao editor sa manjom veličinom teksta i sklanjao Save van ekrana. Veličina elementa koji prima fokus sada sprečava automatsko uvećanje, dok telo beleške koristi izabranu tipografiju. Mobilni prikaz koristi upit koji podržavaju i starije verzije Safarija.

> **2026-12-05 — Visina Kanban dijaloga u WebKitu.** Položaj i maksimalna visina se prilagođavaju odmah kad tastatura promeni vidljivi deo ekrana.

> **2026-12-05 — Mobilna tastatura u radnom prostoru.** Radna površina i Kanban dijalozi prate vidljivi deo ekrana. Donje komande ostaju dostupne, a telo kartice se skroluje ispod zaglavlja.

> **2026-12-05 — Mobilna navigacija u projektu.** Na užim ekranima zaglavlje ima izbor sekcije, a donja traka otvara stablo, prikaze i detalje. Split prikazuje aktivni editor u punoj širini. Stablo i pretraga otvaraju belešku jednim dodirom.

> **2026-12-05 — Odvojeno učitavanje biblioteke i projekata.** Prijavljena Sites biblioteka prvo dobija nazive, kolekcije i broj reči. Korice se učitavaju kao zasebne slike. Sadržaj se preuzima za izabrani projekat. Direktne veze i dalje otvaraju odgovarajući projekat i belešku.

> **2026-12-05 — Brže otvaranje prijavljene biblioteke.** Na prvoj strani za potvrđeni Sites nalog preuzimanje biblioteke počinje dok se učitava interfejs. Serverska provera naloga i izbor lokalnog oporavka i dalje prethode prikazu. Demo katalog i dodela čitaju se jednim upitom.

> **2026-12-05 — Pouzdaniji oporavak i mobilna biblioteka.** Posle potvrde naloga, greška pri otvaranju biblioteke sačeka već pokrenutu proveru lokalnih nacrta. Na telefonu se stablo kolekcija otvara po potrebi, biblioteka koristi punu širinu, a meniji projekta i kolekcije vidljivi su i bez miša.

> **2026-12-04 — Otvaranje prijavljene biblioteke.** Čitanje biblioteke i demo kataloga se preklapaju, a instalirani demo katalog više ne pokreće DDL pri svakom otvaranju. Nezavisna čitanja istorijske i aktuelne kupovine naloga napreduju paralelno.

> **2026-12-04 — Prvo otvaranje na produkciji.** Javna početna prikazuje lokalnu sliku radnog prostora u veličini prilagođenoj ekranu. Manji logo se koristi na početnoj, prijavi i biblioteci. Statički resursi sa nepromenljivim URL-om koje pakovanje već sadrži isporučuju se bez čitanja registra izdanja. Resursi kojih nema u pakovanju i dalje se traže u skladištu izdanja.

> **2026-12-04 — Manji početni paket na mobilnom.** Settings se učitava na zahtev i zadržava direktne veze ka nalogu, članstvu i skladištu. Provera Publish stilova koristi ugrađene provere podataka i zadržava postojeće granice i dozvoljene vrednosti.

> **2026-12-04 — Prvo otvaranje biblioteke.** Radni prostor se učitava pri otvaranju projekta. Direktna veza ka projektu pokreće to učitavanje dok se biblioteka priprema. Učitavanje biblioteke, prijem kopija i čitanje lokalnih nacrta mogu da napreduju paralelno.

> **2026-12-04 — Privatna kopija projekta.** Administrator sa dashboarda bira projekat i imejl postojećeg naloga. Kopija sa slikama iz galerije stiže samo tom nalogu, a biblioteka je dodaje pri prijavi. Ponovljen zahtev ne pravi drugi primerak. Posebno otpremljeni Project files ostaju u postojećem toku izvoza.

> **2026-12-03 — Korice i ikonice u biblioteci.** Slike korica popunjavaju okvir od ivice do ivice u mreži i listi. Projekti i kolekcije koriste postojeći birač ikonice i boje. Izbori se čuvaju kao opcioni metapodaci uz postojeću biblioteku.

> **2026-12-03 — Povratak na vrh radnog prostora.** Strelica se prikazuje pri dnu radne površine nakon vertikalnog pomeranja. U Split režimu vraća aktivni editor, a u Publish Proof prikazu otvara prvu stranu. Publish prijavljuje i uvezene interne linkove bez odredišta.

> **2026-12-03 — Pouzdaniji Publish izvoz.** Pregled pre izvoza prikazuje redosled sekcija i upozorenja za slike, linkove, skrivene izabrane stavke i prazne strane. Prazni folderi bez izabranog sadržaja se preskaču. Binder pregled i izvoz dele pravilo za strane sa samo ilustracijom. PDF priprema ima otkazivanje, rok i ponovni pokušaj. House Styles koristi ID foldera, a provere EPUBCheck i gotovih PDF-ova pokrivaju roman, strip, monografiju i udžbenik.

> **2026-12-03 — Publish pregled stilova.** Žanrovski uzorci se otvaraju podrazumevano. Isti birač nudi Binder hijerarhiju sa sklopljenim granama i pretragom. Minijature čekaju svoj dokument i fontove, a promene izbora u levom stablu primenjuju se pre prikaza.

> **2026-12-03 — Textbook u Publishu.** Stil formata 7 × 10 in koristi Tinos 11,5/14,95 pt za tekst i Source Sans 3 Bold za naslove poglavlja od 28 pt, podnaslove od 14 pt i niže podnaslove od 12 pt. Tabele imaju natpis iznad, desno poravnate brojeve i zaglavlje koje se ponavlja pri prelomu. Ilustracija i opis prelamaju se zajedno. Zadaci koriste numerisane liste. Katalog v27 dodaje stil u postojeći House styles.

> **2026-12-02 — Academic u Publishu.** Fabrički stil za monografiju u formatu 156 × 234 mm koristi EB Garamond 11/14,3 pt, naslove poglavlja od 22 pt i podnaslove od 13,2 pt. Izdvojeni citati i bibliografija su od 10 pt, a fusnote od 9 pt. Katalog v26 ažurira fabrički stil uz iste ID-jeve i veze.

> **2026-12-02 — Investing u Publishu.** Fabrički stil od 6 × 9 in koristi Tinos 11,5/14,95 pt i Oswald Bold 22 pt za poglavlja i 13,8 pt za podnaslove. Tabele imaju poravnate brojeve i vodoravne linije. Grafikoni zadržavaju opis i izvor. Katalog v25 ažurira fabrički stil uz iste ID-jeve i veze. Korisnički prilagođeni stilovi čuvaju podešavanja.

> **2026-12-02 — Business u Publishu.** Fabrički stil za format 6 × 9 in koristi Source Serif 4 od 12 pt sa proredom od 15 pt. Montserrat Bold se koristi za naslove poglavlja od 23 pt i podnaslove od 12 pt. Katalog v24 ažurira fabričke stilove Business uz iste ID-jeve i veze. Korisnički prilagođeni stilovi čuvaju podešavanja.

> **2026-12-02 — Self-Help u Publishu.** Fabrički stil za meki povez 5,5 × 8,25 in koristi EB Garamond od 12 pt sa proredom od 15,6 pt. Source Sans 3 Bold koristi se za poglavlja od 21 pt i podnaslove od 15 pt. Katalog v23 ažurira fabrički stil uz iste ID-jeve i veze i čuva korisnička podešavanja.

> **2026-12-02 — Memoir u Publishu.** Fabrički stil za meki povez 5,25 × 8 in koristi Source Serif 4 od 11,5 pt sa proredom od 15,18 pt i centrirane naslove u EB Garamondu od 19 pt u normalnoj debljini. Katalog v22 ažurira fabrički stil uz iste ID-jeve i veze. Prilagođeni stilovi čuvaju podešavanja.

> **2026-12-02 — Biography u Publishu.** Fabrički stil za meki povez 6 × 9 in koristi EB Garamond 11/14,52 pt za tekst i centrirane naslove poglavlja od 18 pt u normalnoj debljini. Prednje strane uključuju sadržaj. Katalog v21 ažurira fabrički stil uz iste ID-jeve i veze. Prilagođeni stilovi čuvaju podešavanja. Priprema objave direktno upisuje prethodne verzije Workera iz arhive u privremene fajlove, uključujući Workere veće od 32 MiB.

> **2026-12-02 — Young Adult u Publishu.** Fabrički stil za meki povez 5,5 × 8,25 in koristi EB Garamond 11,5/15,18 pt za tekst i Montserrat Bold 16 pt za nazive poglavlja. Katalog v20 ažurira postojeći fabrički stil uz iste ID-jeve i veze. Prilagođeni stilovi čuvaju svoja podešavanja.

> **2026-12-02 — Children's Books u Publishu.** Kvadratna slikovnica 8,5 × 8,5 in koristi Nunito 24/30 pt za priču i Balsamiq Sans Bold 42 pt za naslove. Režim Picture-book pages pretvara Binder beleške u strane sa ilustracijom, tekstom ili oboma. Nazivi beležaka služe za navigaciju. Katalog v19 ažurira fabrički stil uz iste ID-jeve i veze.

> **2026-12-02 — Graphic Novels u Publishu.** Fabrički stil za štampu bez prepusta koristi format 7 × 10 in, Balsamiq Sans 9,5/11,875 pt za dijalog, isti font u kurzivu za naraciju i Source Sans 3 Bold 27 pt za naslove poglavlja. Gotove table dobijaju sopstvene strane unutar margina. Katalog v18 ažurira fabrički stil uz iste ID-jeve i veze. Prilagođeni stilovi zadržavaju podešavanja.

> **2026-12-02 — Comics u Publishu.** Fabrički stil koristi američki format 6,625 × 10,25 in, Balsamiq Sans 8,5/10,2 pt za dijalog i naraciju i Oswald 26 pt za naslove. Na strani koja sadrži samo jednu gotovu tablu, tabla se postavlja unutar margina. Katalog v17 ažurira fabrički stil uz iste ID-jeve i veze. Prilagođeni stilovi zadržavaju podešavanja.

> **2026-12-02 — Poetry u Publishu.** Fabrički stil za zbirke poezije koristi format 5,5 × 8,5 in, EB Garamond 11,5/15,18 pt za stihove i kurziv od 17 pt za naslove. Prelom čuva ručne prelome stihova i prazne redove. Katalog v16 ažurira fabrički stil uz iste ID-jeve i veze. Prilagođeni stilovi zadržavaju sačuvana podešavanja.

> **2026-12-02 — Short Stories u Publishu.** Fabrički stil za zbirke priča koristi format 5,5 × 8,5 in, ugrađeni Source Serif 4 za tekst 11,5/15,64 pt i Oswald od 22 pt za naslove. Svaka priča počinje na novoj strani i ima stavku u sadržaju. Katalog v15 ažurira fabrički stil uz iste ID-jeve i veze. Prilagođeni stilovi čuvaju podešavanja.

> **2026-12-02 — Historical Fiction u Publishu.** Fabrički stil koristi format 6 × 9 in, ugrađeni EB Garamond za tekst 12/15,96 pt i Forum od 24 pt za naslove. Katalog v14 ažurira fabrički stil uz iste ID-jeve i veze. Prilagođeni stilovi čuvaju sačuvana podešavanja.

> **2026-12-02 — Adventure u Publishu.** Fabrički stil za avanturističke romane koristi format 5,5 × 8,5 in, ugrađeni EB Garamond za tekst 12/15,96 pt i Cormorant Garamond od 23 pt za naslove. Katalog v13 ažurira fabrički stil uz iste ID-jeve i veze. Prilagođeni stilovi čuvaju sačuvana podešavanja.

> **2026-12-02 — Romance u Publishu.** Stil za savremeni ljubavni roman koristi format 5 × 8 in, ugrađeni EB Garamond za tekst 11,5/15,64 pt i Nunito od 21 pt za centrirane naslove. Katalog v12 ažurira fabrički Romance uz isti ID i veze. Prilagođeni stilovi čuvaju sačuvana podešavanja.

> **2026-12-02 — Horror u Publishu.** Stil za crno-beli meki povez u formatu 5,5 × 8,5 in koristi ugrađeni Alegreya za tekst 11,5/15,64 pt i IBM Plex Mono od 21 pt za naslove. Katalog v11 ažurira fabrički Horror uz iste ID-jeve i veze. Prilagođeni stilovi čuvaju sačuvana podešavanja.

> **2026-12-02 — Suspense u Publishu.** Stil za crno-beli meki povez u formatu 5,25 × 8 in koristi ugrađeni EB Garamond za tekst 12/15,6 pt i centrirane naslove od 22 pt. Početak poglavlja je spušten, a prve reči su u malim verzalima. Katalog v10 ažurira fabrički Suspense uz iste ID-jeve i veze. Prilagođeni stilovi čuvaju svoja podešavanja.

> **2026-12-02 — Thriller u Publishu.** Fabrički stil za crno-beli meki povez koristi format 5,25 × 8 in, ugrađeni Tinos 11,5/15,18 pt za tekst i Source Sans 3 od 22 pt za naslove. Katalog v9 ažurira fabrički Thriller uz iste ID-jeve i veze. Prilagođeni stilovi čuvaju sačuvana podešavanja.

> **2026-12-02 — Mystery u Publishu.** Fabrički stil koristi 5,25 × 8 in, ugrađeni Source Serif 4 za osnovni tekst 11,5/15,18 pt i centrirane naslove poglavlja od 23 pt. Katalog v8 ažurira fabrički Mystery uz isti ID i veze. Prilagođeni stilovi čuvaju podešavanja.

> **2026-12-02 — Tipografija žanrovskih izdanja u Publishu.** Fabrički Literary Fiction koristi EB Garamond za tekst i naslove. Fantasy koristi Source Serif 4 za tekst i Cormorant Garamond za naslove. Science Fiction koristi EB Garamond za tekst i Source Sans 3 za naslove. Katalog v7 ažurira postojeće fabričke stilove i čuva podešavanja koja je korisnik menjao. Pregled i izvoz koriste pune fontove sa otvorenim licencama.

> **2026-12-02 — Science Fiction u Publishu.** Fabrički stil za crno-beli meki povez bez prepusta zadržava format 5,5 × 8,5 in i koristi ugrađeni EB Garamond 11,5/15,5 pt, naslove od 24 pt i crnu štampu. Postojeći fabrički stil dobija izmene kataloga v6 uz isti ID i veze.

> **2026-12-02 — Fantasy u Publishu.** Fabrički stil za fantasy roman za odrasle koristi 6 × 9 in, EB Garamond 11,5/15,5 pt, naslove od 26 pt i crnu štampu. Otvaranja poglavlja imaju ukras i inicijal. Ažuriranje kataloga v5 primenjuje se na postojeći fabrički stil uz isti ID i veze.

> **2026-12-02 — Literary Fiction u Publishu.** Fabrički stil za meki povez bez prepusta koristi 6 × 9 in, EB Garamond 12/16,2 pt, naslove od 24 pt i crnu štampu. Isti font je dostupan u pregledu i ugrađen u PDF, EPUB i samostalni HTML izvoz. Probni PDF potvrdio je dimenzije od 432 × 648 pt, ugrađeni osnovni, podebljani i kurzivni font i ispravan prikaz srpske latinice i ćirilice. Postojeća standardna izdanja prelaze na nov stil uz isti ID i veze. Prilagođeni stilovi čuvaju korisničke izbore.

> **2026-12-02 — Ikonice tabova.** Publish koristi ikonu zatvorene knjige sa strelicom. Svaki sistemski tab ima svoj simbol i nijanse za svetlu i tamnu temu. Tab otvoren iz beleške prikazuje njenu sačuvanu ikonu i boju.

> **2026-12-02 — Canvas u Planningu.** Canvas, Mind Maps, Story Boards i Book Website dostupni su u Planning stablu. Canvas više nije zaseban tab. Bilo koji Canvas može da se izabere kao Project Home. Migracija v87 čuva postojeći Project Home, stare adrese, rasporede, podstranice i reference na priloge.

> **2026-12-02 — Story Boards u Planningu.** Migracija v86 premešta postojeće Story Boards u folder sa istim nazivom u Planningu. Čuva scene, tokove radnje, veze i stare Canvas adrese. Levi panel prikazuje komande za aktivan tab i cilj desnog klika. Obične beleške i folderi mogu da promene tip uz isti sadržaj i podstavke.

> **2026-12-02 — Statički fajlovi tokom objave i React provere.** Produkcijski build koristi arhivu prethodne verzije da već otvoreni tabovi i dalje dobiju verzionisane fajlove. Provera Workera poredi njihov sadržaj sa prethodnom arhivom. Ispravljene su React provere i Page Format test. GitHub workflow proverava lint za izvorni kod i build skripte.

> **2026-12-02 — Proširene automatske provere.** GitHub workflow uključuje Administration, brisanje naloga, naplatu sa simuliranim transakcijama, Cloud i dodatne provere editora. Cloud integracioni test dobija izdvojeno PostgreSQL okruženje. Cloud skripte imaju eksplicitnu razvojnu zavisnost od tsx. README dokumentuje stare API i folder putanje.

> **2026-12-02 — Dopuna čišćenja.** Uklonjeni su preostali nekorišćeni UI moduli i tri direktne zavisnosti. Testovi Timeline, Prompt Composer, Split i sinhronizacije statusa dobijaju potrebne browser simulacije. Test performansi meri aktivni Members API i proverava odvojeno upite za identitet i ranije kupovine. AGENTS upućuje na važeći opis proizvoda i verziju šeme u kodu.

> **2026-12-02 — Čišćenje zastarelog koda.** Uklonjeni su stari prikaz dodeljenih licenci, samostalni Project Settings dijalog, suvišni omotač web biblioteke, neupotrebljene komponente i direktne zavisnosti iz početnog šablona. Učitavanje starijih projekata koristi postojeće migracije.

> **2026-12-02 — Početni prikaz vizuelnih tabli.** Mind map i slobodni canvas se pri prvom otvaranju uklapaju komandom Fit board; canvas sa redovima koristi Fit width. Grid je podrazumevano isključen. Storyboard zadržava postojeći početni Fit board. Sačuvani zoom i eksplicitan izbor mreže imaju prednost. Inicijalizacija čeka dimenzije skrivenog panela i meri visinu kartica pre uklapanja. TypeScript, canvas-board, unified-canvas i canvas-guides-import testovi i Sites build prolaze. Browser provera na izdvojenim karticama potvrđuje isti rezultat početnog i ručnog Fit board, odsustvo mreže i pamćenje ručnog zoom/grid izbora posle reload-a; screenshot pregledan.

> **2026-12-02 — Levo stablo tokom kucanja.** Izmene teksta više ne pokreću renderovanje celog stabla. U React profilu sa 984 vidljiva reda medijana renderovanja po unosu pala je sa 51,8 ms na manje od 0,1 ms. Navigacija, čuvanje i ponovno učitavanje teksta potvrđeni su na izdvojenom projektu.

> **2026-12-02 — Registracija iz checkouta.** Prijava, registracija i obaveštenje o potvrdi mejla prikazuju izabranu ponudu. Ako trenutna prijava nije povezana s Draftopus nalogom, kupac može da završi tu sesiju i otvori registraciju uz sačuvan izbor ponude.

> **2026-12-02 — Ispravka Sites paketa za checkout.** Sites Worker sada izlaže obrazac za prijavu koji checkout koristi kad trenutna prijava nije povezana sa postojećim nalogom. Provera paketa pokriva ovaj tok i nastavak izabrane ponude.

> **2026-12-02 — Prijava postojećeg korisnika u checkoutu.** Ako trenutna prijava nije povezana sa postojećim Draftopus nalogom, checkout prikazuje obrazac za prijavu i čuva Lifetime ili Cloud izbor. Potvrđen i povezan nalog nastavlja na izabranu ponudu. Obrazac podrške traži korake i podatke potrebne za prijavu problema.

> **2026-12-01 — Performanse pretrage i linkova.** Pregled i umetanje linka do poznate beleške koriste samo lokaciju te beleške. Pretraga izvlači običan tekst po potrebi i ponovo ga koristi za neizmenjene beleške. Na probnom projektu sa 400 beležaka 12 pretraga je trajalo oko 73 ms, ranije 239 ms.

> **2026-12-01 — Statusna traka radnog prostora.** Traka prikazuje zoom panela sleva nadesno, uključujući oba editora u Split režimu. Target i brojač reči čine jednu grupu koja prati sredinu radnog prostora. Kada nema dovoljno mesta, raspored se zbija i komande prikaza mogu da se skroluju vodoravno.
>
> **2026-12-01 — Administration.** Overview, Members, Cloud, Demo i Activity imaju zasebne prikaze u Settings panelu. Statistika obuhvata celu evidenciju. Oznaka testnog naloga se čuva na serveru, a detalji Cloud zauzeća učitavaju se pri izboru člana. Administratorsko uklanjanje traži potvrdu vlasnika vezanu za ciljni nalog i preskače naloge sa komercijalnim evidencijama ili nerešenom naplatom.
>
> **2026-12-01 — Prikaz zauzeća Draftopus Cloud prostora.** Kartica u Membership & License prikazuje zauzeti i slobodni prostor, kapacitet i procenat za vlasnika i aktivne pretplatnike. Cloud storage i Membership dele odgovor postojećeg Cloud API-ja i raspored osvežavanja.
>
> **2026-12-01 — Usklađivanje revizija pri čuvanju.** Različite izmene projekata, beležaka i njihovih polja automatski se spajaju nakon promene revizije. Za preklapanje, Review save conflict čuva lokalni nacrt pre nastavka. Ponavljanje čuvanja istog nerešenog konflikta je zaustavljeno.
>
> **2026-12-01 — Membership & License.** Kartica Membership support vodi na postojeću stranicu podrške. Draftopus Cloud čita trajno pravo vlasnika sa servera, vezano za tačan ID naloga i njegovu potvrđenu adresu. Vlasnik koristi 10 GB po istoj kvoti kao korisnici sa pretplatom, bez Paddle naplate ili datuma isteka.
>
> **2026-12-01 — Promena lozinke u Settings.** Red Password u kartici Account credentials otvara postojeći obrazac za resetovanje. Vidljiv je samostalnim nalozima sa potvrđenim identitetom za prijavu mejlom i lozinkom.
>
> **2026-12-01 — Širina Settings panela.** Leva ivica menja širinu panela uz fiksnu desnu ivicu. Širina se pamti na uređaju. Desna navigacija drži 13 rem, a sadržaj koristi raspoloživi prostor.
>
> **2026-12-01 — Brisanje naloga.** Danger Zone ispod kartice profila nudi izvoz projekata, potvrdu i jednokratni kod. Posao brisanja čeka potvrdu otkazivanja pretplate, briše Cloud podatke i nalog za prijavu, te čuva lokalne fajlove i finansijske zapise. Samostalno brisanje je uslovljeno konfiguracijom okruženja i proverom na izolovanom nalogu.
> D1 tabele, Supabase migracija i gateway su spremni. Sites token je rotiran. Otkazivanje pretplate može da koristi poseban Paddle ključ. Aktivacija čeka provider proveru na novom testnom nalogu.
>
> **2026-11-30 — Povlačenje Kanban prikaza.** Levi klik i povlačenje prazne površine pomeraju prikaz table. Kursor pokazuje kada je površina spremna za povlačenje.
>
> **2026-11-30 — Kanban je deo Planninga.** Planning nudi foldere, beleške i Kanban table u istom stablu. Izbor table otvara postojeći Kanban prikaz, sa komandom za podtable i istorijom izmena. Izbor beleške vraća editor i njegova podešavanja.
>
> **2026-11-30 — Kanban počinje naslovom table.** Uklonjena je dodatna traka iznad table. Nova tabla se kreira kroz meni na desni klik u levom panelu. Na užem ekranu, dugme **Show boards** je uz komande table.
>
> **2026-11-30 — Grupno prihvatanje linkova na otvorenoj strani.** U Automatic link detection, dugme **Create all links on this page** čuva sve predloge koji imaju jedan Codex cilj. Predlozi sa više ciljeva ostaju za ručni izbor. Akcija važi za belešku čiji je pregled otvoren.
>
> **2026-11-30 — Provera lepljenja na praznoj belešci.** Kopija čuva CSS slojeve grafikona, prikazne dimenzije i boje SVG-a, prozirnost PNG-a i raspored složenih tabela. Nalepljeni HTML zadržava sopstveni font, prored i prazne redove. U sačuvanom Conflict Analysis izveštaju nedostaju trake, pa prikaz obnavlja njihovih deset segmenata iz sačuvanih procenata. Redosled i tekst analize ostaju isti.
>
> **2026-11-30 — Segmentirane trake u izveštajima.** Uvoz prepoznaje trake sa pratećim pasusima u istom bloku, kao i pojedinačne kopirane stavke. Procenat ostaje u redu sa nazivom. Broj segmenata dolazi iz prenetog HTML-a, a popunjenost iz vrednosti koja stiže uz traku.
>
> **2026-11-30 — Lepljenje sa izvornim formatom.** Vidljiv tekst ostaje u kopiji i kada je označen sa `aria-hidden`. Kada se HTML i običan tekst clipboarda mogu uskladiti, editor umeće cele izostavljene redove između odgovarajućih pasusa ili na rubovima iste celine. Nalepljeni HTML blokovi imaju sopstveni prored, font, poravnanje i razdelnike. Browser provera pokriva Ctrl+V, promenu formata taba i ponovno učitavanje.
>
> **2026-11-30 — Čišćenje pred objavu.** Uklonjeni su šablonski Prisma/SQLite primer, probni odgovor na `/api`, skripte starog preview okruženja i jednokratni generatori banera. Uputstva sada opisuju izdvojeni Sites build, GitHub CI i aktuelne naloge sa Lifetime i Cloud ponudama.
>
> **2026-11-30 — Sačuvani razmaci u zajedničkom editoru.** Ugnježđeni prazni HTML paragrafi uklanjaju se iz nalepljenog sadržaja pri prikazu i brisanju. Namerni prelomi i stilizovani razmaci ostaju. Beleška pri izmeni pamti i nasleđeni prored, zajedno sa ostalim podešavanjima stranice.
>
> **2026-11-30 — Izdvojena Paddle Live provera.** Testni nalog dobija privatni popust od 100% za Lifetime i Cloud, uključujući svaku Cloud obnovu. Lokalni test prošao je od potpisane Paddle potvrde do aktivne licence i aktivnog Clouda. Završna provera čeka da vlasnik potvrdi kupovine od 0 € u Live obrascu.

> **2026-11-30 — Format pri lepljenju.** Editor čuva prored i razmake između pasusa preuzetih iz HTML-a. Kada se u kopiji sačuvaju segmenti grafikona, prikazuje trake i procente u istom redu. Prikaz se čuva uz sadržaj beleške.

> **2026-11-30 — Povezani događaji u panelu Details.** U Binderu i Codexu povezani događaji se prikazuju odmah iznad kartice Created / Updated, ispod blokova sa slikom i ostalim detaljima.

> **2026-11-29 — Razmaci u nalepljenim šablonima.** Editor pri lepljenju i otvaranju uklanja prazne pasuse koje ostave prazni elementi iz clipboarda. Namerno dodati prelomi reda i eksplicitno formatirani razmaci se čuvaju.

> **2026-11-29 — Boja nalepljenih naslova.** Nalepljeni naslovi u editoru koriste isti podrazumevani stil kao naslovi zadati iz alatne trake. Eksplicitno zadate boje teksta imaju prednost.
>
> **2026-11-29 — Format sačuvane strane.** Editor uz izmenu sadržaja pamti izgled strane. Pri ponovnom otvaranju poštuje sačuvana podešavanja i razmake, a samostalne prelome ne pretvara u pasuse.
>
> **2026-11-29 — Cloud preuzimanje posle Lifetime refunda.** My Account prikazuje poslednju sinhronizovanu reviziju svakog dostupnog Cloud projekta i preuzima je kao TAR arhivu sa rukopisom i prilozima. Nalog bez aktivne licence ide na demo, a Cloud upis ostaje zaključan.
>
> **2026-11-29 — Nastavak Cloud sinhronizacije posle obnove.** Kada aplikacija potvrdi da je Cloud ponovo aktivan, pozadinska sinhronizacija nastavlja red za projekte pauzirane zbog isteka. Red zadržava lokalne izmene i priloge. Sukobi revizija i drugi trajni razlozi za pauzu i dalje traže odgovarajuću radnju.
>
> **2026-11-29 — Scene Beats from Summary u Workshop Chats.** Amount počinje na 12 i prihvata 4, 8 ili ručni unos. System Message koristi sažetak izabrane scene, a User Message počinje prazan.
>
> **2026-11-29 — General Chat u Workshop Chats.** System Message koristi datum pregleda i naslov otvorenog romana. User Message počinje prazan i prikazuje poruku ili kontekst dodat za taj pregled.
>
> **2026-11-29 — Developmental Editor u Workshop Chats.** Genre prihvata izbor ili sopstveni žanr. Feedback bira jednu od pet vrsta uredničkih beleški. User Message počinje prazan i prima poruku ili izabrani kontekst za trenutni pregled.
>
> **2026-11-29 — Shorten u Text Replacements.** Length traži Half, Quarter, Single paragraph ili sopstvenu dužinu. Half i Quarter računaju zaokruženu gornju granicu iz označenog odlomka. User Message počinje prazan i popunjava se odlomkom ili dodatim kontekstom.
>
> **2026-11-29 — Rephrase u Text Replacements.** Obavezno polje Instructions nudi devet izbora ili slobodan unos. User Message počinje prazan i prikazuje označeni odlomak ili dodat kontekst za taj pregled.
>
> **2026-11-29 — Expand u Text Replacements.** Preview prihvata označeni odlomak iz Bindera ili nalepljeni tekst. Dužina se računa iz odlomka i korisnička poruka počinje prazna dok se ne doda tekst ili kontekst.
>
> **2026-11-29 — Default za Scene Summarizations.** System Message koristi jezik romana i ograničenje od 80 reči po otvaranju. User Message se popunjava izborom scene iz Bindera ili dodavanjem konteksta za taj pregled.
>
> **2026-11-29 — General Purpose.** Nova upotreba počinje praznom korisničkom porukom. Izbor scene, dužine i dodatnog konteksta popunjava odgovarajuće delove pregleda. Codex glosar koristi samo zapise izabrane za tu upotrebu.
>
> **2026-11-29 — SeriesContext.** Oznaka `{series.context}` prikazuje naslov serijala iz podešavanja romana. Opcioni opis iz Instructions ulazi u blok `<seriesDescription>`. Za roman bez serijala izostavlja se poruka.
>
> **2026-11-29 — Personas.** Autorska uputstva upisana ispod oznake `{personas}` u Instructions sklapaju se u blok `<personas>`. Kad uputstva nisu upisana, izostavlja se cela poruka komponente.
>
> **2026-11-29 — Codex komponenta.** Oznaka `{codex.context}` u zasebnom tekstualnom bloku sklapa glosar iz vidljivih zapisa Codexa otvorenog romana. Ako zapis nema glavni tekst, koristi se Synopsis. Prazan glosar se izostavlja.
>
> **2026-11-29 — Chat/DefaultInstructions.** Pregled prikazuje naziv sačuvanog jezika romana umesto oznake `{novel.language}`. Ako je polje prazno, koristi General English.
>
> **2026-11-29 — Additional Instructions.** Jedno neobavezno polje Instructions dodaje uvod i blok `<instructions>` kad je unet tekst.
>
> **2026-11-29 — Additional Context.** Komponenta ima više izvora iz Bindera i Codexa, podrazumevani kontekst, uslovni uvod i izostavljanje beležaka već uključenih u istu poruku. Clone component, Copy include reference i Usages koriste sačuvane veze u projektu.
>
> **2026-11-29 — Binder i Codex kontekst za Prompts.** Tools koristi isti birač kao Codex u Details, sa odvojenim prikazom Bindera i Codexa. Izabrani odlomci i beleške imaju strukturisane oznake u pregledu i kopiranoj poruci.
>
> **2026-11-29 — Sačuvane komponente u Prompts.** Instructions uređuje poruke i ubacuje komponente iz projekta. Advanced prikazuje sopstvene i nasleđene unose, povezane komponente i pregled uživo. Preview koristi izabrane vrednosti pri sklapanju poruka za kopiranje.
>
> **2026-11-29 — Timeline veze u Details.** Povezani događaji za poglavlja i likove prikazuju se u desnom panelu Details. Radna površina prikazuje rukopis. U demou i prikazu na užem ekranu veze se otvaraju iz inspektora.
>
> **2026-11-29 — System Message i izbori za prompt.** Prompts prikazuje System Message i User Message sa zasebnim kopiranjem. U Tools se podešavaju dugmad, podrazumevani izbori i obavezna polja. U Use su unosi i kontekst iznad pregleda poruka.
>
> **2026-11-29 — Sastavljanje promptova.** Desni klik u stablu Prompts otvara New prompt. Desni panel Tools uređuje blokove, a sredina prikazuje tekst za kopiranje. Build čuva sastav i podrazumevani kontekst uz projekat. Use dodaje kontekst za trenutnu upotrebu.
>
> **2026-11-29 — Timeline prati izbor u stablu.** Iz desnog panela Tools uklonjeni su birač korena, putanja i dugme Import timeline. Ranije izabran fiksni koren više ne utiče na prikaz.
>
> **2026-11-29 — Ilustrovana Story Chronology.** Svih 12 događaja u Morrigan’s Ocean ima pojedinačne banere. Objavljivanje demoa koristi uređenu hronologiju kao izvor, pa uklonjena zastarela grana Story Timeline ne nastaje ponovo.
>
> **2026-11-29 — Tabovi za Maps, Finance i Gallery.** Maps ima Tools i Features za navigaciju do pinova, putanja i oblasti. Finance ima Info i Summary sa finansijama izabranog foldera ili celog projekta. Gallery ima Preview i Details za izabranu sliku i trenutni folder. Redosled se pamti posle osvežavanja u istom pregledaču.
>
> **2026-11-29 — Prevlačenje tabova inspektora.** Tabovi u desnom panelu mogu da se prevlače mišem ulevo i udesno. Redosled se pamti po projektu i radnom tabu u postojećim podešavanjima pregledača.
>
> **2026-11-29 — Upravljanje tabovima.** Sistemski tabovi se sakrivaju ili kloniraju u drugi projekat. Samo tabovi otvoreni iz beležaka mogu da se uklone iz trake. Proveravaju se nazivi vidljivih, skrivenih i sistemskih tabova. Svaki tab inspektora ima akcije Hide tab, Move left i Move right.
>
> **2026-11-29 — Povratne veze do Timeline-a.** Klik na događaj u Details otvara odgovarajući zapis u Timeline-u. Istorija čitanja vraća na polaznu belešku.
>
> **2026-11-29 — Timeline Tools i veze.** Desni tab Tools ima odvojene postavke za Timeline, Calendar i Cards. Kartice iz Morrigan’s Ocean vode do poglavlja u Binderu i likova u Codexu. Prikaz i navigacija dostupni su u demou za čitanje.
>
> **2026-11-28 — Timeline demo.** Morrigan’s Ocean ima tri ilustrirana perioda sa dvanaest izdvojenih događaja. Kartice u javnom demou otvaraju pregled perioda i događaja.
>
> **2026-11-28 — Zaključane kontrole u demou.** Dugmad za dodavanje, uređivanje, premeštanje i čuvanje imaju prigušen izgled i izostavljena su iz redosleda fokusa. Svih 14 tabova zadržava navigaciju i pregled sadržaja.
>
> **2026-11-28 — Projektni API ključevi.** U podešavanjima otvorenog projekta vlasnik može da napravi, kopira i opozove ključ za čitanje naslova i vidljivih Binder i Codex beležaka iz poslednje sinhronizovane kopije. Uputstvo je na `/docs/project-api`.
>
> **2026-11-28 — Javni ulaz u aplikaciju.** Na app.draftopus.com posetilac može da pročita opis i cene, registruje nalog ili otvori prijavu. Prijavljeni korisnik na istoj adresi dobija radni prostor ili demo prema svojoj licenci.
>
> **2026-11-28 — Lifetime i opcioni Cloud.** Lifetime košta 20 € jednokratno, a Cloud 5 € mesečno za zajedničkih 10 GB po nalogu, uz primenjive poreze. Registracija mejlom i potvrda preko Resenda otvaraju demo za čitanje. Uređivanje zahteva važeći pristup aplikaciji. Obe prodajne ponude otvaraju se zajedno nakon potvrde Paddle domena, verifikacije prodavca i aktivacije odgovarajućeg kapaciteta. Postojeći nalozi, ručne licence i ranije kupovine koriste postojeće identifikatore.
>
> U dva odvojena Chrome profila potvrđeni su lokalni rad bez interneta, sinhronizacija na stvarno privatno Supabase skladište, vraćanje na drugom uređaju i izvoz originalnog priloga. Operativna podešavanja i postupci oporavka nalaze se u [uputstvu za naplatu](PADDLE-COMMERCE.md) i [uputstvu za Cloud](supabase/PROJECT-CLOUD.md).

> **2026-11-28 — Paddle naplata.** Checkout je dostupan kad se poveže odobren Paddle nalog. Founder broj se upisuje iz potvrđene uplate, a PDF račun preuzima se direktno od Paddlea.

> **2026-11-28 — Membership & License.** Postojeće licence i dozvole čitaju se iz dosadašnjih zapisa. Kupovine imaju odvojenu evidenciju sa jedinstvenim Founder brojevima.

> **2026-11-27 — Uži panel i Sign-in & security.** Bezbednosne opcije su grupisane u kartice, sa uputstvima za podešavanja ChatGPT naloga i akcijom odjave iz Draftopusa.

> **2026-11-27 — Settings u desnom panelu.** Vraćen je bočni raspored uz kompaktnu karticu profila.

> **2026-11-27 — Kompaktni Settings.** Podešavanja se otvaraju u centriranom prozoru sa navigacijom desno i profilom u zasebnoj kartici.

> **2026-11-27 — Kraća traka za pisanje.** Ručno čuvanje ide preko Ctrl+S, a veličina fonta može da se unese u tačkama ili izabere iz liste.

> **2026-11-27 — Zajedničko izdanje demo projekta.** Draftopus proverava verziju Morrigan’s Ocean pri otvaranju biblioteke. Popunjeni Canvas stiže u aktuelnoj kopiji, a ranija kopija sa izmenama ostaje u Archive.

> **2026-11-27 — Čitljiviji Settings panel.** Podešavanja koriste ujednačenu sans-serif tipografiju, neutralne akcije i ravne redove sa tankim razdelnicima.

> **2026-11-27 — Kompaktniji Personal details.** Profil koristi užu formu, manji naslov i avatar, uz kraće razmake između polja.

> **2026-11-27 — Jedinstveni Settings.** Avatar u radnom prostoru i biblioteci otvara desni panel sa sekcijama Profile, Account, App, Data & Privacy i Integrations.

> **2026-11-27 — Naslovi Timeline kartica.** Naslov je ponovo poravnat uz donju levu ivicu kartice, bez prateće ikonice.

> **2026-11-27 — Dimenzije tabela u uređivaču.** Tabele se podrazumevano prilagođavaju sadržaju. Desna ivica ćelije podešava širinu kolone, a donja visinu reda.

> **2026-11-27 — Providna pozadina lepljenih grafikona.** Pri lepljenju PNG kopije grafikona uklanja se bela podloga oko grafikona i u otvoru prstenastog grafikona.

> **2026-11-27 — Vraćena obrada lepljenja iz verzije 510.** Slike i tabele se pri lepljenju ponovo obrađuju prema pravilima iz verzije 510.

> **2026-11-27 — Izvorni izgled pri lepljenju.** Ctrl+V čuva dostupne boje, pozadine, fontove, veličine, prored, razmake i kadar slike. Prepoznatljive oznake teme i tipografije iz kopiranog odgovora prenose se u belešku.

> **2026-11-27 — Formatirano lepljenje iz različitih izvora.** Draftopus koristi strukturu HTML-a sa clipboarda za mreže, redove, kolone, proporcije, slike i razmake. Prikaz se prilagođava širini beleške. Markdown sadržaj zadržava svoje naslove i druge blokove.

> **2026-11-27 — Raspored lepljenih izveštaja.** Uređivač raspoređuje pokazatelje u kolone, čuva horizontalne trake i stavlja pripadajući opis pored fotografije. Prikaz se prilagođava širini panela.

> **2026-11-27 — Slike iz lepljenih odgovora.** Prepoznate samostalne adrese slika prikazuju fotografiju u okviru. Oznaka vodi na priloženi izvor, a ista pravila važe za ranije sačuvane beleške.

> **2026-11-27 — Uvoz formatiranog sadržaja.** Ctrl+V čuva strukturu naslova, tabela, kartica, kolona i dostupnih vizuala. Paste options nudi tri režima, a Ctrl+Shift+V lepi običan tekst. Uvezene slike su u Gallery, a spoljni vizuali koji dozvoljavaju samo prikaz ostaju povezani sa izvorom.

> **2026-11-27 — Tabele u uređivaču.** Insert table nudi mrežu i unos dimenzija. Meni ćelije menja redove, kolone, podelu, poravnanje i svojstva tabele. Izmene ulaze u istoriju aktivnog polja.

> **2026-11-27 — Jedinstvena paleta u Canvasu, Kanbanu i Publishu.** Story Board i preostale kontrole za boje koriste istu aplikacijsku paletu od deset nijansi kao beleške i Timeline. Već upisane boje ostaju u projektu.

> **2026-11-27 — Canvas navigacija i planiranje.** Fit width uklapa širinu Canvasa i Story Boarda. Meni stranice menja njen redosled ili nivo. Story Board ima filter po liniji radnje i preglednije scene, a Mind Map dobija boje po granama i Fit branch.

> **2026-11-26 — Book Website Canvas šablon.** Jedan izbor kreira početnu stranicu i šest podstranica sa povezanim menijem. Naslov, autor i dostupna korica preuzimaju se iz otvorenog projekta.

> **2026-11-26 — Brisanje i kreiranje u Canvas stablu.** Desni klik na prazno mesto otvara New canvas i Delete all canvases. Pojedinačni meni omogućava brisanje i početne stranice.

> **2026-11-26 — Boje Canvas alata.** Ikonice u paleti su grupisane prema nameni, uz prilagođen kontrast u svetloj i tamnoj temi.

> **2026-11-26 — Premeštanje Canvas stranica.** Move to… u meniju stranice bira novi nadređeni Canvas ili najviši nivo.

> **2026-11-26 — Prvi prikaz Story Boarda.** Tabla se pri prvom otvaranju uklapa u prozor, a zatim koristi poslednji zum sačuvan za tu tablu u pregledaču.

> **2026-11-26 — Fit board na Story Boardu.** Komanda uklapa mrežu poglavlja i linija radnje u raspoloživu širinu i visinu.

> **2026-11-26 — Zum na Story Boardu.** Dugmad za zum i Ctrl + točkić menjaju veličinu mreže. Procenat i Ctrl + 0 vraćaju prikaz na 100%.

> **2026-11-26 — Canvas pregled, Story Board i Mind Map.** Page preview prikazuje Canvas stranicu za desktop i telefon i omogućava pregled internih veza. Story Board planira scene po poglavljima i linijama radnje. Mind Map dodaje povezane kartice komandom Add branch.

> **2026-11-26 — Canvas šabloni.** New canvas i New nested canvas nude praznu stranicu, Project cover, Character overview, Research board, Author Page i popunjen Project example iz otvorene knjige. Izbor dodaje novu stranicu sa zasebnim blokovima za uređivanje.

> **2026-11-26 — Vraćen prirodni raspored Canvasa.** Povučeno je poslednje razvlačenje koje je u već složenim redovima seklo slike, sužavalo mape i dodavalo unutrašnji skrol. Canvas ponovo koristi prethodni raspored sadržaja. Komanda za izmeštanje kartice iz reda je Move out of row.

> **2026-11-26 — Promena dimenzija Canvas elemenata.** Kartice, kolone i redovi mogu da se razvuku po širini i visini. Sadržaj i krajevi veza prate promenu dok se ručica vuče, a upis dimenzija se radi po završetku. Kolone raspoređuju dodatni prostor između kartica.

> **2026-11-26 — Tabovi desnog panela po belešci.** Hide tab i + sada pamte izbor za otvorenu belešku u lokalnim podešavanjima pregledača. Beleške bez sopstvenog izbora nasleđuju postojeća podešavanja radnog taba.

> **2026-11-26 — Razmak ispod Search trake.** Prvi red stabla ima 12 px gornjeg razmaka pri podrazumevanom zumu u svim tabovima levog panela.

> **2026-11-26 — Search preko cele širine.** Siva traka pretrage se proteže od ivice do ivice levog panela. Folderi i beleške zadržavaju bočni razmak.

> **2026-11-26 — Razmak u levom panelu.** Search i redovi stabla imaju ujednačen bočni razmak. Polje za pretragu ima diskretnu osnovnu ivicu i istaknut fokus.

> **2026-11-26 — Strelice za listanje.** U sva četiri Publish prikaza, prethodna i sledeća strana dostupne su na sredini leve i desne ivice strane. Brojač je ispod prikaza.

> **2026-11-26 — Listanje u Publishu.** Kindle, iPhone, iPad i Print prikazuju jednu stranu, sa strelicama i brojačem. Repaginacija koristi dimenzije izabranog uređaja ili papira. Štampa koristi sve pripremljene strane.

> **2026-11-26 — Publish režimi pregleda.** Izbor Kindle, iPhone i iPad prikazuje isti eBook sadržaj u različitim širinama. Print koristi format papira iz stila.

> **2026-11-26 — Ekran učitavanja.** Pokretanje i ponovno učitavanje prikazuju isti kompaktan Draftopus ekran. Ako se biblioteka ne otvori, opcije za lokalne nacrte su u sklopivom odeljku.

> **2026-11-26 — Print preview i PDF.** Contents čita stvarne početne strane poglavlja nakon preloma, uključujući redosled rukopisa, prednje strane i prazne recto strane. PDF koristi isti pripremljeni prikaz kao Print preview.

> **2026-11-26 — Publish, pregled i prenos formatiranja.** Linkovi iz Contents vode na stavku unutar pregleda. Rukopis prenosi podvlačenje, precrtavanje i indekse, a EPUB čita projektni omot i izlaže brze prečice do sadržaja i glavnog teksta.

> **2026-11-26 — Čuvanje promenjenih beleški i House Styles.** Izmene postojećih beleški šalju promenjena polja, identifikatore i osnovnu reviziju. Lokalni nacrt čeka potvrdu konkretnog upisa, a privremene cloud greške pokreću automatski ponovni pokušaj. House Styles podrazumevano prikazuje univerzalni odlomak, uz postojeći izbor poglavlja i žanrovskog uzorka.

> **2026-11-26 — Poliranje postojećih funkcija.** Biblioteka zadržava kreiranu kolekciju tokom ponovnog cloud čuvanja. Uređivači zadržavaju izbor teksta pri ručnom linkovanju, a razdelnici rade sa tastature. Timeline daje poruku za neispravan datum, Finance primenjuje iznos po završetku unosa, a Publish vezuje pripremu PDF-a za stil odabran pri izvozu.

> **2026-11-26 — Brži prelazak između tabova.** Navigacija se pamti u adresi i sesiji pregledača. Prelazak između tabova ne pretvara knjigu u JSON niti pokreće cloud upis.

> **2026-11-26 — Poliranje biblioteke i radnog prostora.** Pomoć opisuje trenutne komande. Save information prikazuje stanje čuvanja, ponovnog pokušaja ili greške. Ispravljeni su broj stavki u biblioteci, naziv Continuous i oznake komandi za mape.

> **2026-11-25 — Brže čuvanje u cloudu.** Velike biblioteke se šalju i upisuju kompresovano kada pregledač to podržava i kompresija smanjuje veličinu. Čuvanje i dalje čeka potvrdu revizije pre uklanjanja lokalnog nacrta.

> **2026-11-25 — Stabilnija provera naloga pri čuvanju.** Čitanje i čuvanje koriste postojeću D1 šemu direktno. Nečitljiva ili nepotpuna potvrda upisa pokreće proveru revizije i ponovni pokušaj uz lokalni nacrt.

> **2026-11-25 — Dugački naslovi u Write i Split.** Polje naslova se prilagođava broju redova pri sužavanju stranice ili okna. Naslov se uređuje na samoj stranici.

> **2026-11-25 — Draftopus.** Vidljivi naziv i logo zamenjeni su u aplikaciji. Hobotnica iz Nikolinog priloga koristi postojeća mesta logotipa, uključujući ikonu taba u pregledaču.

> **2026-11-25 — Automatski ponovni pokušaj čuvanja.** Posle privremene greške Kachamak pokušava ponovo u istom prozoru, uz rastući razmak do 30 sekundi. Lokalni nacrt ostaje do potvrde odgovarajuće verzije.

> **2026-11-25 — Alijasi u automatskom linkovanju.** Save skenira naslove i alijase iz Codexa. Zarez i novi red razdvajaju alijase i u ranije sačuvanim unosima.

> **2026-11-25 — Undo i Redo u poljima Synopsis i Notes.** Tastatura i gornja traka koriste istoriju aktivnog polja. Kad se istorija polja iscrpi, komanda se zaustavlja u tom polju.

> **2026-11-23 — Formatiranje u poljima Synopsis i Notes.** Gornja traka prati označeni tekst u desnom panelu, uključujući Info na Canvasu. Promena beleške poništava prethodni izbor teksta.

> **2026-11-23 — Ručni linkovi ka veb-stranicama.** Adrese umetnute u tekst beleške vide se kao podvučeni linkovi. Klik otvara odredište i ostavlja belešku otvorenu.

> **2026-11-23 — Izbor linkova posle čuvanja.** Prozor zadržava širinu i položaj gornje ivice, a dugmad ostaju na istom mestu dok korisnik prolazi kroz predloge.

> **2026-11-23 — Kartice na Canvasu.** Zaključano platno prikazuje sadržaj bez zaglavlja sa tipom kartice. U redu pojedinačnih kartica donje ivice se poravnavaju po najvišoj kartici.

> **2026-11-23 — Maps.** Svaka knjiga ima opcioni tab sa stablom mapa, folderima i alatima za pinove, putanje, oblasti i merenje. Canvas i Codex prikazuju istu projektnu mapu. Codex može da veže belešku za pojedinačni pin.

> **2026-11-23 — Mape u Codex beleškama.** U panelu Details može da se doda blok Map. Izbor mape sa Canvasa deli anotacije sa izvornom mapom. Slika iz Galerije može da posluži kao zasebna mapa beleške.

> **2026-11-23 — Anotacije na zaključanom rasporedu.** Add pin, Draw path i Draw region rade i kada je raspored kartica zaključan. Dvoklik i Enter završavaju crtanje.

> **2026-11-23 — Geografske karte u Canvasu.** U grupi Map tools svaka karta ima svoje pinove, putanje, oblasti i merenja. Geografske karte koriste koordinate, a slike iz Galerije mogu da se kalibrišu pomoću poznatog rastojanja.

> **2026-11-23 — Dupliranje grupe i široki Homepage.** Duplicate group kopira raspored i unutrašnje veze kartica. Široki uvezeni raspored otvara se prema širini radne površine.

> **2026-11-23 — Sačuvane grupe kartica na Canvasu.** Desni klik na izabrane kartice nudi Group cards. Povlačenje bilo koje članice pomera celu grupu uz postojeće vodiče. Ungroup cards čuva položaje i veze.

> **2026-11-23 — Grupno poravnanje na Canvasu.** Tokom povlačenja više izabranih kartica, tanak okvir pokazuje granice cele grupe za vodiče po ivicama, sredini i jednakim razmacima.

> **2026-11-23 — Centriranje i jednaki razmaci na Canvasu.** Isprekidana zlatna linija označava zajedničku sredinu kartica. Dve oznake između tri uzastopne kartice prikazuju jednake horizontalne ili vertikalne razmake.

> **2026-11-22 — Canvas, poravnanje i raspored demo atlasa.** Canvas sada prikazuje privremene linije za poravnanje pri pomeranju kartica, grupa i redova. U zaključanom prikazu kolone više ne rezervišu prostor za kontrole uređivanja.

> **2026-11-22 — Brojač u Binder Splitu.** Klik ili prelazak fokusa na editor prikazuje broj reči otvorene scene ili zbir poglavlja u tom panelu.

> **2026-11-22 — Donji brojač Bindera.** Izbor scene prikazuje broj reči njenog teksta. Izbor poglavlja prikazuje zbir njegovog teksta i svih podređenih stavki.

> **2026-11-22 — Broj reči rukopisa u biblioteci.** Kartice knjiga, prikaz liste i zbir za celu knjigu broje tekst svih nivoa Bindera.

> **2026-11-22 — House styles na rukopisu projekta.** Galerija poredi stilove na istom odlomku otvorene knjige. U kartici su vidljivi prostor za povez, visina početka poglavlja i, kada su uključeni, tekući naslov i broj strane.

> **2026-11-22 — Izvoz bez tri ilustrovana poglavlja.** Provereni su PDF, EPUB, DOCX i lokalni HTML iste probne knjige posle isključivanja C04, C16 i C28 u Publish-u.

> **2026-11-22 — Publish, HTML izdanje bez interneta.** Izvezeni HTML otvara se kao lokalni fajl. U probnoj knjizi svih 36 stavki sadržaja i svih 48 ilustracija rade uz isključenu mrežu.

> **2026-11-22 — Publish, EPUB i DOCX na istom ilustrovanom rukopisu.** DOCX čuva sliku i potpis zajedno na strani. Otvaranjem oba izdanja potvrđeni su izabrani redosled, položaj ilustracija i navigacija kroz sadržaj.

> **2026-11-22 — Publish, cela knjiga sa ilustracijama.** Štampani sadržaj prikazuje stvarne početne strane posle promene redosleda. Pregled podnosi zamenu velikog dokumenta dok se njegov okvir još učitava.

> **2026-11-22 — Provera svih 22 Publish stila.** Zumiranje čuva prelom štampane stranice. Numerisane liste, spojene ćelije, zaglavlja tabela i kurziv u ćeliji prenose se u DOCX; početna slova i mali verzali prate tekst i kroz promene naglaska.

> **2026-11-21 — Završni pregled Publish stilova.** Galerija zadržava aktivni stil za pregled i izvoz. Kartice prikazuju format, font i veličinu. EPUB prati podešavanja čitača, a njegov pregled ima svetlu i tamnu podlogu.

> **2026-11-21 — Poređenje istog poglavlja u Publish galeriji.** Izbor poglavlja iz Bindera prikazuje njegov početak u svim stilovima. Klik na stil otvara celo poglavlje, a Genre samples vraća žanrovske primere.

> **2026-11-21 — Primeri žanrova u Publish galeriji.** Svih 22 stila ima svoj originalan uzorak. Poetry prikazuje strofe, Comics i Graphic Novels različite ilustrovane sekvence, a Children’s Books slikovnicu. Klik na karticu otvara isti primer u većem formatu.

> **2026-11-21 — Žanrovski House styles.** Publish nudi 22 zasebna uređiva stila po traženom redosledu. Prelom i fontovi koriste polazne vrednosti prema vrsti knjige. Prethodne beleške i njihove veze ostaju dostupne.

> **2026-11-21 — Izbor rukopisa u Publish.** Svaka knjiga pamti izabrane stavke i njihov redosled za pregled i izvoz. Šest početnih stilova dostupno je kao zasebne beleške u levom stablu.

> **2026-11-21 — Publish i stilovi knjige.** Opcioni tab Publish donosi šest stilova knjige, biblioteku stilova u stablu i živi pregled štampe i e-knjige. Iz istog Binder rukopisa priprema PDF preko dijaloga za štampu, EPUB, DOCX i HTML.

> **2026-11-21 — Detalji Kanban kartice.** Kartica ima oznake u boji, početak i rok, čekliste, članove, završetak i naslovnu sliku iz Galerije knjige. Komentari i istorija izmena prate karticu između kolona.

> **2026-11-21 — Kanban table i podtable.** Svaka knjiga ima sopstveno Kanban stablo. Kartice čuvaju opis, prioritet i rok, a kolone i kartice svoj redosled.

> **2026-11-21 — Trajna istorija izmena po knjizi.** Undo i Redo se vraćaju nakon osvežavanja stranice i ponovnog otvaranja knjige na istom uređaju. Svaki nalog i svaka knjiga imaju zasebnu istoriju.

> **2026-11-21 — Undo i Redo u svim tabovima.** Strelice u zajedničkoj traci i prečice vraćaju izmene u otvorenoj knjizi. U Split prikazu svaka beleška ima svoju istoriju kucanja.

> **2026-11-21 — Canvas: premeštanje kartica između kolona i brisanje selekcije.** Kartice se mogu prevući unutar reda ili u drugi red. Zlatna crta označava mesto umetanja. Del briše izabrane elemente uz potvrdu.

> **2026-11-21 — Canvas · prevlačenje iz Tools panela.** Kartice se puštaju na tačnu poziciju na platnu ili na označeno mesto između kartica u koloni reda.

> **2026-11-21 — Canvas · Info i Tools.** Svaki Canvas ima svoj sinopsis i beleške. Drugi tab desnog panela odmah prikazuje sve alate.

> **2026-11-21 — Dodavanje na mestu klika i pomeranje reda.** Desni klik na prazno platno dodaje red, kolonu ili karticu na izabrane koordinate. Red može da se prevuče i centrira u prikazu. Canvas i njegove podstranice imaju sopstvenu ikonicu i boju u stablu.

> **2026-11-21 — Canvas na jednoj radnoj površini.** Redovi, kolone, kartice i veze dele iste koordinate, pomeranje i zum. Desni klik otvara brisanje na platnu i u stablu.

> **2026-11-21 — Grupno premeštanje na Canvasu.** Više kartica može da se prevuče u jednu fiksnu kolonu i vrati jednim izborom iz menija.

> **2026-11-21 — Premeštanje Canvas kartica.** Slobodna kartica može da se prevuče u fiksnu kolonu, a meni kartice je vraća u slobodan raspored.

> **2026-11-21 — Jedinstven Canvas.** Fiksni redovi i slobodne kartice dele istu radnu površinu.

> **2026-11-21 — Grupni izbor na Canvas tabli.** Prevlačenje okvira u režimu Select otvara alate za odabrane kartice i kolone.

> **2026-11-21 — Mreža na Canvas tabli.** Dugme pored zuma prikazuje ili skriva tačkastu mrežu. Pregledač pamti izbor za svaku tablu posebno.

> **2026-11-21 — Canvas.** Postojeće Homepage stranice zadržavaju raspored i veze. Stablo podržava imenovane stranice i slobodne table sa kolonama, karticama, vezama i crtanjem.

> **2026-11-21 — Homepage bez desnog panela.** U zaključanom prikazu i pri uređivanju uklonjen je red Info, Details, Mentions i Family. Alatna traka koristi širinu radne površine.

> **2026-11-21 — Uklonjen lenjir iz editora.** Beleške u prikazima Write, Split i Continuous koriste ceo prostor ispod alatne trake. Podešavanja stranice su u meniju Format.

> **2026-11-21 — Širina i otvorenost desnog panela po tabu.** Svaka knjiga pamti širinu i poslednje otvoreno ili zatvoreno stanje desnog panela zasebno za svaki tab koji koristi panel.

> **2026-11-21 — Desni panel po tabu.** Svaki radni tab knjige pamti skrivene i poslednju izabranu karticu inspektora. Kartice inspektora na Homepage-u su trajno isključene.

> **2026-11-21 — Ctrl + 0 vraća zum panela ispod miša na 100%.** U Splitu se resetuje samo beleška ispod miša, čak i kada je fokus u drugoj belešci.

> **2026-11-21 — Zaseban zum za svaki tab i panel.** Ctrl + skrol menja zum sadržaja ispod miša. Pregledač pamti veličinu levog stabla, radne površine, desnog panela i obe Split površine za svaku knjigu i tab.

> **2026-11-21 — Redovi na Homepage stranici.** Add row dodaje red sa dve jednake kolone. Remove row uklanja izabrani red i ostavlja njegove elemente na stranici.

> **2026-11-21 — Naslov Homepage kartice.** Sopstveni naslov kartice prikazuje se u uskoj traci iznad slike. Klik na zaključanoj stranici otvara povezano odredište.

> **2026-11-21 — Galerija bez inspektora beleški.** Galerija koristi radnu površinu bez desnog panela Info i Details.

> **2026-11-21 — Finance prikazuje samo Info.** Desni panel u prikazima Dashboard i List otvara Info za izabranu transakciju.

> **2026-11-21 — Prelamanje opisa u Finance.** U panelu Info opis prati širinu polja i čuva ručno unete prelome pasusa.

> **2026-11-21 — Boje rezultata u Finance.** Veliki iznosi prate tip i znak rezultata. Break-even traka je zlatna do pokrića i zelena kod punog pokrića. Folder sa prihodom bez troškova prikazuje „No expenses recorded“.

> **2026-11-21 — Finance po knjizi.** Finance se uključuje preko menija +. Dashboard prati prihode, troškove, neto rezultat i pokriće troškova za knjigu ili izabrani folder. List i Inspector rade sa istim transakcijama.

> **2026-11-21 — Ikonice preko slike beleške.** Zamena i uklanjanje slike prikazuju se pri prelasku mišem i dostupni su tastaturom.

> **2026-11-21 — Grupno premeštanje u levom stablu.** Ctrl ili Cmd bira pojedinačne stavke, a Shift opseg vidljivih redova. Izabrane grane u Galeriji, na Homepage-u i u svim tabovima za beleške premeštaju se zajedno.

> **2026-11-21 — Prevlačenje foldera u stablu Galerije.** Folder sa celim sadržajem može da se premesti u drugi folder ili na Gallery za povratak u koren.

> **2026-11-21 — Grupno premeštanje slika u Galeriji.** Ctrl ili Cmd bira pojedinačne slike, a Shift označava raspon u trenutnom folderu. Prevlačenje označene slike premešta ceo izbor.

> **2026-11-21 — Prevlačenje slika u Galeriji.** Slika se iz radne površine premešta na folder, podfolder ili koren Galerije u levom stablu.

> **2026-11-21 — Ranije dodate slike u Galeriji.** Otvaranje biblioteke prenosi slike beležaka, Homepage stranica, Timeline kartica i naslovnica u galeriju pripadajuće knjige. Ista sačuvana slika dobija jednu stavku.

> **2026-11-21 — Izbor slika iz Gallery.** Beleške, Homepage, Timeline i naslovnica koriste zajedničku sliku iz galerije knjige. Izbor pretražuje foldere, a sačuvane veze prate sliku posle promene imena ili mesta.

> **2026-11-21 — Gallery.** Svaka knjiga ima galeriju slika sa sopstvenim stablom foldera i podfoldera. Slike i raspored foldera čuvaju se uz knjigu i ulaze u JSON rezervnu kopiju.

> **2026-11-21 — Zumiranje u Split prikazu.** Ctrl + točkić menja veličinu teksta i lenjira samo u belešci ispod miša, i kada druga beleška ima fokus. Bočni paneli i obe gornje trake zadržavaju svoje dimenzije.

> **2026-11-21 — Skrolovanje u Split prikazu.** Točkić pomera samo belešku ispod pokazivača. Druga beleška, bočni paneli i obe gornje trake zadržavaju položaj i kada druga beleška ima fokus.

> **2026-11-21 — Nezavisno skrolovanje bočnih panela.** U verziji 404 pomeranje stabla ili sadržaja Details zadržava položaj otvorene beleške, obe gornje trake i drugog panela, uključujući skrolovanje preko početka i kraja.

> **2026-11-21 — Provera skrolovanja.** U verziji 404 obe gornje trake ostaju na mestu pri skrolovanju duge beleške i Timeline kartica. U Chromeu je u sva četiri probna slučaja izmereno pomeranje traka od 0 px.

> **2026-11-21 — Stalne trake radnog prostora.** Svaki tab koristi isti gornji red za navigaciju i isti drugi red za pretragu, formatiranje teksta i inspektor. Komande modula nalaze se u radnoj površini ispod njih.

> **2026-11-20 — Ikone postojećih beležaka.** Beleške bez izabrane ikone prikazuju File i kada se otvore iz stare knjige ili rezervne kopije. Ručni izbor uvek ima prednost.

> **2026-11-20 — Ikona nove beleške.** Nova beleška dobija ikonu File iz biblioteke. Ikona može da se promeni klikom u stablu.

> **2026-11-20 — Prored označenog teksta.** Meni Line spacing u editoru nudi četiri vrednosti i prilagođeni prored. Razmak pre ili posle može se ukloniti za cele pasuse koji su obuhvaćeni izborom.

> **2026-11-20 — Tipografija beležaka.** Osnovni tekst je Tahoma 9 pt. Naslov beleške i nivoi H1–H6 rastu srazmerno veličini teksta iz podešavanja taba. Linkovi ka beleškama imaju tanku tačkastu liniju.

> **2026-11-20 — Osvežavanje pre ponovnog čuvanja.** Ako se stranica osveži posle prekida slanja, original se otvara sa poslednjim potvrđenim rasporedom. Lokalni nacrt iz istog profila pregledača može da se oporavi kroz My Account → Storage → Recover as copies.

> **2026-11-20 — Čuvanje na sporoj vezi.** Pregledač sada obnavlja rok za čuvanje i učitavanje biblioteke svaki put kad prenese još podataka. Ranije je prekidao i aktivan prenos posle 30 sekundi.

> **2026-11-20 — Katanac početne stranice.** Katanac u gornjem desnom uglu platna otključava i zaključava stranicu. Uklonjeni su strelica za povratak i ponovljeni naziv stranice iznad blokova.

> **2026-11-20 — Velika stabla beležaka.** Otvaranje taba sa mnogo vidljivih beležaka priprema odredišta za premeštanje i izbor ikonica tek pri otvaranju odgovarajuće komande.

> **2026-11-20 — Centrirani naslovi beležaka.** U editoru, karticama i pregledu naslovi beležaka su centrirani. Stablo i liste zadržavaju levo poravnanje radi lakšeg praćenja hijerarhije.

> **2026-11-20 — Stablo početnih stranica.** Homepage ima svoje stablo sa stranicama i podstranicama. Svaka koristi isti editor blokova i ima zasebnu bravu. Kartice i liste linkova mogu da otvore drugu stranicu knjige. Stara početna strana je koren stabla.

> **2026-11-20 — Lepljenje naslova i pasusa.** U editoru nalepljeni H3 koristi veličinu naslova i prored aktivnog taba. Pri lepljenju usred ručno formatiranog teksta čuvaju se stil okolnih reči, odvojeni pasusi, prazni pasusi i prelomi reda.

> **2026-11-20 — Format svakog taba zasebno.** Format čuva podrazumevani izgled za izabrani tab u toj knjizi. Na Homepage-u menja tipografiju blokova. U beleškama traka editora i dalje menja označeni tekst. Stara podešavanja beleške važe dok korisnik ne izabere drugu vrednost za tu opciju na tabu.

> **2026-11-20 — Homepage u glavnoj navigaciji.** Homepage je prvi tab projekta. Otvara sačuvanu početnu stranu i ostaje na prvom mestu kada se ostali tabovi premeste. Traka za uređivanje teksta počinje komandom Undo.

> **2026-11-20 — Pozadina širokih logotipa.** Početna strana prepoznaje jednobojnu podlogu i kada natpis dodiruje ivice banera. Duge i kratke ivice učestvuju srazmerno svojoj dužini. U editoru Reprocess logo ponavlja obradu iz sačuvanog originala.

> **2026-11-20 — Kadriranje i uklanjanje pozadine.** Na otključanoj početnoj strani dugme Reposition image otvara kadar sa ručicama, zumom i donjim prelivom. Remove background obrađuje sliku na uređaju. Original je sačuvan i pozadina se može vratiti.

> **2026-11-20 — Slike na početnoj strani.** Baner prati širinu bloka i visinu slike. Novoučitane PNG i WebP slike zadržavaju providnost. Blok Image omogućava da se mesto za sliku prvo postavi u red ili kolonu, a slika doda klikom. Za providnost ranije učitane slike sa tamnom JPEG pozadinom potreban je izvorni fajl.

> **2026-11-20 — Redovi i kolone na početnoj strani.** Svaki red ima jednu do šest jednakih kolona. Elementi se slažu po visini unutar kolone, prate njenu širinu i mogu da se prevuku između redova. Podržani su naslovi, istaknute poruke, liste linkova, razdelnici, YouTube video i uža širina za čitanje.

> **2026-11-20 — Prevlačenje na početnoj strani.** Na otključanoj strani korisnik može mišem da premesti ceo blok. Oznaka pokazuje mesto umetanja, a zaključavanje zadržava raspored i aktivira veze.

> **2026-11-20 — Početna strana knjige.** Kućica ispred Undo otvara prazno platno za kartice, banere i tekst. Svaki blok prima sliku i odredište. Zaključavanje sklanja alate za uređivanje i aktivira linkove.

> **2026-11-20 — Lepljenje u stilu beleške.** Nalepljeni naslovi prate lokalni nivo i veličinu teksta. Editor čuva pasuse, prazne redove, naglašavanja, liste i linkove. Izričit razmak pasusa ima prednost nad kopiranim razmakom.

> **2026-11-20 — Format pojedinačne beleške.** Page settings čuva tipografiju i izgled otvorene strane. Traka editora formatira označeni tekst, a prored važi za pasuse koje selekcija zahvata.

> **2026-11-20 — Visina Timeline kartica.** Standardna kartica u boji visoka je najmanje 108 px i ima ikonicu od 36 px uz naslov i datum. Gornji natpis sa imenom roditeljske beleške je uklonjen.

> **2026-11-20 — Datumi na Timeline karticama.** Uz marker se vidi početni datum. Kartica prikazuje raspon prema formatu knjige i trajanje u kalendarskim jedinicama, npr. „1 day“ ili „10,000 years“.

> **2026-11-20 — Boja ručnog linka u tekstu.** Ručni link prati boju ciljne beleške i kada je njegov tekst ranije sačuvan sa drugom bojom. Promena boje ne zahteva izmenu rukopisa.

> **2026-11-20 — Danger Zone na dnu podešavanja.** Desno su redom Meta, Backups & Export i Danger Zone. Na telefonu se Danger Zone prikazuje posle korice.

> **2026-11-20 — Raspored podešavanja knjige.** Korica je levo, a Meta, Danger Zone i Backups & Export desno. Na uskom ekranu prvi je formular za knjigu.

> **2026-11-20 — Komande zaglavlja i manje kartice.** Save, Focus, Format, Trash, Settings i My account čine jednu grupu ikonica uz desnu ivicu. Sve komande su dostupne i kada je panel zatvoren. Standardna Timeline kartica sa slikom na širokom ekranu meri 682 × 144 px, a kartice sa samim tekstom zauzimaju manje visine.

> **2026-11-20 — Timeline traka i kartice.** Strelica desno skriva i vraća četiri gornja alata. Izbor se čuva po knjizi. Komande iz donjeg menija raspoređene su u Timeline, Range i View. Standardne kartice na širokom ekranu imaju približno 800 × 180 px i prilagođavaju se na telefonu.

> **2026-11-20 — Izbor grane u Timeline-u.** Dugme Timeline bira postojeću belešku iz levog stabla. View pamti koja donja dugmad knjiga prikazuje. Kontrole Groups su uklonjene, a događaji iz ranije skrivenih grupa dostupni su u sva tri prikaza.

> **2026-11-20 — Details u Timeline-u.** Image, Aliases i Codex su početno skriveni na novim i postojećim Timeline beleškama. „Add block“ uključuje odabrani blok za jednu belešku. Ranije sačuvan izbor ima prednost.

> **2026-11-20 — Alati iznad Timeline prikaza.** Timeline, Calendar i Cards imaju zajedničku traku za kalendar knjige, novu vremensku liniju, filter raspona, grupe i prikaz. Filter obuhvata oba izabrana dana i prati promenu prikaza unutar knjige.

> **2026-11-20 — Natpis i ikonice u zaglavlju.** Natpis Kachamak prilagođava se širini levog panela do 26 px. Save i Settings koriste boje i veličinu ikonica tabova. Sa avatarom su centrirani iznad desnog panela.

> **2026-11-20 — Proporcije gornje trake.** Otvoreni paneli prikazuju ikonice Save i Settings od 36 px, znak Kachamaka od 48 px na širokom i 40 px na užem ekranu i natpis od 18 px.

> **2026-11-20 — Boja naslova beleške.** Naslov stabla u Relationships koristi boju iste beleške kao u levom panelu. Imena članova stabla prikazuju sopstvene boje. Prikazi Timeline-a, pregledi, tabovi beleški i liste za izbor takođe čitaju boju iz beleške.

> **2026-11-20 — Širina gornjih tabova.** Svi vidljivi tabovi dobijaju jednaku širinu prema najdužem prikazanom nazivu.

> **2026-11-20 — Ikonice iznad desnog panela.** Save i Settings imaju 22 px, a avatar naloga 36 px.

> **2026-11-20 — Relationships.** Gornji tab za porodično stablo dobio je novi naziv. Uklonjen je red sa nazivima grupa.

> **2026-11-20 — Gornja traka radnog prostora.** Tabovi imaju obojenu ikonicu iznad naziva i jednake dimenzije. Ispod susednih tabova iste namene prikazan je naziv grupe. Sačuvani redosled važi u svakoj knjizi.

> **2026-11-20 — Meni beleški.** Uklonjena opcija View as Timeline.

> **2026-11-20 — Insert Template.** Iz menija levog stabla korisnik bira šablon tekuće knjige po nazivu i putanji. Nova beleška dobija svoj ID i sadržaj izabranog šablona na odabranom mestu.

> **2026-11-20 — Čišćenje starog Timeline prikaza.** Test dodavanja događaja sada koristi meni aktivnog Timeline prikaza i proverava odredišni folder u Codexu i Binderu. Uklonjeni su nekorišćeni OutlineView, četiri importa i tri pretplate u Dashboard-u i privatna funkcija mapNodes.

> **2026-11-20 — Istovremeno kloniranje istog taba.** Kada dva prozora kloniraju isti sačuvani tab u isto stanje odredišnog foldera, oba prepoznaju jedan upis. Ponovni pokušaj i ponovno učitavanje zadržavaju iste četiri kopije i njihove interne veze. Namerno kloniranje posle uspešnog čuvanja dodaje novu grupu.

> **2026-11-19 — Clone to project u dva prozora.** Kada jedan prozor izgubi vezu pri kloniranju, drugi može da sačuva tekst postojeće beleške u odredišnoj knjizi. Ponovni pokušaj koristi prvobitne kopije i sačuvani tekst. Četiri provere u dva Chrome prozora na dve probne knjige potvrdile su iste rezultate posle osvežavanja, neizmenjenu izvornu knjigu i tačno jedan upis kopija i jedan upis teksta.

> **2026-11-19 — Prekid veze tokom Clone to project.** Retry save i ponavljanje istog kloniranja dovršavaju započeti upis. Posle osvežavanja potvrđeni nalog može nastaviti kloniranje u odredišnu knjigu preko My Account → Storage. Ako je server sačuvao kopije pre prekida odgovora, aplikacija prepoznaje postojeće beleške. Konflikt odredišta ili druge nesnimljene izmene ostaju dostupni kroz oporavak nacrta. U osam provera u Chrome-u na dve sintetičke knjige potvrđeni su jedan serverski upis, isti ID-jevi i sadržaj kopija i neizmenjena izvorna knjiga.

> **2026-11-19 — Clone to project.** Kopije preusmeravaju i interne HTML veze zapisane pomoću entiteta, a automatski opis ručne veze prikazuje novu putanju. Zatvaranje dijaloga ponovo omogućava klikove u radnom prostoru. U Chrome-u na dve sintetičke knjige provereni su otkazivanje, dva kloniranja u isti Sort This, redosled i sadržaj četiri beleške na tri nivoa, veze i otvaranje kopirane beleške posle čuvanja i ponovnog učitavanja. Izvorna knjiga ostala je identična.

> **2026-11-19 — Korpa, uvoz i čuvanje dubokih stabala.** Potvrda trajnog brisanja važi za izabranu knjigu i prikazani sadržaj korpe. Cloud uvoz proverava normalizovanu kopiju pre dodavanja u biblioteku i prekida čitanje rezultata posle promene prijave. Dodavanje, premeštanje, vraćanje i Timeline uvoz poštuju postojeću granicu za cloud snimanje. Mentions prikazuje i ručne linkove iz Synopsis i Notes.

> **2026-11-19 — Oporavak nacrta i prilozi.** Ponovljeni oporavak prepoznaje već sačuvanu kopiju iste verzije nacrta i proverava je u cloudu. Prilozi i njihove adrese ostaju vezani za izabranu knjigu tokom snimanja. Skener poštuje granice reči i uz kombinovane akcente i slova van osnovne Unicode ravni. Test starog kalendara proverava sadržaj nakon migracije i drugog učitavanja. Uklonjene su četiri nekorišćene zavisnosti. Offline paket izostavlja kontrolu za objavljivanje cloud demoa. Na čistoj instalaciji prošlo je 60 testnih datoteka, a na Windowsu i dva Rust testa.

> **2026-11-19 — Uklonjen WebSocket demo.** Provera poziva u aplikaciji, desktopu, skriptama i testovima potvrdila je da se primer četa ne koristi. Posle uklanjanja njegova dva fajla prolaze puna TypeScript provera i produkcijski build.

> **2026-11-19 — Pojedinačno linkovanje.** Uklonjene su stare grupne odluke za sva pojavljivanja istog imena i za sve preostale predloge. Provereno je pojedinačno prihvatanje, ignorisanje, odlaganje, izbor između istoimenih beležaka iz Codexa i ponovno učitavanje sačuvanih veza.

> **2026-11-19 — Skeniranje naslova iz Codexa.** Pri čuvanju se kao novi linkovi nude samo naslovi beležaka iz Codexa iste knjige, uključujući ugnježdene beleške. Skener preskače aliase, druge tabove i beleške označene za ignorisanje. Provereni su istoimeni naslovi, postojeće veze i čuvanje izabranog linka posle ponovnog učitavanja.

> **2026-11-19 — Početni izgled novih beležaka.** Nova Top Level Note počinje praznim delom za blokove u Details. Blokovi se dodaju preko + za svaku belešku posebno. Tekst u radnoj površini novih beležaka počinje veličinom 8. Postojeće beleške bez sačuvane veličine i dalje prate podešavanja stranice. Na probnoj knjizi provereni su kreiranje, kucanje, odabir bloka i ponovno učitavanje.

> **2026-11-19 — Izabrani tab desnog panela.** Izabrani tab koristi isti zlatni okvir, pozadinu i boju teksta kao izabrani gornji tab. U pregledaču su proverena sva četiri taba, strelice na tastaturi i desni klik.

> **2026-11-19 — Boja naziva u levom panelu.** Naziv u stablu, polje za preimenovanje i rezultati pretrage prikazuju odabranu boju beleške. Na probnim beleškama provereni su izabrani i neizabrani red, promena i uklanjanje boje i ponovno učitavanje.

> **2026-11-19 — Boja naslova beleške.** Naslov u prikazima Write, Split, Continuous, Grid i List preuzima boju beleške iz Document colour. Na probnim beleškama u Chrome-u provereni su promena boje, No colour, različite boje u dva okna i ponovno učitavanje. Podnaslovi u tekstu zadržavaju sopstveno formatiranje.

> **2026-11-19 — Nazivi u levom Timeline stablu.** Svaki red prikazuje samo naziv beleške. U Chrome-u na probnoj knjizi provereni su ugnježdeni periodi i događaji, njihove ikone i datumi u Details.

> **2026-11-19 — Tabovi desnog panela po knjizi.** Info, Details, Mentions i Family dele istu traku u radnim prikazima beležaka. Hide tab i + rade i kad su svi tabovi sakriveni ili beleška nije izabrana. Na dve probne knjige provereni su snimanje, ponovno učitavanje i vraćanje tabova. Skrivanje tokom uređivanja čuva otvoreni unos datuma i porodične veze. Kada je Details sakriven, novi događaj otvara postojeći prozor za datume.

> **2026-11-19 — Skrivanje tabova po knjizi.** Desni klik na tab nudi Hide tab. Postojeći + vraća skrivene tabove na njihova mesta, uključujući beleške otvorene kao tab. Provereno u Chrome-u na dve probne knjige, uz snimanje i ponovno učitavanje.

> **2026-11-19 — Ignorisanje beleške pri automatskom linkovanju.** Stavka „Ignore in auto-linking“ u meniju beleške izuzima njen naslov i aliase iz predloga pri svakom Save u celoj knjizi. Deca foldera i druge istoimene beleške ostaju zasebni ciljevi. Postojeće veze i ručni izbor su sačuvani. Na probnom projektu u Chrome-u provereni su uključivanje, dva snimanja, ponovno učitavanje i isključivanje.

> **2026-11-19 — Relationships u Codexu.** Direktne veze se vide ako oba lika pripadaju istom postojećem stablu knjige. Izvedeno srodstvo se računa iz tih veza. Provereni su stari zapisi sa stablom u korpi, ispražnjena korpa, zajednička veza u više stabala, ugnježdeno stablo i vraćanje posle ponovnog učitavanja. Prikaz samo čita postojeće podatke.

> **2026-11-19 — Porodično stablo u korpi.** Pre brisanja korisnik vidi koliko direktnih veza nestaje iz Codexa. Veze koje prikazuje drugo stablo ostaju aktivne. Korpa čuva stablo sa vezama za vraćanje, uključujući ugnježdene grane. Chrome provera na probnoj porodici pokriva otkazivanje, potvrdu, čuvanje, ponovno otvaranje i vraćanje iz korpe.

> **2026-11-19 — Timeline u Details:** Standardni blok sadrži ceo editor datuma i može da se sakrije, vrati, skupi ili premesti po belešci. Plus je odmah iznad leve ivice kartice Created/Updated i dostupan je pri skrolovanju. Raniji rasporedi sa tri bloka ostaju čitljivi. Provereni su čuvanje i vraćanje rasporeda, neprimenjen unos pri skrivanju i promeni kartice, postojeća pravila za datume i otvaranje novih događaja na širokom i uskom prikazu.

> **2026-11-19 — Zum porodičnog stabla:** Ctrl + skrol iznad Family Tree grafikona uvećava ili umanjuje prikaz oko kursora. Donja granica uzima u obzir dimenzije stabla i radne površine. Chrome provera sa 50 sintetičkih likova pokriva celo stablo, otvaranje umanjene kartice, običan skrol i izolaciju od zuma editora.

> **2026-11-19 — Raspored porodica:** Family Tree slaže likove bez vidljive ručno unete veze u jednu levu kolonu, a svaku povezanu porodicu raspoređuje zasebno desno. Dodavanje i uklanjanje veze odmah računa novi raspored. Browser test sa osam probnih likova potvrđuje roditelja iznad dvoje dece, nezavisnu drugu porodicu, vraćanje u kolonu i ponovno otvaranje. Menja se isključivo prikaz.

> **2026-11-19 — Graf porodice i veze u Codexu:** Graf crta ručno unete veze pravouglim granama. Details ispod Aliases prikazuje ulogu lika i link ka rođaku za ručno uneto i automatsko srodstvo u istoj knjizi. Provereni su smer veze, zajedničko grananje, uklanjanje veze i ponovno učitavanje na sintetičkoj porodici od tri generacije.

> **2026-11-19 — Automatsko srodstvo:** Family Tree izvodi braću i sestre iz zajedničkog roditelja, a babe, dede i unuke iz dve roditeljske veze. Graf i Relationships koriste iste veze knjige i kada posrednik nije u prikazanom stablu. Ručni unos ima prednost. Izvedene veze se računaju pri prikazu. Ciljani testovi i Chrome na sintetičkoj knjizi proverili su oba prikaza, uklanjanje roditeljske veze, čuvanje i ponovno učitavanje.

> **2026-11-19 — Porodične veze:** Relationships ima pretragu 138 naziva srodstva i slobodan unos za dodatne nazive. Smer i obostrane veze koriste ista pravila u svim stablima knjige. Provereni su duplikati, petlje u poreklu, raniji zapisi, JSON, cloud i izbor tastaturom na sintetičkom stablu.

> **2026-11-19 — Family Tree:** svaka beleška u novom tabu bira osobe iz Codexa iste knjige. Graf i standardni desni panel sa dodatkom Family koriste zajedničke veze roditelj–dete i partnerstvo. Uklanjanje osobe iz prikaza čuva lik i veze. Provere obuhvataju ugnježdene beleške, dve porodice, izolaciju knjiga, preimenovanje, Trash/restore, stare projekte, JSON i cloud čuvanje/učitavanje.

> **2026-11-19 — Pretraga projekta tastaturom:** Ctrl+Shift+F fokusira postojeći Search. Strelice pomeraju izbor kroz vidljive rezultate, Enter otvara belešku u aktivnom editoru, a Esc vraća kursor na prethodno mesto u tekstu. Provereno ciljanim testom i u Chrome-u na sintetičkom projektu, uključujući Split, Focus i zatvoren levi panel.

> **2026-11-19 — Čistiji Timeline grafikon:** uklonjeno uputstvo ispod ose. Ctrl + skrol i dalje zumira oko kursora, što je potvrđeno ciljanim testom i u Chrome-u.

> **2026-11-19 — Ctrl + skrol na Timeline osi:** zum vremenskog opsega oko kursora radi iznad grafikona. Običan skrol je nativan, a datumi i zoom panela se ne menjaju. Potvrđeno ciljanim testovima i u Chrome-u na sintetičkom projektu.

> **2026-11-18 — Calendar bez gornje navigacije:** strelice meseca, skok na datum i First event premešteni su u postojeći meni ⋯. Mreža dana počinje odmah ispod glavnih tabova. Ciljani testovi potvrđuju navigaciju, zadržavanje meseca i filtere, a Chrome provera potvrđuje raspored i meni.

> **2026-11-18 — Calendar bez No exact day:** uklonjen je izdvojeni blok iznad mreže dana. Događaji sa preciznošću meseca ili godine ostaju u podacima, stablu i na Timeline osi. Ciljani test i Chrome provera sa sintetičkim beleškama potvrđuju da mreža i datirani događaji rade.

> **2026-11-18 — Timeline bez gornja dva reda:** grafikon počinje odmah ispod glavnih tabova. Podešavanja, dodavanje, uvoz, filteri, skala i zum dostupni su iz menija ⋯ pored donjih Timeline prikaza. Calendar zadržava navigaciju meseci. Ciljani testovi za prikaz, filtere i uvoz prolaze, a Chrome provera na sintetičkom projektu potvrđuje prikaz i meni.

> **2026-11-18 — Tri Timeline prikaza:** uklonjen Outline režim iz radne površine i natpis Chronology sa donje trake. Timeline, Calendar i Cards su dostupni. Ranije sačuvan Outline se pri prikazu čita kao Timeline osa, bez prepisivanja preference ili izmene beleški. Ciljani testovi za prikaze, status, kalendar i cloud validaciju prolaze; potvrđeno i na sintetičkom projektu u Chrome-u.

> **2026-11-18 — Clone to project za radne tabove:** desni klik na tab nudi izbor drugog aktivnog projekta i vidljivog odredišnog taba. Kopije sa novim ID-jevima i očuvanim podstablom dodaju se pod Sort This; postojeći Sort This se ponovo koristi. Interne veze se preusmeravaju na kopije, a tekst veza van izabranog sadržaja ostaje sačuvan. Timeline i Trash nisu izvor ni odredište. Projektni prilozi iz Storage nisu deo kloniranja. Ciljani testovi pokrivaju strukturu, vidljive tabove, validaciju i integritet izvora; izolovani Chrome je potvrdio meni, izbor odredišta i cloud potvrdu upisa na sintetičkom backendu. App TypeScript i Sites build prolaze, a puni tsc ima dve postojeće greške u examples/websocket.

> **2026-11-18 — Lokalni oporavak u My Account → Storage:** uklonjen stalni plutajući blok iz radne površine. Storage prikazuje upozorenje i komande za proveru, oporavak, izvoz i odbacivanje nacrta potvrđenog naloga. Radna površina prikazuje kratko obaveštenje samo kada postoji nacrt ili lokalna greška. Ako biblioteka ne može da se otvori, a nalog je potvrđen, oporavak je dostupan na ekranu greške. Ciljani testovi proveravaju prikaz i izolaciju identiteta, uz postojeće testove čuvanja i oporavka.

> **2026-11-18 — Timeline u standardnom desnom panelu:** Info, Details i Mentions ostaju netaknuti; dodat je tačno jedan tab Timeline. U njega je premeštena cela postojeća forma (naziv/ikona, Event/Time Period, Start/End, Year/Month/Day/Time, grupa, boja/slika, veze i Apply dates), bez zasebnog bloka iznad panela. Forma ostaje montirana pri prebacivanju tabova, a tab datuma ostaje dostupan Timeline beleškama i u Write prikazu. Izbor druge knjige/root-a resetuje lokalne Timeline dijaloge: regresija je prethodno potvrdila da je nezatvoreni kalendar knjige A mogao ostati nad knjigom B. Inspector prati spoljašnje promene event/links polja, pa sledeći Apply ne vraća zastarelu grupu/boju/veze. Existing-note picker više ne prenosi datume, preciznost i grupu prethodne note na nedatiranu notu; potvrđeno regresijom pre ispravke. Bez promene šeme, migracija, chart-drag pravila ili stvarnih podataka. Prolaze timeline-panel/inspector/readonly/hierarchy/import, time-system/story-calendar, status-sync, cloud-library/validation i local-recovery sa dodatim ugnežđenim Timeline/custom-calendar podacima. Novi panel i postojeće Timeline regresije dodati CI-ju. App tsc i Sites build prolaze; full tsc samo poznate examples/socket.io greške. Browser na izolovanom localhost backend-u: sva četiri režima, standardni tabovi, kompletna forma, dodavanje iz kalendara, nested/compact/card content, status, sve Time System stranice, nove era/moon vrednosti, promena knjige, boja/slika/link, uspešan Save/reload i recovery kopija posle failed Save/expiry uz očuvan original; drugi nalog ne vidi nacrt. Ograničenja: nije testiran native desktop installer niti sve kombinacije proizvoljnih kalendara; produkcijski projekti nisu otvarani niti menjani. Screenshot: `.sites-runtime/timeline-standard-panel.jpg`.

> **2026-11-18 — Lokalni oporavak po potvrđenom nalogu (opcija 1):** nešifrovani IndexedDB nacrti projektnih i collection podataka odvojeni su serverskim account ID-jem i jedinstvenim ID-jem prozora. Nema ključeva ni nove cloud usluge; nije zaštita od pristupa browser profilu/DevTools-u. Učitavanje i svaka recovery/export/discard akcija proveravaju identitet preko servera; 401/403, promena naloga ili neuspešna ponovna potvrda zaključavaju listu i editor. Provera koristi postojeći interval od 4 s/focus i akcije, ne tvrdi trenutno otkrivanje promene dok zahtev traje. Kad identitet može da se potvrdi, a cloud biblioteka ne može da se učita, dostupan je export sopstvenih nacrta. Reauth istog otvorenog prozora čuva pending tekst bez automatskog Save-a. Recovery je izbor korisnika: pravi nove kopije u Recovered kolekciji, bez zamene cloud originala; konfliktne verzije ostaju. Brisanje samo tačne generacije nakon odgovarajućeg cloud ACK-a ili eksplicitnog discard-a. Lokalni upis čeka transaction commit; kvota, abort, blokiran/neodazivajući storage daju upozorenje i čuvaju prethodni checkpoint i tekst u memoriji. Različiti prozori imaju nezavisne nacrte; kasni ACK ne briše noviji unos. Ograničenja prikazana u panelu: lokalni profil je čitljiv, nema offline otključavanja, brisanje browser podataka i rušenje pre lokalnog commit-a mogu izgubiti najnovije izmene; prilozi nisu uključeni. Postojeća cloud šema, migracije i stvarni korisnički podaci nisu menjani. Sintetički local-recovery test (pravi controller + fake IndexedDB + React gate) pokriva reload bez auto-restore, promenu/istek naloga, offline identitet, nedostupnu biblioteku/export, konflikt/kopije, nezavisne prozore, kvotu/abort, neuspešan Save, kasni ACK, uspešan Save i discard; dodat je CI-ju. Cloud-library, cloud-validation, auto-link-review, request-json/performance i app tsc prolaze; Sites build prolazi, puni tsc ima samo poznate examples/socket.io greške. Browser QA izolovanog sintetičkog primera potvrđuje ponudu nacrta u novom prozoru, prazan spisak za drugi nalog, zaključavanje po isteku i oporavak u drugi projekat uz očuvan original.
> **2026-11-18 — Samo nalaz 3, nedostižan UI:** uklonjen Home.tsx bez ulaznih importa i privatni, nepozvani ProjectCard iz Dashboard.tsx, uz njegov isključivi relativeTime helper i UI importe (358 linija). Aktivni Page renderuje Dashboard/Workspace, a Dashboard koristi DashboardLibrary; telo aktivnog Dashboard-a provereno je kao identično pre/posle. Pregled statičkih referenci, dinamičkih importa/require poziva, testova i Tauri entry point-a nije našao put do uklonjenih komponenti. Dva izračunata importa učitavaju samo zapakovani Worker, nema glob/context registracije komponenti. Desktop koristi isti Next frontend (out). Zajedničke podatkovne funkcije, migracije, testovi, rute, izgled i korisnički podaci nisu menjani; ostali ranije prijavljeni simboli nisu čišćeni. Library, dashboard-zoom, rehydration i cloud-validation testovi, app TypeScript i Sites build prolaze; puni tsc ima samo poznate examples/socket.io greške. Nije pokretan native desktop installer ni browser QA, jer se briše isključivo nedostižan UI; aktivni render kod ostaje identičan.

> **2026-11-18 — Kompatibilan aktivni JSON uvoz bez autora:** importWebProject sada koristi iste postojeće podrazumevane vrednosti kao store.importNovel: nedostajući author postaje prazan string, a trash/statuses/labels prazne liste. Validacija ostaje pre dodavanja; neispravan tip autora se odbija. Sva ostala polja se prenose, kopija dobija novi ID i prolazi postojeću normalizaciju sekcija/Codex-a. Sintetička regresija stvarnog aktivnog uvoza pokriva šest raw/desktop-wrapper kombinacija (savremen, bez autora, stari format sa nedostajućim vrednostima i Codex-om), cloud save/reload, očuvanje postojeće biblioteke i odbijanje neispravnog autora bez upisa. Prolazi i protiv zapakovanog Worker-a. Cloud-validation, cloud-library, rehydration, app typecheck i Sites build prolaze; puni tsc prijavljuje samo poznate examples/socket.io greške. Bez promene šeme, migracija, UI-ja ili korisničkih podataka; Files/ prilozi i spoljašnji Notes/*.md nisu obuhvaćeni uvozom. Jedina produkcijska izmena je aktivni importer.
> **2026-11-18 — Usklađena cloud/read validacija (samo nalaz 1):** postojeće telo isUsableBackup izdvojeno je bez promene pravila u čisti project-validation.ts; store zadržava isti API, tip i sve migracije. Server pre novog cloud upisa poziva istu proveru, uz postojeće cloud limite; GET i sačuvani podaci nisu menjani. Worker pakuje samo čisti validator kroz već korišćeni esbuild 0.25.12 (sada direktna build zavisnost), bez store-a ili efekata. Nova sintetička regresija: 33 neispravna slučaja, uključujući mesec sa 0 dana i neispravnu/ugnežđenu korpu, vraćaju 400 bez upisa/promene revizije. Prolaze moderni/stari projekti, stari timeline bez kalendara, custom kalendar, stari Codex/desktop import, očuvanje nepoznatih polja, real client Save/reload i očuvan pending tekst pri odbijenom save-u pa uspešan Retry. Ista regresija prolazi i protiv zapakovanog Worker-a i dodata je CI-ju. Cloud-library, request-performance, rehydration, project-settings, story-calendar i app tsc prolaze; Sites build uspešan. Puni tsc ima samo postojeće examples/socket.io greške. Bez promene šeme, izgleda, migracija ili korisničkih podataka; već nečitljivi produkcijski snimci nisu pregledani niti automatski popravljani.

> **2026-11-18 — Dodatna zaštita teksta bez promene interfejsa:** reprodukovana i popravljena dva gubitka: zakasneli Reload library odgovor preko teksta unetog tokom čekanja i ponovno prijavljivanje istog naloga preko pending rukopisa. Reload proverava lokalnu kopiju i reviziju i posle odgovora; eksplicitni discard ne odbacuje kasnije kucanje. Reautentikacija istog naloga prvo čuva pending sadržaj postojećim CAS postupkom, a drugi nalog nikad ne prima taj tekst. Pravi sukob dva prozora zadržava obe verzije, bez automatskog prepisivanja. Regresije pokrivaju oba reload režima, prekid naloga, povratak i konkurentan rukopis; Cloud/request/RichEditor/ApplicationUpdates testovi i app TypeScript prolaze. Sites build prolazi, puni tsc samo poznate examples/socket.io greške. Browser QA sa 12 s odloženim odgovorom potvrđuje odbijanje stare kopije, očuvan nov tekst i isti tekst posle Save/reload. Bez UI/CSS, funkcionalnog redizajna, migracije ili izmene produkcijskog rukopisa. Pending tekst tokom mrežne greške ostaje u otvorenom prozoru; prisilno gašenje pre uspešnog čuvanja ostaje postojeće ograničenje.

> **2026-11-18 — Zahtevi, timeout i N+1:** uzorak produkcionih logova (12 account + 12 library zahteva, bez 5xx u dostupnom prozoru) pokazao je account 985–1012 ms i library 1446–1562 ms pri proveri na 4 s. Sveža autorizacija sada je jedan JOIN umesto pet upita; last_seen se ažurira najviše jednom u minutu, a inicijalizacija šeme samo jednom po DB binding-u (ne kešira se dozvola pristupa). Idle refresh koristi jedan authenticated revision zahtev umesto dva HTTP zahteva/11 SQL upita; pri istoj reviziji radi 2 SQL čitanja, bez R2/transporta rukopisa. Save otkazuje spor pozadinski refresh. API klijent ima 30 s rok za zaglavlje i telo, odnosno 60 s za demo/priloge; nema automatskog ponavljanja mutacija. Nečitljiv JSON ili nevažeća save revizija ne potvrđuje čuvanje i zadržava pending tekst. Import 1.000 pozivnica prebačen sa 1.005 na 3 SQL poziva, bez ponovnih upisa neizmenjenih redova i bez resetovanja suspension statusa; accounts_email_idx uklanja full scan korelisanih email lookup-a. Server-Timing i X-Katchamak-Request povezuju anonimne sporije/5xx trace zapise sa DB/R2 operacijama, bez SQL parametara/sadržaja. Sintetički replay pokriva zaglavljena zaglavlja/telo, 503, network failure, lažni 200 ACK, izgubljen ACK posle uspešnog upisa, CAS, otkazivanje refresh-a i Retry. Browser QA potvrđuje dva uzastopna neuspeha, očuvan tekst, uspešan Retry i isti tekst posle reload-a. Account/Cloud/demo/Gmail/folder/request testovi i app tsc prolaze; Sites build uspešan, puni tsc samo poznate examples/socket.io greške. Novi testovi dodati CI-ju. Produkcijski rukopis nije menjan; nema nove store šeme. Brojevi upita su iz izolovane SQLite/D1 simulacije, nisu tvrdnja o novoj produkcionoj latenciji.

> **2026-11-18 — Timeline: datumi isključivo iz forme, čistiji grafikoni:** uklonjeno pomeranje/razvlačenje događaja i perioda na osi; povlačenje praznog prostora menja samo viewport. Osa ima zaseban red po noti, uvučene podperiode, odvojene naslove/datume i tačnu dužinu raspona bez produžavanja zbog teksta; vidljive su granice roditelja i upozorenja za postojeća neslaganja. Forma odbija novi datum van roditeljskog perioda ili sužavanje perioda koje bi isključilo potomke, bez automatske izmene ijednog drugog datuma. Stari podaci nisu masovno prepisivani. Zaobljene kalendarske oznake, breadcrumb navigacija, opciono Include nested notes, stabilan opseg pri izboru događaja/prebacivanju prikaza. Calendar kreće od prvog događaja; Year/Month događaji su No exact day, bez izmišljenog dana. Cards ima funkcionalan izbor Title/Title+synopsis i kompaktnije kartice bez slike. Timeline Outline prikazuje datume/hronološki red, nema ručne strelice za redosled; status i izbor note ostaju sinhronizovani. Date-removal akcija iz kontekstnog menija kartice uklonjena; stil se spaja sa aktuelnim event podacima. Bez promene šeme/store migracije. Timeline read-only/context regresija, inspector/hierarchy/import, StoryCalendar, TimeSystem, status-sync i app TypeScript prolaze; Sites build uspešan, full tsc samo poznate examples/socket.io greške. Browser QA na sintetici potvrđuje native drag bez promene datuma, odbijanje 11. novembra van Fall perioda, ispravnu izmenu na 9. novembar u Calendar/Axis pa vraćanje početnog datuma, BCE/No exact day, Title+synopsis i kompaktnije kartice; screenshot sačuvan. Produkcijski rukopis/demo nisu menjani tokom QA.

> **2026-11-18 — Status iste note u svim prikazima:** Outline promena statusa sada izabere karticu kao aktivnu notu, pa desni inspector i donji Status prikazuju istu notu. Zadržava se trenutni Outline opseg dok se menjaju statusi, uključujući kartice podperioda i ostale tabove; eksplicitni izbor u stablu vraća normalnu navigaciju. Svi prikazi i dalje čitaju isti NoteNode.status; nema prepisivanja roditelja/braće niti migracije. Regresija preko stvarnog NotesSection proverava oba smera, No Status, svih sedam sekcija, List, roundtrip, ugnežđeni period i aktivni pane B. Timeline inspector/hierarchy, app TypeScript i Sites build prolaze; puni tsc ima samo poznate examples/socket.io greške. Browser QA na probnom projektu potvrđuje First Light kartica ↔ donji Status, nezavisan Dawn i očuvan Done posle cloud autosave/reload-a. Produkcijski sadržaj nije menjan.
> **2026-11-18 — Ugnežđeni Timeline:** Timeline koristi postojeće note stablo: Time Period (peščanik) može da sadrži druge periode i Events (grom) kroz više nivoa. Levi panel prikazuje datume i stabilan hronološki red bez prepisivanja sačuvane hijerarhije; desni inspector podešava tip, početak/kraj i preciznost Year/Month/Day/Time. Klik na period otvara sledeći nivo ose, klik na događaj zadržava roditeljski kontekst. Novi periodi nemaju izmišljene datume; kreiranje/preimenovanje kroz portalled meni zadržava novi izbor. Premeštanje stabla ne menja datume/tekst; ciklusi su blokirani, izlazak iz roditeljskog raspona daje upozorenje. Kalendarske oznake BCE/CE ostaju odvojene od narativnih perioda. Integer-minute opseg ±8e15 podržava test od 13.8 milijardi BCE, bez konverzije starih datuma; ograničen viewport i zasebna preciznost kraja. Store v31, nova prazna migracija, client/cloud/backup validacija. Import timeline u View options dodaje validirane note sa novim ID-jevima u postojeći projekat, bez zamene rukopisa/kalendara; različita kalendarska pravila i neispravan unos se atomski odbijaju. Nikolin test (12 perioda/64 događaja) ostaje privatan ulazni fajl, nije ugrađen u kod. Po poslednjoj instrukciji demo ide u Morrigan’s Ocean pod Demo — World History, ne u zaseban projekat. Clone tab ostaje odložen. Timeline hierarchy/inspector/import, StoryCalendar, TimeSystem, Cloud library, note-tree keyboard, workspace-tabs i app TypeScript prolaze; full tsc ima samo poznate examples/socket.io greške. Sites build prolazi. Browser QA potvrđuje četvrti nivo, sinhronizaciju stabla/ose/inspectora, promenu datuma i čuvanje posle reload-a, kao i append-only file import; produkcijski projekat je izvezen pre dodavanja demo sadržaja.
> **2026-11-17 — Add Era forma u podesavanjima:** TimeEras Add era otvara poseban AddEraDialog, naziv i abbreviation u istom redu, square preset paleta sa check indikatorom, Reset to default, Cancel/Save era. Koristi postojecih 10 boja bez custom color kontrola. Unos je privremeni draft: otvaranje/Cancel ne menja kalendar, obavezni trim name/abbr, limit32 i granica startYear; Save dodaje tacno jednu eru bez submit-a parent settings forme. Pocetna godina prati prethodno pravilo +100 i ostaje izmenjiva u listi. Opciona era.color se cuva/validira hex u client/server/backup, prikazuje u era traci i postojecem colour pickeru; default #8b949e za stare ere, store v30 bez promene datuma. AddEraDialog regresija, TimeSystem/StoryCalendar/Cloud (authenticated colour roundtrip)/app TypeScript/Sites build prolaze; puni tsc samo poznate examples/socket.io greske. Browser sinteticki potvrdio nested dialog, Save era pa Save settings i reload Third Age/TA/orange; screenshot proveren. Produkcijski podaci nisu menjani.

> **2026-11-17 — Dopuna prve linije za vec sacuvane note:** read-only pregled stvarne Suspect List potvrdio root tekst Suspect + div Motive/Alibi/Secrets/Lies/prazan div, koji v309 typed-only normalizacija nije popravljala pri otvaranju. RichEditor sada wrapRootParagraphs primenjuje i posle sanitizovanog ucitavanja i jednom salje normalizovan HTML na cuvanje, bez ponovnog save loopa; cuva postojeci tekst, div blokove i zavrsni prazan red. Continuous isto normalizuje prikaz ref callbackom bez izmene podataka. Regresija u svim tabovima koristi identican legacy HTML, ocekuje prvu p i ocuvan ostatak i samo jedan callback; Continuous test cuva originalni store. RichEditor/Continuous/note-links/app TypeScript/Sites build prolaze, puni tsc samo poznate examples/socket.io greske. Browser sinteticki Planning/stacked/page-gap0.5 primer potvrdjuje 32px razmak svih pet redova, 8px marginu, ocuvan blank div i autosave/reload normalized HTML. Screenshot proveren; stvarna nota samo procitana, nije menjana tokom QA.

> **2026-11-17 — Jednak razmak od prvog pasusa:** Chromium pocetni unos u prazan contentEditable ostavlja kao root inline tekst, pa Format paragraph spacing nije zahvatao prvi red. wrapRootParagraphs posle nekompozitnog typed inputa obmotava samo direktne inline nizove u p, cuva postojece blokove/blank line break i selekciju (ukljucujuci root granice). Nema prepisivanja svih dokumenata pri otvaranju, niti promene podesene velicine razmaka; prazni dokument ostaje prazan do unosa, paste/history tokovi se ne normalizuju. RichEditor regresija u svim tabovima proverava prvi unos kao p, isti tekst/caret i Undo u prazno/Redo, uz postojece liste/dividere; EditorHistory/PageFormat/app TypeScript/Sites build prolaze, puni tsc samo poznate examples/socket.io greske. Native browser unos Suspect/Enter/Motive/Enter/Alibi/Enter/Secrets/Enter/Lies daje pet p sa jednakim 8px marginama i 32px top razmakom, ocuvano posle autosave/reload; screenshot proveren. Bez migracije i izmene produkcijskog teksta.

> **2026-11-17 — H1-H6 podrazumevano orange:** zajednicki .kachamak-editor heading stil koristi #f0883e iz postojece palete umesto inherit, bez important da korisnicki inline izbor ostane prioritet. Vazi za tekst naslova u svim zajednickim editorima/Continuous; nije prepisivan sadrzaj nota niti njihove title kontrole. App TypeScript/Sites build prolaze, puni tsc samo poznate examples/socket.io greske. Sinteticki browser izmerio svih sest nivoa rgb(240,136,62), postojeci zeleni naslov ostao zelen, H6 kroz Text colour promenjen u blue i ocuvan posle autosave/reload; ostali naslovi ostali orange a body normalan. Screenshot proveren. Bez migracije/produkcijskih izmena podataka.

> **2026-11-17 — Poslednja tura ikonica:** dodato 16 novih jednobojnih oblika Phone, Playing card, Alien/Race, Radioactive, Dimension, Ring, Rocket, Safe, Signpost, Surveillance camera, Target, Television, Time period, Virus, Warning, Weather. Duplikati postojecih package/cube/gift, world/map/sun/building, person, scroll/book, anchor/idea, sword/skull/magic i kolor flag/sphere/die varijante nisu dodavani. Ukupno 107 ikonica; browser izmerio sve vidljive bez skrola (575x493) u postojecem prosirenom pickeru, Playing card izbor sacuvan autosave/reload. Sve koristi currentColor i postojece kljuceve bez migracije. App TypeScript/Sites build prolaze, puni tsc samo poznate examples/socket.io greske. Screenshot proveren; produkcijski rukopis nije menjan.

> **2026-11-17 — Druga tura ikonica i siri picker:** dodato 15 novih motiva Hammer, Handcuffs, Image gallery, Life preserver, List, Magic item, Magic staff, Medal, Merchant, Monster, Music, Equipment, Vehicle, Object collection, Omega. Jedan hammer/list oblik; vec postojece helmet/home/person/key/map/book i kolor varijante preskocene. Sve koristi currentColor i postojecu paletu. NoteTree i Timeline icon popover prosireni do 36rem uz viewport/available-height ogranicenje, 12 kolona na sm+, 8 na uskom ekranu; uklonjen zaseban mali grid scroll/fiksna sirina celija. Browser potvrdio svih 91 dugmadi potpuno vidljivih na 1280x720, bez horizontalnog/vertikalnog scrolla popovera (575x457), Monster selection sacuvan posle autosave/reload, screenshot proveren. App TypeScript/Sites build prolaze, puni tsc samo poznate examples/socket.io greske. Bez promene sheme/produkcijskog rukopisa.

> **2026-11-17 — Prosiren katalog ikonica:** dodato 25 nedostajucih jednobojnih motiva iz referenci: Airship, Ammunition, Pawn, Potion, Sphere, Bomb, Brick wall, Certificate, Checkered flag, Class, Coins, Cube, Cubes, Question, Deity, Die, Domain, Encounter, Lightning, Gauntlet, Gift, Helmet, Sword, Hat, Gun. Postojece zastave/duh/vatra/pero/kalendar/people/government/star/sphere kolor varijante nisu duplirane. Lucide i mali createLucideIcon SVG motivi koriste currentColor; postojece note ID/icon kljucevi i izbor boja ostaju. App TypeScript prolazi, puni tsc samo poznate examples/socket.io greske. Browser potvrdio nove oblike u pickeru, izbor Airship i ocuvanje posle autosave/reload; screenshot proveren. Bez promene sheme i produkcijskog rukopisa.

> **2026-11-17 — Spelling pamti poslednji izbor:** editorSpellCheck ulazi u authenticated cloud snapshot kao opcioni editorAppearance.spellCheck, automatski se snima i vraca pri initialize/refresh/reload i CAS reconciliation. True/false validira isti client/server validator; starije biblioteke bez polja zadrzavaju default true. Store v29 migracija cuva postojeci bool i popunjava nedostajuci; prethodne migracije neizmenjene. Cloud test potvrdjuje false persistence, on/off reopening, preference conflict i odbijanje string vrednosti; Page Format/app TypeScript/Sites build prolaze, puni tsc samo poznate examples/socket.io greske. Sinteticki browser potvrdio off posle reload, potom on i novi reload uz aria-pressed true; screenshot sacuvan. Produkcijski podaci nisu menjani.

> **2026-11-17 — Jednostavniji Automatic link detection:** uklonjena cetiri masovna/duplirana dugmeta (Create all instances, Ignore all instances, Accept all further links, Abandon further links) i tekst precica/uputstva. Ostaju Create link, Ignore link i Decide later; UI odluke uvek vaze samo za tekucu pojavu. Kandidat prikazuje svoju sacuvanu ikonicu i boju; fallback prati note kind/event. Radio je sr-only radi pristupacnog izbora i tastature, a izabrana kartica ima amber okvir. Regresija potvrdjuje tacno tri akcije, ikonicu, odsustvo uputstva, strelice/Enter/Esc i sve prethodne Save/failure tokove. App TypeScript/Sites build prolaze, puni tsc samo poznate examples/socket.io greske. Sinteticki browser potvrdjuje Enter prelaz Morrigan na Declan, njegovu sun ikonu i fokus Ignore strelicom; screenshot sacuvan. Produkcijski rukopis nije menjan.

> **2026-11-17 — Jednostavnija dugmad panela:** uklonjeno Add note dugme pored Search iz NoteTree zaglavlja u svim tabovima; postojece kreiranje kroz context meni ostaje. Prazno stablo sada upucuje na desni klik. AddDetailsBlock prikazuje samo Plus uz aria-label/title Add block i isti meni za vracanje blokova. App TypeScript/Sites build prolaze, puni tsc samo poznate examples/socket.io greske. Sinteticki browser potvrdio odsustvo Add note, plus bez vidljivog teksta i otvaranje/zatvaranje menija; screenshot sacuvan. Bez promena podataka.

> **2026-11-17 — Grupisani linkovi na dnu dokumenta:** lista sada prikazuje samo postojece povezane note, jednom po target ID-u, po stvarnim roditeljskim grupama i abecedi. Koristi boju i aktuelni naslov note; ukljucuje prihvacene LinkChoice i rucne inline anchor veze, iskljucuje skip/missing. Razliciti istoimeni ID-jevi ostaju zasebni. Brojac prikazuje broj jedinstvenih povezanih nota; klik otvara NotePreview bez izmene rukopisa. Test link-footer pokriva ponavljanja, grupe, sortiranje, inline veze, skip/missing, istoimene ciljeve i preview; knowledge/note-links/app TypeScript/Sites build prolaze. Puni tsc samo poznate examples/socket.io greske. Sinteticki browser prikaz i klik Morrigan provereni; produkcijski tekst nije menjan.

> **2026-11-17 — Svaki rucni Save pokrece svez link pregled:** prepareLinkReview na pocetku nove sesije uklanja stare null/skip odluke i odluke sa nestalim target ID-jem, cuvajuci vazeca odobrena povezivanja i posle rename-a. Preskakanje vazi za tekuci pregled, ne blokira sledeci Save; dopisani tekst ponovo se pretrazuje. Postojeci ispravni anchor linkovi se ne diraju; #note anchor sa nedostupnim ID-jem se odmotava uz ocuvan tekst/unutrasnji markup i ulazi u novi scan. Nema automatskog preusmeravanja istoimenih ciljeva. DOM text-node koordinate cuvaju sve validne odluke i izmedju vise popravljenih anchor-a; stanje se priprema pre cloud upisa, dok pregled ostaje nezavisan od mreze. Pregled/toast prijavljuju broj uklonjenih nedostupnih veza. Bez nove trajne sheme; stari skip zapisi se ciste tek pri Save-u otvorene note. Link-review/AutoLinkReview regresije pokrivaju repeat Save, nove recenice, old skip, invalid IDs, vise broken anchor-a, stabilne okolne veze, ambigvitet, persistence i slow/failing save. Note-links/Cloud library/app TypeScript i Sites build prolaze, puni tsc samo prethodne examples/socket.io greske. Browser sinteticki potvrdjuje obnovu preskocene Morrigan, repair Data Ocean ID-a, ocuvan manual anchor/strong, jedan novi predlog posle dopisivanja, reoffer posle Ignore, zatim save/reload svih vazecih veza; screenshot proveren. Produkcijski rukopis nije menjan.

> **2026-11-17 — Clear formatting uklanja tekstualne linkove:** utvrdjeno read-only pregledom da problem Data Ocean predstavlja anchor sa neispravnim note ID-em. Chromium removeFormat cuva anchor, pa Clear sada eksplicitno odmotava samo linkove dodirnute selekcijom, odnosno samo anchor pod kursorom ako nema selekcije. Cuvaju se tekst, ostale veze, pozicija selekcije i jedan Undo korak; quote ponašanje ostaje. Ne menja automatske LinkChoice odluke niti druge pojave istog naziva. Editor-formatting regresija sada zahteva unlink uz ocuvan tekst, partial selection, caret i tacan Undo, te ocuvanje susednog linka; RichEditor, Page Format, Continuous, app TypeScript/Sites build prolaze. Puni tsc samo prethodne examples/socket.io greske. Browser stvarna toolbar ikona potvrduje caret clear, Undo, selekciju Data Ocean, save/reload bez neispravnog anchor-a i ocuvan Keep link; screenshot proveren. Produkcijski rukopis nije menjan.

> **2026-11-17 — Codex pretraga po pocetku naziva:** title filter sada koristi startsWith umesto includes: Bl prikazuje samo nazive koji pocinju tim slovima, Blo dalje suzava. Zadrzani case-insensitive/Unicode/trim i reset praznim unosom. Regresija proverava Blackpool/Bloodline/Blue Gate i iskljucuje A Black Stone/Table, plus sledece slovo; Knowledge i app TypeScript/build prolaze, puni tsc samo prethodne examples/socket.io greske. Browser potvrda Bl i Blo, screenshot proveren. Bez promene podataka.

> **2026-11-17 — Codex picker pretrazuje samo naziv:** CodexNotePicker koristi searchNoteTitles umesto opste title/body/aliases/path pretrage. Delimicni naziv, velika/mala slova, trim i ekvivalentni Unicode se podrzavaju; postojece iskljucivanje trenutne/povezanih nota, grupe i redosled ostaju. Prazne grupe nestaju, prazno polje vraca sve dostupne note. Knowledge regresija pokriva ime, body-only, alias-only, parent-path i Unicode; Details i app TypeScript prolaze. Puni tsc samo prethodne examples/socket.io greske. Preuzete najnovije origin/main izmene fontova bez prepisivanja. Browser sinteticki vale daje samo Ada Vale, iskljucuje Unrelated sa tim body/alias tekstom, unknown daje prazan rezultat, reset vraca sve; screenshot proveren. Sites build prolazi. Bez promene sheme/rukopisa.

> **2026-11-17 — Fontovi za pisanje (zavrseno):** Umeren izbor od 12 fontova; postojecih sest plus Arial, Calibri, Cambria, Palatino Linotype, EB Garamond i Literata. Toolbar i Format dele PAGE_FONTS sa inline i cloud validatorom. EB Garamond/Literata su self-hosted WOFF2 (OFL licence), normal/italic, Latin/Latin-ext/Cyrillic/Cyrillic-ext, bez spoljnog font servisa. Bez promene sheme ili rukopisa. Page-format proverava svih 12 kroz primenu na selekciju, nepromenjen tekst, cuvanje HTML-a, prihvatanje appearance-a i Undo. Cloud-library, app tsc i Sites build prolaze; puni tsc samo prethodne examples/socket.io greske. Browser lokalne sinteticke note potvrdjuje svih sest novih izbora i citljiv prikaz latinice/cirilice; screenshot proveren.

> **2026-11-17 — Backups & Export stalno otvoren:** details/summary zamenjeni obicnim section/h2, pa su Export manuscript, Export JSON backup i Import into library uvek prikazani. Nema strelice ni collapse interakcije; akcije nepromenjene. App TypeScript i Sites build prolaze, puni tsc samo prethodne examples/socket.io greske. Browser potvrdjuje sva tri dugmeta odmah i posle klika na naslov, bez details elementa; screenshot proveren. Bez promene sheme/podataka.

> **2026-11-17 — Kraci Settings tekst:** naslov Metadata promenjen u tacno Meta (bez uppercase transformacije); uklonjeni samo opis ispod tog naslova i opis ispod Cover. Postojeca polja, upload i akcije ostaju nepromenjeni. App TypeScript i Sites build prolaze; puni tsc samo prethodne examples/socket.io greske. Browser Settings potvrdjuje Meta i odsustvo oba opisa, screenshot proveren. Bez promene podataka.

> **2026-11-17 — Tastatura u Automatic link detection:** Up/Down ciklicno prolaze kroz ciljeve ili omogucene akcije, Left vraca fokus na ciljeve, Right prelazi na akcije, Enter na izabranom cilju pravi njegov pojedinacni link (dugmad zadrzavaju nativni Enter), Escape zatvara bez odluke o preostalim linkovima. Tab ostaje nativan. Pocetni fokus je Create link za jedan cilj, odnosno prvi radio bez automatskog izbora za vise istoimenih kandidata; sledeca stavka cuva dostupnu tekucu akciju ili vraca fokus na ciljeve ako Create postane disabled. Vidljivi focus ring, preskakanje disabled dugmadi i zastita od drzanog Enter-a; kombinacije s modifikatorima i IME nisu preuzete. Lokalni odziv i cloud save loop nepromenjeni. Auto-link-review regresija pokriva pocetni fokus, ambigvitet, Up/Down wrap, Left/Right, preskakanje disabled, Enter sa tacnim target ID i Escape uz prethodne slow-save/retry provere. App TypeScript/Sites build prolaze, puni tsc samo prethodne examples/socket.io greske. Browser proverava stvarne tastere, promenu cilja, Enter akcije, reset na sledeci ambigvitet i Escape/reopen sa istim preostalim brojem; screenshot proveren. Bez promene sheme ili produkcijskog rukopisa.

> **2026-11-17 — Logo/Home, Search i Mentions:** uklonjena posebna Home ikonica iz workspace navigation reda; postojeci logo/naziv je pristupacno dugme sa istim closeNovel povratkom u biblioteku. Search pocinje na levom rubu reda i ima placeholder/aria-label tacno Search, bez tacke; Ctrl+Shift+F koristi novi naziv. Povratak na prethodnu notu ostaje desno od pretrage. Mentions vise nema Referenced by naslov, filter ni njegov query state; reference ostaju grupisane po tabovima, a uz svaku grupu je mali broj njenih izvornih nota kao na referenci. Bez promene veza, indeksa ili sheme. Details/Knowledge testovi i app TypeScript/Sites build prolaze, puni tsc samo prethodne examples/socket.io greske. Browser sinteticki proverava Search, shortcut, rezultat sa istim nazivom u vise tabova, Binder 2 / Research 1, uklonjene kontrole i stvarni povratak u Library preko logotipa; screenshot proveren. Produkcijski rukopisi nisu menjani.

> **2026-11-17 — Vidljiv cilj u donjem brojacu:** kad otvorena nota ima aktivan Document Target, footer sada prikazuje trenutni broj/cilj i jedinicu (npr. 595/5,000 words), koristeci isti glavni tekst kao progress. Prosirena raspoloziva sirina da odnos ne bude skracen na staru sirinu brojaca. Bez cilja ostaje prethodni broj, a Continuous zadrzava zbir svog prikaza. Browser sintetickih 595 reci i dodatnog Synopsis teksta potvrdjuje tacan prikaz 595/5,000 words i citljiv raspored; screenshot proveren. Document-target/Continuous testovi, app TypeScript i Sites build prolaze; puni tsc samo prethodne examples/socket.io greske. Bez promene sheme ili produkcijskih podataka.

> **2026-11-17 — Document Target:** postojeca target ikona u dnu radne povrsine sada otvara dijalog sa ciljem u Words/Characters, Minimum target, Overrun allowance, Show overrun, Show allowance in progress bar i Show target notifications, te OK. Ciljevi pripadaju pojedinacnoj noti na svakom tabu; meri se samo glavni tekst, bez Synopsis/Notes i podnota. Ispod ikonice je live progress; allowance po izboru prosiruje skalu, overrun se prikazuje u tooltipu/dijalogu. Obavestenja samo pri prelasku minimum/cilj/allowance granice iste note, bez laznih obavestenja na ucitavanje/promenu podesavanja. Zatvaranje bez OK odbacuje draft, navigacija zatvara prethodni dijalog, postavljeni 0 iskljucuje cilj. Opciono NoteNode.documentTarget, store v28 bez izmene starih migracija; client/update/import i cloud validiraju cele nenegativne granice, jedinicu i booleane. Novi test pokriva racun, pragove, validaciju, izolaciju, backup/cloud i v28 migraciju, OK/cancel/navigaciju. Authenticated cloud test eksplicitno potvrduje save/reload cilja; Continuous i app TypeScript prolaze, puni tsc samo prethodne examples/socket.io greske. Browser sinteticka nota potvrduje 8/10 do 10/10 obavestenje, 12/10 overrun +2, nezavisni cilj druge note i reload svih opcija; screenshot proveren. Sites build prolazi. Produkcijski rukopisi nisu menjani.

> **2026-11-17 — Manji image preview:** pregled ogranicen na 80% sirine/visine prozora i najvise 960x800 CSS px, uz ocuvane proporcije. Ne popunjava gotovo ceo ekran na velikim monitorima. Postojeci note-image test i app TypeScript prolaze; puni tsc samo prethodne examples/socket.io greske. Browser portret na 1280x720 je 383x574 umesto 448x672; screenshot proveren. Bez promene podataka.

> **2026-11-17 — Uvecani prikaz note slike:** klik ili Enter/Space na slici u desnom Details panelu otvara Radix modal preko zatamnjene radne povrsine. Dimenzije se racunaju prema stvarnom odnosu stranica i dostupnom viewportu, bez odsecanja; portret i landscape koriste raspolozivu visinu/sirinu. Escape, X i klik van slike zatvaraju pregled, fokus se vraca na sliku. Hover Upload/Paste/Remove ostaju odvojene akcije, bez nenamernog otvaranja; promena note/projekta zatvara prethodni pregled. Ne menja podatke, kompresiju niti shemu. Note-image regresija pokriva otvaranje/zatvaranje, accessible naslov, isti izvor slike, nepromenjene podatke i navigaciju uz postojece upload/paste/remove provere; Details blocks i app TypeScript prolaze. Puni tsc ima samo prethodne examples/socket.io greske. Browser sinteticki portret/landscape potvrdjuje proporcije, Escape, X, klik van slike, Enter i povratak fokusa; screenshot sacuvan. Sites build prolazi. Produkcijski rukopisi nisu menjani.

> **2026-11-17 — Odziv rucnog Save-a:** Ctrl+S i disketica odmah prikazuju Saving i spinner pre serijalizacije. Lokalni pregled linkova se priprema paralelno sa cloud upisom, bez cekanja mreze; dugmad pregleda ostaju dostupna. Ponovljeni zahtevi za istu notu se objedinjuju, aktivni pregled se cuva, promena note tokom pripreme ne otvara zastareli pregled. Saved se prikazuje tek posle stvarnog uspeha; neuspeh ostavlja lokalni tekst i odluke za retry. Nema promene cloud CAS/protokola niti trajne sheme. Auto-link-review test pokriva blokiran upis, ponovljeni Save, brze odluke, failure/retry i promenu note; cloud-library, page-format i app TypeScript prolaze. Puni tsc ima samo prethodne examples/socket.io greske. Browser na sintetickom projektu sa 200 poglavlja i POST kasnjenjem 4s potvrdjuje trenutni odziv oba nacina, aktivan pregled tokom upisa i saved stanje posle potvrde servera; screenshot sacuvan. Sites build prolazi; produkcijski rukopisi nisu menjani.

> **2026-11-17 — Prevlačenje workspace tabova:** Binder/Codex/opcione sekcije/Timeline i otvoreni note/folder tabovi sada koriste postojeci dnd-kit horizontalni sortable. Cela oznaka taba je rucica, uz prag 5px za razliku izmedju klika i draga; samo drop menja store, ne svako pomeranje. Klik/Enter i desni context menu ostaju, Space + Left/Right + Space pomera tastaturom, Escape otkazuje. Drag ne menja aktivni tab, otvorenu notu niti sadrzaj editora. Plus, Format, Focus i Trash ostaju fiksne akcije. Opciono Novel.tabOrder cuva kljuceve po projektu kroz cloud/JSON, pamti mesta zatvorenih/sakrivenih tabova i koristi aktuelne naslove pri rename-u; novi/nepoznati/stari tabovi bez reda imaju kompatibilan fallback. Store v27 sa novom praznom migracionom granom, client/import i server validacija duplikata/neispravnih kljuceva; project-id guard i DndContext reset sprecavaju kasni drop u drugi projekat. Nova workspace-tabs regresija proverava defaults, folder/Timeline/sekcije, nepromenjene sections/selekciju, close/reopen, rename, izolaciju, roundtrip, invalid values i migraciju; cloud-library ima stvarni authenticated save/reload reda, Continuous i app TypeScript prolaze. Puni tsc samo prethodne dozvoljene examples/socket.io greske. Browser pravi pointer drag Codex udesno i World ulevo, keyboard Timeline, Escape cancel, Enter navigaciju i postojeci desni meni; aktivni Binder/Chapter 0 ostaju tokom draga, reload cuva novi red. Screenshot proveren. Sites build prolazi; bez izmene rukopisa.

> **2026-11-17 — Dvoklik bez okolnog razmaka:** zajednicki trimWordSelection obrezuje samo vodeci/zavrsni whitespace nativne word selekcije posle obicnog dvoklika. Ne prepisuje tekst/HTML, ne dodaje input/save ili Undo korak i ne menja apostrofe; radi preko granica inline tekstualnih cvorova, cuva smer selekcije i ne zahvata drugi editor. RichEditor pokriva sve tabove/Split i Info editore, Continuous koristi istu obradu na svom read-only tekstu. Shift/Ctrl/Meta/Alt dvoklik i selekcija samo belina ostaju nativni. Nova regresija pokriva razmake, NBSP, obican/zakrivljeni apostrof, inline bold granice, smer, izolaciju i React event bez onChange; rich-editor, Continuous, app TypeScript i Sites build prolaze. Puni tsc samo prethodne dozvoljene examples/socket.io greske. Browser pravi dvoklik daje tacno 6 znakova Ogma apostrof s, bez razmaka, za oba apostrofa; HTML nepromenjen, zamena sa Nuada cuva razmak ispred fighting, Undo vraca original; isto u Continuous. Screenshot selekcije proveren. Bez promene sheme ili produkcijskog rukopisa.

> **2026-11-17 — Quote toggle i Clear formatting:** Quote ikona sada koristi sacuvanu selekciju i zaista ukljucuje/iskljucuje citat, sa aria-pressed stanjem. Uklanjanje deli vise-pasusni blockquote na zadrzane delove i obicne izabrane pasuse, uz ocuvanje susednog teksta, inline markupa i linkova. Clear formatting radi nad oznacenim tekstom ili tekucim pasusom kada je samo kursor: uklanja inline formatiranje, stil bloka i quote/heading omotac, uz ocuvanje teksta i ciljeva veza. Native input/beforeinput tokom komande se grupisu u jedan cist upis/Undo; privremeni markeri se nikad ne cuvaju. Pozicija selekcije se vraca tekstualnim koordinatama jer Chromium pri formatBlock pomera bookmark granice van novog citata; neposredni drugi klik sada prepoznaje isti quote. Read-only guard ostaje. Blockquote je uvucen 1.5em, italic, iste boje kao okolni tekst, sa 1.25em vertikalnim razmakom i bez leve linije u obe teme. Nova editor-formatting regresija pokriva direct/multi-paragraph citate, ponovljeni toggle, granice selekcije, caret, linkove, native event batching, jedan Undo i read-only; rich-editor/page-format/Continuous i app TypeScript prolaze. Puni tsc samo ranije dozvoljene examples/socket.io greske. Browser potvrdjuje Quote on/off/on/off, aktivnu ikonu, Clear bez quote/bold uz sacuvan href, Undo/Redo, save/reload i vizuelni border 0 / italic / 30px inset na 20px fontu. Screenshot proveren. Sites build prolazi; bez promene sheme ili produkcijskog rukopisa.

> **2026-11-17 — Stacked lenjir:** sirina lenjira u Stacked prikazu racuna unutrasnju sirinu stranice (izabrana sirina umanjena za padding i ivice), da nula ostane uz tekst. Centered/Fit izgled nepromenjen; CSS korekcija uz Format/Focus.

> **2026-11-17 — Format strane i Focus:** levo od Trash dodati Format i Focus. Format ima samo Typography (font, cetiri velicine/proreda/uvlacenja/razmaka, Chicago izuzeci, pet sirina, Left/Justify, Line/Dots/Asterisks/Space) i Page (Centered, Fit content = puna raspoloziva sirina, Stacked = zasebne stranice, Colorize annotations). Zajednicki PageSurface/ruler/CSS pokriva Write, oba Split editora i read-only Continuous; podrazumevani paragraphGap=null cuva prethodne razmake dok korisnik ne izabere preset. Page defaults ne prepisuju HTML, a lokalni inline stilovi ostaju izuzeci. Font/size/line spacing u text toolbaru sada formatiraju samo oznacene tekstualne listove, cuvaju blokove/linkove/bold i koriste postojeci Undo; ponovljene izmene koriste isti span. Focus samo sakriva header/panele/toolbar/ruler/outline/footer CSS-om, bez unmount-a editora ili promene panel prefs; cuva kursor, odmah omogucava pisanje, Esc/Exit focus vracaju UI. Store v26 dodaje pageFormat sa novom migracijom bez menjanja starih grana; opcioni editorAppearance snapshot se cuva po autentifikovanom nalogu, validira zajednickim validatorom i ukljucen je u Sites Worker/runtime hash. CAS reconciler cuva pending appearance izmene kada druga strana menja samo navigaciju, bez prepisivanja razlicitih rukopisa. Provere: page-format (granice selekcije, markup, Undo, bez promene defaulta/rukopisa, migracija, Focus identitet/fokus/paneli), cloud-library (roundtrip, validacija, novija revizija, izolacija), rich-editor, note-links, auto-link-review, continuous, outline i app TypeScript prolaze; Sites build prolazi. Puni tsc samo prethodne dozvoljene examples/socket.io greske. Browser sinteticki: Alpha 24px/Georgia/48px samo u selekciji naspram ostalog 16px/Segoe/24px; Undo vraca originalni HTML; ceo dokument 18px/Georgia/36px kroz Format, Chicago 0/27px, sirine 576/1233px, svi razdelnici, boje anotacija, iste prefs posle reload-a, Split/Continuous i Focus pisanje/Undo/Escape. Screenshot Format i Focus proveren. Produkcijski rukopisi nisu menjani.

> **2026-11-17 — Diskretan hover Outline:** stalna otvorena kolona zamenjena je trakom od 36px sa kratkim crticama za naslove; aktivna crtica je naglasena. Hover otvara plutajuci meni u postojecoj popover paleti, sa naslovom note i uvucenim podnaslovima; ne pomera niti suzava dokument pri otvaranju. Napustanje, Escape i promena dokumenta zatvaraju meni; tastaturni fokus i klik takodje omogucavaju pristup. Postojeca live H1-H6 detekcija, navigacija na tacno pojavljivanje i aktivni Split scope ostaju. Observer ostaje aktivan dok su vidljive samo crtice. Outline/Continuous regresije, app TypeScript i Sites build prolaze; puni tsc samo prethodne dozvoljene examples/socket.io greske. Browser potvrdjuje odsustvo naslova van hovera, sirinu 36px u oba stanja, prelazak u meni i klik, zatvaranje pri odlasku na tekst i promenu note. Screenshot oba stanja proveren; bez promene sheme ili rukopisa.

> **2026-11-17 — Pregled naslova dokumenta:** izmedju levog stabla i radnog teksta dodat je sklopiv Outline sa nazivom note, H1-H6 hijerarhijom i klikom za skok na tacno pojavljivanje. Zajednicki NotesSection pokriva sve tabove, Write, aktivnu Split povrsinu i Continuous prikaz; Grid/List/Timeline ostaju bez dodatne kolone. Prati izmene naslova iz rendered DOM-a, bez ID injekcije, prepisivanja HTML-a ili skeniranja projekta tokom obicnog pisanja. Skrivanje je lokalno UI stanje, bez nove sheme. Test pokriva podnaslove, istoimene ciljeve, rename/dodavanje/uklanjanje, promenu note/povrsine i hide/show; Continuous regresija i app TypeScript prolaze. Sites produkcijski build prolazi. Puni tsc ima prethodne dozvoljene examples/socket.io greske; podrazumevani desktop build kompajlira, ali postojeci privacy guard hvata raniji naziv funkcije publishMorriganDemo (ne sadrzaj rukopisa), nevezano za ovu izmenu. Browser sinteticki Binder/Codex potvrduje unos uz live outline, navigaciju, skrivanje, Split A/B i Continuous; screenshot proveren. Produkcijski rukopisi nisu menjani.

> **2026-11-17 — Automatska visina Aliases polja:** textarea koristi rows=1, field-sizing:content, fiksnu punu sirinu roditelja i resize:none/overflow:hidden. Visina prati broj i prelamanje redova, a posle brisanja se smanjuje; nema rucne rucice niti zaostale visine. Autosave/sort logika i podaci nepromenjeni. Details regresija, app TypeScript/build prolaze; puni tsc samo prethodni dozvoljeni examples/socket.io. Browser meri stalnih 264px sirine, oko 33px za jedan red i 65px za tri reda/dug prelomljen unos, bez scroll overflowa; brisanje vraca 33px. Screenshot proveren.

> **2026-11-17 — Automatski abecedni Codex linkovi:** groupLinkedNotes sortira samo sopstvene prikazne entries unutar svake grupe po aktuelnom naslovu, preko jednog Intl.Collator-a (case-insensitive, prirodni brojevi). Redosled grupa, izabrani ID-evi, veze i note tree se ne menjaju. Postojece/nove veze i preimenovani ciljevi automatski dobijaju odgovarajuce mesto. Knowledge regresija pokriva vise grupa, obrnuti izbor, razlicita slova/brojeve, rename i nepromenjen izvor; Details, app TypeScript/build prolaze, puni tsc samo prethodni dozvoljeni examples/socket.io. Browser Characters/Locations sa namerno izmesanim izborom i ponovno dodavanje Ada Vale potvrduju A-Z prikaz. Bez promene sheme/rukopisa.

> **2026-11-17 — Boje nativnih toolbar menija:** Text style/Font/Font size/Line spacing sada imaju color-scheme:dark i eksplicitne option background/foreground iz app popover palete. Light tema koristi color-scheme:light. Izmena je samo CSS, bez zamene kontrola ili promene formatiranja/selektovanja. Browser otvara Text style i computed-style potvrduje istu tamnu pozadinu/svetao tekst za opcije sva cetiri menija; sistemski popup nije vidljiv u browser screenshot-u. App TypeScript/build prolaze; puni tsc samo prethodne dozvoljene examples/socket.io greske. Bez izmene podataka.

> **2026-11-17 — Codex akcija u zaglavlju:** zasebno + Codex dugme uklonjeno iz tela; isti CodexNotePicker sada je samo pristupacna + ikona neposredno uz gornji naslov kroz DetailsBlock headerAction. Plus je odvojen od collapse/drag kontrola i dostupan i u skupljenom bloku. Linkovi imenovanih grupa uvuceni su 12px, dok nazivi grupa ostaju levo; boje/link/remove logika nepromenjeni. Details regresija, app TypeScript/build prolaze; puni tsc samo prethodne dozvoljene examples/socket.io greske. Browser potvrduje Characters/Locations indent, jedan header plus, dodavanje Declan linka bez collapse-a i picker dok je blok skupljen. Bez promene sheme/rukopisa.

> **2026-11-17 — Ujednaceni razmaci buleta:** pregled Nuada liste potvrdio je inline tekst u prvoj stavci i p margin-bottom:1em u sledecim stavkama. Zajednicki .kachamak-editor CSS sada namece margin-block/padding-block 0 i nasledjeni line-height za li i njegove p/div omotace, ukljucujuci numerisane i ugnjezdene liste. Ne prepisuje HTML niti tekst; horizontalno uvucenje i pasusi van lista ostaju. Browser sinteticka lista sa inline marginama/paddingom/proredom meri tri reda po 24px i nulte vertikalne margine u Write i Continuous; obican pasus zadrzava 16px, podlista 24px indent. App TypeScript/build prolaze, puni tsc samo prethodne dozvoljene examples/socket.io greske; screenshot proveren.

> **2026-11-17 — Ista --- prečica u svim tabovima:** zajednicki RichEditor sada prepoznaje samostalan marker i u list item-u i u mekom redu (Shift+Enter/pre-wrap/br), umesto oslanjanja na ceo p/div tekst. Marker izlazi iz liste uz ocuvanje prethodnih/sledećih stavki i OL numeracije; browser P/list wrapper se deli u validne blokove. Enter je fallback za vec unet marker/browser input varijante; paste/Undo ne pokrecu spontanu konverziju. Kod, naslovi i crtice unutar recenice ostaju literalni po postojecim pravilima. Divider/history/RichEditor testovi prolaze, ukljucujuci typed input, Enter i Undo u svih sedam SECTION_KEYS; app TypeScript/build cisti, puni tsc samo prethodni dozvoljeni examples/socket.io. Browser Codex lista i Research Shift+Enter daju jednu liniju, pisanje posle nje i cloud/reload roundtrip bez gubitka okolnog teksta. Bez promene sheme ili postojecih rukopisa.

> **2026-11-17 — Redosled i skupljanje Details blokova:** Image/Aliases/Codex se pomeraju hover/focus rucicom preko postojeceg dnd-kit; tastatura Space + strelice + Space takodje radi. Naslov je pristupacno dugme sa aria-expanded i strelicom; klik skuplja/prosiruje telo bez brisanja/unmount-a sadrzaja. Redosled, skupljeno i sakriveno stanje su nezavisni po noti, sa cloud/JSON cuvanjem. Opciono detailBlockOrder/collapsedDetailBlocks, store v25, stroga client/import/server validacija i bez menjanja starih migracija. Details/cloud regresije pokrivaju podatke, izolaciju, portable roundtrip i neispravne vrednosti; TypeScript/build prolaze (puni tsc samo prethodni dozvoljeni examples/socket.io). Browser potvrduje pravo prevlacenje, tastaturu, skupljanje i isti raspored/aliase nakon save/reload. Bez izmene rukopisa.

> **2026-11-17 — Automatski Aliases:** uklonjeni Save i Sort tasteri. Svaka izmena upisuje normalizovane aliase u postojeci store/cloud tok; spisak se sortira prirodno A-Z i uklanja duplikate. Lokalni unos zadrzava redove/kursor tokom pisanja, prikaz se sortira na blur. Nema ponovnog upisa za identican spisak. Details regresija proverava autosave, duplikate, stabilan unos, sortiranje na blur i odsustvo dugmadi; app TypeScript/build prolaze, puni tsc ima samo prethodne dozvoljene socket.io greske u examples. Browser save/reload cuva Ana/Zora bez Save/Sort. Bez promene sheme ili rukopisa.

> **2026-11-17 — Kompaktniji Details razmaci:** razmak od razdelnika do sledeceg zaglavlja smanjen sa 20 na 8px, header/body sa 12 na 6px, donji padding sa 16 na 8px. Aliases vise ne sabira mt-2 sa razmacima roditelja; kontrolni red koristi isti 8px ritam. Mentions razmaci i sve funkcije/podaci nepromenjeni. Details regresija, app TypeScript i produkcijski build prolaze; puni tsc ima samo prethodne dozvoljene socket.io greske u examples. Browser meri 8px izmedju sekcija i 6px naslov/sadrzaj; screenshot proveren.

> **2026-11-17 — Bezbedan oporavak od konflikta revizije:** cloud Save sada na 409 proverava sacuvanu osnovu, trenutno lokalno stanje i noviju cloud kopiju. Ako je jedna strana menjala samo navigaciju/prikaz, bezbedno preuzima noviji sadrzaj ili ponavlja lokalni upis na novoj reviziji. Identicni sadrzaji takodje izlaze iz konflikta. Razlicite izmene projekata/kolekcija se nikad ne prepisuju; Retry ponovo proverava stanje. Najvise dva automatska ponavljanja; accountChanged 409 nije content konflikt. Bez promene sheme ili rukopisa. Cloud regresije pokrivaju oba smera navigacije, identican upis i stvarni konflikt/retry; auto-link-review, account-auth, app typecheck i Sites build prolaze. Puni tsc ima samo dozvoljene ranije socket.io greske u examples. Browser sintetski 409 pa save/reload zadrzava tekst. Postojeci korisnikov prozor nije reloadovan; preuzet JSON backup otvorenog projekta.

> **2026-11-17 — Zasebni Details blokovi:** Image, Aliases i Codex imaju svoje zaglavlje i hover/focus meni Hide block. Add block vraca sakrivene sekcije; izbor je po noti, bez brisanja slike, aliasa ili veza. Opciono hiddenDetailBlocks polje, store v24, client/import i cloud validacija. Details/image/cloud regresije i Sites build prolaze; tsc ima samo ranije dozvoljene missing socket.io module u examples. Browser je potvrdio hide/restore i isti raspored posle cloud save/reload na sintetskom projektu. Info i Mentions nisu menjani.

> **2026-11-16 — Stalna formatna traka u prikazima nota:** NotesSection vise ne zamenjuje EditorToolbar praznim redom van Write/Split prikaza. Jedna fiksna instanca sada ostaje u Write, Split, Continuous, Grid, List i Timeline prikazima. Postojeca Continuous read-only logika ostaje; bez promene podataka ili komandi. Continuous regresija, TypeScript/build i browser svih sest prikaza potvrdjuju jednu vidljivu traku; screenshot Continuous prikaza sa kontrolama.

> **2026-11-16 — Continuous bez pomocnog natpisa:** uklonjen vidljivi Read only / Selected note and sub-notes / All notes in this tab red iznad prvog naslova. Continuous scope, read-only semantika i sadrzaj ostaju. Postojeci continuous-write test, TypeScript/build i browser odsustvo natpisa prolaze.

> **2026-11-16 — Responsive slika u Details:** fiksni 96px avatar zamenjen je poljem pune sirine roditelja sa odnosom 6:5, isprekidanom ivicom i Add an image placeholderom prema referenci. Postojeca slika koristi object-contain da se ne odseca; Upload/Paste ostaju hover/focus kontrole. Bez promene image podataka, kompresije ili save logike. TypeScript/build i browser resize desnog panela: polje raste sa 264x220 na 376x313px i odgovara sirini roditelja.

> **2026-11-16 — Slika note u Details:** iznad Aliases dodat je kvadratni 96px prikaz sa UserCircle placeholderom. Upload/Paste i uklanjanje su vidljivi samo na hover/fokus; Upload bira lokalni raster, Paste cita clipboard sliku, Ctrl+V na polju je podrska za browser bez clipboard.read. Obrada koristi postojeci raster reader sa granicom 384x384 za male portrete; postojece naslovnice/baneri zadrzavaju svoje dimenzije. NoteNode.image je opciono bounded data polje (JPEG/PNG/WebP), store v23 bez izmisljanja slika; client update/import i server validiraju format/velicinu. Cloud i JSON cuvaju sliku uz notu u bilo kom tabu. Brojac zahteva i project/note guard sprečavaju kasni upload u drugu notu. Provere: note-image (upload/paste/remove/invalid/navigation race/migration), cloud save/reload i odbijanje SVG/oversize, project-settings, TypeScript/build; browser pravi PNG Upload, clipboard Paste, opacity 0 van slike, prikaz komandi i slika posle reload-a. Bez promene teksta/linkova.

> **2026-11-16 — Uklonjen Library path red:** uklonjeni oznaceni breadcrumb Library/Books/... i Parent collection strelica sa celim praznim redom iznad Library toolbar-a. Uklonjeni sada nepotrebni lokalni path i ArrowLeft import; collectionPath ostaje za postojece menije/pomeranje. Stablo, logo Library home i akcije ostaju. TypeScript/build i browser potvrdjuju odsustvo oba elementa i izbor Books iz stabla. Bez promene podataka.

> **2026-11-16 — Ikonice kolekcija:** Anime koristi Tv, Books BookOpen, Comics BookImage, Games Gamepad2, Movies Clapperboard, Software CodeXml iz postojeceg Lucide seta. Ista CollectionIcon komponenta vazi za levo stablo i Grid/List kartice; nazivi se porede bez obzira na velicinu slova, druge kolekcije zadrzavaju folder. Prikaz je izveden iz naziva i ne menja podatke niti shemu. TypeScript, produkcijski build i browser sa svih sest kolekcija prolaze.

> **2026-11-16 — KACHAMAK brend biblioteke i Sort/Group:** Library header sada koristi tacan naziv KACHAMAK i postojeci /kachamak-logo.png umesto Feather ikone, ukljucujuci pristupacan Library home naziv. Sort: Name, Series, Date (updated), Author; Group: None, Series, Date (dan poslednje izmene), Author. Bez Shared po Nikolinoj potvrdi. Series koristi prirodno poredjenje indeksa (Book 2 pre Book 10), projekti bez serijala imaju No series grupu. Kolekcije ostaju u svojoj hijerarhiji, grupisanje ne menja metadata. Library preferences v2 migracija cuva v1 izbor/lokaciju/zoom/layout, legacy created sort ostaje kompatibilan. Provere: library-order, library, TypeScript/build i browser zaglavlja, svih opcija, Series redosleda i Date grupisanja u Grid/List. Bez promene rukopisa.

> **2026-11-16 — Hide left panel u najgornjoj traci:** kontrola je premestena iz drugog reda u Workspace header, ml-auto desno od brenda i uz granicu pre Binder taba. Uklonjeni dupli levi Hide tasteri iz NoteTree/Trash reda; Home/search ostaju ispod. Postojeci Show panel vraca zatvoreni panel. TypeScript/build i browser hide/show ciklus i screenshot prolaze; bez promene podataka.

> **2026-11-16 — Zamena mesta logotipa i navigacije:** staticki WorkspaceBrand premesten je u gornji levi red, a Home, istorija note i postojeca projektna pretraga u drugi red levog panela, na ranije mesto brenda. Zajednicki WorkspaceNavigation koristi se u NoteTree i Trash levom panelu; nema kruznih importa niti promene logike pretrage/navigacije. Hide panel i Add note ostaju u drugom redu. TypeScript i produkcijski build prolaze; browser potvrdjuje raspored i rezultate pretrage na novom mestu. Bez promene podataka.

> **2026-11-16 — Brzi odziv Automatic link detection:** Create/Ignore sada odmah upisuju lokalni izbor i prelaze na sledece pojavljivanje, bez cekanja cloud roundtrip-a. Postojeca save petlja redom salje i odluke pristigle tokom ranijeg upisa; uspeh se prijavljuje tek po zavrsenom slanju, greska cuva lokalne izbore i nudi Retry Save. Status u prozoru prati pending/error. Ref zastita odbija zastareli dupli klik; validacija identiteta, dvosmislenih ciljeva i izmenjenog teksta ostaje. Putanje kandidata se racunaju bez indeksiranja celog sadrzaja, a kontekst se memoizuje. Regression test drzi odgovor servera blokiranim: sledeci link i druga akcija su dostupni, Decide later zatvara odmah, dva upisa cuvaju sve izbore; neuspeh i Retry prolaze. Browser sa 4s simuliranim kasnjenjem potvrdjuje 1 remaining dok su dugmad aktivna, zatvaranje pre zavrsenog save-a i naknadni saved. TypeScript, link-review i build prolaze; bez promene sheme.

> **2026-11-16 — Tehnicko poliranje i rad pri kucanju:** uklonjen zaostali globalni scan naziva iz updateNode i LinkHighlights; edit samo validira/rebazira postojece izbore, Save i Mentions zadrzavaju punu detekciju. Prazan highlight nema DOM observer/scanning rad. Cloud snapshot se invalidira samo promenom cuvanih polja i serijalizuje lenjo pri save/proveri, bez ponovnog parse/stringify zahteva. Isti HTML na Blur ne menja updatedAt niti pokrece save. Zatvoren Link dialog ne indeksira projekat; Details bez veza ne grupise sve note; Mentions memo ne ponavlja detekciju pri filteru; zbir Continuous se ne racuna u drugim prikazima. Regression: 30 izmena bez cloud serijalizacije tokom kucanja, jedan snapshot na Save; edit tokom requesta se salje u narednom CAS upisu. Provere linkova, istorije, Continuous, cloud gresaka/konflikta/naloga, TypeScript/build i browser sintetskog projekta sa 200 poglavlja (~120k reci): unos, Undo, Split, istoimeni ciljevi i Mentions. Bez promene sheme, izgleda ili rukopisa; test nije univerzalno obecanje ubrzanja mreze ili celog UI-ja.

> **2026-11-16 — Jedinstvena paleta boja:** svi izbori koriste istih deset predefinisanih boja u dva reda, bez slobodnog RGB biraca. Zajednicka komponenta pokriva note, tekst, marker, Timeline kartice/dogadjaje/grupe i kalendarske mesece. No colour uklanja opcionu boju; obavezna kalendarska polja zadrzavaju hex izbor. Tekst/marker cuvaju selekciju i prolaze kroz editor input/history. Browser proverava izbor i uklanjanje obe boje bez promene teksta; TypeScript, calendar test i produkcijski build prolaze. Bez promene sheme.

> **2026-11-16 — Spelling umesto Copy:** Copy dugme u zavrsnoj grupi zamenjeno SpellCheck/ABC ikonom i on/off komandom. aria-pressed, tooltip i amber stanje prate izbor. Zajednicki editorSpellCheck upravlja spellcheck atributom svih RichEditor instanci, ukljucujuci Split. Default ukljucen; store v22 migracija samo uvodi podrazumevanu UI vrednost, bez izmene rukopisa. Browser potvrdjuje true/false/true na oba editora i nepromenjen HTML; TypeScript i Sites build prolaze.

> **2026-11-16 — Boje rucnih note linkova:** Insert a link koristi boju ciljne note u izboru i pri ubacivanju. RichEditor prikazuje postojece i nove #note/ linkove, ukljucujuci ugnjezdene span-ove, u aktuelnoj boji ciljne note iz bilo kog taba. Display-only CSS je ogranicen na instancu editora; promena ciljne boje ne prepisuje rukopis/history. Bezbedno validirane boje/ID selektori; spoljne veze ostaju netaknute. Browser: stari plavi link/child prikazani tirkizno pa narandzasto posle promene, novi rucni link roze; TypeScript i Sites build prolaze.

> **2026-11-16 — Toolbar indent i premestene akcije:** Copy/Delete/Link su posebna left-aligned grupa na kraju formatne trake, posle Clear formatting i razdelnika. Na ranije mesto dodati Decrease indent i Increase indent. Komande vracaju sacuvanu selekciju aktivnog editora, primenjuju indent/outdent i upisuju promenu kroz postojeci editor input/history. Browser proverava pasus, listu, vracanje nivoa i Undo/Redo; TypeScript i Sites build prolaze. Bez promene sheme.

> **2026-11-16 — Automatic link detection na Save:** disketica i Ctrl+S prvo cuvaju aktivnu notu, zatim nude pregled novih naziva/aliasa iz svih tabova projekta. Kontekst istice pojavljivanje; kandidati prikazuju naslov i punu tab/kategorija putanju. Duplikati ne biraju cilj automatski; Create/all instances zahteva izbor, Accept all further links staje pre dvosmislenog imena. Ignore jedno/sva pojavljivanja se pamti; Decide later/Abandon ostavljaju ostatak za sledeci Save. Potvrdjeni ciljevi ostaju po ID-u; tekst/HTML se ne prepisuju. Nova detekcija se vise ne prihvata tokom kucanja. Postojeci linkChoices format, bez promene sheme. Provere: link-review, note-links, cloud-library roundtrip (cross-tab i ignored), TypeScript/build; browser Save, Ctrl+S, dva istoimena cilja, Create/Ignore one/all, Accept all, odlaganje i drugi tab.

> **2026-11-16 — Uklonjeni oznaceni pomocni tekstovi:** iz Settings uklonjen uvodni opis i tekst o formatima/velicini ispod covera. Cover kolona koristi raspolozivi prostor; prozor je blago prosiren na maksimalnih 960 px da cela naslovnica bude veca bez deformacije ili crop-a. Ostali Settings elementi/podaci nepromenjeni. TypeScript, Sites build i browser odsustvo oba teksta i prikaz prolaze.

> **2026-11-16 — Vracen Settings pre dodatnih metadata sekcija:** po izricitom zahtevu uklonjeni Language & genre, Audience & voice i Plot & reader appeal, kao i njihove UI komponente/stilovi. ProjectSettings je vracen na proverenu verziju pre njihovog uvodjenja (324a2b7): osnovni podaci, cover, Danger Zone i Backups & Export. Kompatibilnost vec sacuvanih opcionih podataka ostaje; rukopisi nisu menjani. TypeScript, project-settings provera, Sites build i browser Save/odsustvo tri sekcije prolaze.

> **2026-11-16 — Settings prema dostavljenoj referenci:** naslovnica sa upload/remove i otvorenim Backups & export akcijama je levo; Book details, Language & genre, Audience & voice, Plot & reader appeal i Danger zone slozeni su desno. Save je u zaglavlju i vezan za form preko form ID-a. Izbori su prikazani kao prelomive oznake unutar istog pretrazivog dropdown-a. Standardizovane sirine, kartice, tipografija i responsive prikaz prate referencu; postojece slike i metadata ostaju sacuvani. Archive/Delete i cover akcije imaju type=button. Browser Save roundtrip i provera tipova dugmadi, TypeScript i Sites build prolaze.

> **2026-11-16 — Vizuelno uredjen Settings:** umesto cetiri rastegnute kartice sada postoje dve nezavisne kolone: Book details/cover i Language & genre levo, Audience & voice i Plot & reader appeal desno. Uklonjeni okviri i prisilno izjednacene visine; sans-serif kontrolna tipografija, ujednacene visine, mirnije oznake i manji naslovni razmaci. Save footer i kompaktni Danger/Backups red odvojeni linijama. Cover upload/remove imaju type=button i ne pokrecu Save. Svi izbori ostaju dostupni i prelamaju se; browser potvrduje cuvanje i odsustvo horizontalnog overflowa. TypeScript i Sites build prolaze; bez promene sheme/podataka.

> **2026-11-16 — Settings u dve poravnate kolone:** uklonjen fit-content sa blokova; sve kartice imaju iste sirine i poravnate redove. Metadata sa celim manjim cover pregledom i Language & genre su prvi red; Audience & voice i Plot & reader appeal drugi. Sva metadata polja su stalno otvorena, bez dodatnih klikova. Samo tekstualna polja i izbori prate sadrzaj; dugi izbori se prelamaju. Na uskom ekranu jedna kolona. TypeScript/build i browser sa popunjenim dugim izborima prolaze; bez promene podataka.

> **2026-11-16 — Okviri prema tekstu:** Settings kartice i dropdown polja koriste fit-content sa ogranicenjem raspolozive sirine. Naslov, autor i series polja koriste field-sizing content; sirina prati unos. Dugi izbori i dalje se prelamaju. Series red se prelama na malim ekranima; Save vise ne prekriva poslednju sekciju. Bez promene podataka. TypeScript/build i browser provera sirine kratkog/dugog naslova i osam izbora prolaze.

> **2026-11-16 — Siri Settings i prelom izbora:** prozor do 1280 px daje vecinu sirine metapodacima; Language & genre, Audience & voice i Plot & reader appeal su odvojeni blokovi. Izbori i pregledi se prelamaju bez ellipsis-a. Cover ima sopstvenu visinu i sliku preko raspolozive sirine, sa manjim kontrolama prema referenci; uklonjen tekst o formatima ispod slike. Bez promene podataka. TypeScript/build i browser Save sa osam dugih izbora prolaze; nema horizontalnog prelivanja.

> **2026-11-16 — Publika, ton i stil knjige:** dodata opciona Target audience, Tone, Writing style, Plot development techniques, Explicit content i What makes this book great polja. Pretrazivi multiselect meniji podrzavaju sopstvene nazive; Settings ima sklopive Language & genre, Audience & voice i Plot & reader appeal grupe sa kratkim pregledom. Naslovnica je manja, Danger Zone sklopljen, Save ostaje dostupan. Store v21; client/import/server validacija i cloud roundtrip cuvaju nova polja bez izmene rukopisa i bez AI funkcija. Provere: project-settings, cloud-library, TypeScript i build; browser Save, custom naziv, Cancel, ponovno otvaranje i reload.

> **2026-11-16 — Metadata dropdown polja:** Settings dobija Language, Genres (do 4), Subgenres (do 12) i Number of chapters kao padajuće menije. Genre/Subgenre imaju pretragu i sopstvene nazive, bez chip dugmadi; opcije podžanra prate žanrove, a raniji izbori i nazivi drugih knjiga istog naloga ostaju dostupni. Broj poglavlja je isključivo metadata i ne pravi/menja note. Save changes čuva nova opciona polja; Cancel ih ne upisuje. Store v20, client/import/server validacija i JSON/cloud roundtrip; stari projekti ostaju nepromenjeni. Provere: project-settings (granice i očuvan rukopis), cloud-library, TypeScript/build; browser multi-select, max 4, custom naziv Enter, Save, ponovno otvaranje i reload kroz test API sa produkcijskom validacijom.

> **2026-11-16 — Kompaktni Edit event prema referenci:** prozor 328 px sa group izborom, live pregledom, ikonom/naslovom, Start/End date popoverima, Style i Link redovima i Update event / Ctrl+Enter. End bira Time Period, Clear end vraća Event; kompletni custom calendar/BCE/sati i validacija ostaju. Ikona i note links čuvaju se tek pri Update, Cancel ne menja notu. Image/Color je opcioni cardStyle (store v19, client/server validacija); Color ne briše sačuvani banner i Image ga vraća. Cards i Calendar uvažavaju stil. QA: otkazivanje, nevalidan pa ispravljen kraj, period/event, sati, povezivanje, Skull ikona, Color/Image i Ctrl+Enter; cloud roundtrip, TypeScript i build prolaze.

> **2026-11-16 — Timeline Cards prema referenci:** kompaktne široke kartice sa banerom preko cele površine, belom group oznakom gore, ikonom/naslovom/datumima dole i vertikalnom osom sa datumima i razmacima/prekla-panjem levo. Desni klik otvara paletu + custom boju, tri nivoa opacity, Edit, Duplicate, Move to group, Detail level (title/dates/synopsis) i Delete event sa potvrdom; uklanjanje datuma čuva notu i sadržaj. Opcioni cardColor/cardOpacity/cardDetail se čuvaju u cloud/JSON i ostaju posle date edit-a; client/server validacija, store v18. Testovi: story-calendar i cloud roundtrip. Browser QA: boja/opacity, detalji, grupa, date edit bez gubitka izgleda, dupliranje, Cancel/Delete uz očuvane note. Build i TypeScript prolaze.

> **2026-11-16 — Dupli marker liste i razmak posle linije:** potvrđena je postojeća struktura cele note unutar neoznačenog spoljnog li. Usko popravljanje praznih list-wrappera radi pri paste-u i otvaranju ranije pogođenog HTML-a; tekst, linkovi, stvarne označene ugnježdene liste i numeracija ostaju. Naslovi/linije direktno ubačeni u ul/ol izdvajaju se u ispravne blokove. Backspace na početku stavke skida jedan nivo liste. Paste se beleži kao jedna popravljena Undo/Redo izmena. Razmak hr→naslov smanjen na približno 12 px pri osnovnih 18 px, uz manje opšte gornje margine naslova. Provere: editor-lists, paste-content, editor-headings, editor-divider, TypeScript/build i browser (stari HTML, stvarni paste, Backspace, Undo/Redo, očuvan tekst/veze i izmereni razmaci). Bez promene šeme.

> **2026-11-16 — H1–H6 i kopirani stilovi:** naslovni nivoi sada pouzdano određuju veličinu, debljinu, font, prored i vertikalne razmake uprkos inline stilovima iz Word/Docs/HTML izvora, uključujući ugnježdene span/font elemente. Običan tekst ostaje netaknut; kurziv i veze ostaju semantički sačuvani. Skala prati osnovnu editor veličinu: 2 / 1.6 / 1.35 / 1.2 / 1.1 / 1 em. Bez promene rukopisa ili šeme. Browser QA potvrđuje svih šest computed veličina, meni, Ctrl+Alt+3, Normal, Undo i trajni HTML upis; editor-headings test, TypeScript i build prolaze.

> **2026-11-16 — Library desni klik i tri tačke:** kolekcije i romani u levom stablu, Grid i List prikazu otvaraju isti postojeći meni desnim klikom ili Shift+F10. Svaki objekat ima sopstveni kontrolisani meni; akcije, potvrde brisanja, drag/drop i navigacija ostaju. Tri tačke su skrivene do hover/fokusa i ostaju dostupne dok je meni otvoren; NoteTree dobija keyboard focus pristup. Bez promene podataka/šeme. TypeScript/build i lokalni browser QA: sva četiri mesta, iste opcije, Open project akcija i početna opacity 0.

> **2026-11-15 — Širina Timeline okvira:** period se prostire tačno od početka do kraja (bez minimalne procentualne širine); okvir događaja bez kraja prati naslov umesto fiksnih 176 px. Ručica kraja je unutar vremenske trake. Bez promene datuma ili šeme.

> **2026-11-15 — Event i Time Period:** datirana nota ima opcioni eksplicitni temporalni tip; Event je trenutak, Time Period zahteva kraj posle početka. Starije datume ne prepisujemo: pravi postojeći rasponi prikazuju se kao periodi. Grafikon dobija kompaktne klikabilne naslove/markere i trake trajanja, bez velikih synopsis kartica. Kalendar raspoređuje periode kao kontinuirane nedeljne trake kroz kolone dana; Event ostaje na danu događaja. Cards čuva banere i prikazuje tip/trajanje. Store v17; validacija import/cloud i čuvanje nota/veza ostaju.

> **2026-11-15 — Scope prikaza bez upisa projekta:** automatsko uklapanje Timeline-a na izabranu granu/event računa se u prikazu i ne menja datume ili updatedAt projekta pri mount-u/izboru. Samo namerno pomeranje/zoom grafika čuva viewport. Otkriveni konkurentni cloud save ostaje zaštićen CAS-om; noviji tuđi prozor se ne prepisuje.

> **2026-11-15 — Timeline kao tab sa sopstvenim stablom:** nova timeline sekcija koristi isti NoteTree i sve funkcije nota (ugnježđivanje, preimenovanje, pomeranje, desni klik, tastatura). Moguće je više glavnih Timeline nota; izbor grane ili eventa ograničava sve hronološke prikaze na taj podskup. Set/Edit dates vezuje istu notu za grafikon bez dupliranja teksta; View as Timeline u meniju omogućava to i ostalim tabovima. Story Timeline demo grana premešta se iz Planning uz iste ID-eve/veze. Store v16, kompatibilan import/cloud save i novi tab u URL navigaciji; demo template/kloniranje uključuju timeline sekciju.

> **2026-11-15 — Ispravka originalnog demo projekta i reprezentativnih datuma:** vlasnik koristi svoj originalni Morrigan’s Ocean kao demo izvor, bez dodatne vlasničke kopije. U original se dodaje Planning/Story Timeline sa 21 zasebnom event notom, vezama ka poglavljima i Codex-u, izmišljenim gregorijanskim datumima 14–15.10.2026, različitim trajanjima, tri čina i banerima. Uvažene su vremenske naznake 3h47, 03:11 i koridor 03–05h; glavni rukopis/Codex i originalni Trash ostaju nepromenjeni. Ranija Step kopija se arhivira, ne briše. Nalozi sa starim demoom dobijaju ispravljeni sadržaj, a prethodna kopija sa svim izmenama ostaje u Archived. Edition 2 je jednokratan; ponovno objavljivanje ne duplira Timeline i poštuje izmene eventa. Store v15 dodaje opcioni demo source/edition identitet.

> **2026-11-15 — Morrigan’s Ocean kao demo za naloge:** vlasnički Admin objavljuje isključivo izabrani originalni projekat u privatni R2 demo template; svaka prijava dobija zasebnu, uređivu kopiju sa novim project/note ID-evima i remapiranim vezama, tabovima i kopiranim prilozima. Ostali romani, profil i Trash nisu deo template-a. Original se ne menja. Kopija dobija sve numerisane chaptere kao Timeline događaje grupisane po činu, Step hronologiju jasno označenu kao nekanonsku, naslovnicu kao baner prvog događaja svakog čina i Planning vodič. D1 demo_catalog/account_demos (0004) obezbeđuju jednokratnu instalaciju, CAS čuva konkurentne izmene, a obrisani/izmenjeni demo se ne obnavlja/prepisuje. Store v14 dodaje samo opciono poreklo demo projekta. Server proverava vlasnički admin, sesiju i origin; rukopis nije u GitHubu ili instalacionim assetima.

> **2026-11-15 — Baneri Timeline događaja:** Add/Edit event dobija Upload/Change/Remove banner i pregled slike. Kartice koriste sliku kao cover pozadinu sa tamnim slojem radi čitljivosti; bez banera zadržavaju postojeći izgled. Reused bounded raster processing (JPG/PNG/WebP, 10 MB ulaz, 700k data URL) i cloud snapshot/JSON backup. Opcioni event.banner, store v13 bez prepisivanja starih događaja; server proverava format i veličinu.

> **2026-11-15 — Stalni identitet levog panela:** priloženi originalni logo i naziv Kachamak zamenjuju naziv/ikonicu sekcije u zaglavlju stabla na svim tabovima, uključujući scoped note tabove i Trash. Stablo zadržava svoj opis sekcije za pristupačnost. Uklonjeno je označeno objašnjenje iz Mentions. Bez promene podataka ili šeme.

> **2026-11-15 — Mentions po tabovima:** dolazni rezultati grupisani su po izvornom tabu (Binder, Codex, Planning, Research, Templates, Prompts), u redosledu tabova, sa statičnim naslovima samo za neprazne grupe. Filtriranje, boje i pregled ostaju. Bez izmene podataka ili šeme.

> **2026-11-15 — Mentions izabrane note u celom projektu:** prikaz sadrži samo dolazna pominjanja/referenciranja izabrane note po naslovu, aliasima i sačuvanim vezama. Uklonjen je odlazni Mentioned here i ograničavanje na Manuscript. Isto pravilo važi za svaki note u svim sekcijama, uključujući Synopsis/Notes; eksplicitne odluke/link identitet ostaju, a kontekst dolazi iz stvarnog polja pominjanja. Nema promene rukopisa ili šeme.

> **2026-11-15 — Kompaktne veze u Details:** uklonjeni okviri i rastezanje redova povezanih nota; dugme × stoji odmah iza naziva sa jednim običnim razmakom. Statične grupe, boje, pregled i uklanjanje veza ostaju. Mentions prikaz i podaci nisu menjani.

> **2026-11-15 — Grupe povezanih nota:** Details grupiše postojeće linkove po neposrednoj roditeljskoj noti (Characters, Locations…) kao statičnom naslovu. Naslov postoji samo kada povezana nota ima roditelja; samostalne note nemaju naslov grupe; nedostupne veze ostaju vidljive i uklonjive. Naslovi i pripadnost prate preimenovanje/premeštanje bez menjanja link ID-eva. Sve ostaje notes, bez nove šeme/tipa ili promene rukopisa.

> **2026-11-15 — Pojednostavljen Details i zaglavlje stabla:** uklonjeni Type/Words iz donjeg okvira, putanja ispod povezane note u Details i Section actions dugme iz zaglavlja stabla. Created/Updated ostaju na dnu, boje/pregledi veza ostaju; vraćanje skrivenih nota je dostupno kroz postojeći desni klik na praznom delu stabla. Nema izmene podataka ili šeme.

> **2026-11-15 — Boja povezanih nota i putanje:** Details/Mentions kartice koriste istu boju note i isti podrazumevani link ton kao rukopis. Putanje koriste nazive tabova iz TABS (Codex, Binder…), uz očuvana imena roditeljskih nota. Nema promene podataka ili šeme.

> **2026-11-15 — Details Save/Sort i + Codex:** Save aliases preimenovan u Save, uz Sort koji sortira nacrt aliasa A–Z pre Save. + Codex otvara popover sa pretragom i grupama iz postojeće Codex hijerarhije, ikonama/bojama nota i povezivanjem postojećeg ID-a bez navigacije ili kopiranja teksta. Sopstvena nota i postojeće veze izostavljene su iz kandidata. Sačuvane veze imaju pregled i uklanjanje ispod dugmeta; sve ranije veze ostaju. Metadata okvir je uz dno Details panela, dok gornji deo nezavisno skroluje. Nema promene šeme.

> **2026-11-15 — Details po označenim komentarima:** uklonjeni Linked notes naslov i prazan opis, ceo Link a note pretraživač, objašnjenje ispod Aliases i red Sub-notes. Postojeće veze/pregledi, alias polje i Save aliases, Type/Words/Created/Updated, toolbar linkovanje i Mentions ostaju. Podaci i šema ne menjaju se.

> **2026-11-15 — Nula lenjira:** leva ivica produžena 12 CSS px pre nule. Nula je centrirana nad svojim podeokom kao svi ostali brojevi; polazište skale ostaje na ivici teksta, desna ivica i oko se ne pomeraju.

> **2026-11-15 — Lenjir:** brojevi i podeoci dele isti početak na levoj ivici tekstualnog stupca, sa CSS centimetarskom skalom i mm/pola-cm podeocima. Uklonjene su lažne margine/pasivni trouglovi koji nisu odgovarali tekstu; brojevi imaju sopstveni red, a oko je izvan skale. ResizeObserver prilagođava broj oznaka širini, bez sečenja poslednje cifre; scrollbar-gutter poravnava lenjir i tekst u Write, Continious i Split. Tema i centralni zoom ostaju postojeći; nema promene rukopisa/šeme.

> **2026-11-15 — Aktivni identitet i zaštita promene naloga:** stvarni Chrome /api/account potvrdio je da je prozor otvoren iz drugog Gmail sandučeta i dalje bio prijavljen kao Morana ChatGPT nalog, pa prikaz Admina nije bio dokaz prijave drugog naloga. Prava Incognito prijava drugim nalogom bila je odbijena na Sites allowlist-u; postojeća licenca dobila je viewer ulaz uz očuvan custom audience i postojeće korisnike. Account meni i Account dijalog sada jasno prikazuju autentifikovani ChatGPT email. Biblioteka šalje očekivani account ID, server odbija čitanje/čuvanje iz zastarele sesije i stare neobeležene upise pre R2/DB izmene. Provera identiteta pri focus/refresh skriva staru biblioteku; nesnimljen rad ne prepisuje se u novi nalog. Nema izmene rukopisa ili store šeme. Regresije potvrđuju član bez admina, dve privatne biblioteke, isti project ID sa odvojenim prilozima i promenu naloga bez cross-account upisa.

> **2026-11-15 — Gmail pristupni linkovi (u povezivanju):** Admin ima jednokratni Connect Gmail i Send link uz aktivne licence. Server proverava odobrenu sender adresu, OAuth state/PKCE, admin identitet i CSRF. Refresh token je AES-GCM šifrovan izvan rukopisa; slanje ima D1 evidenciju i zaštitu od duplog klika i neizvesnog ponavljanja. Zaseban Google projekat, Gmail API i odobreni test nalog su pripremljeni; Google consent i stvarno slanje proveravaju se nakon objave. Store/manuscript šema se ne menja; dodata server-only D1 migracija 0003. Provere: gmail-access, account-auth, TypeScript.

> **2026-11-15 — Pozvani Sites korisnici i pristupni mejl:** Accounts and access sada uključuje i postojeće Sites pozivnice iz privatnog runtime rosterskog podešavanja, bez izmišljanja licenci ili korisničkih projekata. account_access čuva status po emailu; Suspend/Restore radi pre i posle prve prijave i blokira account/library API, a ponovni import ne resetuje zabranu. Dodat je idempotentan D1 schema update / 0002 migration. Aktivne licence imaju Send access link: admin-only POST, CSRF provera, provera licence i suspenzije, Resend server-side ključ, #library link bez tokena i audit provider ID. Nedostajući RESEND_API_KEY/KATCHAMAK_MAIL_FROM vraća setup grešku, bez lažnog uspeha. Resend potvrda znači prihvaćeno za slanje, ne potvrđenu isporuku. ADMIN-ACCESS.md opisuje podešavanje i granicu: Sites roster je snapshot koji se osvežava pri održavanju, platform sharing ostaje zaseban ulazni uslov. Provere: account-auth proširen pozivnicama, pre-login banom/restore, očuvanjem bana pri importu, email autorizacijom, nedostajućom konfiguracijom, idempotency zaglavljem i simuliranim provider success/failure; cloud-library, TypeScript/build i lokalni browser QA. Nijedan pravi mejl nije poslat i nijedan produkcijski nalog nije suspendovan.

> **2026-11-15 — Zaključan Continious i upravljanje svim licencama:** Continious je sada samo saniran HTML pregled bez contentEditable, naslovnih inputa, formatne trake ili Create akcije. Prikazuje označenu notu i sve njene podnote; klik na gornji tab briše samo izbor za čitanje i prikazuje ceo tab, uz očuvanje Split panela. Scope ne izlazi iz folder-taba; brojač prati pročitano podstablo. Veze otvaraju postojeći NotePreview. Admin ima poseban All assigned licenses pregled preko admin-only GET /api/admin/licenses, sa pretragom, Show all, paginacijom, planom i Active/Expired/Revoked statusom, uključujući licence pre prve prijave. Change popunjava formular i datum isteka; Revoke traži potvrdu, upisuje none i osvežava listu/audit, bez brisanja projekata. Provere: continuous-write (zaključan HTML, izbor podstabla/tab-all i neizmenjen rukopis), account-auth (zabrana članu, sve licence i revoked red), note-workflow, TypeScript i produkcijski build. Browser QA na lokalnim testnim podacima: 4/6/1 nota za izabrano podstablo/tab/leaf, nula editable polja, Cancel/Revoke i Change/ponovno dodeljivanje licence.

> **2026-11-15 — Admin licence i vidljiva potvrda:** lista Admin / Users sada uključuje i dodeljene licence za adrese bez prve prijave (pending / Awaiting first sign-in), bez dupliranja kada se korisnik registruje. Upis vraća potvrđene email/plan/expiry podatke i informaciju o registraciji. Formular prikazuje trajan success/error rezultat uz dugme, Saving stanje i fokusira pretragu na sačuvanu adresu; neuspešan refresh ne prikriva uspešan upis. Suspend/Restore je onemogućen za neregistrovanu adresu. Ovlašćenja admina, CSRF i owner zaštita ostaju. Nema promene šeme ni ručnog dodavanja produkcijskih licenci. Provere: proširen account-auth (preassigned vidljivost, normalizacija i prvi login bez duplikata), TypeScript, build i browser QA nad pravim lokalnim account API/SQLite: upis nove test-adrese, potvrda, pending red, reload i simuliran 503 sa porukom.

> **2026-11-15 — Metadata right align:** Label, Status i boja u donjoj traci desnog panela poravnati su uz desnu ivicu. Širine po tekstu i postojeće akcije ostaju. Provere: TypeScript, produkcijski build i browser prikaz.

> **2026-11-15 — Ispravka režima po Nikoli:** Write je vraćen na jednu označenu notu. Zaseban Continious (interno continuous) je dodat pre Split: Write / Grid / List / Continious / Split; ponovni klik na njega vraća Write. Gornji Everything / Folders / Top level meni je uklonjen, a stari scope se resetuje na all da nema nevidljivih filtera. Continious prikazuje ceo aktivni tab/folder-tab bez starog scope filtera; njegov brojač računa prikazani tekst, Write ima prethodni brojač note. Store v12 dodaje režim i bez menjanja sadržaja resetuje stari filter; cloud/URL restore prihvata continuous. Provere: TypeScript, continuous-write i time-system regresije, produkcijski build; browser QA: jedna nota u Write, šest nota u Continious, Save/reload režima, drugi klik vraća jednu notu, meni odsutan.

> **2026-11-15 — Continuous Write:** Write sada prikazuje ceo aktivni tab u jednom skrolu, u dubinskom redosledu levog stabla, sa naslovima i zasebnim postojećim RichEditor-om za svaku notu. Everything uključuje i sadržaj zatvorenih grana; hidden grane ostaju skrivene. Folders only / Top level only filtriraju i sredinu; folder-tab ostaje unutar svog podstabla. Klik/strelice u stablu skroluju do note bez zamene rukopisa; fokus u tekstu bira notu za Inspector bez skoka do naslova. Tekst, formatiranje, linkovi i Undo/Redo ostaju odvojeni po noti, Split radi kao ranije. Donji brojač u Write prikazuje reči sadržaja trenutno prikazanog rukopisa. Nema promene šeme. Provere: continuous-write DOM test (redosled, scope, hidden/collapsed, fokus/skrol i upis samo u pravu notu), rich-editor, editor-history, note-workflow, note-tree-keyboard, TypeScript i build; browser QA sa dugom notom, skokom na kasniji deo, odvojenim unosom/Undo, Save/reload, filterom i odvojenim Codex sadržajem.

> **2026-11-15 — Timeline / Time System prema referencama:** početni pregled hronologije je vertikalni niz datiranih kartica sa Add Event na kraju; događaj ostaje obična nova ili postojeća nota sa Open note. Osa, Calendar i Outline ostaju u donjem dock-u hronologije. Time System Editor ima levi meni Overview, Months, Week, Days, Years / Eras, Moons, Settings, desni pregled kalendara i odvojene Save/Cancel nacrte. Meseci/nedelja imaju promenu redosleda strelicama ili drag/drop, prestupna pravila ostaju uz Months, podržani su reset nedelje po mesecu, više imenovanih era i godina nula, opcione granice novih datuma, više mesečevih ciklusa (minute/offset/boja), format datuma sa kodovima/literalima i 12h/24h vreme. Moon ciklusi se prikazuju u kalendaru i pregledu. Store v11 dodaje samo opcione podatke; migracija ne menja rukopis, događaje niti apsolutne vremenske pozicije. Provere: novi time-system test, story-calendar, note-workflow, cloud-library, rehydration, project-settings, TypeScript i produkcijski build. Browser QA na sintetičkom projektu: sedam odeljaka, live preview, reorder/prestupni mesec, Cancel, Save/reload era/mesec/moon/format, događaj vezan za postojeću notu i neizmenjen tekst pri Open note.

> **2026-11-15 — Prikazi kao prekidači:** prvi klik na Split/Grid/List otvara prikaz, ponovni klik na aktivni prikaz vraća Write. Timeline u gornjoj traci koristi isto pravilo; Write ostaje Write. Izbor note i Split pane identiteti se ne menjaju. Provere: TypeScript, produkcijski build i browser QA za sva četiri prelaza i povratka.

> **2026-11-15 — Timeline u gornjoj traci:** Timeline je samostalna gornja navigaciona kartica pre +, uz postojeće sekcije; označava se kao aktivna umesto sekcije iz koje je otvorena. Zadržava postojeći kontekst sekcije/foldera i sve datume, kalendare i opcije. Klik na sekciju vraća prethodni note prikaz tokom sesije. Donji redosled je Write / Grid / List / Split, bez Timeline dugmeta. URL/cloud kompatibilnost ostaje preko postojećeg timeline view ključa, bez promene šeme. Provere: TypeScript, story-calendar, note-workflow, produkcijski build i browser QA Timeline/povratak/List/Split/reload.

> **2026-11-15 — Ikonice u List prikazu:** svaki red koristi sačuvanu ikonu i boju note, istim iconByName resolverom kao ostali prikazi; bez izabrane ikone koristi Note, bez boje muted temu. Podnote više ne menjaju izabranu ikonu u generički folder. Provere: TypeScript, produkcijski build i vizuelni browser QA sa tirkiznom lokacijom i ljubičastim likom.

> **2026-11-15 — Širine List kolona:** tabela i kolone automatski prate najduži tekst u svakoj koloni, bez razvlačenja preko panela i prelamanja naziva/labela/statusa. Kada tabela premaši panel, dostupan je horizontalni skrol. Provere: TypeScript, produkcijski build i vizuelna browser provera.

> **2026-11-15 — List prati izbor:** List prikazuje samo označenu notu i sve njene podnote, unutar aktivne sekcije/taba foldera; bez izbora prikazuje postojeći scope. Kolona Synopsis zamenjena je kolonom Label koja čita stvarnu labelu note (ili —), dok sinopsis ostaje u Info panelu. Provere: TypeScript, produkcijski build i browser QA na sintetičkom stablu sa drugim aktom, ugnježđenom notom i pojedinačnom notom; labele Revision/Final i odsustvo drugih aktova potvrđeni.

> **2026-11-15 — Grid boje i suvišan naslov:** uklonjen Grid · naziv izabrane note iznad kartica. Grid sada koristi boje background/card/foreground/muted/border aktivne teme umesto braon pozadine i krem kartica; boja note je vidljiva na ikoni i gornjoj ivici kartice, uključujući podrazumevanu ikonu. Selekcija, veličine, sinopsisi i drag/drop nisu menjani. Provere: TypeScript, produkcijski build i browser prikaz na sintetičkom projektu.

> **2026-11-15 — Zaštita tabova:** X dugmad su uklonjena iz gornje trake. Desni klik na dodatni tab nudi Delete i obaveznu potvrdu sa Cancel/Delete. Potvrda izričito kaže da se uklanja samo kartica, dok sve note i folderi ostaju u projektu; postojeće sekcije se vraćaju preko +/Show, a tabovi nota kroz Open as tab. Binder, Codex i Trash ostaju stalni. Potvrda je vezana za projekat da ne zatvori tab posle promene projekta. Provere: TypeScript, postojeći testovi očuvanja sadržaja tabova, produkcijski build i browser QA potvrde/otkazivanja/vraćanja.

> **2026-11-15 — 0.3.4, podešavanja romana prema referenci:** zupčanik u Workspace-u otvara široki dvokolonski Settings: Metadata (naslov, autor/pseudonim, postojeća/nova serija i indeks), Cover (JPG/PNG/WebP upload ili drag/drop, pregled i uklanjanje) i Danger Zone (Archive/Unarchive, Delete sa unosom tačnog naslova i backup opcijom). Save changes čuva naslov/autor/seriju i optimizovanu raster-koricu u privatnom cloud snimku; korica je ograničena na 700k znakova, bez udaljenih URL-ova i uključena u JSON backup. Postojeći bg/icon omoti ostaju ako nema slike. Dashboard prikazuje sliku i seriju i nudi Archived pregled sa vraćanjem. Arhiva ne menja note ni članstvo u kolekcijama. Brisanje čuva pre mutacije, uklanja članstva i vraća projekat/članstva pri neuspešnom cloud upisu. Stari import/export i manuscript compile ostaju u Backups & Export. Store v10 dodaje opcione metapodatke, bez prepisivanja starih projekata; cloud validator proverava nove vrednosti. Provere: project-settings, cloud roundtrip/izolacija/otkazivanje brisanja, migracije i regresije; browser QA na sintetičkom projektu: Save/reload, serija, upload korice, Dashboard prikaz, arhiva/restore, blokada Delete i postojeći izvoz.

> **2026-11-15 — Kraći natpisi:** dugmad na dnu levog panela sada glase Expand i Collapse. Akcije i ostali meniji ostaju isti.

> **Undo/Redo i automatska linija — aktuelno:** Undo/Redo dugmad u traci, Ctrl+Z, Ctrl+Y i Ctrl+Shift+Z rade nad aktivnim editorom. Istorija je odvojena po otvorenom editoru, u memoriji, do 100 snimaka; grupiše uzastopno kucanje i čuva HTML/poziciju selekcije. Reload, zatvaranje editora ili spoljna zamena teksta počinju novu istoriju, bez vraćanja zastarelih cloud snimaka. Browserov globalni Undo nije korišćen jer je QA pokazao da može menjati drugi Split panel. Samostalni red --- pretvara se u hr odmah pri trećoj otkucanoj crtici, bez Entera/razmaka; dodaje prazan pasus za nastavak. Paste, Undo/Redo, proza, code/pre, naslovi i liste ne pokreću automatsku konverziju. Undo vraća crtice bez ponovne konverzije. Nema nove šeme ni browser skladišta. Provere: editor-history, editor-divider, editor-headings, postojeći editor/paste/link testovi, TypeScript i produkcijski build; browser QA dva Split panela, prečica/dugmadi, trenutno nastajanje linije i Save/reload na sintetičkoj biblioteci.

> **2026-11-15 — H1–H6:** definisana semantička vizuelna hijerarhija u zajedničkom editoru (2 / 1.6 / 1.35 / 1.2 / 1.1 / 1 em), težina, prored i razmaci; prvi naslov nema dodatni gornji razmak. Padajući meni čuva selekciju dok toolbar dobije fokus, pouzdano primenjuje h1–h6/p na odgovarajući editor i odmah pokreće postojeći Save tok. Nivo se čita iz DOM položaja kursora, bez queryCommandValue zavisnosti. Ctrl+Alt+1–6 postavlja nivo, Ctrl+Alt+0 običan pasus. Nema prepisivanja rukopisa ili izmene šeme. Provere: editor-headings, rich-editor, TypeScript, produkcijski build; browser QA svih šest nivoa, veličina, Enter u običan pasus i Save/reload na sintetičkoj noti. Referenca za semantiku: https://obsidian.md/help/syntax (veličine su Katchamak skala, ne tvrdnja o identičnoj Obsidian temi).

> **2026-11-14 — Desni klik u praznom prostoru stabla:** kontekstni meni na praznom delu levog panela nudi Create top-level note, Expand all i Collapse all. Kreiranje ignoriše prethodno izabranu podnotu i dodaje na osnovni nivo aktivne sekcije; u tabu foldera kreira unutar tog foldera. Na samoj noti ostaje njen postojeći meni, a tekstualno preimenovanje zadržava browser meni. Otvaranje menija ne menja sadržaj niti briše izbor. Provere: TypeScript, regresija stabla, produkcijski build i browser QA na sintetičkim podacima.

> **2026-11-14 — Move to top level:** direktna opcija u zajedničkom meniju note (tri tačkice i desni klik) premešta notu sa celim podstablom na osnovni nivo iste sekcije. Na već osnovnom nivou je onemogućena. Identitet, tekst, metapodaci i veze ostaju isti; premestena nota ostaje selektovana. Iz folder taba prelazi na sekciju da se nova lokacija vidi. Provere: TypeScript, postojeća tree regresija, produkcijski build i browser QA sa Locations unutar Codex note.

> **2026-11-14 — Desni klik na notu:** otvara potpuno isti postojeći meni kao tri tačkice, bez dupliranja opcija ili akcija. Kliknuta nota se označava; Shift+F10/Context Menu taster otvaraju isti meni iz fokusiranog reda. Preimenovanje zadržava standardni tekstualni kontekstni meni. Provere: TypeScript, tastaturna regresija, produkcijski build i browser provera identičnih opcija/akcije Rename na sintetičkom projektu.

> **2026-11-14 — Navigacija stabla tastaturom:** klik na notu zadržava fokus na njenom redu. Gore/dole biraju prethodnu/sledeću vidljivu notu, prate otvorena podstabla i scope; skrivene i zatvorene podnote se preskaču. Levo/desno zatvara/otvara podnote i prelazi na roditelja/prvo dete; Home/End bira početak/kraj. Izbor se skroluje u vidljivo polje i koristi postojeći select (drugi Split panel ostaje isti). Inputi, meniji i modifikovane strelice ostaju neizmenjeni. Regresioni DOM test pokriva Chapter 10, fokus, granice, skriveno/zatvoreno, preimenovanje, scope, tab foldera i Split. Postojeći test redosleda usklađen je sa preimenovanjem starog Timeline prikaza u Outline iz prethodnog upstream commita.

> **2026-11-14 — Raspored radnih tabova:** Trash je izdvojen uz desnu ivicu srednjeg dela gornje trake i ostaje vidljiv nezavisno od horizontalnog skrolovanja. Binder/Codex i dodatne kartice sa dugmetom plus nalaze se levo od njega. Sačuvan je paralelni rad na kalendarima i Timeline-u sa GitHub main.

> **2026-11-14 — 0.3.2, Timeline i kalendar:** vremenska osa sa trajanjem/preklapanjem, mesečni Calendar i Chronicle prikazuju iste datirane note jedne knjige. Dosadašnji redosled kartica sačuvan kao Outline. Calendar settings uređuje mesece, nedelju, sate/minute, nazive era i prestupne cikluse; promena kalendara čuva apsolutnu poziciju događaja. Grupe sa bojama/filterima, zum, Go to date, Fit events, pomeranje događaja i kraja prevlačenjem. Događaj može da koristi postojeću notu i otvara njen tekst; uklanjanje datuma ili grupe ne briše sadržaj. Store v9 čuva staru strukturu bez izmišljanja datuma. Provere: story-calendar, cloud roundtrip, migracija/Trash, postojeće note/link regresije, TypeScript i browser QA sa sintetičkim podacima.

> **2026-11-14 — 0.3.1, Codex uz rukopis:** Link/Ctrl+K preuzima označeno ime, nudi postojeće note i Create and link za novu praznu običnu Codex notu, na osnovnom nivou ili unutar izabrane Codex note. Kreiranje ne napušta rukopis i čuva eksplicitnu vezu u Details. Umetanje linka čuva postojeće formatiranje, prazne pasuse i označene završne razmake (Chromium insertHTML regresija). Klik na internu vezu otvara pregled, Ctrl+click otvara notu; Open beside prikazuje cilj u drugom Split panelu. Plava strelica vraća prethodnu notu, tab foldera i oba panela/režim. Kratak trag navigacije živi samo u tekućoj sesiji, ne u cloud sadržaju niti browser skladištu. Mentions dodaje All notes/Manuscript i pretragu referenci. Nema novih tipova entiteta, AI-ja ni izmene šeme; store ostaje v8. Provere: note-workflow, React note-link-dialog, postojeće editor/link/cloud regresije, TypeScript i produkcijski build; browser QA samo na sintetičkom projektu.

> **Integrisana celina 0.3.0:** objedinjeni rad na aliasima, stabilnim inline vezama i povratnim referencama sa paralelnim GitHub izmenama: per-occurrence Codex linkovi sa izborom cilja/preskakanjem, tabovi foldera i Timeline. Timeline poštuje aktivnu sekciju i folder; otvaranje reference zadržava Write/Split režim. Izvoz nudi izbor Binder nota i odvojeno čitljivu kopiju svih sekcija. Postojeća istorija i sadržaj projekata ostaju sačuvani.

> **2026-11-14 — Katchamak 0.3.0, pisanje i povezana projektna biblioteka:** pregledani dostupni razgovori vezani za Katchamak/Novel Studio, Scrivener organizaciju i linkovanje. Najnoviji zahtev: bez ugrađenog AI-ja, postojeća aplikacija, sačuvani rukopisi i slobodna Note hijerarhija. Dodati stabilni inline linkovi po ID-u (Link/Ctrl+K, Ctrl+click), povezivanje bilo kojih sekcija, povratne reference, brzi pregled note, korisnički aliasi i opciono povezivanje nedvosmislenih Codex imena na klik. Mentions jasno razdvaja gde se nota referencira i šta se pominje u njoj. Pretraga rangira naslov/alias ispred sadržaja, ima tastaturnu navigaciju i Ctrl+Shift+F. Ctrl+S završava cloud Save. Export manuscript bira Binder note po postojećem redosledu i preuzima HTML/Markdown; JSON backup ostaje kompletan. Ispravljeni HTML prikaz sinopsisa, dvostruko sabiranje reči u List i veštačko povećavanje broja reči posle linkovanja. Učitani HTML editor sanitizuje; izgubljeni linkovi ne brišu reference. Store v8 dodaje opcione aliase uz očuvane migracije, note, Trash i veze. Nova verzija aplikacije nudi Save & reload bez automatskog prekidanja pisanja. Trenutni cloud i odvojeni GitHub izvor ostaju. Novi testovi: knowledge/export/migracija, povezivanje imena, RichEditor bezbednost/paste/navigacija; browser QA na odvojenim sintetičkim podacima. Detalji odluka: PRODUCT_DIRECTION.md.

> **2026-11-13 — Paste čuva format bez boja izvora:** RichEditor obrađuje clipboard HTML/plain text, zadržava prazne pasuse i redove, fontove, prored, razmake, poravnanje, uvlačenje, liste, bold/italic i strukturu tabela. Boje teksta i pozadine uklanjaju se radi teme aplikacije. HTML se sanitizuje; klasa Office/Docs stilovi za tekst se prenose inline. Test koristi jsdom sa DOMPurify i proverava prazne redove, stilove, izolaciju boja i uklanjanje opasnog HTML-a. Važi i za Split editore i Inspector jer dele RichEditor.

> **2026-11-13 — Reload bez čekanja cloud snimka:** radna lokacija se sinhrono zapisuje u URL fragment (#workspace sa projektom, sekcijom, notom, panelima i view-om; #library za Dashboard). Pri učitavanju URL ima prednost nad cloud navigacijom; reference se proveravaju prema autentifikovanoj biblioteci. Nema localStorage-a. Regresioni test proverava reload pre debounce/cloud upisa i povratak iste note i Write prikaza.

> **2026-11-13 — Reload vraća radnu lokaciju:** cloud snapshot pamti aktivni projekat, sekciju, otvorenu notu, oba Split panela i lokaciju kolekcije na Dashboard-u. Pri otvaranju se vraćaju postojeće reference; obrisani projekti/note se bezbedno preskaču. Pozadinski refresh ne menja trenutnu navigaciju. Test proverava povratak projekta, Binder sekcije i iste note posle ponovnog otvaranja.

> **2026-11-13 — Poslednji view:** Write/Split/Grid/List čuva se uz cloud biblioteku naloga i vraća pri ponovnom otvaranju. Promena ekrana već zadržava globalni view; osvežavanje podataka iz drugog prozora ne prebacuje trenutni prikaz. Regresioni test proverava Write posle ponovnog otvaranja i List posle reload-a.

> **2026-11-13 — Binder plus prati izbor:** dugme Add note u zaglavlju stabla dodaje novu praznu Untitled notu kao poslednje dete izabrane note/foldera u aktivnoj sekciji. Za Act 1 sa Chapter 1 i Chapter 2, nova nota ide posle Chapter 2 unutar Act 1. Roditelj se otvara, nova nota se selektuje i omogućava se preimenovanje. Bez izbora ili sa izborom iz druge sekcije, dodaje se na kraj osnovnog nivoa trenutne sekcije. Stvarni React DOM click test pokriva raspored, note unutar nota, otvaranje zatvorenog roditelja, prazno telo, preimenovanje, root fallback i izolaciju sekcija; uključen u automatske provere.

> **2026-11-13 — Popravka blokiranog ulaska zbog pune browser memorije:** preostali persist middleware profila i izgleda pokušavao je localStorage upis tokom cloud inicijalizacije i prekidao otvaranje biblioteke sa QuotaExceededError. Oba UI store-a sada koriste isključivo stanje učitano sa Account API-ja, bez browser cache-a. Stari browser podaci nisu brisani. Regresioni testovi pokrivaju zabranjen pristup browser storage-u i punu kvotu tokom cloud otvaranja, kreiranja, Save, refresh-a i rešavanja konflikta.

> **2026-11-13 — Cloud verifikacija uživo:** Sites cloud verzija objavljena uspešno; kreirana probna kolekcija i projekat, unet tekst i kliknut Save. Drugi otvoreni prikaz automatski je dobio isti projekat i tekst; izmena iz drugog prikaza ostala je nakon punog reload-a prvog. Account Storage prikazuje samo cloud bez root/picker kontrole, svih osam vlasničkih tabova dostupno. Probni projekat „Provera cloud čuvanja” je privatno sačuvan na korisnikovom nalogu kao dokaz provere. About provera ažurnosti koristi stvarni sourceTree, izgled se čuva po nalogu i whitelist testovi prolaze.

> **2026-11-13 — AKTUELNO: isključivo Sites cloud čuvanje (izričita promena korisničkog zahteva).** Lokalni root/folder picker i memorijski Preview režim uklonjeni su iz aktivne aplikacije. D1 `cloud_libraries` čuva privatni indeks i revision po autentifikovanom nalogu, R2 privatne nepromenljive snimke biblioteke i priloge. Dashboard, kolekcije, svih šest sekcija i Save koriste isti API u Preview-u i browseru. Automatsko čuvanje i osvežavanje; konflikt drugog prozora zaustavlja upis bez gubitka otvorenih izmena. Account obuhvata Profile, Appearance, Membership, Security, Notifications, Storage, About i Admin za vlasnika. Postojeći fajlovi na računaru nisu brisani niti automatski uvezeni. Za lokalne projekte kasnije se pravi poseban razvojni zadatak. Raniji zapisi o root folderima ispod su istorija, ne važeća arhitektura. GitHub ostaje backup izvornog koda, bez korisničkih projekata. Provere: TypeScript; cloud API i klijent, izolacija naloga, CSRF, Unicode tekst, prilozi, čitanje novijih izmena, konflikti i oporavak posle neuspešnog upisa; migracije postojećih šema i Sites produkcijski build. Automatske provere sada koriste cloud build; Windows installer samo na ručno pokrenutom CI workflow-u.

## Istorijski pregled razvoja Kachamaka

Odluke, otvorena pitanja i naredni koraci u ovom delu pripadaju prvobitnim fazama razvoja.

> **2026-11-13 — Neuspešan izbor root-a u Preview-u, potvrđeno ograničenje:** native showDirectoryPicker ostaje bez odgovora i u minimalnoj top-level test stranici ovog hosta. Lokalni HTTP i iframe konektor nisu dobili potreban pristup iz javnog Preview-a i nisu zadržani kao rešenje. Choose library root sada prikazuje čekanje, nakon 5s jasno kaže da root NIJE izabran ili sačuvan, nudi Cancel i ostavlja postojeći root netaknut. Cancel ignoriše kasni rezultat i zatvara pomoćni permission prozor. Stvarno čuvanje writable root-a u ovom Preview hostu NIJE potvrđeno; obični Chrome/Edge tok i per-account IndexedDB ostaju neizmenjeni. Ispravljen i CRLF packaging problem uz node --check generisanog Worker-a.

> **2026-11-13 — Stvarni folderi u ugrađenom prikazu:** ukinuto automatsko pokretanje zasebne memorijske biblioteke kada picker nije dostupan i uklonjeno Load library for Preview iz normalnog interfejsa. Isti Dashboard i isti storage adapter koriste stvarne directory handle-ove. Cross-origin iframe otvara top-level permission prozor sa istog origin-a; proveravaju se origin, source, nonce i isti prijavljeni nalog, zatim se granted handle vraća Preview-u i pamti po nalogu. SecurityError/NotAllowedError direktnog pickera nudi isti tok. Otkazivanje ne stvara kolekciju. Povratak u prozor ponovo čita isti vault bez zamene nesnimljenih izmena i uz očuvanu lokaciju. Status prazne biblioteke više ne tvrdi da je nešto sačuvano. Jedinični testovi: dozvole, poruke, izolacija, disk reload, kreiranje, prava lokalna struktura. Ograničenje verifikacije: cloud Chrome je i u top-level testu odbio native picker sa NotAllowedError; stvarna Windows ChatGPT host podrška nije potvrđena i ne tvrdi se da je platformska blokada uklonjena.

> **2026-11-13 — Prijava:** Sites zahteva ChatGPT prijavu. Lokalni folderi vezani su za platformski user ID na tom browseru i uređaju. Novi nalog počinje prazno; stari anonimni profil se ne prisvaja. Account prikazuje email i odjavu nakon čuvanja. Testovi proveravaju anonimni pristup i izolaciju dva naloga.
> **2026-11-13 — Ista biblioteka u Preview-u:** dodat Load library for Preview preko directory inputa. Fajlovi se čitaju lokalno u memorijsku radnu kopiju kroz isti loader i isti UI; nema upload-a ili browser perzistencije rukopisa. U Preview-u izmene idu samo u memoriju, Save izvozi project JSON backup-e i status to jasno prikazuje; beforeunload štiti neizvezene izmene. Normalni vault handle i fajlovi ostaju netaknuti. Test pokriva učitavanje realne biblioteke, iste kolekcije/projekte, uređivanje, nezavisnost diska i povratak normalnom root-u.

> **2026-11-13 — Jedan library root po nalogu:** Account → Storage nudi Choose library root i prikazuje naziv foldera. Bira se jednom; sve nove kolekcije i projekti se automatski gnezde u vault. Novi registry ključ po nalogu čuva samo root handle; stari višestruki koreni ostaju sačuvani ali se ne prisvajaju. Save koristi postojeću dozvolu i traži obnovu samo kada browser više ne daje pristup; ne otvara ponovo picker. Testovi proveravaju više kolekcija i root projekat uz jedan izbor, reload, dozvole, premeštanje, privatnost i odvojene naloge.

> **2026-11-13 — Account Settings i Admin:** Profile sa avatarom i imenom, Membership sa serverskom licencom, Security preko ChatGPT prijave, Notifications sa sačuvanim preferencijama bez email slanja, Storage. Admin određen serverskim KATCHAMAK_ADMIN_EMAIL (vlasnik Sites-a), member nema admin API pristup. D1 čuva isključivo profile, licence i audit, nikada rukopise ili lokalne putanje. Admin može dodeliti lifetime/vremensku licencu po emailu, opozvati licencu, suspendovati/vratiti pristup. Vlasnik je zaštićen. Dodate schema-only Drizzle migracije i testovi autorizacije, CSRF-a, licenci i izolacije naloga. Naplata i automatske pretplate još nisu uključene.

> **2026-11-13 — Prijava i izolacija biblioteke:** Sites zahteva ChatGPT prijavu pre serviranja aplikacije. /api/account vraća identitet iz platformskih headera, bez keširanja. Lokalni direktorijumi u IndexedDB-u vezani su za taj ID, svaki nalog počinje prazno i pamti samo sopstvene dozvole na konkretnom browseru/uređaju. Stari anonimni profil se ne prisvaja automatski. Account omogućava odjavu nakon uspešnog čuvanja. Testovi pokrivaju anonimni pristup, razdvajanje dva naloga i povratak na sopstvene foldere.

> **2026-11-13 — Kreiranje kolekcije:** čuvanje najpre proverava izabrani folder bez pregledanja drugih foldera na lokaciji. Test pokriva nedostupne susedne foldere i preimenovanje.

> **2026-11-13 — Sites Save popravka:** preneta GitHub ispravka pronalaženja foldera po ID-u posle preimenovanja u Exploreru. Save i Retry save obnavljaju dozvolu za upis bez ponovnog učitavanja ili gubitka otvorenih izmena. Test lokalnih foldera potvrđuje oba slučaja, Markdown, priloge, premeštanje i zaštitu od spoljnih izmena. TypeScript provera prolazi.

> **2026-11-12 — Save posle preimenovanja foldera:** usklađen desktop Account 0.2.4 sa novom web bibliotekom. Pri čuvanju se folderi ponovo pronalaze preko ID-a u metapodacima, bez učitavanja stare verzije preko trenutnih izmena. Naziv foldera ostaje nezavisan od naslova projekta/kolekcije. Testovi na disku proveravaju preimenovanje projekta i roditeljske kolekcije u Exploreru, zatim Save i premeštanje uz očuvane priloge.

> **2026-11-12 — Oporavak nedostupne putanje pri Save:** traka greške omogućava Save current edits to a new folder. Čuva trenutni rukopis sa istim ID-em u novom izabranom folderu i ažurira putanju; ne učitava stariju disk kopiju preko nesnimljenih izmena.

> **2026-11-11 — Account Settings (0.2.4):** Account padajući meni prema referenci; Profile sa lokalnom fotografijom, prikazanim imenom i pseudonimom za nove projekte. Appearance: Dark/Light i Small/Normal/Large sa čuvanjem. Storage & Backup: podrazumevani folder preko Browse, automatske kopije izvan izvornog koda (do 20 verzija po projektu), Open backups folder; postojeći izvoz JSON-a ostaje u menijima projekta. About: stvarna verzija, provera javno dostupnog izdanja na klik, lokalne novosti i informacije o licenci. Privatni GitHub nema javni update feed; aplikacija to jasno prikazuje, bez ugrađenih kredencijala ili obaveznog interneta. Postojeći rukopisi i njihove migracije nisu menjani.

> **2026-11-11 — GitHub 0.2.3 + web biblioteka sa lokalnim folderima:** Sites služi praznu aplikaciju. Lokalni profil pamti samo lokacijske File System Access dozvole/handle-ove u IndexedDB-u; rukopisi i kolekcije nisu u localStorage-u. Svaka nova top-level kolekcija/projekat pita gde da napravi folder; sadržaj kolekcije se gnezdi bez novog pitanja. Kolekcije su folderi, projekat ima project.json, Notes/*.md i Files. Sadržaj se pri otvaranju čita sa diska. Desktop čuvanje ostaje aktivno samo pod Tauri-jem. Testovi pokrivaju različite korene, gnežđenje, Markdown, prateće fajlove, ponovno učitavanje, neuspešan upis/ponavljanje, premeštanje, promociju pri uklanjanju kolekcije, privatnost i obnovu dozvole. Cloud browser blokira showDirectoryPicker (NotAllowedError), pa sistemski dijalog nije potvrđen uživo; UI pregled i TypeScript su provereni. Lokacije pripadaju profilu konkretnog browsera, bez cloud sinhronizacije naloga.

> **2026-11-11 — Help Center na Dashboardu (0.2.3):** Help sada otvara padajući panel prema referenci, sa pretragom, grupama Learn Katchamak / Your Projects / Support & Feedback, What’s New i About. Stavke otvaraju lokalne članke u istom panelu, uz povratak na listu. Panel se zatvara preko X, Escape ili klika izvan njega; pretraga se resetuje po zatvaranju. Windows vizuelna provera potvrdila je raspored, filtriranje i otvaranje članka bez interneta. Čuvanje projekata nije menjano.

> **2026-11-11 — Projekti odvojeni od aplikacije (0.2.2), lokalno provereno:** uklonjeni privatni početni projekti i podrazumevani vlasnik iz aplikacije. Nova instalacija počinje prazno. Desktop projekti su zasebni `.katchamak` folderi sa `project.json`; biblioteka pamti samo putanje. Dodati izbor lokacije, Open, automatsko čuvanje, upis pri zatvaranju, prethodna `.bak` kopija, recovery i prenos postojeće biblioteke bez brisanja. Rukopisi i stari WebView2 profil nisu menjani tokom razvoja. Detalji u DESKTOP.md.

> **2026-11-11 — Windows desktop migracija pripremljena i lokalno proverena:** postojeći GitHub kod iz `c703f1e` preuzet u `C:\Katchamak`; prethodna lokalna Sites istorija sačuvana na `sites-history-preserved`, izvorna radna kopija nije menjana. Dodati Tauri 2 omotač, lokalni fontovi, samostalni statički build i automatika koja proverava pre commit/push-a bez automatskog prepisivanja rada. Podaci i store migracije nisu menjani. Detalji u DESKTOP.md; TypeScript, svi postojeći testovi, novi testovi automatike, offline asset provera i nativni release build prošli su. Napravljen Windows NSIS installer (212 MiB) sa offline WebView2 paketom. GitHub commit/push se izvršava po završetku ovih provera.

> **2026-11-11 — OBJAVLJENO: Tačka 7 (Inspector reorg) na GitHub `main`.** Commit `e3045257e263d8353710e18e424aa04ffc19c1d9` push-ovan fast-forward (`fea7ee0..e304525`, bez force-a) i verifikovan na remote-u. GitHub Actions automatski gradi i objavljuje na postojećem Sites-u; identitet objave potvrđen na sajtu: `/api/app-version` i `/app-version.json` vraćaju `sourceCommit` `8c10d1cd93fc06125312dd857a42afd5f3f687ac` i `sourceTree` `68e11ebf77a2e33e1e953808ce1d9210a4e73d14529f45d9d8da17ca6c34dc3f` (sadržajni hash aplikacionih ulaza — identičan lokalnom buildu i CI-ju), `dirty:false`. Push urađen iz GLM okruženja; token isključivo u `~/.git-credentials` (0600), remote URL čist.

> **2026-11-11 — AUTOMATSKO USAGLAŠAVANJE UKLJUČENO.** GitHub `main` je glavni izvor. `bun run dev` preuzima najnoviji kod i pokreće automatski commit/push završenih izmena posle provera; za postojeći server pokrenut je `sync:watch`. Pre višefajlnih agentskih izmena koristiti `bun run sync:pause`, po završetku `bun run sync:resume`. GitHub Actions automatski proverava, gradi, objavljuje aplikaciju na postojećem javnom Sites-u i proverava stvarni HTML/JS/CSS. Stvarna oblačna objava i provere prošle su za commit `42ecfbb` / run `42998803144`. Sites adapter v172 koristi R2 isključivo za pakete aplikacije i GitHub OIDC autorizaciju bez servisnih tokena. Otvoreni prikazi proveravaju novu verziju na 15s; lokalni kod proverava GitHub na 30s, uz recovery granu i stash pre preuzimanja tuđeg koda. Promene samog hosting adaptera traže native Sites objavu; uobičajene izmene aplikacije su automatske. Detalji i stanje su u `README.md` i `.openai/release.json`.

> **2026-11-11 — OBJAVLJENO: Dashboard biblioteka, Sites verzija 171.** Nikola je izričito odobrio objavu verzije 171. Novi Dashboard i provera identiteta objave su na GitHubu (`10691ff7c50d2c41f97e60dfd4eddf9156c01a0d`). Sites potvrđuje uspešnu objavu; Kachamak alat za otvaranje u razgovoru vraća isti `sourceCommit`, `sourceTree` i build kao provereni lokalni paket. Sajt: https://nikola-novel-studio.morana-bloodline.chatgpt.site . Uputstvo za nastavak rada je u `README.md`, a identifikatori objave u `.openai/release.json`. Starije beleške ispod o čekanju odobrenja opisuju prethodni korak i više nisu aktuelni status.

> **2026-11-11 — Dashboard biblioteka, lokalna verzija za pregled:** uklonjeni banner i „My Collections“. Dodati hijerarhija kolekcija, folderi i vertikalne korice, drag & drop između stabla i biblioteke, zaštita od ciklusa, putanja za navigaciju i nezavisni skroleri. Širina levog panela, Grid/List, zoom korica i otvorena lokacija se pamte. Collections store v2 migrira postojeće kolekcije bez promene ID-eva i članstava; manuscript store v6 i Workspace nisu menjani. **Objava na Sites-u i GitHub push čekaju Nikolino odobrenje po trenutnom zahtevu.** Lokalni browser testovi i build prolaze; TypeScript ima samo dve postojeće greške u `examples/websocket`. Sites razvojni Preview blokiran je greškom relay-a (`timed out waiting for relay readiness`); deljeni browser alat prijavljuje grešku sandbox-a. Automatske browser provere i screenshot urađeni su lokalno, u izolovanim testnim kontekstima.

> **2026-11-10 — Dashboard kompozicija:** široki hero koristi ambijent iste originalne slike na bočnim delovima, dok jasna slika ostaje cela. Visina je ograničena na 38vh / 400px; kolekcije imaju uži panel, a kartice projekta kompaktnije proporcije i prilagodljiv broj kolona.

> **2026-11-10 — Ctrl + skrol:** Dashboard koristi nativni wheel listener sa passive:false; Ctrl + skrol menja uvećanje istog prikaza koji kontrolišu dugmad. Običan skrol ostaje neizmenjen. Provere pokrivaju smer, trackpad, wheel jedinice i uklanjanje listenera.

> **2026-11-10 — Pregledniji Dashboard:** visina bannera ograničena je prema visini prozora, uz celu sliku i očuvane proporcije; naslov je pomeren ulevo. Kontrole u gornjoj traci omogućavaju promenu uvećanja Dashboarda između 70% i 130%, sa povratkom na 100%.

> **2026-11-10 — Dashboard:** banner je proširen iza naslova i podnaslova uz očuvane proporcije cele slike; dugmad Collection i Project dobila su usklađen tamno-zlatni izgled, uz postojeće funkcije.

> **2026-11-10 — Provera Trash stavki pri uvozu:** backup koji sadrži stavku Trash-a sa nepoznatom sekcijom odbija se pre upisa, jer se takva stavka ne bi mogla vratiti. Dodate su provere odbijanja bez izmene postojeće biblioteke i uvoza i vraćanja ispravne stavke. Dijalog trajnog brisanja, otkazivanje i Restore provereni su i kroz probni interfejs.

> **2026-11-10 — Provera lokalnog čuvanja:** dugme Save ponovo pokušava da upiše podatke i proverava da li se sačuvani projekti poklapaju sa trenutnim podacima. U slučaju greške upozorava i upućuje na izvoz JSON backupa. Informacije o čuvanju ne tvrde da postoji zasebna recovery kopija; Vault još nije dostupan. Dodate su provere neuspelog i ponovljenog upisa.

> **2026-11-10 — Bezbedniji Trash:** trajno brisanje pojedinačne beleške traži potvrdu; nove obrisane beleške vraćaju se na ranije mesto među susednim beleškama. Starije stavke bez podatka o položaju i dalje se vraćaju na kraj. Verzija čuvanja je v6, uz očuvanje postojećih v5 podataka; dodate su provere čuvanja i vraćanja podataka.

> **2026-11-10 — Sačuvana prazna biblioteka:** primeri se učitavaju samo pri prvom korišćenju; postojeća prazna biblioteka se više ne popunjava automatski posle ponovnog učitavanja. Automatski su provereni prvi ulazak, prazna biblioteka i očuvanje postojećeg projekta; build i TypeScript provera su prošli.

> **2026-11-10 — Meni projekta:** sa Dashboarda se može izvesti JSON backup ili zatražiti trajno brisanje projekta uz potvrdu. Backup testnog projekta sa beleškom je izvezen i ponovo uvezen, a dijalog za brisanje proverava upozorenje; build i TypeScript provera prošli su na GitHub Actions.

> **2026-11-10 — Pretraga i bezbedniji uvoz:** pretraga projekta nalazi tekst u sadržaju, sinopsisu i beleškama, kao i po naslovu. Uvoz proverava osnovnu strukturu projekta i stabla pre čuvanja; neispravna datoteka se odbija bez menjanja podataka. Provereni su pronalaženje reči u tekstu i uvoz ispravnog i neispravnog probnog backupa; build i TypeScript provera prošli su na GitHub Actions.

> **2026-11-10 — Dashboard kolekcije i prikazi:** lokalne kolekcije (kreiranje, preimenovanje, uklanjanje kolekcije bez brisanja projekata, višestruko članstvo projekata), sortiranje, grupisanje po autoru, Grid/List i Help su povezani. Kolekcije se čuvaju odvojeno u browseru; postojeći pojedinačni JSON backup projekta ne sadrži kolekcije. Provereno u probnoj verziji: kolekcija i članstvo posle reload-a, prikazi, sortiranje, grupisanje i dijalog za bezbedno uklanjanje; build i TypeScript provera prošli su na GitHub Actions.

> **2026-11-10 — Dashboard:** dugmad Project, Import i Account povezana su sa postojećim funkcijama; pretraga filtrira projekte po naslovu i autoru. Provereni su kreiranje i otvaranje projekta, čuvanje posle osvežavanja, pretraga, dijalog naloga, uvoz ispravnog i odbijanje neispravnog JSON-a. Build i TypeScript provera aplikacije prošli su na GitHub Actions. Collection, Sort, Group i Grid/List ostaju nedovršeni.

> **Ažurira se posle SVAKOG završenog zadatka** (pravilo `AGENTS.md` §3.9).
> Čita se na početku sesije, posle `AGENTS.md`, pre bilo kakve izmene.
> **Preuzimanje u ChatGPT:** 2026-11-10 — nova osnova je GitHub commit `cbf05c1a6a4e6dd80bb9eb50ff6b78568970b33f`. Dashboard i editor otvoreni i provereni; dodat samo sloj za pokretanje i objavu kroz Sites.
>
> **Prethodna izmena:** 2026-11-10 (sesija: **Dashboard — ispravka proporcija**
> — donji deo po referenci: sidebar ~19% širine, skoro-crna pozadina
> #0a0c10 umesto toplo braon, krupniji toolbar (h-11) i pretraga 310px,
> Grid/List zlatni segmented skroz desno, kartice 230px sa coverom ~44%
> širine i krupnijom tipografijom. Banner, funkcije, Workspace i podaci
> NIJE diran — samo klasa boje gradijenta ispod bannera (bez šava).

---

## 1. Šta je ZAVRŠENO (verifikovano u kodu)

Store **v5** · zadnji poznati build: **čist** (09.11.2026, uz Grid zadatak).

| # | Stavka | Gde u kodu |
|---|--------|------------|
| 1 | Donja traka radne površine: Target ikonica skroz levo, word count u sredini — **reči otvorene note** (`ownWords`: content + Synopsis + Notes, kao u Scriveneru; zbir celog romana `novelWords` samo kad ništa nije selektovano) (ispravka 09.11. po Nikoli — „i dalje ne radi kako treba"), **Split/Write/Grid/List uz desnu ivicu srednjeg panela** | `NotesSection.tsx` |
| 2 | Everything is a Note — svi tabovi isti note sistem (Codex uključen; migrate v3→v4) | `types.ts`, `store.ts` |
| 3 | Slobodna hijerarhija — novi notes uvek `kind:"doc"`, ime/ikona/boja po korisniku | `types.ts` |
| 4 | Klik na ikonu note → icon picker popup (i preko menija „Change icon") | `NoteTree.tsx` |
| 5 | Tri-dot meni (tačna struktura iz dokumenta) + Move dijalog (izbor bilo kog root-a/note-a za parenta) | `NoteTree.tsx` |
| 6 | **Grid** (zadata 09.11.): Scrivener index kartice (ikona + naslov + Synopsis), papir `#efe6cf` na pluti `#241c12`, caption „GRID · <nivo>", jedan nivo hijerarhije, dupli klik → Write, drag & drop reorder (`destIndex` u `moveNodeTo`), „+ New note" u otvoreni nivo; **store v5** (migracija `view:"grid"`→interno `"corkboard"`) | `Corkboard.tsx` |
| 7 | Ispravke 09.11.: header linije piksel-poravnate (header = panelWidth+1); **mod prikaza se više ne resetuje** (ostaje poslednji aktivan kroz tabove/otvaranje/izlaz) | `NotesSection.tsx`, `store.ts` |
| 8 | **Split (09.11., kao u Scriveneru; dve ispravke istog dana)**: formatna traka (traka 2) je JEDNA fiksna instanta iznad svega — NE duplira se po panelu; **lenjir je u SVAKOJ radnoj površini** (RulerRow + strana u zajedničkom zoom omotu panela) i **svaka površina ima SVOJ odvojeni zoom** (`paneAZoom`/`paneBZoom`, Ctrl+skrol nad tom površinom, `stopPropagation` da ne dira midZoom; null → nasleđuje midZoom); deli se radna površina: dva identična editora (EditorPage) + razdelnik (0.2–0.8, persist), klik na površinu je bira (zlatna 2px linija na vrhu), klik na notu otvara SAMO u izabranoj — druga ostaje; prvi ulazak klonira otvorenu notu u oba; inspector/brojač/highlight prate fokusiranu; font/veličina/prored u store-u (`editorFont/Size/Spacing`) — zajednički za traku i sve strane; brisanje/prazni/nova nota/promena romana sve pokriveno | `SplitEditors.tsx`, `WriteArea.tsx`, `CtrlZoom.tsx`, `NotesSection.tsx`, `store.ts` |
| + | Već postoje: Trash sa restore-om, **top bar u JEDNOJ traci (h-10)** — Home+Search levo, tabovi Binder/Codex/Planning/Research/Templates/Prompts/Trash u sredini (svi u jednom redu), Tree Scope+Save+Account+Settings desno; **druga traka (h-10, poravnata)** = header stabla | editor toolbar (jedan red, px-4 kao tabovi) | Info/Details/Mentions tabovi (BEZ ikonica, bez okvira — svetli samo selektovani zlatnom pilulom, po Nikoli); levi panel (stablo, ⓘ popover), desni panel (Label+Status+boja, Synopsis/Notes, NoteMetaBar), resizer-i, app-shell bez skrola stranice (`globals.css`) | `Workspace.tsx`, `NoteTree.tsx`, `WriteArea.tsx`, `RightPanel.tsx`, `PROJEKT-KONTEKST.md` §3 |

## 2. Šta je U TOKU

- **Tačka 8 — Toolbar dopune: URADENA I TESTIRANA (lokalno), commit + push slede prijavi** (detalji u Dnevniku).
- Kontinuitet i backup infrastruktura — **ZAVRŠENO 09.11.** (`AGENTS.md`,
  `PROJECT_STATUS.md`, `scripts/backup.sh`, dnevni cron u 03:00 — nakon
  restarta okruženja 11.11. cron ponovo kreiran kao **ID 524156**
  (stari 517453 je nestao sa starom sesijom), sigurnosni fix `.env`; sve
  verifikovano — vidi §6 i Dnevnik). Ovaj odeljak se puni novim započetim
  zadatkom, a prazni posle svakog završenog.

## 3. Šta je SLEDEĆE (po redu — „ajmo redom")

Tačke 1–8 završene (tačka 8 urađena i testirana 11.11. — detalji u Dnevniku). Sledeća je **tačka 9**:

9. **Tabovi — pravila**: obavezni (ne mogu se brisati ni preimenovati): Binder, Codex,
   Trash; brisljivi: Planning, Research, Templates, Prompts; korisnički custom tabovi.
10. **Top bar — „Current Note" dropdown** (ime aktivne note desno u topbaru).
11. **Storage/eksport** — Vault (Markdown fajlovi) + Master Backup_<Project>.json;
    eksport: Importable Master, HTML, Markdown, JSON.
12. **Dashboard** (početni ekran projekta; detalje pitati Nikolu kad dođe na red).

## 4. Otvorena pitanja (pitati Nikolu kad dođe na red)

- Meni u kodu: **„Create note"** vs screenshot: **„Create sub-page"** — koje ime?
- Screenshot menija ima **„Edit permissions"** koju arhitektura dokument ne
  pominje — dodati li je?

## 5. Ključne odluke (hronološki, najnovije dole)

- Naziv mode-a je **„Grid"** — Nikola je eksplicitno zabranio preimenovanje u
  „Corkboard" („NISAM TI DOZVOLIO DA PROMENIŠ Grid u Corkboard"). Interno se
  view zove `corkboard`, korisniku se prikazuje „Grid".
- `KACHAMAK-ARHITEKTURA.md` je autoritativna specifikacija; kad se ona i
  `PROJEKT-KONTEKST.md` razilaze, dokument pobeđuje; Nikolaova trenutna reč
  pobeđuje sve.
- App-shell: `html,body{height:100%;overflow:hidden}` — stranica nikad ne
  skroluje, samo unutrašnji kontejneri (`kachamak-scroll`).
- Mod prikaza (Split/Write/Grid/List) se ne resetuje ni pri kom otvaranju.
- **09.11. — bezbednosna odluka:** `.env` (sadrži `DATABASE_URL`) je bio u git
  indeksu i u oba backup zipa, od kojih jedan stoji u javnom `public/`. Ispravljeno:
  `.env` izbačen iz git indeksa (`.gitignore` već pokriva `.env*`), zipovi
  rebuildovani bez njega, `scripts/backup.sh` ima secrets-guard. Git nema remote,
  pa ništa nije napustilo radni prostor; stara istorija se NE prepravlja.

## 6. Backup & kontinuitet — mehanizmi i status

| # | Mehanizam | Šta štiti | Status |
|---|-----------|-----------|--------|
| 1 | Workspace persistencija (`/home/z/my-project`) | gubitak sesije | uvek aktivan |
| 2 | Git checkpointovi (platforma) + commitovi posle zadataka | prepisivanje koda, istorija | aktivan (zadnji: 09.11 08:02) |
| 3 | `backups/kachamak-<stamp>.zip` — snapshotovi (čuva se 12) | brisanje/korupcija | `scripts/backup.sh` |
| 4 | `download/kachamak-aplikacija.zip` — kopija za Nikolu | prenos izvan radnog prostora | osvežava skript |
| 4b | `download/kachamak-backup-<datum>.zip` — datumovane kopije | istorija za Nikolu | ručno |
| 5 | `public/kachamak-aplikacija.zip` — cloud kopija na preview deploymentu | gubitak celog workspace-a | osvežava skript |
| 6 | **Cron „Kachamak — dnevni backup", 03:00 (Europe/Belgrade)** | zaboravljena ručna kopija | konfigurisan (ID 524156, ponovo kreiran 11.11. nakon restarta okruženja) |

- **Restore postupak:** `PROJEKT-KONTEKST.md` §0 (prvo cloud link, onda
  Nikolaov zip; uvek `bun install && bun run build` posle raspakivanja).
- **Napomena o cloud URL-u:** preview URL se menja sa deploymentom; stari
  (`preview-dev-4f587c…space-z.ai`) vraća 404 od 09.11. Trenutni link vidi
  Nikola u platformi (dodati `/kachamak-aplikacija.zip`); fajl u `public/` je
  uvek svež, pa važeći deployment uvek servira najnoviji backup.
- **Zadnja verifikacija:** 09.11.2026 — snapshot kreiran, `unzip -t` čist,
  restore-drill (raspakivanje u /tmp + `diff -r` naspram workspace-a) čist,
  potvrđeno da `.env` NEMA u zipovima. Dnevni cron: konfigurisan. Nova sesija
  može da rekonstruiše status iz `AGENTS.md` → `PROJEKT-KONTEKST.md` → ovog
  fajla (provereno nezavisnim testom — vidi Dnevnik).

## 7. Dnevnik izmena (najnovije prvo)

### 2026-12-05 — Čuvanje po belešci

- Odvojeni R2 zapisi za projekte i izmene beleški uz isti atomski pokazivač revizije. Prelazak čuva prethodni snapshot i identitete beleški i projekata.
- Slike, referencirani originali, linkovi, lokalni oporavak i Project API koriste postojeće ugovore. Granica od 32 MiB odnosi se na jedan zahtev, bez zbirnog limita zapisa biblioteke. Cloud kvota ostaje 10 GB.

### 2026-12-05 — Originalne slike uz Gallery pregled

- Granica za zapis biblioteke ostaje 20 MiB. Gallery čuva stari pregled i ID slike, a uz njih samo referencu na originalni prilog.
- Ponovljeno slanje istog fajla koristi isti ID po SHA-256. Očitavanje koristi vlasništvo nad postojećim projektnim prilogom. Projekti uključeni u Cloud sinhronizaciju prenose i originalne datoteke kroz postojeći mehanizam za kvotu i verzije.
- Izdanje skladišta 114 prihvata starije zapise galerije bez promene sačuvanih slika. Ako original nije dostupan, ostaje postojeći pregled.

### 2026-12-05 — Produkcijski Project API

- Serverski odgovor za API ključeve daje kanonsku HTTPS adresu za oba produkcijska domena. Izdvojena okruženja koriste sopstveni domen.
- Razmena između dva Draftopus domena dozvoljava GET sa zaglavljem Authorization. CORS ne dozvoljava upravljanje ključevima. Ključevi i dalje važe samo za projekat za koji su izdati.
- API uputstvo i README beleže kompatibilnost postojećih ključeva i odvojenu MCP vezu.

### 2026-12-05 — Potvrda administratorskog brisanja

- Potvrda koda je vraćala 503 jer je instrumentisane upite predavala direktno D1 transakciji. Postojeći pomoćni poziv izdvaja pripremljene upite pre slanja u D1.
- Test obuhvata potvrdu koda, upis reda za brisanje i završetak čišćenja, kao i zaštitu vlasničkih i plaćenih naloga.

### 2026-12-05 — Administratorsko brisanje testnih naloga

- Produkcijski zahtev je vraćao 503 jer je provera ključa za brisanje u Supabase Edge Function vraćala 401. Dodat je nedostajući verifikator i primenjena uparena Sites konfiguracija na izdanje 650.
- U produkciji je kod zatražen samo za nov, označen testni nalog bez pretplate. Brisanje je potvrđeno u izdvojenom testu.

### 2026-12-05 — Zastareli build i desktop kod

- Tailwind 4 koristi CSS konfiguraciju i postojeći dodatak za animacije. Uklonjeni su ranija konfiguracija, njena zavisnost i zaostale reference za sinhronizaciju i izračunavanje verzije.
- Uklonjene su dve desktop funkcije bez poziva. Zadržani su postojeći postupci čuvanja, uvoza i oporavka projekata.
- Uklonjene su stare kopije dokumentacije iz izlaznog foldera. Skripta za backup kreira folder pre upisa.

### 2026-12-05 — Mobilni Kanban u WebKitu

- WebKit je pri otvaranju tastature tokom postojećeg prelaza od 200 ms animirao položaj i maksimalnu visinu dijaloga. Mobilni prelaz sada obuhvata samo providnost. Cancel i Add card odmah su u raspoloživom prostoru.
- Provera koristi objavljene resurse bez keša u desktop WebKitu, simuliranu tastaturu i izolovane podatke. Položaj komandi proverava se tokom smanjenja vidljive visine.

### 2026-12-05 — Čišćenje repozitorijuma

- Proverene su reference u aplikaciji, testovima, skriptama za build i GitHub workflowu. Iz trenutne grane je uklonjeno 82 radna snimka iz šest grupa, zajedno sa jednokratnom skriptom za isecanje snimka.
- Stroga TypeScript provera otkrila je nekorišćen import u Canvas migraciji. Uklonjen je import, uz postojeće testove migracije i otvaranja starijih projekata.
- Uklonjen je direktni Zod iz zavisnosti aplikacije, zaostao posle zamene Publish validatora. ESLint ga i dalje dobija kroz sopstvene razvojne zavisnosti.

### 2026-12-05 — Provera čuvanja tokom prekida veze

- Build 649 u mobilnim profilima WebKita i Chromiuma prošao je automatski nastavak čuvanja u Binderu i Kanbanu. U Chromiumu je proveren i povratak sa zamrznute kartice.
- Zatvaranje prozora posle neuspelog upisa i ponovno otvaranje omogućili su oporavak teksta i kartice kao kopija. Provereni su sadržaj kopija na testnom serveru i očuvanje originala. Ponovno otvaranje bez veze čekalo je potvrdu istog naloga pre oporavka.
- Prošli su i postojeći testovi Cloud biblioteke, Kanbana i čuvanja projekata na uređaju.

### 2026-12-05 — Fokus editora u iPhone Safariju

- Na izolovanom projektu iPhone 15 sa Safarijem 17 reprodukovao je sklanjanje dugmeta Save pri otvaranju tastature. Ispravka je na iPhoneu 12 zadržala Save iznad tastature, a probni unos je ostao sačuvan posle ponovnog učitavanja.
- Na iPhoneu 15 Plus sa Safarijem 17 komande Cancel i Add card bile su dostupne tokom unosa naslova i opisa. Provereno je dodavanje kartice i zatvaranje obrasca preko Cancel.

### 2026-12-05 — Kucanje u Binderu i Kanbanu na telefonu

- Dimenzije vidljivog dela ekrana određuju položaj mobilne radne površine i visinu dijaloga dok je tastatura otvorena. Pri smanjenju prostora editor pomera kursor u vidljivi deo svog skrola.
- U Kanbanu se sadržaj kartice skroluje između zaglavlja i komandi za dodavanje. Polja u dijalozima imaju mobilnu veličinu teksta koja sprečava automatsko uvećanje pri fokusu.

### 2026-12-05 — Navigacija radnog prostora na telefonu

- Izbor sekcije, uključujući Trash, dostupan je iz kompaktnog zaglavlja. Donja traka otvara stablo, režime prikaza, inspektor i ručno čuvanje. Stablo i inspektor otvaraju se preko radne površine uz zasebno skrolovanje.
- Stablo ima dodirne komande za dodavanje i rad sa beleškama. Na telefonu se u Split režimu bira levi ili desni editor, a kartice u Grid prikazu otvaraju belešku jednim dodirom. Tabela i kontrole formata prilagođavaju se užem prostoru.

### 2026-12-05 — Pregled biblioteke pre radnog prostora

- Pregled Sites biblioteke šalje zbir projektnih metapodataka i veze za korice. Otvaranje, izvoz ili kopiranje traži sadržaj samo za izabrani projekat. Isti pregled prikazuje demo i primljene kopije.
- Upis iz pregleda koristi potvrđenu reviziju i eksplicitne izmene projekata. Zatečeni sadržaj neotvorenih projekata čuva se u punom serverskom snapshotu. Lokalni oporavak čuva kompletne otvorene projekte.

### 2026-12-05 — Ranije preuzimanje prijavljene biblioteke

- Serverski potvrđen Sites nalog može pokrenuti postojeći zahtev za biblioteku iz početnog HTML-a. Klijent koristi rezultat nakon potvrde istog naloga. Ako rani zahtev ne uspe, klijent bezbedno ponavlja samo čitanje biblioteke.
- Jedan upit čita demo katalog i postojeću dodelu. Pravila revizija biblioteke i lokalnog oporavka važe i pri ranom učitavanju.

### 2026-12-05 — Prvi prolaz kroz poliranje aplikacije

- Lokalni oporavak dostupan je na ekranu neuspelog otvaranja biblioteke čim se greška prikaže. Redovan tok zadržava paralelno učitavanje. CI ponovo proverava slike pri prelasku starih Canvas stranica u Planning i redovno izvršava testove tabela u editoru.
- Mobilni prikaz ima sklopivo stablo, pretragu preko cele širine i vidljive menije za dodir. Desktop zadržava postojeći raspored i promenu širine panela.

### 2026-12-03 — Povratak na vrh i Publish interne veze

- Radna površina registruje stvarne oblasti skrolovanja. Povratak na vrh čuva horizontalni položaj i nezavisnu poziciju drugog Split editora. Za Canvas i Publish Proof koristi postojeće komande prikaza.
- Provera izvoza prijavljuje uvezene interne linkove bez odredišta i zadržava njihov vidljiv tekst. Veze do uključenih Binder stavki se mapiraju na odgovarajuće sekcije izdanja.

### 2026-12-03 — Publish pregled izvoza i oporavak PDF-a

- Publish formira izdanje jednom za pregled i izvoz. Eksplicitno uključene skrivene stavke se prijavljuju, dok su podrazumevano izostavljene. Nedostajuće slike i linkovi prijavljuju se uz naslov Binder stavke. Provera ne menja sadržaj rukopisa.
- Dugme New folder uklonjeno je iz radne površine. Desni panel prilagođava redove užoj širini i koristi preciznije nazive. Stara automatska pretraga uzorka i neaktivni End matter više nisu u kodu.
- Store v112 pamti ID House Styles foldera radi zadržavanja hijerarhije, ID-jeva i korisničkih podešavanja pri nadogradnji. Provere objave pokreću Publish regresije, EPUBCheck i pregled dimenzija, teksta i fontova gotovih PDF-ova.
- Na izolovanom primeru potvrđeni su upozorenje pre izvoza, otkazivanje, istek roka i uspešan ponovni pokušaj PDF-a. Prvi prelom 882 strane (40 poglavlja i 400 scena) trajao je 19–23 sekunde u lokalnom Chromiumu. Provera izvoza gotovog pregleda otvorila se za oko jednu sekundu uz isti prelom.

- **2026-12-03 — Brz pregled stilova i Binder poređenje.** [Atticus](https://www.atticus.io/tutorial/quick-start-guide/) odvaja pregled od podešavanja i izvoza, a [Vellum](https://help.vellum.pub/preview/) omogućava izbor poglavlja u pregledu. Pregledani su i [Reedsy Studio](https://reedsy.com/studio/format-a-book/), [Pressbooks](https://github.com/pressbooks/pressbooks), [Byte-Sized Book Formatter](https://github.com/bytesizedbooksmith/byte-sized-book-formatter) i [Jutoh](https://www.jutoh.com/specifications.html). Draftopus zadržava Binder kao izvor rukopisa. Uzorci koriste isti sačuvani stil u galeriji i u Proof prikazu, a osamljene ilustracije i tekst slikovnice prate njen prelom. Pretraga sužava izbor po naslovu i precima i prikazuje prvih 60 poklapanja. Kontekst i identitet izvora određuju okvir pregleda pre prikaza. Kataloška i skladišna šema su iste.

- **2026-12-03 — Podešavanja za Textbook.** Cambridge [An Introduction to Mechanics, drugo izdanje](https://www.cambridge.org/highereducation/books/an-introduction-to-mechanics/79AFB4C34FF073EF1ECC1590BE05A20E) ima tvrdi povez 189 × 246 mm. Izdavački [uzorak](https://assets.cambridge.org/97805211/98110/excerpt/9780521198110_excerpt.pdf#page=2) koristi Times Roman od približno 10 pt, Helvetica Neue Light Condensed od 36 pt za naslov i Helvetica Bold od 11,4 i 10,4 pt za podnaslove. Dijagrami su uz objašnjenja, obrađeni primeri su izdvojeni, a zadaci imaju posebne celine. PDF izdanja [Introduction to Sociology 3e](https://assets.openstax.org/oscms-prodcms/media/documents/IntroductiontoSociology3e-WEB_TZsroiv.pdf#page=19) je u formatu US Letter i koristi IBM Plex Serif od 9 pt, Archivo oko 22,4 pt za naslove i 13/10,8 pt za podnaslove. Opisi su ispod ilustracija, a [kvizovi](https://assets.openstax.org/oscms-prodcms/media/documents/IntroductiontoSociology3e-WEB_TZsroiv.pdf#page=39) grupisani po odeljcima. Draftopus koristi prostraniji tekst uz margine 24 mm unutra, 18 mm spolja, 20 mm gore i 22 mm dole. Natpisi od 10 pt mogu da nastanu iz susednih Binder pasusa, a podaci u tabeli su 10,5 pt. Veličine, par fontova i margine su izbor za fabrički stil. Ogledna lekcija prikazuje tabelu i dijagram sa istim merenjima, rešeni primer i dva zadatka.

- **2026-12-02 — Podešavanja za Academic.** [An Outline of Romanticism in the West](https://tile.loc.gov/storage-services/master/gdc/gdcebookspublic/20/21/38/60/01/2021386001/2021386001.pdf#page=22) ima prelom od 156 × 234 mm, TeX Gyre Pagella 10 pt za tekst i 9 pt za izdvojene citate, Californian FB 24 pt za naslove i 14 pt za podnaslove. [Fusnote](https://tile.loc.gov/storage-services/master/gdc/gdcebookspublic/20/21/38/60/01/2021386001/2021386001.pdf#page=14) su od 8 pt, a [bibliografija](https://tile.loc.gov/storage-services/master/gdc/gdcebookspublic/20/21/38/60/01/2021386001/2021386001.pdf#page=229) od 9 pt, sa visećim uvlačenjem. Cambridgeov [Bibliographical Analysis](https://assets.cambridge.org/97805217/60348/excerpt/9780521760348_excerpt.pdf#page=6) koristi Adobe Garamond Pro 11 pt za tekst, 16 pt za glavne naslove i 10 pt za izdvojene citate. Draftopus koristi numerisane fusnote sa oznakama u Binderu i zadržava stil i redosled bibliografskih podataka koje je korisnik uneo. Fusnote se prelamaju pri dnu u štampanom PDF-u, povezuju se sa tekstom u EPUB-u i izvoze kao Word fusnote u DOCX-u. Margine su 25 mm uz povez, 20 mm spolja, 25 mm gore i 24 mm dole.

- **2026-12-02 — Podešavanja za Investing.** Wileyjev [Bogle on Mutual Funds](https://catalogimages.wiley.com/images/db/pdf/9781119088332.excerpt.pdf#page=14) eksplicitno navodi format 6 × 9 in. Podaci u tabeli su približno 9 pt, uz naslov iznad tabele i vodoravne linije. [Get Rich with Dividends](https://catalogimages.wiley.com/images/db/pdf/9781119985556.excerpt.pdf) ima isti format, New Baskerville 11 pt za tekst i Trade Gothic Bold Condensed od 20 pt za poglavlja i 12 pt za podnaslove. [Investing Amid Low Expected Returns](https://catalogimages.wiley.com/images/db/pdf/9781119860198.excerpt.pdf#page=5) koristi Bembo 10,5 pt za tekst, 30 pt za naslov poglavlja i 14 pt za podnaslove. Uzorci prikazuju grafikone u sivim tonovima sa opisom i izvorom ispod slike. Draftopus koristi margine od 23 mm uz povez, 18 mm spolja, 21 mm gore i 26 mm dole. Podaci u tabelama su 10 pt, a opisi 9,5 pt u štampi. Žanrovski uzorak sadrži grafikon i tabelu sa simuliranim podacima.

- **2026-12-02 — Podešavanja za Business.** Meki povezi [Open Strategy](https://mitpress.mit.edu/9780262546225/open-strategy/) i [Under the Hood](https://www.penguinrandomhouse.com/books/306471/under-the-hood-by-stan-slap/) imaju format 6 × 9 in. [How to Be Strategic](https://cdn.penguin.co.uk/dam-assets/books/9780241423035/9780241423035-sample.pdf#page=16) koristi Dante 12 pt sa proredom od približno 14,75 pt i Neue Plak Extended Bold od 21 pt za naslov poglavlja i 12 pt za [podnaslov](https://cdn.penguin.co.uk/dam-assets/books/9780241423035/9780241423035-sample.pdf#page=18). [Risk](https://cdn.penguin.co.uk/dam-assets/books/9780241481929/9780241481929-sample.pdf#page=28) koristi Electra 11,33 pt za tekst, Trade Gothic Bold Condensed 25,75 pt za naslov i Sackers Gothic Heavy 11,33 pt za podnaslov. U Draftopusu su poglavlja centrirana i numerisana, a podnaslovi levo poravnati. Margine su 24 mm uz povez, 20 mm spolja, 21 mm gore i 27 mm dole. U žanrovskom uzorku je tabela iz studije slučaja. Sadržaj, tekuće zaglavlje i folije uključeni su u stil.

- **2026-12-02 — Podešavanja za Self-Help.** Formata 5,5 × 8,25 in su američki meki povezi [The Healthy Mind Toolkit](https://www.penguinrandomhouse.com/books/549582/the-healthy-mind-toolkit-by-alice-boyes-phd/) i [The Power of Your Subconscious Mind](https://www.penguinrandomhouse.com/books/296695/the-power-of-your-subconscious-mind-by-joseph-murphy-phd-dd/). U britanskom izdanju [Clear Thinking](https://cdn.penguin.co.uk/dam-assets/books/9781804947036/9781804947036-sample.pdf#page=24) Adobe Garamond Pro od 10,74 pt nosi osnovni tekst, a Trade Gothic Next Heavy ima 17,18 pt u naslovu poglavlja i 9,78 pt u [podnaslovu](https://cdn.penguin.co.uk/dam-assets/books/9781804947036/9781804947036-sample.pdf#page=25). [Four Thousand Weeks](https://cdn.penguin.co.uk/dam-assets/books/9781784704001/9781784704001-sample.pdf#page=28) koristi Adobe Caslon Pro od 10,89 pt i Spezia Serif Condensed od 21,78 pt za naslove i 13,86 pt za [podnaslove](https://cdn.penguin.co.uk/dam-assets/books/9781784704001/9781784704001-sample.pdf#page=29). Draftopus uključuje numeraciju poglavlja, sadržaj, izdvojene vežbe sa bočnom linijom i margine od 23 mm uz povez, 18 mm spolja, 20 mm gore i 25 mm dole.

- **2026-12-02 — Podešavanja za Memoir.** Američka izdanja [Falling Leaves](https://www.penguinrandomhouse.com/books/106128/falling-leaves-by-adeline-yen-mah/9780767903578/) i [Hurry Down Sunshine](https://www.penguinrandomhouse.com/books/642981/hurry-down-sunshine-by-michael-greenberg/) imaju format 5,25 × 8 in. U britanskom PDF uzorku [The Salt Path](https://cdn.penguin.co.uk/dam-assets/books/9781405937184/9781405937184-sample.pdf#page=18) Bembo Book MT ima 11,52 pt u osnovnom tekstu i 15,84 pt u naslovu poglavlja. [Everything I Know About Love](https://cdn.penguin.co.uk/dam-assets/books/9780241982105/9780241982105-sample.pdf#page=8) koristi Garamond MT od 12,82 pt za prozu i 19 pt za naslove. Oba uzorka imaju centrirane naslove u normalnoj debljini. Draftopus uključuje sadržaj, odvajanje scena belinom, uvlačenje od 1,2 em i margine od 23 mm uz povez, 17 mm spolja, 18 mm gore i 30 mm dole. Folije se prikazuju u donjoj margini glavnog teksta.

- **2026-12-02 — Priprema Sites objave.** Prethodni Worker se izdvaja u privremeni fajl preko izlaza komande tar. Time je obnovljeno zadržavanje verzionisanih statičkih fajlova iz prethodnih arhiva, uključujući arhivu Young Adult izdanja sa Workerom većim od 32 MiB.

- **2026-12-02 — Podešavanja za Biography.** Američki meki povezi [Napoleon](https://www.penguinrandomhouse.com/books/307215/napoleon-by-andrew-roberts/) i [Churchill](https://www.penguinrandomhouse.com/books/533764/churchill-by-andrew-roberts/9781101981009/) koriste format 6 × 9 in. U britanskim PDF uzorcima [Churchill](https://cdn.penguin.co.uk/dam-assets/books/9780141981253/9780141981253-sample.pdf#page=54) i [George III](https://cdn.penguin.co.uk/dam-assets/books/9780141991467/9780141991467-sample.pdf#page=32) koriste Sabon LT Std za tekst od 8,78 i 8,98 pt i naslove poglavlja od 14,64 i 14,96 pt. [Florence Nightingale](https://cdn.penguin.co.uk/dam-assets/books/9780241989227/9780241989227-sample.pdf#page=28) koristi Sabon 8,64 pt i naslov od 14,39 pt. U Draftopusu su margine 24 mm uz povez, 19 mm spolja, 29 mm gore i 30 mm dole. Stil ima arapske brojeve poglavlja, kurzivne izdvojene citate, obostrano poravnanje i uvlačenje od 1,2 em. Poglavlja počinju na novoj strani, a naslov knjige i folije stoje u marginama glavnog teksta. Publish nudi normalnu i podebljanu debljinu naslova poglavlja.

- **2026-12-02 — Podešavanja za Young Adult.** Američki meki povezi [The Fault in Our Stars](https://www.penguinrandomhouse.com/books/299004/the-fault-in-our-stars-by-john-green/) i [One of Us Is Lying](https://www.penguinrandomhouse.com/books/548793/one-of-us-is-lying-by-karen-m-mcmanus/paperback/) koriste format 5,5 × 8,25 in. Britanski uzorci [One of Us Is Next](https://cdn.penguin.co.uk/dam-assets/books/9780241376928/9780241376928-sample.pdf) i [You’ll Be the Death of Me](https://cdn.penguin.co.uk/dam-assets/books/9780241473665/9780241473665-sample.pdf) koriste Adobe Garamond Pro 11,4 pt. Prvi koristi Gotham Black 14,25 pt za oznaku prvog poglavlja, drugi Ideal Sans Bold oko 15,5 pt za broj prvog poglavlja. [Man Down](https://cdn.penguin.co.uk/dam-assets/books/9780241383339/9780241383339-sample.pdf#page=8) koristi Garamond MT Std 12,5/14,75 pt i naslov poglavlja od 18,5 pt. Draftopus koristi EB Garamond i [Montserrat sa OFL licencom](https://github.com/google/fonts/tree/26975696d3c3e450ebae6be2da3f2b86ad65500e/ofl/montserrat). Tekst je obostrano poravnat uz uvlačenje običnih pasusa od 1,2 em. Margine su 23 mm unutra, 16 mm spolja, 18 mm gore i 30 mm dole. Poglavlja počinju na sledećoj strani, scene odvaja zvezdica, a folije su dole u sredini. Uključene su naslovna i strana sa autorskim pravima.

- **2026-12-02 — Podešavanja za Children's Books.** [K Is for Kindness](https://www.penguinrandomhouse.com/books/671080/k-is-for-kindness-by-written-by-rina-horiuchi-illustrated-by-risa-horiuchi/) i [Not Pop-Pop](https://www.penguinrandomhouse.com/books/710538/not-pop-pop-by-angela-de-groot-illustrated-by-mackenzie-haley/) potvrđuju format 8,5 × 8,5 in za uzrast 3–7. [A House for Mouse](https://upload.wikimedia.org/wikipedia/commons/8/8c/A_House_for_Mouse.pdf#page=5) koristi Linden Hill 24 pt i odvaja stranu s tekstom od ilustracije preko puta. [Little Goat](https://www.freekidsbooks.org/wp-content/uploads/2019/04/little-goat_FKB_Bookdash.pdf#page=5) koristi Josefin Sans 30 pt za priču i Josefin Sans Bold 58,3 pt na naslovnoj strani. Draftopus koristi čitljiv Nunito za priču i rukopisni Balsamiq Sans Bold za naslove. Margine su 18 mm unutra i 16 mm sa ostale tri strane. Uključene su naslovna i copyright strana, uz manji slog za autorskopravne podatke. Odabrane Binder stavke počinju na novim stranama bez umetanja prazne strane između njih. Ilustracije se uklapaju unutar margina uz očuvanje proporcija i redosleda koji je autor odabrao.

- **2026-12-02 — Podešavanja za Graphic Novels.** [The Drawing Lesson](https://www.penguinrandomhouse.com/books/228155/the-drawing-lesson-by-mark-crilley/) i [The Black Panther Party](https://www.penguinrandomhouse.com/books/621144/the-black-panther-party-by-david-f-walker-illustrated-by-marcus-kwame-anderson/) koriste format 7 × 10 in. [Smile](https://www.scholastic.ca/our-books/book/smile-a-graphic-novel-9781338740264) ima format 5,5 × 8 in, a [uzorak prvog izdanja](https://treasurebaybooks.com/wp-content/uploads/2018/11/smile.pdf#page=8) koristi CoopHeavy od 13 pt za naslov prvog poglavlja. Comicraft je napravio [Dave Gibbons Lower](https://www.comicbookfonts.com/Dave-Gibbons-Lower-font-p/bl032i.htm) za *The Originals*. Margine Draftopusovog stila su 23 mm unutra, 16 mm spolja i gore i 30 mm dole. Sadržaj i brojevi strana prate prelom. U uzorku *The Night Window* vide se dijalog i naracija u prvom licu. [TO Comix Press o veličini letteringa](https://www.tocomix.com/articles/reference/lettering) · [Blambot o naraciji](https://blambot.com/pages/comic-book-grammar-tradition).

- **2026-12-02 — Podešavanja za Comics.** Comicraft je napravio [Alchemite](https://www.comicbookfonts.com/Alchemite-font-p/cl307i.htm) za *The Wizard’s Tale*. [Uzorak IDW izdanja](https://borg.com/wp-content/uploads/2013/03/wizardstale-pr.pdf#page=7) koristi Near Myth Legends i Fables na strani naslova poglavlja. Izabrani su [Balsamiq Sans](https://github.com/balsamiq/balsamiqsans) za dijalog i naraciju iste veličine i Oswald za naslove. Naracija se izdvaja kurzivom. [TO Comix Press smernice](https://www.tocomix.com/articles/reference/lettering) · [Blambot o naraciji](https://blambot.com/pages/comic-book-grammar-tradition). Format za štampu bez prepusta je 6,625 × 10,25 in, sa 16 mm unutrašnje i 13 mm ostalih margina. Uključene su naslovna i autorskopravna strana. Gotove table zadržavaju sliku i njen lettering. [PrintNinja format](https://printninja.com/printing-products/comic-book-printing/).

- **2026-12-02 — Podešavanja za Poetry.** [Selected Poems Mary Oliver](https://cdn.penguin.co.uk/dam-assets/books/9780241810187/9780241810187-sample.pdf) koristi Dante za stihove i Dante Italic za naslove. [What the Wolf Heard](https://irp-cdn.multiscreensite.com/12e499a6/files/uploaded/daragh-breen-what-the-wolf-heard-sampler.pdf) koristi Adobe Garamond Pro za stihove i Fontin Sans za naslove celina. Oba izdanja odvajaju strofe jednim redom beline u pregledanim pesmama. [100 Queer Poems](https://cdn.penguin.co.uk/dam-assets/books/9781529115338/9781529115338-sample.pdf) koristi Sabon. Fabrički Poetry koristi EB Garamond, levo poravnate stihove bez automatske podele reči i nenumerisane naslove. Uzastopne strofe sa prelomima stihova odvaja jedan red beline. Margine su 23 mm unutra, 17 mm spolja, 22 mm gore i 30 mm dole. Uključene su naslovna i autorskopravna strana i sadržaj. Svaka pesma počinje na novoj strani, a duga strofa može se nastaviti preko više strana.

- **2026-12-02 — Numeracija u pregledu štampe.** Folija u donjoj margini koristi broj iz preloma, pa pri prikazu jedne strane odgovara broju u sadržaju. Naslovna i druge strane za koje je folija isključena ostaju bez prikazanog broja.

- **2026-12-02 — Podešavanja za Short Stories.** [Selected Stories Alice Munro](https://cdn.penguin.co.uk/dam-assets/books/9781784876883/9781784876883-sample.pdf) koristi Minion za tekst i Minion Italic za naslove priča. [First Person Singular](https://cdn.penguin.co.uk/dam-assets/books/9781529113594/9781529113594-sample.pdf) koristi Electru i Tungsten Condensed. [Burning Angel and Other Stories](https://cdn.penguin.co.uk/dam-assets/books/9781781090824/9781781090824-sample.pdf) koristi Fournier i Tungsten Narrow. U Publishu su za te tipografske uloge odabrani [Source Serif 4](https://adobe-fonts.github.io/source-serif/) i [Oswald](https://cyreal.org/fonts/oswald/). Naslovi su centrirani bez numeracije, scene odvaja romb, a tekst je obostrano poravnat uz uvlačenje običnih pasusa od 1,2 em. Margine su 23 mm unutra, 18 mm spolja, 19 mm gore i 30 mm dole. Uključene su naslovna i autorskopravna strana i sadržaj, uz brojeve strana dole u sredini.

- **2026-12-02 — Podešavanja za Historical Fiction.** Britanski meki povez [Imperium](https://cdn.penguin.co.uk/dam-assets/books/9780099527664/9780099527664-sample.pdf) koristi Adobe Garamond za tekst i naslove. [Folio izdanje Pompeii](https://www.foliosociety.com/row/pompeii-robert-harris) uparuje Garamond Premier sa Trajanom, dok [Precipice](https://cdn.penguin.co.uk/dam-assets/books/9781804941294/9781804941294-sample.pdf) uparuje Spectrum MT Pro za tekst sa Perpetuom u naslovima celina. Za Publish su izabrani EB Garamond i [Forum](https://github.com/googlefonts/forum). Poglavlja počinju na desnoj strani sa centriranim naslovima i rimskim brojevima. Prve reči su u malim verzalima, tekst je obostrano poravnat sa uvlačenjem od 1,2 em, a scene odvaja romb. Margine su 25 mm unutra, 20 mm spolja, 19 mm gore i 30 mm dole. Uključene su naslovna i autorskopravna strana, uz brojeve strana dole u sredini. [KDP mere i margine](https://kdp.amazon.com/en_US/help/topic/GVBQ3CMEQW3W2VL6).

- **2026-12-02 — Podešavanja za Adventure.** Britanska meka izdanja [The Corsican Shadow](https://cdn.penguin.co.uk/dam-assets/books/9781405956253/9781405956253-sample.pdf), [Desolation Code](https://cdn.penguin.co.uk/dam-assets/books/9781405967549/9781405967549-sample.pdf) i [The Iron Storm](https://cdn.penguin.co.uk/dam-assets/books/9781405968553/9781405968553-sample.pdf) koriste Garamond za tekst od 12,5 pt i otvaranja poglavlja. [Američko izdanje The Corsican Shadow](https://www.cusslerbooks.com/pdf/cussler-corsican-excerpt.pdf) kombinuje Sabon i Penumbra HalfSerif. U Publishu su naslovi centrirani uz rimske brojeve i kratku crtu, a scene razdvaja romb. Tekst je obostrano poravnat, sa uvlačenjem običnih pasusa od 1,15 em. Poglavlja počinju na sledećoj strani. Margine su 23 mm unutra, 18 mm spolja, 19 mm gore i 30 mm dole. Uključene su naslovna i autorskopravna strana, uz brojeve strana dole u sredini. [KDP mere i margine](https://kdp.amazon.com/en_US/help/topic/GVBQ3CMEQW3W2VL6).

- **2026-12-02 — Podešavanja za Romance.** [Every Summer After](https://cdn.penguin.co.uk/dam-assets/books/9781405965439/9781405965439-sample.pdf) i [This Summer Will Be Different](https://cdn.penguin.co.uk/dam-assets/books/9781405965453/9781405965453-sample.pdf) koriste Garamond za tekst i Beloved Sans za otvaranja poglavlja. [Funny Story](https://cdn.penguin.co.uk/dam-assets/books/9780241998175/9780241998175-sample.pdf) koristi Carré Noir za tekst, Circe Rounded za brojeve poglavlja i Colby za naslovne redove. Fabrički stil koristi EB Garamond, [Nunito](https://github.com/googlefonts/nunito), arapske brojeve, spušten centriran naslov, uvećani inicijal i diskretan cvetni ukras. Obični pasusi su obostrano poravnati i uvučeni 1,1 em. Poglavlja počinju na sledećoj strani. Margine su 23 mm unutra, 16 mm spolja, 19 mm gore i 30 mm dole. Uključene su naslovna i autorskopravna strana, a brojevi strana stoje dole u sredini. [KDP mere i margine](https://kdp.amazon.com/en_US/help/topic/GVBQ3CMEQW3W2VL6).

- **2026-12-02 — Podešavanja za Horror.** [Pet Sematary](https://www.foliosociety.com/row/pet-sematary) koristi Miller i Kingthings Trypewriter za naslove poglavlja. [The Haunting of Hill House](https://www.foliosociety.com/uk/the-haunting-of-hill-house) koristi Arno i Zachar, a [The Staircase in the Woods](https://cdn.penguin.co.uk/dam-assets/books/9781529101065/9781529101065-sample.pdf) koristi Arno za osnovni tekst. [We Have Always Lived in the Castle](https://cdn.penguin.co.uk/dam-assets/books/9780241685044/9780241685044-sample.pdf) koristi Dante i otvaranja poglavlja sa rimskim brojevima uz levu ivicu. Za Draftopus su odabrani [Alegreya](https://github.com/googlefonts/Alegreya) i [IBM Plex Mono](https://www.ibm.com/design/language/typography/typeface/). Poglavlja počinju na sledećoj strani uz spuštene, levo poravnate naslove i rimsku numeraciju. Uobičajeni pasusi su uvučeni 1,2 em i obostrano poravnati. Belina razdvaja scene. Margine su 23 mm unutra, 18 mm spolja, 19 mm gore i 30 mm dole. Uključene su naslovna i autorskopravna strana, uz brojeve strana dole u sredini. [KDP mere i margine](https://kdp.amazon.com/en_US/help/topic/GVBQ3CMEQW3W2VL6).

- **2026-12-02 — Podešavanja za Suspense.** [The End of Her](https://cdn.penguin.co.uk/dam-assets/books/9780552177030/9780552177030-sample.pdf) i [Not a Happy Family](https://cdn.penguin.co.uk/dam-assets/books/9780552177047/9780552177047-sample.pdf) koriste Sabon 11,75/15,5 pt za tekst i 22 pt za naslove. [The Girl on the Train](https://cdn.penguin.co.uk/dam-assets/books/9780552779777/9780552779777-sample.pdf) koristi Minion, a [The Woman in Cabin 10](https://cdn.penguin.co.uk/dam-assets/books/9780099598237/9780099598237-sample.pdf) koristi Scala. U Publishu je izabran EB Garamond, iz tipografske tradicije Sabona. Naslovi su centrirani uz arapsku numeraciju. Poglavlja počinju na novoj strani, scene deli prazan prostor, a tekst je obostrano poravnat sa uvlačenjem običnih pasusa od 1,1 em. Margine su 23 mm unutra, 16 mm spolja, 18 mm gore i 30 mm dole. Uključene su naslovna i autorskopravna strana. Brojevi strana su dole u sredini. [Sabon](https://www.myfonts.com/collections/sabon-font-linotype) · [EB Garamond](https://github.com/georgd/EB-Garamond) · [KDP mere i margine](https://kdp.amazon.com/en_US/help/topic/GVBQ3CMEQW3W2VL6).

- **2026-12-02 — Podešavanja za Thriller.** U izdanjima Lise Jewell [None of This Is True](https://cdn.penguin.co.uk/dam-assets/books/9781804940204/9781804940204-sample.pdf) i [The Family Remains](https://cdn.penguin.co.uk/dam-assets/books/9781529158564/9781529158564-sample.pdf) osnovni tekst koristi Times New Roman, a oznake poglavlja Univers. [The Secret](https://cdn.penguin.co.uk/dam-assets/books/9780552177566/9780552177566-sample.pdf) koristi Times Ten, a [Inferno](https://cdn.penguin.co.uk/dam-assets/books/9780552169585/9780552169585-sample.pdf) Palatino uz kondenzovani Helvetica Neue. Tinos prati metriku Times New Romana. Source Sans 3 služi za levo poravnate naslove sa arapskim brojevima. Poglavlja počinju na sledećoj strani, pasusi su obostrano poravnati i uvučeni 1 em, otvaranja poglavlja i scena počinju uz levu ivicu, scene deli kratka crta. Margine su 23 mm unutra, 16 mm spolja, 18 mm gore i 30 mm dole. Uključene su naslovna i autorskopravna strana, uz brojeve strana dole u sredini. [Tinos](https://github.com/googlefonts/tinos) · [KDP mere i margine](https://kdp.amazon.com/en_US/help/topic/GVBQ3CMEQW3W2VL6).

- **2026-12-02 — Podešavanja za Mystery.** Penguinova meka izdanja [The Word Is Murder](https://cdn.penguin.co.uk/dam-assets/books/9781784757236/9781784757236-sample.pdf) i [Marble Hall Murders](https://cdn.penguin.co.uk/dam-assets/books/9781804943007/9781804943007-sample.pdf) koriste Fournier za tekst i naslove. [The Thursday Murder Club](https://cdn.penguin.co.uk/dam-assets/books/9780241988268/9780241988268-sample.pdf) koristi Garamond za tekst i Cheddar Gothic Serif za brojeve poglavlja. Fabrički stil koristi [otvorenu interpretaciju Fourniera](https://blog.adobe.com/en/publish/2021/03/04/source-serif-gets-optical-sizes), obostrane margine 23 mm unutra i 16 mm spolja, 18 mm gore i 30 mm dole. Pasusi su obostrano poravnati, bez dodatnog razmaka i sa uvlačenjem od 1,1 em. Početak poglavlja i pasus posle preloma scene su bez uvlačenja. Poglavlja počinju na sledećoj strani, brojevi strana stoje dole u sredini, a naslovna i autorskopravna strana su uključene. [KDP mere i margine](https://kdp.amazon.com/en_US/help/topic/GVBQ3CMEQW3W2VL6).

- **2026-12-02 — Fontovi prema tipografiji objavljenih izdanja.** Izdanja [Giovanni’s Room](https://www.foliosociety.com/uk/giovanni-s-room) i [Their Eyes Were Watching God](https://www.foliosociety.com/uk/their-eyes-were-watching-god) koriste Garamond za tekst. [The Hobbit](https://www.foliosociety.com/uk/the-hobbit) i [The Lord of the Rings](https://www.foliosociety.com/uk/the-lord-of-the-rings) koriste Fournier i naslovni font Omnia. Fantasy koristi [Adobeovu interpretaciju Fourniera](https://blog.adobe.com/en/publish/2021/03/04/source-serif-gets-optical-sizes) uz [Cormorant Garamond](https://github.com/CatharsisFonts/Cormorant), napravljen za naslove. Kombinacija Garamonda i savremenog naslovnog fonta u Science Fiction prati izdanja [Consider Phlebas](https://www.foliosociety.com/uk/consider-phlebas) i [Use of Weapons](https://www.foliosociety.com/uk/use-of-weapons).

- **2026-12-02 — Podešavanja za Science Fiction.** Margine su 23 mm unutra, 17 mm spolja, 18 mm gore i 30 mm dole radi bezbedne pozicije brojeva strana. Poglavlja počinju na sledećoj strani. Naslovi i arapska numeracija stoje levo, ravna crta razdvaja scene, a pasusi koji otvaraju poglavlje ili scenu počinju uz levu ivicu. Uključene naslovna i autorskopravna strana. [KDP margine](https://kdp.amazon.com/en_US/help/topic/GVBQ3CMEQW3W2VL6) · [IngramSpark smernice za štampu](https://www.ingramspark.com/hubfs/downloads/Print-Book-File-Guidelines.pdf) · [Tipografija teksta](https://practicaltypography.com/summary-of-key-rules.html).

- **2026-12-02 — Podešavanja za Fantasy.** Meki povez bez prepusta, margine 24 mm unutra, 19 mm spolja i gore, 22 mm dole. Rimski brojevi i cvetni ukras na početku poglavlja, romb između scena, bez uvlačenja posle preloma. Uključene naslovna i autorskopravna strana. Probni otisak i ugradnja fonta koriste isti put kao Literary Fiction. [Fantasy formati](https://www.ingramspark.com/blog/writing-fantasy-a-step-by-step-guide-to-creating-and-publishing-your-book) · [KDP margine](https://kdp.amazon.com/en_US/help/topic/GVBQ3CMEQW3W2VL6) · [Tipografija teksta](https://practicaltypography.com/summary-of-key-rules.html).

- **2026-12-02 — Podešavanja za Literary Fiction.** Unutrašnja margina je 23 mm, spoljna 18 mm, gornja 19 mm i donja 22 mm. Uvlačenje redovnih pasusa je oko 5 mm, a otvaranja poglavlja i scena su bez uvlačenja. Poglavlja kreću na desnoj strani. Posebni blokovi prate osnovnu veličinu teksta, a podnaslovi imaju veću veličinu. Naslovna i autorskopravna strana su uključene. Sadržaj, posveta i ostale posebne strane su dostupne po izboru. [KDP mere i margine](https://kdp.amazon.com/en_US/help/topic/GVBQ3CMEQW3W2VL6) · [IngramSpark smernice za štampu](https://www.ingramspark.com/hubfs/downloads/Print-Book-File-Guidelines.pdf) · [Tipografija osnovnog teksta](https://practicaltypography.com/summary-of-key-rules.html).

- **2026-12-02 — Usklađene ikonice radnog prostora.** Uklonjena je automatska ispuna koja je na konturnim ikonama zatvarala otvorene putanje. Isti simboli i boje prikazuju se u navigaciji, meniju skrivenih tabova i demo prikazu. Obeležje aktivnog taba ima zlatnu varijantu za obe teme.

- **2026-12-02 — Objedinjeni Planning.** Iz Planning stabla se otvaraju i kreiraju Canvas stranice, Mind Maps i Book Website. Svaki Canvas može da bude Project Home. Stare Canvas adrese otvaraju iste stranice u Planningu. Premeštanje koristi zajedničko stablo, a brisanje vizuelnih stavki koristi Trash. Na rezervnoj kopiji Morrigan’s Ocean provereno je svih deset prethodnih Canvasa, uključujući sedam stranica Book Website grane, sa istim sadržajem, geometrijom i vezama.

- **2026-12-02 — Planning, kontekstni meniji i konverzija.** Story Boards koriste postojeći pregled i uređivanje iz Planninga. Broj verzije šeme je 86. Stari linkovi do tabli otvaraju Planning. Red i prazna površina levog panela nude odgovarajuće komande u svakom tabu. Obična beleška i folder dele editor. Konverzija čuva ID, formatiranje, linkove, boju i podstavke, a koristi standardnu popunjenu ikonu foldera. Na izdvojenom projektu potvrđeni su stari Canvas link, otvaranje Binder beleške sa scene, kreiranje table, čuvanje izmene scene i teksta u folderu posle ponovnog učitavanja. Provereni su meniji za red i praznu površinu, uključujući Gallery i Trash.

### 2026-12-02 — Kontinuitet otvorenih tabova i održavanje React koda

Produkcijski build prenosi prethodne statičke fajlove po njihovim nepromenljivim putanjama. Formatiranje se proverava sa aktuelnim Timeline inspektorom. Promene lokalnog prikaza prate projekat i selekciju, a reference se sinhronizuju posle renderovanja. Postojeće Timeline keširanje ostaje eksplicitno dokumentovano uz odgovarajuća lint pravila.

### 2026-12-02 — CI pokriće za naloge, naplatu i Cloud

CI izvršava postojeće izolovane testove za dozvole, članstvo, brisanje naloga, Paddle, sinhronizaciju i status radnog prostora. SQL provera se izvršava nad privremenim PostgreSQL primerkom sa simuliranim skladištem. Ranije administrativne i folder putanje ostaju dokumentovane radi kompatibilnosti.

### 2026-12-02 — Preostali moduli šablona i regresioni testovi

Draftopus koristi Sonner i postojeće kontrole radnog prostora. Uklonjeni su stari Radix Toast, Sheet, Skeleton, Toggle, Tooltip i dva neupotrebljena hooka. Testovi koji montiraju statusnu traku koriste minimalnu simulaciju ResizeObserver, dok Timeline test kreiranja beleške ima simulaciju desktop širine. Test performansi zadržava proveru pristupa, broja upita, obrade pozivnica i izbegavanja čitanja neizmenjene kopije. Opis višestrukih projekata i čuvanja ažuriran je u AGENTS.

### 2026-12-02 — Uklanjanje zamenjenih putanja

Administration koristi postojeći prikaz Members. Project settings i Backups & export koriste zajednički Settings panel. Početna stranica direktno montira web biblioteku, sa istim prikazom stanja čuvanja na Dashboardu i u radnom prostoru. Izvorno stablo više ne uključuje probni manifest, generisane zapise čitanja ni neupotrebljene komponente šablona.

- **2026-12-02:** Početni Fit board za mind map/slobodni canvas, Fit width za redove, grid isključen bez sačuvanog izbora; provere i browser QA prošli.

### 2026-12-02 — Odziv levog stabla pri izmeni teksta

Prikaz stabla zadržava isti ključ za izmene sadržaja i formatiranja beleške. Naslov, ikona, vidljivost, raspored i ostale strukturne izmene osvežavaju stablo. Izvoz iz menija čita aktuelni tekst iz projekta. Sklopljena pretraga ne osvežava rezultate dok korisnik piše.

React Profiler je na 24 izmene i 984 vidljiva reda izmerio medijanu od 51,816 ms pre izmene i 0,005 ms posle nje. Meren je rad Reacta za levi panel u simuliranom DOM-u. U Chromiumu je na izdvojenom projektu sa 986 redova provereno skupljanje i širenje grane, kucanje, prelazak između beležaka i ponovno učitavanje. Testni API je vratio identičan HTML iz potvrđene revizije. TypeScript, build i regresije stabla, editora i čuvanja prolaze.

### 2026-12-02 — Ispravka Sites paketa za checkout

Obrazac je postojao u izvornom kodu, ali ga prethodni Sites paket nije povezao sa rutom. Sada se funkcija izvozi iz paketa za naloge i koristi pri prikazu checkouta. Provera izvršava spakovani Worker sa testnom sesijom i potvrđuje obrazac za prijavu, sačuvan izbor ponude i nastavak nakon prijave povezanim nalogom.

### 2026-12-02 — Prijava postojećeg korisnika u checkoutu

Postojeća provera identiteta vezuje pristup za potvrđeni nalog. Ako ta veza nedostaje, korisnik može da ponovi prijavu ili otvori podršku direktno iz obrasca. Pregledač čuva samo izbor ponude i formatno proverenu referencu eventualne transakcije, čije vlasništvo i dalje proverava naplata. Izolovani testovi pokrivaju obe ponude, ponovnu prijavu i očuvanje postojećih naloga, licenci i kupovina.

### 2026-12-01 — Prvi prolaz kroz performanse

1. Pregled linka i povezivanje novog Codex unosa više ne prave puni tekstualni indeks. Putanja i identitet odredišta dolaze iz istog obilaska stabla kao i u glavnoj pretrazi.
2. Tekst za pretragu se izračunava po potrebi. Keš se osvežava kad se promene sadržaj, Synopsis ili Notes. Redosled rezultata i pretraga preko više polja su provereni.
3. Za merenje ostaje rad levog stabla tokom kucanja, sa velikim brojem proširenih grana.
4. Obradu HTML-a editora i serijalizaciju biblioteke za Local Recovery treba profilisati odvojeno. Postojeći test zahteva meri dva upita za proveru naloga i tri za nepromenjenu reviziju biblioteke, po jedan više od očekivanja. Provera revizije i dalje čita 47 bajtova bez pristupa snimku u R2.
5. U početnom učitavanju treba izmeriti udeo Publish, Maps i Kanban modula pre razdvajanja aplikacionih paketa.

Regresije za pretragu, povezivanje, uređivanje teksta i navigaciju prolaze, kao i TypeScript i lokalni build. U Chrome-u je potvrđena pretraga po tekstu i otvaranje rezultata iz druge sekcije na izdvojenom projektu.

### 2026-12-01 — Zoom i centriranje statusne trake

Procenti koriste postojeće lokalne vrednosti zooma po projektu i tabu. Traka ima postojeću visinu od 40 px. Grupisani Document Target i Word Count ostaju geometrijski centrirani dok ima prostora za bočne stavke. U zbijenom rasporedu procenti i brojač zadržavaju čitljivost, a komande prikaza mogu da se skroluju.

### 2026-12-01 — Administratorski centar

Članovi, dodeljene licence i Sites pozivnice koriste jednu paginiranu listu. Overview čita agregate iz D1 i potvrđene Paddle evidencije. Cloud zadržava postojeću kvotu, upozorenja i podatke o projektnim preuzimanjima. Audit tabela pretražuje istoriju i prikazuje originalne detalje na zahtev.

Administratorsko brisanje koristi postojeći red poslova, potvrdu na vlasničkoj adresi, proveru naplate i čišćenje po tačnom ID-ju. Uklonjene adrese izostavljaju se iz ponovnog uvoza Sites pozivnica. Glavni vlasnički nalog je zaštićen i po adresi i po ID-ju. Evidencija naplate i istorija administratorskih aktivnosti se čuvaju.

### 2026-12-01 — Zauzeće Cloud prostora u Membership & License

Kartica koristi postojeće serverske podatke o zauzeću i kvoti. Settings prikazi dele status vezan za prijavljeni nalog i spajaju istovremene zahteve. Posle izmene Cloud sadržaja sledeće očitavanje koristi novi status.

### 2026-12-01 — Usklađivanje čuvanja biblioteke

Čuvanje novog projekta pomera zajedničku reviziju biblioteke. Prethodni pokušaj usklađivanja pokrivao je samo posebne slučajeve kloniranja. Nova provera poredi početnu, lokalnu i sačuvanu verziju. Povezane izmene HTML-a i izbora linkova razmatra zajedno. Ako izmene ne mogu da se spoje, korisnik može da ih izveze ili sačuva kao zaseban nacrt u Local recovery i nastavi sa sačuvanom verzijom. Nastavak čeka potvrđen lokalni upis nacrta. Serverska provera revizije i zaštita tokom osvežavanja ostaju aktivne.

### 2026-12-01 — Trajan vlasnički Cloud i Membership support

Pravo vlasnika koriste Membership prikaz, Cloud API i serverska provera projektnih ključeva. Podešava se kroz zaštićenu Sites promenljivu sa internim ID-jem vlasnika. Provera tačnog identiteta pokriva čitanje, upis, raspoloživu kvotu i odbijanje prava drugom ID-ju i drugoj adresi. Paddle test pokriva postojeći tok naplate i potvrđuje da vlasnički pristup ne kreira narudžbu.

Provera u pregledaču obuhvata vlasničku karticu u tamnoj temi, pretplatnički prikaz sa računom u svetloj temi i prelazak dugmeta Contact support u novi red pri sužavanju panela.

### 2026-12-01 — Change password u Sign-in & security

Izolovani lokalni test proverava prikaz komande po načinu prijave, odbijanje pogrešnog koda, reset, odjavu i prijavu novom lozinkom uz simulirani Supabase. U pregledaču su provereni postojeći obrazac i raspored kartica na najmanjoj širini panela.

### 2026-12-01 — Promenljiva širina Settings panela

U pregledaču je provereno povlačenje sa kursorom, čuvanje širine po zatvaranju i ponovnom učitavanju, nezavisno vertikalno skrolovanje i prelamanje svih 12 Settings stranica na granicama širine i na uskom ekranu.

### 2026-12-01 — Brisanje naloga

Dodat je poseban ključ za Paddle otkazivanje pretplate, uz proveru okruženja. Supabase migracija i gateway su objavljeni. RPC za brisanje ima servisnu dozvolu, a anonimni i prijavljeni klijenti nemaju pristup. Radni ključ u Sites je sačuvan kao tajna. Njegov verifikacioni otisak se podešava u Supabase Edge Function Secrets.

Lokalna provera pokriva pogrešan kod, drugi nalog, gubitak veze sa Paddleom, ponavljanje posla, ukidanje licence, očuvanje finansijskih zapisa i odbijanje stare prijave. PostgreSQL test potvrđuje da nestaju podaci jednog vlasnika, uključujući nedovršene Cloud prenose. U pregledaču su provereni svetla i tamna tema i preuzimanje TAR izvoza. Paddle Sandbox ključ u trenutku provere ima `subscription.read`. Za proveru otkazivanja preko stvarnog provajdera potrebna je i `subscription.write`.

### 2026-11-30 — Povlačenje Kanban prikaza

Prazna površina ispod i između kolona prihvata povlačenje levim tasterom u smerovima u kojima se tabla skroluje. U pregledaču je provereno pomeranje u oba horizontalna smera, prevlačenje kartice u drugu kolonu i vraćanje kartice komandom Undo.

### 2026-11-30 — Objedinjeni Planning i Kanban

Store v85 pri otvaranju starih projekata premešta postojeće grane pod **Kanban Boards**. ID-jevi, redosled unutar grana, veze, slike i sadržaj ostaju isti. Stari Kanban linkovi vode u Planning. Stari i novi JSON backupi se uvoze istim putem. Prelazak podržava prethodne stavke u Trash i sačuvani undo/redo na uređaju koji otvara staru reviziju.

Pre izmene izvezeno je šest projekata. Provera kopije Morrigan’s Ocean potvrđuje sva tri boarda i potpunu Leviathan tablu sa 11 kolona, 53 kartice, 12 slika i 159 stavki u kontrolnim listama. U pregledniku su provereni navigacija preko starog linka, pretraga, formatirana beleška, nova tabla i podtabla, prevlačenje kartice, undo/redo, ponovno učitavanje, izvoz i uvoz.

### 2026-11-30 — Uklonjena gornja traka Kanbana

U pregledniku je provereno kreiranje prve i druge table kroz levi panel, prikaz naslova odmah na vrhu i prisustvo obe table u levom panelu posle ponovnog učitavanja. Testovi Kanbana i TypeScript provera prolaze.

### 2026-11-30 — Create all links on this page

Regresija potvrđuje čuvanje 72 odluke jednim grupnim upisom, očuvan tekst beleške i proveru cilja koji se promenio dok je dijalog otvoren. Browser test potvrđuje da su posle ponovnog otvaranja ostala samo dva dvosmislena predloga. Na drugoj testnoj strani oba predloga su ostala dostupna za zaseban pregled.

Testovi pregleda linkova i Cloud čuvanja prolaze. Širi note-links test pada pri proveri skrivanja taba na istom mestu kao i prethodni commit.

### 2026-11-30 — PNG, JPG, grafikoni i tabele u clipboardu

U pregledniku je upoređen isti uzorak pre i posle lepljenja u praznu Planning belešku. Veličine slika, razmak i spajanje ćelija, prelom reda, prazan red i segmenti CSS grafikona su provereni pri lepljenju i posle ponovnog otvaranja. Sa podešavanjima taba Courier New 18 pt i dvostrukim proredom, nalepljeni uzorak zadržava Georgia 16 px, prored 26 px i razmak posle pasusa 18 px.

Regresije za lepljenje, zajednički editor, tabele, liste i podešavanja projekta prolaze. Širi test formata na Windowsu prijavljuje isti nedostajući Note inspector i na prethodnom commitu.

### 2026-11-30 — Prva runda čišćenja pred objavu

Početni Next.js šablon više ne instalira Prisma klijent i ne pokreće generisanje modela. Izbrisana SQLite datoteka sadržala je samo prazne tabele `User` i `Post`. Stari preview bootstrap, testovi tog bootstrapa i generatori već izrađenih banera uklonjeni su iz izvora. Aktuelni razvoj i objava dokumentovani su u README-u.

Cloud test koristi današnju akciju Hide za sistemski tab i proverava da li se njegova vidljivost sačuvala nakon ponovnog učitavanja.

- **2026-11-30 — Paddle Live:** Zasebno evidentiranje potvrđenih testnih transakcija od 0 € povezuje Lifetime i Cloud sa verifikovanim nalogom. Lokalna regresija proverava iznos, trajanje popusta za Cloud i izolaciju drugih naloga.

- **2026-11-30 — Editor:** Običan Ctrl+V iz izvornog izveštaja čuva pet redova grafikona sa po deset segmenata, razmake među pasusima i visinu reda. Lokalna provera potvrdila je isti izgled posle čuvanja i ponovnog otvaranja. U drugom HTML primeru preneti su prored i razmak koje je zadao izvor.

- **2026-11-30 — Details:** Povezani Timeline događaji premešteni neposredno iznad datuma beleške.

- **2026-11-29 — Editor:** Uklonjeni prazni pasusi oko lista iz nalepljenih šablona, uz proveru lepljenja, izmene i ponovnog otvaranja.

- **2026-11-29 — My Account:** Sandbox provera sa odobrenim Lifetime refundom potvrdila je preuzimanje arhive, identičan prilog, preusmeravanje na demo i odbijanje Cloud upisa i zahteva sa identitetom drugog naloga.

- **2026-11-29 — Scene Beats from Summary.** Preview sklapa uputstva za numerisanu listu, sažetak izabranog Binder zapisa i komponente Chat/DefaultContext i Chat/DefaultInstructions. Birač prepoznaje i uvezene beleške sa sažetkom. Poruka i ručno dodat kontekst važe za trenutni pregled.

- **2026-11-29 — General Chat.** Prompt povezuje Chat/DefaultContext i Chat/DefaultInstructions. Preview razrešava `{date.today}` i `{novel.title}`. Instructions popunjava System Message, a uneta poruka i ručno izabrani izvori popunjavaju User Message.

- **2026-11-29 — Developmental Editor.** Prompt koristi Chat/DefaultContext i Chat/DefaultInstructions. Žanr, urednički fokus i opciona uputstva sklapaju se u System Message. Poruka i izabrani izvori sklapaju se u User Message.

- **2026-11-29 — Shorten.** Preview povezuje Additional Instructions u sistemskoj poruci i Personas po izboru. Dodatni kontekst važi za trenutni pregled. Broj reči za Half i Quarter uzima se samo iz odlomka.

- **2026-11-29 — Rephrase.** Koristi izbor teksta iz Bindera, broj reči i okolni tekst iz sastavljača za Text Replacements. Instructions prima jedan izbor ili slobodan tekst i sklapa se u System Message. Additional Context može samostalno da popuni User Message.

- **2026-11-29 — Expand.** Instructions kombinuje čulne detalje, osećanja, introspekciju i slobodan unos. Length prihvata Double, Triple ili sopstvenu dužinu. User Message povezuje Personas, Codex i Additional Context i odvojeno prikazuje označeni tekst i do 200 reči okolnog teksta sa svake strane.

- **2026-11-29 — Scene Summarizations.** Default povezuje Additional Instructions i Personas. Words nudi 80, 120 i 300 ili ručni unos. Preview počinje praznom korisničkom porukom, sastavlja označen tekst scene ili izabrani kontekst i briše privremeni izbor pri resetovanju.

- **2026-11-29 — Početni Preview za General Purpose.** Words, scena, perspektiva, vreme i kontekst čekaju izbor. Reset inputs i ponovno otvaranje vraćaju prazan izbor. Uključene komponente pune se iz unosa za tu upotrebu.

- **2026-11-29 — Scene Beat Completions.** General Purpose povezuje Additional Instructions, Personas, Codex i Additional Context. Words podrazumeva 400 i prima pozitivan ceo broj. Preview čuva redosled System, User, Assistant i User poruka za kopiranje. Uzimaju se sažeci pre izabrane scene i do 650 prethodnih reči, uz ručni unos perspektive, vremena i beata.

- **2026-11-29 — SeriesContext komponenta.** Preview i kopiranje koriste trenutno dodeljeni serijal. Opis upisan ispod oznake `{series.context}` dodaje se uz naslov kad ima teksta. Komponenta radi bez polja za unos u pregledu.

- **2026-11-29 — Personas komponenta.** Sačuvana autorska uputstva prikazuju se u Preview i kopiranoj poruci sa uvodom i XML oznakama. Prazna komponenta ne dodaje poruku ni polja za unos.

- **2026-11-29 — Glosar iz Codexa.** Preview i kopiranje koriste sadržaj aktuelnog projekta u bloku `<codex>`. Komponenta ne dodaje polja za unos. Ručno izabrani Codex zapis zadržava izabrano polje i pojavljuje se jednom u istoj poruci.

- **2026-11-29 — Jezik u porukama prompta.** Oznaka `{novel.language}` u tekstu poruke koristi podešavanje romana u Preview i kopiji. Unosi korisnika tokom pregleda ostaju doslovni.

- **2026-11-29 — Additional Instructions.** Podešavanje unosa čuva podrazumevanu vrednost i uvod. Preview i kopiranje koriste isti strukturisani tekst. Prazan unos izostavlja ceo blok.

- **2026-11-29 — Podešavanja komponente Additional Context.** Advanced podešava obaveznost, prikaz, više izbora, dozvoljene tipove, vidljivi naziv dugmeta i podrazumevane izvore. Binder bira pojedinačne beleške, grane i ceo rukopis. Codex koristi postojeće grupe. Uvod se sklapa samo kad ima dodatnog sadržaja. Komponenta ima zaseban prikaz Usages, klon i referencu koja se lepljenjem u Instructions umeće na poziciju kursora.

- **2026-11-29 — Birač i format konteksta.** Plus u Tools dodaje stavku u izabrani unos, uključujući nasleđene unose u Preview. Birač grupiše beleške iz Bindera i Codexa, prikazuje njihove ikonice i boje i pretražuje putanje i aliase. Advanced čuva podrazumevane izbore. Preview sklapa i kopira iste označene blokove izvornog teksta, Binder referenci i Codex zapisa. Stariji sačuvani izvori otvaraju se iz postojećih referenci.

- **2026-11-29 — Prompt Components.** Desni klik u stablu Prompts kreira komponentu za ponovnu upotrebu. Veze u Instructions razrešavaju trenutni sadržaj komponente i njene unose. Advanced prikazuje Included Components, a komponenta prikazuje Usages. Double i Triple uzimaju broj reči iz označenog izvornog teksta. Kontekst uključuje izabrane beleške iz projekta. U read-only demou dostupni su sačuvani pregled i navigacija.

- **2026-11-29 — Timeline veze van editora.** Zajednički editor prikazuje tekst beleške, a povezani događaji se otvaraju iz Details. Putanje za Publish i izvoz koriste sadržaj sačuvanog rukopisa. Provera obuhvata editor, navigaciju u demou i izlazne formate.

- **2026-11-29 — Podešavanja unosa za Prompts.** Blokovi se raspoređuju u System Message ili User Message. Novi promptovi dobijaju primere izbora za uputstva i dužinu, uz opcije za opis, obavezan unos, jedan ili više izabranih odgovora i dodatni tekst. Sačuvani blokovi iz prethodne verzije dobijaju poruku prema postojećoj vrsti bloka.

- **2026-11-29 — Prompts.** Sastavljač podržava uputstva, slobodan tekst, polja za ponovnu upotrebu, format rezultata i kontekst iz poglavlja i beležaka u istom projektu. Pregled koristi aktuelan tekst izabranih izvora. Privremeni unosi u Use važe do zatvaranja prompta. U demou se sačuvani promptovi otvaraju za čitanje.

- **2026-11-29 — Timeline Tools.** Prikaz prati izbor u stablu i na projektima sa ranije sačuvanim fiksnim korenom. Očuvani su kontekst pri otvaranju kartice, veze iz Bindera i Codexa i dodavanje događaja u izabranu granu.

- **2026-11-29 — Story Chronology.** Demo pri objavi prepoznaje postojeću uređenu granu i čuva kalendar, prikaz, banere i veze. Provera pokriva brisanje stare grane, ponovno objavljivanje i očuvanje ilustracija uz događaje.

- **2026-11-29 — Maps, Finance i Gallery.** Tri desna panela koriste zajedničke tabove, kontekstni meni i prevlačenje. Gallery koristi postojeći per-project raspored i otvara pregled slike pune veličine iz kartice Preview.

- **2026-11-29 — Prevlačenje tabova inspektora.** Tabovi u desnom panelu mogu da se prevlače mišem ulevo i udesno. Redosled se pamti po projektu i radnom tabu u postojećim podešavanjima pregledača.

- **2026-11-29 — Upravljanje tabovima.** Sistemski tabovi se sakrivaju ili kloniraju u drugi projekat. Samo tabovi otvoreni iz beležaka mogu da se uklone iz trake. Proveravaju se nazivi vidljivih, skrivenih i sistemskih tabova. Svaki tab inspektora ima akcije Hide tab, Move left i Move right.

- **2026-11-29 — Povratne veze do Timeline-a.** Poglavlja u Binderu i likovi u Codexu prikazuju povezane događaje ispod naslova, uključujući demo za čitanje. Klik bira događaj, a istorija čitanja vraća na polaznu belešku.

- **2026-11-29 — Timeline Tools i veze.** Desni tab Tools ima odvojene postavke za Timeline, Calendar i Cards. Kartice iz Morrigan’s Ocean vode do poglavlja u Binderu i likova u Codexu. Prikaz i navigacija dostupni su u demou za čitanje.

- **2026-11-28 — Timeline demo.** Morrigan’s Ocean ima tri ilustrirana perioda sa dvanaest izdvojenih događaja. Kartice u javnom demou otvaraju pregled perioda i događaja.

- **2026-11-28 — Zaključane kontrole u demou.** Dugmad za dodavanje, uređivanje, premeštanje i čuvanje imaju prigušen izgled i izostavljena su iz redosleda fokusa. Svih 14 tabova zadržava navigaciju i pregled sadržaja.

- **2026-11-28 — Radni prostor za čitanje.** Ruta `/demo` koristi postojeći radni prostor i zaseban GET endpoint za objavljeni projekat. Demo ne pokreće učitavanje i čuvanje korisničke biblioteke. Raniji čitač je dostupan preko `/demo?reader=1`.

- **2026-11-28 — My Account i Google.** Ispravljena je politika referera na stranicama sa formularima. Opcija Google podešava se kroz `DRAFTOPUS_GOOGLE_ENABLED` u Sites-u i radi preko Google provajdera u postojećem projektu Draftopus Auth.

- **2026-11-28 — Developers / API Keys.** Vlasnik upravlja ključevima u postojećem panelu Settings. Novi endpoint vraća tekst beležaka jednog projekta iz privatne biblioteke ili iz odabrane Cloud revizije, uz proveru vlasništva i važećeg pristupa. Migracija 0017 dodaje posebnu tabelu za ključeve. Tajna se prikazuje jednom, a opoziv odmah zatvara pristup. Integracioni testovi koriste izdvojene probne podatke.

- **28.11.2026.** Na javni ulaz poddomena aplikacije dodati su opis, cene, podrška, pravila kupovine i zasebna dugmad za registraciju i prijavu. Posetioci mogu da pročitaju ponudu bez naloga. Pristup demou, privatnoj biblioteci i naplati i dalje ide kroz njihove postojeće rute.

- **28.11.2026.** Prodajni sajt ima uslove, podršku i prikaz dostupnosti obe ponude iz aplikacije. Paddle Live proizvodi i potpisani webhook su podešeni. Na besplatnom Supabase paketu provereni su deljena kvota, paralelni prenosi, privatnost i vraćanje verzija. Stvarni korisnički projekti nisu korišćeni za te testove. Kupac prihvata pravila za oporavak pre pokretanja Cloud kupovine. Obnova i izvoz ostaju dostupni najmanje 30 dana posle plaćenog perioda.

### 2026-11-28 — Draftopus nalozi, demo i doživotna licenca

Pripremljeni su nezavisna registracija mejlom ili Google nalogom, prikaz objavljenog Binder, Codex, Timeline i Canvas sadržaja bez uređivanja i doživotna licenca od 20 € plus porez. Identiteti se povezuju sa zasebnim Draftopus ID-em. Kupovina otključava pisanje tek posle serverske potvrde. Objavljeni D1 i R2 ostaju glavni izvori biblioteka i licenci.

Za objavu treba podesiti slanje verifikacionih mejlova, Google OAuth i tačne povratne adrese u projektu Draftopus Auth. Produkcijski Sites koristi `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `DRAFTOPUS_AUTH_ENABLED`, `DRAFTOPUS_GOOGLE_ENABLED` i postojeće adrese pozvanih u tajni `DRAFTOPUS_LEGACY_EMAILS`. Naplata se uključuje uz odobren Paddle domen, produkcijske ključeve i `PADDLE_LIFETIME_PRODUCT_ID`. Prvo proveriti registraciju, demo i pristup postojećih korisnika, pa objaviti nove ulazne linkove.

- **2026-11-28.** Paddle proizvodi imaju jednokratne cene od 14,99 EUR i 24,99 EUR. Serverske rezervacije ograničavaju Founder na 500 plaćenih izdanja. Potvrde i računi koriste Paddle API. Postojeće ručne licence ostaju van toka naplate.
- **2026-11-28.** Membership prikazuje ručno dodeljen, administratorski i kupljen pristup prema potvrđenim zapisima. Aditivna migracija čuva postojeće naloge i licence, sa ograničenjem od 500 jedinstvenih Founder brojeva. Checkout i računi za kupovinu još nisu povezani.
- **2026-11-27.** Smanjena je širina desnog panela Settings. Stranica Sign-in & security prikazuje prijavni email, vodiče za lozinku, MFA i sesije, kao i postojeću akciju odjave koja prethodno čuva biblioteku.
- **2026-11-27.** Settings se ponovo otvara uz desnu ivicu. Kartica profila ima ograničenu širinu i vertikalno složena polja.
- **2026-11-27.** Polja profila su složena vertikalno, sa ikonom za izbor avatara i zaključanim poljem za prijavni email. Na uskim ekranima navigacija koristi birač sekcije.
- **2026-11-27.** Uklonjeno je dugme Save iz zaglavlja. Ctrl+S koristi postojeći tok ručnog čuvanja. Editor nudi direktan unos i skrolujuću listu veličina fonta za označeni tekst.
- **2026-11-27.** Instalacija demoa prati objavljenu verziju. Čuva ranije kopije i kolekcije, poštuje uklonjene i arhivirane projekte, a administracija može da proveri broj popunjenih Canvas stranica u objavljenom izdanju.
- **2026-11-27.** Profil i izgled prikazani su u odvojenim redovima u centriranoj koloni, uz kompaktniju navigaciju desno. Obaveštenja koriste pristupačne prekidače.
- **2026-11-27.** Prikaz profila je ograničen na 28 rem na širokom ekranu i prilagođava se užem panelu.
- **2026-11-27.** Podešavanja romana su pod App, skladište i rezervne kopije pod Data & Privacy, a postojeće veze pod Integrations. Pristup administraciji i Gmail vezi prati ulogu naloga.
- **2026-11-27.** Timeline kartice prikazuju naslov u donjem levom uglu i koriste postojeća podešavanja za prikaz datuma i sinopsisa.
- **2026-11-27.** Povlačenje ivice prikazuje vodič i upisuje dimenziju po otpuštanju. AutoFit to contents vraća kolone na prirodnu širinu teksta.
- **2026-11-27.** PNG kopija sa oznakom Chart i neprekinutom belom pozadinom dobija providnost pri uvozu. Boje grafikona i izdvojeni beli detalji čuvaju se u slici u Gallery.
- **2026-11-27.** Vraćena je verzija 510 nakon prijave da poslednja izmena lepljenja nije rešila prikaz slika i da se tabele više ne prikazuju.
- **2026-11-27.** Formatirano lepljenje čuva dostupne boje i pozadine, familiju i težinu fonta, prored, razmake i stilove sadržane u clipboard HTML-u. Slike prenose odnos stranica, veličinu i položaj kadra. Podržane oznake teme i teksta sačuvane su za ponovno otvaranje. Match Draftopus Style i običan tekst ostaju dostupni u meniju lepljenja.
- **2026-11-27.** Formatirano lepljenje čuva mreže i njihove odnose kolona, tok i raspodelu elemenata u redovima, geometriju slika, razmake i semantičke HTML blokove. Sačuvani atributi rade u drugim beleškama i posle ponovnog otvaranja. Raniji HTML bez rasporeda i dalje koristi rekonstrukciju prikaza. Prepoznatljive osnove Markdowna prolaze kroz postojeći uvoz.
- **2026-11-27.** Pri lepljenju i otvaranju izveštaja pokazatelji se prikazuju u kolonama, grafikoni kao trake sa nazivima i vrednostima, a fotografije sa opisima u istom redu. Ako je prethodni clipboard sačuvao samo vrednosti grafikona, dužine traka se rekonstruišu na zajedničkoj skali. Promena prikaza stare beleške pri otvaranju ne pokreće upis.
- **2026-11-27.** Lepljenje celog odgovora prikazuje samostalne direktne adrese fotografija kao slike u belešci. Okvir i oznaka izvora prikazuju se u uređivaču i čitanju. Ranije beleške dobijaju isti prikaz. Podudarna susedna kopija iz Gallery koristi se u okviru, a preneti brojači grupa slika izostavljaju se iz prikaza.

- **2026-11-27.** Uređivač uvozi podržani HTML, Markdown i slike sa clipboarda. Raspored se prilagođava širini aktivnog panela. Izveštaj o Irskoj sačuvao je 30 tabela i 16 kartica posle ponovnog otvaranja. Lokalna istorija vraća lepljenje, a slike ostaju dostupne u Gallery. JSON prenosi bibliotečke slike uz projekat, Markdown i HTML izvoz čuvaju tabele i vizuale.

- **2026-11-27.** HTML tabele dobijaju komandu Insert table, izbor dimenzija mišem ili tastaturom, Tab kroz ćelije i kontekstualni meni. Strukturne izmene uvažavaju postojeće raspone redova i kolona. Širina, poravnanje i ivice tabele sačuvani su u HTML prikazu i DOCX izvozu.

- **2026-11-27.** Add/Edit plotline, Canvas kartice, selekcija i crtanje, Maps putanje i oblasti, Kanban oznake i Publish boje koriste zajedničku paletu. Publish nudi Reset to default za svaku boju stila.

### 2026-11-27 — Canvas navigacija i planiranje

- Dodata je komanda Fit width za Canvas, uključujući Mind Map, i za Story Board. Izabrani zum pamti se u pregledaču.
- Move up, Move down, Move up a level i Move down a level ređaju stranice i njihove grane u levom stablu. Ikonice razlikuju grupe, stranice, Story Board i Mind Map.
- Story Board ističe linije radnje, prikazuje broj scena po liniji i omogućava filtriranje i prikaz punih sinopsisa. Mind Map razlikuje povezane grane po boji i uklapa odabranu granu komandom Fit branch.

- **2026-11-26.** Book Website pretvara raspored Showcase-a u izmenjive Canvas blokove. Svaka kopija dobija sopstvene stranice i interne veze.

- **2026-11-26.** Prazno Canvas stablo ostaje dostupno za kreiranje nove stranice. Brisanje samo početne stranice premešta njene podstranice na najviši nivo.

- **2026-11-26.** Paleta Canvas alata koristi pet boja za pisanje, veze, medije, crtanje i strukturu. Boje kartica ostaju nezavisne od palete.

- **2026-11-26.** Canvas stablo podržava premeštanje kroz meni, uz zadržavanje veza, sadržaja i podstranica.

- **2026-11-26.** Podrazumevani prikaz Story Boarda koristi Fit board kad tabla nema sačuvan zum. Postojeći izbor zuma se zadržava.

- **2026-11-26.** Fit board vraća mrežu na početak i primenjuje zum koji prikazuje celu tablu u raspoloživom prostoru.

- **2026-11-26.** Story Board pamti zum svake table lokalno u pregledaču. Zum ne pokreće čuvanje projekta.

- **2026-11-26.** Story Board i Mind Map dodati su u izbor šablona za novi Canvas. Scene mogu da vode na beleške u Binderu, a kartice mape uma na beleške, stranice i tabove projekta. Pregled stranica koristi postojeći sadržaj i navigaciju bez upisa u biblioteku.

- **2026-11-26.** Canvas šabloni daju gotov raspored za slike, tekst i veze. Project example bira dostupne slike, likove i veze iz otvorenog projekta.

- **2026-11-26.** Vraćen Canvas prikaz pre promene dimenzija. Ponašanje postojećih stranica ostaje čitljivo sa istim podacima.

- **2026-11-26.** Dodate ručice za širinu, visinu i ugao na otključanom Canvasu.

- **2026-11-26.** Prilagođavanje tabova beleške radi bez upisa u cloud biblioteku.

- **2026-11-26.** Odmaknut prvi red beležaka i foldera od Search trake.

- **2026-11-26.** U levom panelu prikazan je Search kao ravna siva traka između logotipa i stabla.

- **2026-11-26.** Usklađen razmak u stablima beleški, Canvasu, Galleryju i Trashu.

- **2026-11-26.** Kontrole listanja prate dimenzije, zum i položaj prikazane strane.

- **2026-11-26.** Publish prikaz daje jednu stranu po ekranu u sva četiri režima. Contents vodi na odgovarajuću stranu, a PDF prikazuje celu knjigu.

- **2026-11-26.** Publish dobija četiri režima pregleda. EPUB režimi koriste različite širine i prelamaju tekst, a Kindle prikazuje čitalački prikaz u sivim tonovima. PDF poziva pripremu štampe i kada je aktivan pregled uređaja.

- **2026-11-26.** Oporavak se ne prikazuje tokom učitavanja biblioteke. Pri grešci su dostupni Retry, Sign in i sklopive opcije za potvrđene lokalne nacrte.

- **2026-11-26.** [Byte-Sized print pipeline](https://github.com/bytesizedbooksmith/byte-sized-book-formatter/blob/32a1a1924f09203bfa8c33f342cb94ae4c46c645/server/pipeline/render-print.ts#L75-L120) poslužio je kao referenca za čitanje brojeva iz završenog preloma. Draftopus rezerviše prostor za brojeve pre preloma i popunjava ih pre prikaza ili otvaranja štampe. Izabrane margine, nativni format stranice i fizičko numerisanje određuje isti pripremljeni dokument. Promena formata papira u dijalogu pregledača može promeniti geometriju PDF-a.

- **2026-11-26.** Upoređeni su postojeći browser izvoz, [Byte-Sized kod za EPUB](https://github.com/bytesizedbooksmith/byte-sized-book-formatter/blob/32a1a1924f09203bfa8c33f342cb94ae4c46c645/server/pipeline/render-epub.ts#L65-L109) i [EPUB 3.3](https://www.w3.org/TR/epub-33/#sec-nav-landmarks). Korica i glavne navigacione tačke koriste postojeći EPUB paket. Izvoz pretvara CSS oznake naglaska u semantički HTML. Sintetička Publish provera čita EPUB i DOCX pakete i potvrđuje da priprema izdanja čuva izvorni tekst.

- **2026-11-26.** Upisi beleški koriste postojeću zaštitu od sukoba revizija i validiraju sastavljeni snimak biblioteke. Pri izgubljenoj potvrdi klijent može da proveri identifikator upisa bez preuzimanja rukopisa. Promene strukture, podešavanja biblioteke i starije kopije koriste postojeći potpuni upis. Otvaranje Publish taba ne upisuje katalog. Katalog se dodaje pri uključivanju taba ili odgovarajućom komandom u galeriji. Izvoz i Manuscript pregled koriste izabrani sadržaj knjige.

- **2026-11-26.** Uređeni su dijalozi biblioteke, obaveštenja o cloud čuvanju i unos iz rezervne kopije. Dodato je vraćanje fokusa za ručne linkove i pomeranje razdelnika tastaturom. Smanjeni su suvišni upisi pri neizmenjenim unosima u biblioteci, Galeriji i Kanbanu. Ispravljeni su izbor datuma na Timeline tab-u, unos iznosa u Finance, uređivanje veza i obrada greške pri pripremi PDF-a. Zaključani Canvas i biblioteka mapa dobijaju preciznija stanja za navigaciju i prazne prikaze.

- **2026-11-26.** Podaci u memoriji ostaju objekti. Kada se rukopis ili podešavanje menja, cloud i dalje potvrđuje reviziju i čuva lokalni nacrt. Stablo otvara menije bez kreiranja dijaloga za svaku stavku unapred. Broj reči koristi već izračunate vrednosti za neizmenjen tekst. Prikaz veza obrađuje povezane beleške, a Mentions pretražuje u kratkim koracima. Provera prelazaka na probnoj knjizi od 8,94 MB odvojena je od provere čuvanja nakon stvarne izmene.

- **2026-11-26.** Uklonjeni su neaktivni prozor za lokalni folder, nekadašnji dijalog Timeline grupa, zaostala komanda za otvaranje lokalnog fajla i tri zastarele javne slike. Uputstva, prikaz statusa čuvanja i komande Canvas mapa usklađeni su sa trenutnim funkcijama. Stari projekti, mape, grupe i rezervne kopije ostaju čitljivi.

- **2026-11-25.** Produkcijska merenja pokazala su prenos oko 8,7 MB i pri malim izmenama. Uveden je gzip za prenos i upis uz postojeću proveru revizije. Provere obuhvataju otvaranje ranijih i kompresovanih zapisa, povratak na običan JSON i odbijanje oštećenih ili prevelikih upisa. Posle prolaznog 404 za JavaScript pri objavi, sledeći Sites paket zadržava datoteke prethodne verzije koje su potrebne otvorenim tabovima.

- **2026-11-25.** Produkcijski 503 prekidao je čitanje i upis biblioteke tokom inicijalizacije šeme naloga. Uklonjeno je deljenje nezavršene D1 operacije među zahtevima. Provereni su paralelno čitanje i čuvanje, ovlašćenja i nastavak čuvanja nakon neispravne potvrde.

- **2026-11-25.** Provereno prelamanje dužeg naslova u Write i Split, uključujući jednu dugačku reč, kao i uređivanje i čuvanje naslova.

- **2026-11-25.** Postojeći raspored zaglavlja koristi znak hobotnice uz naziv Draftopus. Promenjeni su naslov taba, ikona pregledača i naziv u korisničkom interfejsu. Identitet projekta, rute i format rezervnih kopija ostaju kompatibilni.

- **2026-11-25.** Proveren privremeni 503, čuvanje novijih izmena tokom čekanja, zadržavanje nacrta do potvrde i oporavak kada server upiše izmene, ali se potvrda izgubi.

- **2026-11-25.** „E. Roche“, „Mr. Roche“ i „Roche“ iz starog unosa sa zarezima nude istu Codex belešku kad se sačuva probni tekst. Provera obuhvata pojedinačno prihvatanje predloga i čuvanje njihovih odredišta.

- **2026-11-25.** U probnoj Planning belešci provereni su Undo i Redo formatiranja po jedne reči u oba Info polja, prečicama i ikonicama. Proveren je i prelazak iz Write u List dok postoji ranija izmena rukopisa.

- **2026-11-23.** U probnoj Planning belešci provereni su podebljanje i boja u sinopsisu, kurziv, veličina, prored i umetanje veb-linka u Notes, zatim Save i ponovno učitavanje. Tekst rukopisa ostao je isti. Regresioni test prolazi i za Info na Canvasu, prelazak između polja i izbor druge beleške.

- **2026-11-23.** Uređivanje i Continuous prikaz podržavaju otvaranje postojećih i novih veb-linkova iz teksta. U probnoj Planning belešci proveren je izbor reči, umetanje preko ikonice Link, čuvanje, osvežavanje stranice i otvaranje odredišta u novom tabu.

- **2026-11-23.** Prozor za automatske linkove širi se naniže. Kad tekst i moguća odredišta pređu raspoloživu visinu, samo taj deo prozora može da se skroluje. Provereni su kratki predlozi i predlog sa osam odredišta na dve širine ekrana.

- **2026-11-23.** Tip kartice na Canvasu vidi se tokom uređivanja. U zaključanom prikazu ostaju korisnički naslovi i sadržaj. Grid i flex poravnavaju portretne kartice unutar istog reda pri prelamanju opisa.

- 2026-11-23 — Prethodne Canvas i Codex mape prelaze u biblioteku Maps. Sačuvani su položaji kartica, anotacije i razmera. Open in Maps otvara editor i vodi nazad na izvornu karticu ili belešku.

- 2026-11-23 — Codex Details pamti izabranu mapu po belešci. Skrivanje i ponovno dodavanje bloka čuvaju izbor.

### 2026-11-23 — Uređivanje karte na Canvasu

- Zaključavanje i dalje štiti raspored kartica. Posebna komanda čuva samo oznake odabrane karte i proverava da li je njen sadržaj u međuvremenu promenjen.
- Desni klik povlači poslednju tačku, a oblast se može zatvoriti klikom na njen početak. Zamena slike u Galeriji zadržava postojeće reference.

### 2026-11-23 — Alati za karte na Canvasu

- Dodato je 20 vrsta pinova. Putanje i obojene oblasti čuvaju se na kartici, a rastojanje se prikazuje u kilometrima ili miljama.
- Tačke se čuvaju u koordinatama slike za sve nivoe zuma. U zaključanom prikazu dostupni su pregled i merenje.

- **2026-11-23** — Kopija grupe dobija sopstvene kartice i veze u jednoj izmeni. Canvas u proračunu prikaza i rasporedu poštuje širinu pojedinačnog reda.

- **2026-11-23 — Trajno grupisanje.** Članstvo je deo knjige (store v69) i važi unutar konkretnog Canvasa. U probnom Canvasu proveren je desni klik, osvežavanje, povlačenje jedne članice uz zajedničku sredinu i dva jednaka razmaka, pa razgrupisavanje i samostalno pomeranje. Test knjižnice potvrđuje da se oznake grupe vraćaju pri ponovnom učitavanju sa servera.

- **2026-11-23 — Vodiči za više kartica.** Poravnanje tokom povlačenja i pri puštanju koristi isti zajednički okvir i isti pomak za sve članove. Mišem su provereni pravougaoni izbor, povlačenje za oba člana, podudaranje spoljnih ivica i sredina i jednaki razmaci na 100% i 120% zuma. Pomak između kartica u probnom primeru ostao je 115 × 28 jedinica.

- **2026-11-23 — Canvas vodiči.** Pri pomeranju bilo koje od tri kartice poravnanje koristi njihove ivice i sredine u koordinatama platna. Prag je pet ekranskih piksela. Provereni su različite širine, oba smera, četiri nivoa zuma u testovima geometrije i povlačenje mišem na 100% i 120% uz nestanak linija po otpuštanju.

- **2026-11-22 — Canvas, poravnanje i raspored demo atlasa.** Canvas sada prikazuje privremene linije za poravnanje pri pomeranju kartica, grupa i redova. U zaključanom prikazu kolone više ne rezervišu prostor za kontrole uređivanja. Uvoz rasporeda ažurira jednu stranicu i njene galerijske reference u jednom koraku istorije.

- **2026-11-22 — Aktivni panel u Splitu.** Proveren je izbor levo–desno–levo, obnova sa različitom selekcijom stabla, prazna strana, fokus sa tastature i preračunavanje posle izmene scene.

- **2026-11-22 — Brojanje po izboru u Binderu.** Provere obuhvataju sve prikaze, uvezena poglavlja, odvojeni cilj dokumenta i izostavljanje sinopsisa i polja Notes.

- **2026-11-22 — Broj reči rukopisa.** Ispravljena je greška koja je zbiru rukopisa dodavala tekst drugih tabova, sinopsise i radne beleške. Regresioni test obuhvata ugnježdene stavke, uređivanje, uklanjanje, vraćanje i odabir za izvoz.

### 2026-11-22 — House styles na rukopisu projekta
- Galerija i detaljan pregled podrazumevano otvaraju prvo uključeno poglavlje ili belešku sa sadržajem po redosledu u Publish-u. Ručni izbor iz Bindera i žanrovski primeri dostupni su kroz njihove kontrole. Kada izdanje nema tekst ili sliku za prikaz, koristi naslovnu stranu te knjige.
- Kartica koristi iste milimetarske margine i iste postavke otvaranja poglavlja kao desna štampana strana. Izmerena je geometrija prostora za tekst i naslova svakog od 22 stila u Chrome-u. Najveće odstupanje između kartice i štampanog pregleda iznosilo je manje od 0,01% dimenzije strane.
- Provereni su promena poglavlja, izbor žanrovskog primera, povratak na projekat i prazno izdanje. Test je potvrdio i da pregled čuva sadržaj i redosled Bindera i podešavanja izbora za izvoz.

### 2026-11-22 — Izbor poglavlja u sva četiri formata
- U rukopisu „Atlas of the Outer Sound“ isključena su po dva pojavljivanja slika iz svakog od tri poglavlja. U svim fajlovima ostala su 33 poglavlja u prethodno sačuvanom redosledu i 42 pojavljivanja 11 različitih ilustracija. Izostali su naslovi, pasusi, slike i potpisi iz izabranih poglavlja. Ilustracija 4 izostala je iz svih fajlova. Ilustracija 5 ostala je u C05, C17 i C29.
- Proverena su sva 33 odredišta iz sadržaja u svakom formatu. PDF i štampani pregled poklopili su se na svih 137 strana, uključujući folije i slike. DOCX je otvoren u Writeru, EPUB u čitaču, a lokalni HTML u Chrome-u bez mreže i keša.
- Izbor je proveren posle čuvanja i ponovnog učitavanja probne knjige. Potpuno stablo Bindera, uključujući tekst i reference na ilustracije, identično je snimku pre izbora.

### 2026-11-22 — Lokalni HTML izvoz ilustrovane knjige
- Ista probna knjiga iz provere PDF-a, EPUB-a i DOCX-a izvezena je preko Publish → Export book → HTML, sa istom selekcijom i promenjenim redosledom. Tekst i stablo Bindera upoređeni su pre i posle izvoza.
- Sačuvani fajl otvoren je u svežem Chrome profilu sa isključenom mrežom i kešom. Svih 36 stavki sadržaja provereno je klikom i očitavanjem vidljivog naslova na odredištu. Pregledač je prikazao svih 48 ilustracija iz 12 izvornih slika bez zahteva za spoljnim resursima.
- Pikseli, potpisi i položaj svake slike među pasusima poklopili su se sa rukopisom, kao i redosled svih poglavlja.

### 2026-11-22 — EPUB i DOCX posle promene redosleda u Publish
- U EPUB čitaču i LibreOffice Writeru svih 36 veza iz sadržaja vodilo je na odgovarajuće poglavlje. Redosled u oba fajla poklopio se sa sačuvanim redosledom za izvoz, a rukopis i stablo u Binderu ostali su identični.
- Provereno je svih 48 pojavljivanja 12 ilustracija u oba izdanja prema izvornim slikama i okolnom tekstu. U prvom DOCX izvozu deset potpisa prelazilo je na narednu stranu. Posle ispravke svih 48 potpisa deli stranu sa svojom ilustracijom u Writeru.
- Regresioni test proverava da DOCX veže potpis sa sadržajem figure kada je ispod ili iznad njega i da se to pravilo zaustavlja na njenoj granici.

### 2026-11-22 — Promena redosleda u ilustrovanoj knjizi
- Proba je obuhvatila 36 poglavlja u tri Binder foldera, 48 pojavljivanja ilustracija iz 12 fajlova u Galeriji i tri strane sadržaja. Kroz Publish su premeštena tri poglavlja. Posle čuvanja i ponovnog učitavanja stablo i tekst Bindera ostali su identični početnom snimku.
- Obe verzije su izvezene kroz Print / Save PDF i imale su po 149 strana. Poređenje je obuhvatilo tekst i slike po strani, brojeve strana, prazne strane, svih 36 odredišta u svakom sadržaju i početke poglavlja na desnoj strani.
- Broj u sadržaju štampe sada se izračunava iz preloma celog rukopisa i prati premeštanje poglavlja. Provera spremnosti pregleda sačeka koreni HTML element novog dokumenta.

### 2026-11-22 — Publish, provera svakog House stila
- Na istom izolovanom Binder rukopisu provereni su žanrovski primer, poređenje poglavlja, redosled, devet dodatnih pregleda i odmah vidljiva promena veličine fonta u svakom od 22 stila.
- PDF je imao 249 stranica rukopisa i 22 stranice uzoraka. Broj stranica i formati poklapaju se sa pregledom; provera na četiri nivoa zuma pokriva i ranije odsečene redove u stilu Graphic Novels.
- Provereni su HTML, EPUB i DOCX za svaki stil. Sva 22 DOCX fajla otvorena su i prelomljena u LibreOffice Writer-u. Regresioni test pokriva početni broj liste i nastavak posle ručno zadatog broja, spojene ćelije i formatiran tekst u ćeliji.

- **2026-11-21 — Publish.** Proverena su sva 22 žanrovska preloma. Naslovni list se štampa bez tekućeg naslova i broja strane. Word izdanje preslikava unutrašnju marginu na parnim stranama i čuva pasuse citata, redove stihova i nivoe podnaslova. Izbor teksta za poređenje ostaje odvojen od izdanja.

- **2026-11-21 — Publish.** Izvor teksta za poređenje bira se u galeriji po putanji iz Bindera. Izabrano poglavlje dostupno je i u Print i eBook pregledu. Izvoz i dalje koristi redosled i izbor iz Manuscript panela.

- **2026-11-21 — Publish:** Žanrovske minijature i uvećani Style sample koriste isti sadržaj i tipografiju stila. Uzorak se čuva uz kopiju stila. Ranije instalirani žanrovski katalog nadograđuje se bez ponovnog dodavanja beležaka. Izvoz koristi izabrani rukopis iz Bindera.

- **2026-11-21 — Publish:** Uvedena je druga verzija kataloga sa 22 stila. Svaka knjiga je preuzima jednom. Stilovi obuhvataju prozu, poeziju, strip, slikovnice i stručnu literaturu. Izvori za formate i prelom su [IngramSpark](https://www.ingramspark.com/blog/picking-a-popular-trim-size-for-your-book), [IngramSpark za poeziju](https://www.ingramspark.com/blog/what-to-consider-when-publishing-poetry), [Taylor](https://www.taylor.com/blog/a-guide-to-printing-childrens-books) i [Wiley](https://assets.wiley.com/image/upload/v1783020978/author-guidelines-for-preparing-print-ready-pdfs.pdf).

- **2026-11-21 — Publish:** U Inspectoru je dodat Manuscript sa izborom poglavlja i beležaka, prevlačenjem, strelicama i vraćanjem Binder redosleda. Print, eBook i svi izvozi koriste isti spisak. Izbor stila iz levog panela otvara pregled i Tools.

- **2026-11-21 — Publish.** Opcioni tab Publish donosi šest stilova knjige, biblioteku stilova u stablu i živi pregled štampe i e-knjige. Iz istog Binder rukopisa priprema PDF preko dijaloga za štampu, EPUB, DOCX i HTML. Stilovi čuvaju izgled poglavlja, blokova, uvodnih i završnih stranica. Uključeni su u čuvanje knjige i Undo/Redo.

- **2026-11-21 — Detalji Kanban kartice.** Kartica ima oznake u boji, početak i rok, čekliste, članove, završetak i naslovnu sliku iz Galerije knjige. Komentari i istorija izmena prate karticu između kolona. Članovi se dodeljuju po imenu unutar knjige.

- **2026-11-21 — Kanban table i podtable.** Svaka knjiga ima sopstveno Kanban stablo. Kartice čuvaju opis, prioritet i rok, a kolone i kartice svoj redosled. Premeštanje kartice između kolona je jedna Undo/Redo izmena. Table su uključene u rezervnu kopiju knjige.

- **Trajna istorija izmena (21.11.2026).** Obe liste koraka čuvaju se u lokalnom IndexedDB skladištu uz otisak sadržaja knjige. Promena knjige zadržava Redo, a nova izmena otvara novu granu samo u toj knjizi. Split posle ponovnog otvaranja prepoznaje belešku kojoj pripada korak. Trajno brisanje iz korpe čisti istoriju te knjige.

- **Undo i Redo (21.11.2026).** Uređivanje beležaka i stabla, Canvas, Gallery, Timeline, Relationships i Finance dele istoriju izmena knjige. Ctrl/Cmd+Z vraća izmenu. Ctrl/Cmd+Shift+Z ili Ctrl+Y je ponavlja. Nova izmena posle Undo započinje novu granu. Promena knjige, učitavanje spoljne verzije i trajno brisanje iz korpe zatvaraju prethodnu istoriju.

- **Canvas — kolone i Del (21.11.2026).** Prevlačenje čuva identitet, redosled izabrane grupe i krajeve veza. Del radi za kartice, crteže, veze, kolone i redove. Uklanjanje kontejnera oslobađa preostale kartice na platnu.

- **Canvas · prevlačenje novih kartica (21.11.2026).** Prevlačenje iz palete otvara uređivač sa već izabranim mestom. Potvrda upisuje jednu karticu, a otkazivanje odbacuje unos. U Chromium-u su provereni pomereno platno, različiti zumovi, umetanje u praznu i popunjenu kolonu, zaključavanje i redosled posle ponovnog učitavanja.

- **Canvas · desni panel (21.11.2026).** Info koristi uređivače Synopsis i Notes i na zaključanom platnu. Tools prikazuje punu paletu i komande za selekciju. Pamte se izabrani tab, širina i otvorenost panela. U probnoj knjizi provereni su glavna i ugnježdena stranica, ponovno učitavanje i uski ekran.

- **Canvas.** Položaj se računa u koordinatama platna u trenutku klika, bez obzira na zum i pomeranje. Ručica reda prenosi i sadržaj kolona i krajeve veza. Centriranje koristi vidljivi deo platna. Promena ikonice i boje u stablu koristi istu biblioteku i paletu kao beleške i čuva se u knjizi.

- **Canvas — jedna površina.** Fiksni red dobija položaj na platnu i raste sa sadržajem. Stari redovi zadržavaju redosled, slobodne kartice svoje koordinate, a veze prate kartice i u koloni. Brisanje reda ili kolone oslobađa kartice. Brisanje grane traži potvrdu i vraća izbor na preostalog roditelja. Osnovni Homepage ima posebno pražnjenje bez uklanjanja podstranica.

- **2026-11-21 — Grupe kartica u fiksnoj koloni.** Redosled prati položaj kartica na slobodnoj površini. U koloni rade pojedinačni izbor, Ctrl i Shift. Pri oslobađanju grupa izlazi sleva nadesno po redosledu u koloni. Iste veze i slike ostaju u podacima knjige.

- **2026-11-21 — Kartice između rasporeda.** Kolona se označava pri prevlačenju. Komanda „Premesti na slobodnu površinu“ oslobađa karticu pojedinačno. Slike, odredišta i sačuvane veze prate istu karticu.

- **2026-11-21 — Raspored na Canvasu.** Novi Canvas odmah prima fiksne redove sa 1–6 jednakih kolona i slobodne elemente ispod njih. Kartice u redu mogu da menjaju kolonu unutar istog reda. Uklanjanje reda oslobađa njegov sadržaj. Starije stranice i table otvaraju se u zajedničkom prikazu.

- **2026-11-21 — Canvas okvir i grupne komande.** Dodati su boja, poravnanje, ravnomeran razmak, linije, zaključavanje položaja i redosled slojeva. Pretvaranje izbora u podtablu čuva sadržaj kolona i povezuje spoljne veze sa karticom koja otvara novu tablu.

- **2026-11-21 — Hide grid / Show grid.** Kontrola radi i na zaključanoj tabli. Promena vidljivosti mreže zadržava poziciju kartica i zum.

- **2026-11-21 — Canvas stranice i table.** Provereni su dodavanje svih 15 elemenata, prevlačenje scene između kolona, veza koja prati karticu, zaključavanje, čuvanje i otvaranje originalne beleške posle osvežavanja.

- **2026-11-21 — Homepage.** Provereni su zaključavanje, otključavanje, povratak iz Galerije i otvaranje posle osvežavanja. Binder pri povratku obnavlja izabranu karticu i širinu panela.

- **2026-11-21 — Lenjir i njegovo oko.** Uklonjen je ceo red. Pri zumu od 100% izmereno je 36 px više prostora za svaku belešku u sva tri prikaza.

- **2026-11-21 — Raspored desnog panela.** Provereni su povratak na zatvoren panel, obnova njegove širine, zasebno podešavanje za zakačenu belešku i osvežavanje nakon čuvanja.

- **2026-11-21 — Podešavanja inspektora.** Raniji spisak skrivenih kartica je početna postavka za svaki tab. Provereni su menjanje beleške, korisnički tab, povratak posle osvežavanja, vraćanje preko dugmeta + i zaključan Homepage.

- **2026-11-21 — Lokalni reset zuma.** Provereni gornja i numerička nula, oba smera u Splitu, bočni paneli, Galerija, graf odnosa, vremenska osa i pamćenje posle osvežavanja.

- **2026-11-21 — Zum po knjizi, tabu i panelu.** Provereni svi tabovi, korisnički tab, oba Split panela i vraćanje nivoa zuma posle osvežavanja. Vremenska osa i graf odnosa zadržavaju zum oko kursora.

- **2026-11-21 — Homepage redovi.** Komande su dostupne na otključanoj početnoj stranici i podstranicama. Provereni su dodavanje i uređivanje reda, otkazivanje i potvrda uklanjanja, redosled sadržaja, očuvanje slike i linka, osvežavanje i uski ekran.

- **2026-11-21 — Homepage kartice.** Kartica sa slikom bez naslova prikazuje sliku bez potpisa odredišta. Provereni su naslov iznad slike, izmena naslova, navigacija ka belešci i podstranici, veb-link, prikaz na užem ekranu i osvežavanje.

- **2026-11-21 — Galerija.** Uklonjeni su desni inspektor i njegovo dugme za otvaranje iz Galerije. Provereni su koren, folder, pregled slike, povratak na Binder i Finance i ponovno učitavanje.

- **2026-11-21 — Finance inspektor.** Info je jedini tab u desnom panelu za Finance. U probnoj knjizi provereni su koren, folder, transakcija, oba prikaza i osvežavanje stranice, kao i povratak na Binder sa sačuvanim izborom tabova.

- **2026-11-21 — Finance → Info → Description.** Polje prelama i neprekinute linkove i raste po visini prema sadržaju. Na probnoj transakciji u Chromeu proverene su širine polja 191 i 424 px, prikaz na uskom ekranu i očuvanje unetog teksta nakon osvežavanja. Prošli su Finance testovi, TypeScript i desktop build.

- **2026-11-21 — Prikaz pokrića troškova.** U Chromeu su provereni prazna knjiga, folderi sa samo prihodom ili samo troškom, zlatna traka na 65%, zelena na 100% i boja pozitivnog, negativnog i nultog neto rezultata. Prošli su Finance testovi, TypeScript i desktop build.

- **2026-11-21 — Finance.** Prihodi i troškovi koriste stablo beleški, Inspector, zajedničku korpu, automatsko čuvanje i rezervne kopije. Jedna valuta važi za celu knjigu. U probnoj knjizi provereni su unos, izmena, prevlačenje, iznosi po podfolderima, sortiranje, prebacivanje prikaza, zum panela i čuvanje posle osvežavanja. Provereni su JSON i izvoz svih beleški kao Markdown i HTML. Test starije migracije u details-blocks očekuje sliku direktno u belešci, iako ju je prethodna verzija već premeštala u Galeriju.

- **2026-11-21 — Kontrole slike beleške.** Postavljena slika na hover prikazuje ikonicu za zamenu dole levo i X gore desno. Na ekranu bez hover-a kontrole su vidljive za dodir. Chrome provera obuhvatila je mirovanje, hover, izbor iz Galerije, pregled, uklanjanje, tastaturu i emulaciju dodira.

- **2026-11-21 — Zajednički izbor foldera, stranica i beleški.** Roditelj i označeni potomak putuju kao jedna grana. Jedna izmena proverava celo odredište, dubinu i početne roditelje. Za beleške ostaje moguće spuštanje pre ili posle druge beleške, a izdvojeni tab zadržava svoj koren. U Chromeu su provereni izbor mišem, podfolder i povratak u koren u Galeriji, na Homepage-u i u osam sekcija beleški, kao i redosled na izdvojenom tabu i čuvanje posle osvežavanja.

- **2026-11-21 — Premeštanje grane Galerije mišem.** Otvoren podfolder prati novu putanju. Sopstvena grana je isključena iz odredišta. Provera u Chromeu obuhvatila je premeštanje foldera sa dva nivoa podfoldera, povratak u koren, otkazivanje i ponovno učitavanje posle oba poteza. Slike i njihove veze bile su očuvane, a grupno prevlačenje slika prošlo je regresionu proveru.

- **2026-11-21 — Višestruki izbor u Galeriji.** Označene slike imaju okvir, kvačicu i zajednički brojač. Jedna izmena proverava i premešta izabrane slike, čuvajući njihove veze. Provera u Chromeu obuhvatila je izbor raspona unazad, dodatni izbor, otkazivanje, prevlačenje u podfolder i koren, kao i čuvanje i ponovno otvaranje bez duplikata.

- **2026-11-21 — Premeštanje slike mišem.** Ciljni folder se ističe, a zadržavanje iznad zatvorene grane otkriva podfoldere. Spuštanje koristi postojeće premeštanje stavke i čuva njen identitet. U Chromeu su provereni prevlačenje sa same slike, spuštanje u podfolder i koren, otkazivanje, pregled slike, ponovno učitavanje i veze iz beleške, Homepage stranice, Timeline kartice i naslovnice.

- **2026-11-21 — Prenos postojećih slika.** Postojeća stavka u podfolderu ima prednost. Knjiga pamti vezu do slike na svakom mestu korišćenja. Kadar, uklonjena pozadina, raspored i slike u korpi ostaju dostupni. Podržane slike iz starog HTML sadržaja ulaze i u galeriju uz očuvanje izvornog teksta za izvoz. Provera u Chromeu obuhvatila je dve knjige, četiri prikaza, prekid čuvanja, osvežavanje pre ponovnog pokušaja i proveru jedne kopije posle uspešnog čuvanja. Test istovremene izmene potvrdio je da tekst iz drugog prozora ostaje sačuvan.

- **2026-11-21 — Slike iz galerije knjige.** Upload slika za projekat nalazi se u Gallery. Beleška, blokovi na svim Homepage stranicama, Timeline kartice, naslovnica i izbor avatara otvaraju galeriju. Slika u upotrebi zaštićena je od brisanja. U Chromeu je ista slika iz podfoldera postavljena na belešku, zaključani baner, Timeline događaj i naslovnicu. Nakon ponovnog učitavanja proverene su sve četiri veze i jedna kopija slike u knjizi. Testovi pokrivaju i ranije ugrađene slike, kopiranje između knjiga i JSON rezervnu kopiju.

- **2026-11-21 — Galerija slika.** U radnu traku dodat je Gallery. U levom panelu je stablo foldera, a u radnoj površini pregled sadržaja, putanja i komande New folder i Upload images. Slike i folderi mogu da se preimenuju i premeste. U Chromeu su na dve probne knjige provereni kreiranje podfoldera, dodavanje i pregled PNG slike, premeštanje, čuvanje, ponovno učitavanje i navigacija u uskom prozoru. Automatski test pokriva i validaciju uvoza, kružnih putanja i brisanja popunjenog foldera.

- **2026-11-21 — Ctrl + točkić u Splitu, verzija 404.** Lokalni test objavljenog paketa u Chromeu sa dve duge probne beleške. Leva je uvećana na 130%, zatim desna na 120% i smanjena na 80%. Merene su širine reči, visine lenjira i razmaci oznaka. Pri svakom koraku proveren je i prikaz suprotne beleške, levog stabla, desnog panela Details, obe gornje trake, razdelnika i prozora. Prošlo na širinama od 1550 i 1200 px, sa jednakim i različitim širinama beležaka. Obe beleške su vraćene na 100% i proveren je običan skrol posle otpuštanja Ctrl.

- **2026-11-21 — Provera Split prikaza u verziji 404.** U Chromeu su iz stabla otvorene dve probne beleške od 420 i 360 pasusa. Na prozorima od 1550 × 860 i 1200 × 740 px provereni su oba smera skrolovanja i nastavak preko obe ivice, sa fokusom u suprotnoj belešci, već skrolovanim stablom i otvorenim Details panelom. Provera je ponovljena i posle pomeranja razdelnika. Druga beleška, bočni paneli i gornje trake pomerili su se za 0 px.

- **2026-11-21 — Stablo i Details.** Provera u Chromeu na lokalnoj kopiji objavljenog paketa v404. Na 1550 × 860 i 1100 × 680 px otvorena je probna beleška od 420 pasusa i ostavljena na sredini, sa fokusom u editoru. Provereno je pojedinačno skrolovanje stabla sa 161 stavkom i panela Details sa 92 veze kroz sredinu, do dna, do vrha i preko obe ivice. Beleška, dve gornje trake i suprotni panel zadržali su položaj uz pomeranje od 0 px. Korišćeni su točkić i simulirani dodir.

- **2026-11-21 — Skrolovanje sadržaja.** Lokalno je pokrenut objavljeni paket v404 sa probnom knjigom (420 pasusa i 120 Timeline kartica). Na 1550 × 860 px i 390 × 690 px, skrolovanje do kraja, preko ivice i nazad pokretalo je samo sadržaj. Izmerene su pozicije obe trake, bočnih panela i stranice. Provereni su točkić miša i simulirani dodir.

- **2026-11-21 — Poravnanje traka na svim tabovima.** Timeline, Relationships, Homepage i Trash dele raspored sa Binderom. Homepage zadržava punu širinu platna. Provereno u Chromeu na 11 tabova i prikaza, pri širinama prozora od 390, 850 i 1550 px, sa promenjenim i sklopljenim panelima.

- **2026-11-20 — File za starije beleške.** Stablo, izbor ikona, pretraga, kartice, liste i izbor povezanih beležaka čitaju isti podrazumevani simbol. Zadržani su sačuvani ključevi ikona i posebni simboli događaja i perioda. Prikaz ne zahteva upis u rukopis, rezervnu kopiju ili nacrt.

- **2026-11-20 — Podrazumevana ikona File.** Ikona se upisuje pri kreiranju obične beleške na vrhu stabla, unutar druge beleške ili iz novog Markdown fajla. Kada šablon ima izabranu ikonu, nova beleška preuzima tu ikonu.

- **2026-11-20 — Lokalni prored.** Prored prati granice označenog teksta i pri prelamanju reda. U istom pasusu mogu da postoje različiti proredi. Meni prikazuje zajedničku vrednost izbora i nudi 1,0×, 1,15×, 1,5×, 2,0× i prilagođenu vrednost. Svaka izmena je jedan korak Undo. Podešavanja taba i raspored susednih pasusa čuvaju se nezavisno.

- **2026-11-20 — Odnos naslova i teksta u beleškama.** Uz osnovu od 9 pt (12 CSS px), naslov beleške ima 22 pt, a H1–H6 redom 18, 16, 14, 12, 11 i 10 pt. Skala obuhvata pisanje, podeljeni i neprekidni prikaz. Formatiranje označenog teksta ostaje lokalno. Postojeći sadržaj i ručno zadate vrednosti taba se čuvaju. Povezana imena koriste boju povezane beleške i tačkasto podvlačenje od jednog piksela.

- **2026-11-20 — Provera Homepage-a posle osvežavanja bez veze.** U istom probnom albumu iz prethodnog testa premeštene su četiri od 48 kartica. Prenos je prekinut posle 320 KiB od 6,42 MB, pa je Chrome osvežen bez veze pre klika na Retry save. Posle ponovnog povezivanja original je prikazao prethodno potvrđen raspored. Oporavak lokalnog nacrta napravio je kopije obe knjige probne biblioteke. Posle novog učitavanja oporavljenog albuma potvrđeni su svi ID-jevi kartica, redosled, redovi i kolone i SHA-256 svake slike. U oporavljenom albumu svaka kartica i slika pojavila se jednom.

- **2026-11-20 — Prekidi pri čuvanju Homepage-a.** U izolovanoj probnoj knjizi sa 48 različitih PNG slika u šest redova i četiri kolone prekid je izazvan nakon 320 KiB od 6,42 MB. Ponovno slanje na 112 KiB/s završilo se za 56 sekundi. U drugom pokušaju veza je prekinuta pošto je server sačuvao premeštene kartice, pre isporuke potvrde pregledaču. Ponovni pokušaj prepoznao je istu reviziju. Posle oba osvežavanja upoređeni su identiteti i položaji svih kartica i sadržaj svake slike. Nije bilo duplikata.

- **2026-11-20 — Komande na početnoj stranici.** Provereni su katanac na računaru i telefonu, položaj pri skrolovanju, promena širine, dijalog za dodavanje bloka, stanje posle osvežavanja i navigacija preko kartice i stabla podstranica.

- **2026-11-20 — Provera potpuno raširenog stabla.** U lokalnom pregledaču sa 30 otvorenih grana i 1.500 probnih beležaka pretraga je pronašla poslednju belešku. Otvaranje njenog taba i celog stabla trajalo je oko četiri sekunde u razvojnoj verziji. Posle preimenovanja, čuvanja i ponovnog učitavanja provereni su ID-jevi, naslovi i tekst svih 1.500 beležaka. Zasebno je provereno premeštanje sa potomstvom, povratak na vrh i izbor boje.

- **2026-11-20 — Poravnanje naslova.** U pregledaču su na probnoj knjizi provereni Write, oba panela u Split, Continuous, Grid, pregled povezane beleške, Relationships, kartice vremenske linije i Homepage. Provereni su preimenovanje dugačkog naslova, boja beleške i zasebno poravnanje teksta. Zaglavlje Homepage-a je pri širinama ekrana od 320 do 1600 px zadržalo visinu od 40 px i dostupne komande.

- **2026-11-20 — Homepage stablo i navigacija.** Store v48 zadržava postojeći korenski raspored i podržava imenovane stranice sa stabilnim ID-jevima. Provereni su kreiranje dve dubine i posebne glavne strane, zaključavanje, otvaranje iz kartice posle preimenovanja i osvežavanja, veza do beleške i izbor stranice na telefonu. Zaglavlje platna i red pretrage u probnoj knjizi izmereni su na 40 px.

- **2026-11-20 — Copy/paste u Templates.** U probnoj knjizi provereni su Ctrl+C i Ctrl+V, lepljenje preko selekcije i između reči, izgled H3 pri promeni veličine i proreda taba, prazni pasusi, ručni prelom reda, Undo/Redo i čuvanje posle ponovnog otvaranja.

- **2026-11-20 — Format po tabu.** Na dve probne knjige provereni su odvojeni formati, beleška otvorena kao tab, Homepage, Write, Split i Continuous, lokalno formatiranje selekcije i ponovno učitavanje sačuvane knjige.

- **2026-11-20 — Homepage ispred Bindera.** U pregledaču su na probnoj knjizi provereni aktivni tab, povratak u belešku, Timeline, Relationships i Trash, kao i zaključana kartica i njena veza posle osvežavanja stare adrese početne strane.

- **2026-11-20 — Ispravka uklanjanja pozadine logotipa.** Na JPEG isečku iz referentnog snimka ponovljeni su gubitak sitnog naslova i ostatak podloge. U pregledaču su provereni odvojena slova, tekstura, providnost, ponovna obrada iz originala, odustajanje i ponovno učitavanje sačuvane strane.

- **2026-11-20 — Obrada slike na početnoj strani.** Jednobojne podloge uklanjaju se lokalno prema boji ivice. Za složenije podloge radnik u pregledaču koristi U²-Netp. Sačuvani kadar i izdvojeni motiv provereni su posle zaključavanja i osvežavanja na probnoj knjizi.

- **2026-11-20 — Slike i baneri na početnoj strani.** Uklonjeni su kadriranje i preliv na baneru. Široki probni logo proveren je preko cele strane, unutar kolone i na mobilnoj širini. Testovi pokrivaju providne i poluprovidne piksele, kompresiju, zaključavanje, ponovni pristup sačuvanoj strani i navigaciju sa slike na belešku.

- **2026-11-20 — Raspored početne strane.** U Chrome-u su preko editora provereni nezavisni redovi sa dve i tri jednake kolone, više elemenata u koloni, prevlačenje između redova, slika, linkovi, otvaranje video plejera, zaključavanje, čuvanje i ponovno učitavanje. Na 400 px kolone prelaze u jednu. Smanjivanje ili uklanjanje reda čuva sadržaj njegovih kolona. Store v44 zadržava raspored prethodnih početnih strana.

- **2026-11-20 — Slaganje blokova mišem.** U Chrome-u su na probnoj knjizi provereni pomeranje banera na vrh, četiri kartice u redu, prelaz iz drugog reda, spuštanje na prazno mesto i otkazivanje prevlačenja. Položaji blokova pri istoj širini bili su jednaki pre zaključavanja, posle zaključavanja i posle ponovnog učitavanja. Dodatno je proverena jedna kolona na širini od 400 px. Izmena koristi već sačuvani redosled blokova u knjizi.

- **2026-11-20 — Homepage.** Raspored i stanje brave čuvaju se po knjizi. U Chrome-u su na dve probne knjige provereni upload, promena rasporeda, veze do beleške i taba, adresa spoljnog linka, pregled bloka, zaključavanje, čuvanje i ponovno učitavanje. Na širini od 400 px blokovi se slažu u jednu kolonu. Store v43 prihvata postojeće knjige bez upisivanja prazne strane.

- **2026-11-20 — Lepljenje teksta.** U dva podešavanja probne beleške provereni su H3 iz izvora sa veličinom od 15 cm, običan tekst, prored, prazni redovi, razmak pasusa, Undo/Redo i ponovno učitavanje. Izmena deluje pri lepljenju i ne zahteva migraciju.

- **2026-11-20 — Podešavanja strane i selekcije.** Write, Split i Continuous koriste podešavanja svake beleške. Starije beleške nasleđuju prethodni izgled. Promena izgleda strane čuva HTML rukopisa. U Chrome-u su na dve probne beleške provereni izbor strane, formatiranje selekcije, Undo/Redo i ponovno otvaranje posle čuvanja.

- **2026-11-20 — Timeline Cards.** Minimalna visina kartice prati tri visine ikonice. U Chrome-u proveren raspored na probnim podacima za kartice u boji, sa slikom i u kompaktnom režimu, na širokom i uskom ekranu. Prošli su test Timeline panela, TypeScript i build.

- **2026-11-20 — Timeline Cards.** Uklonjen je natpis tipa uz marker. Prikaz trajanja uvažava preciznost datuma, prestupne godine i dužine meseci, dana i sati iz kalendara knjige. Na probnim podacima provereni su oba označena primera, korisnički format i običan događaj. Prošli su testovi kalendara i Timeline panela, TypeScript i build.

- **2026-11-20 — Ručni linkovi.** Novi link čuva referencu bez upisivanja trenutne boje. Prikaz podržava formatirane stare linkove i posebne znakove u ID-u uvezene beleške. Na probnoj knjizi provereni su Ctrl+K, promena boje kroz paletu, spoljni link i snimanje sa ponovnim učitavanjem istog HTML-a. Prošli su testovi linkova i editora, TypeScript i build.

- **2026-11-20 — Settings.** Komande za arhiviranje i brisanje nalaze se u poslednjem odeljku. Proveren raspored na probnoj knjizi pri 1440 i 390 px, test podešavanja, TypeScript i produkcijski build.

- **2026-11-20 — Settings.** Zamenjene su kolone prozora. Raspored je proveren u Chrome-u na probnoj knjizi pri širini 1440 i 390 px. Prošli su ciljani testovi podešavanja, TypeScript i produkcijski build.

- **20.11.2026.** Na probnoj knjizi u Chrome-u provereno je svih šest ikonica zaglavlja, njihov redosled, jednake dimenzije i poravnanje pri promeni širine desnog panela. Provereni su i kartica sa učitanim banerom, mobilni raspored, Compact i ponovno otvaranje sačuvane knjige.

- **20.11.2026.** U Chrome-u je učitan probni baner kroz editor događaja. Kartica je izmerena na 802 × 180 px na širokom ekranu i 330 × 128 px u prozoru širine 390 px. Provereni su Compact, sva tri prikaza, skrivanje trake, čuvanje i ponovno učitavanje. Ciljani testovi proveravaju i izolaciju izbora po knjizi.

- **20.11.2026.** Na sintetičkim knjigama provereni su izbor grane i pojedinačnog događaja, izolacija knjiga, prikaz ranije skrivenih grupa i skrivanje ili vraćanje sva tri donja dugmeta. Chrome je posle čuvanja i osvežavanja zadržao izbor korena, aktivni prikaz i vidljiva dugmad.

- **20.11.2026.** Provereni su podrazumevani blokovi za stari period i novi događaj, pojedinačno vraćanje slike, aliasa i Codex veza, kao i čuvanje izbora posle osvežavanja u Chrome-u na probnoj knjizi.

- **20.11.2026.** Na dve probne knjige provereni su filter datuma, promena prikaza i dodavanje vremenske linije. U Chrome-u je proverena traka u sva tri prikaza, otvaranje kalendara i grupa i unos prvog događaja.

- **20.11.2026.** Na probnoj knjizi u Chrome-u provereni su boje i razmaci gornjih akcija, ceo natpis na širinama 2157, 760 i 320 px i prikaz sa sklopljenim panelima.

- **20.11.2026.** Logo i akcije na krajevima gornje trake su povećani. U Chrome-u su provereni poravnanje, međusobni razmaci i kompaktan prikaz pri sklapanju panela na probnoj knjizi.

- **20.11.2026.** U Chrome-u na sintetičkom stablu provereni su promena i uklanjanje boje iz levog panela, nezavisna boja lika na grafu i u pregledu, čuvanje i ponovno učitavanje.

- **20.11.2026.** Provereno u Chrome-u na probnoj knjizi da dodavanje, preimenovanje, skrivanje i vraćanje najdužeg taba odmah menja širinu ostalih. Na uskom ekranu provereni su listanje i promena redosleda.

- **20.11.2026.** Blago povećane ikonice čuvanja i podešavanja i avatar naloga. Kada je desni panel sklopljen, Settings je centriran u svojoj koloni.

- **20.11.2026.** Skraćena gornja traka. Isti tab i sačuvane veze dostupni su kroz Relationships.

- **20.11.2026.** Traka grupiše postojeće tabove i komande. Na užem ekranu dobija sopstveni red i vodoravno listanje. U Chrome-u provereni su aktivni tab, skrivanje, vraćanje, promena redosleda tastaturom i pristup korpi na užem ekranu.

- **20.11.2026.** Uklonjena komanda za otvaranje beleške kao Timeline iz zajedničkog menija stabla.

- **20.11.2026.** Insert Template dodaje jednu belešku u koren taba ili pod izabranu belešku. Test menija pokriva praznu listu, skrivene šablone, promenu knjige i nezavisnost kopije. U Chrome-u na dve probne knjige provereni su pretraga istoimenih šablona, izmena kopije, čuvanje, ponovno učitavanje i otkazivanje.

- **2026-11-20 — Pokriće stvarnog Timeline prikaza.** Sedam ciljanih testova i TypeScript provera prošli su posle uklanjanja tri potvrđena ostatka koda. U Chrome-u je sintetička knjiga sa sačuvanim režimom outline otvorila vremensku osu. Događaj dodat u izabrani period ostao je u njemu nakon čuvanja i ponovnog učitavanja. Druga knjiga je ostala identična.

- **2026-11-20 — Dva istovremena Clone to project zahteva.** Dva Chrome prozora poslala su zahteve pre prvog upisa u dve probne knjige. Prekid pre upisa i gubitak odgovora posle upisa provereni su uz Retry save i osvežavanje. U sva četiri slučaja potvrđeni su jedan serverski upis, očuvana postojeća beleška u Sort This, četiri kopirane beleške sa ispravnim vezama i identičan izvor. Ctrl+klik otvorio je odgovarajuću kopiju posle osvežavanja. Regresioni testovi pokrivaju i naknadno namerno kloniranje i stare kopije u korpi.

- **2026-11-19 — Kloniranje i istovremena izmena teksta.** Provereni su prekid pre upisa i gubitak odgovora posle upisa, svaki uz Retry save i oporavak posle osvežavanja. Sva četiri slučaja očuvala su tekst, četiri kopije, interne veze i izvor. Ciljani testovi pokrivaju i postojeći Sort This, sukob dve izmene istog teksta i preimenovanje odredišne beleške tokom oporavka.

> **2026-11-19 — Prekid veze tokom Clone to project.** Retry save i ponavljanje istog kloniranja dovršavaju započeti upis. Posle osvežavanja potvrđeni nalog može nastaviti kloniranje u odredišnu knjigu preko My Account → Storage. Ako je server sačuvao kopije pre prekida odgovora, aplikacija prepoznaje postojeće beleške. Konflikt odredišta ili druge nesnimljene izmene ostaju dostupni kroz oporavak nacrta. U osam provera u Chrome-u na dve sintetičke knjige potvrđeni su jedan serverski upis, isti ID-jevi i sadržaj kopija i neizmenjena izvorna knjiga.

> **2026-11-19 — Clone to project.** Kopije preusmeravaju i interne HTML veze zapisane pomoću entiteta, a automatski opis ručne veze prikazuje novu putanju. Zatvaranje dijaloga ponovo omogućava klikove u radnom prostoru. U Chrome-u na dve sintetičke knjige provereni su otkazivanje, dva kloniranja u isti Sort This, redosled i sadržaj četiri beleške na tri nivoa, veze i otvaranje kopirane beleške posle čuvanja i ponovnog učitavanja. Izvorna knjiga ostala je identična.

> **2026-11-19 — Regresije posle v357.** Na sintetičkim knjigama provereni su promena korpe tokom potvrde, dve knjige sa istim ID-jevima u korpi, odloženo čitanje datoteke pri promeni naloga, odbijen uvoz sa ponovljenim ID-jem, granica od 99 nivoa i očuvanje teksta pri odbijenom vraćanju. Prošli su 61 testna datoteka, TypeScript i oba produkcijska builda. Chrome je potvrdio brisanje, odustajanje, Mentions i ponovno učitavanje. Uklonjeni su nedostižni dijalog za uvoz sa početnog ekrana i nekorišćena funkcija escapePattern.

> **2026-11-19 — Oporavak nacrta i prilozi.** Ponovljeni oporavak prepoznaje već sačuvanu kopiju iste verzije nacrta i proverava je u cloudu. Prilozi i njihove adrese ostaju vezani za izabranu knjigu tokom snimanja. Skener poštuje granice reči i uz kombinovane akcente i slova van osnovne Unicode ravni. Test starog kalendara proverava sadržaj nakon migracije i drugog učitavanja. Uklonjene su četiri nekorišćene zavisnosti. Offline paket izostavlja kontrolu za objavljivanje cloud demoa. Na čistoj instalaciji prošlo je 60 testnih datoteka, a na Windowsu i dva Rust testa.

> **2026-11-19 — Uklonjen WebSocket demo.** Provera poziva u aplikaciji, desktopu, skriptama i testovima potvrdila je da se primer četa ne koristi. Posle uklanjanja njegova dva fajla prolaze puna TypeScript provera i produkcijski build.

> **2026-11-19 — Pojedinačno linkovanje.** Uklonjene su stare grupne odluke za sva pojavljivanja istog imena i za sve preostale predloge. Provereno je pojedinačno prihvatanje, ignorisanje, odlaganje, izbor između istoimenih beležaka iz Codexa i ponovno učitavanje sačuvanih veza.

> **2026-11-19 — Skeniranje naslova iz Codexa.** Pri čuvanju se kao novi linkovi nude samo naslovi beležaka iz Codexa iste knjige, uključujući ugnježdene beleške. Skener preskače aliase, druge tabove i beleške označene za ignorisanje. Provereni su istoimeni naslovi, postojeće veze i čuvanje izabranog linka posle ponovnog učitavanja.

> **2026-11-19 — Početni izgled novih beležaka.** Nova Top Level Note počinje praznim delom za blokove u Details. Blokovi se dodaju preko + za svaku belešku posebno. Tekst u radnoj površini novih beležaka počinje veličinom 8. Postojeće beleške bez sačuvane veličine i dalje prate podešavanja stranice. Na probnoj knjizi provereni su kreiranje, kucanje, odabir bloka i ponovno učitavanje.

> **2026-11-19 — Izabrani tab desnog panela.** Izabrani tab koristi isti zlatni okvir, pozadinu i boju teksta kao izabrani gornji tab. U pregledaču su proverena sva četiri taba, strelice na tastaturi i desni klik.

> **2026-11-19 — Boja naziva u levom panelu.** Naziv u stablu, polje za preimenovanje i rezultati pretrage prikazuju odabranu boju beleške. Na probnim beleškama provereni su izabrani i neizabrani red, promena i uklanjanje boje i ponovno učitavanje.

> **2026-11-19 — Boja naslova beleške.** Naslov u prikazima Write, Split, Continuous, Grid i List preuzima boju beleške iz Document colour. Na probnim beleškama u Chrome-u provereni su promena boje, No colour, različite boje u dva okna i ponovno učitavanje. Podnaslovi u tekstu zadržavaju sopstveno formatiranje.

> **2026-11-19 — Nazivi u levom Timeline stablu.** Svaki red prikazuje samo naziv beleške. U Chrome-u na probnoj knjizi provereni su ugnježdeni periodi i događaji, njihove ikone i datumi u Details.

> **2026-11-19 — Tabovi desnog panela po knjizi.** Info, Details, Mentions i Family dele istu traku u radnim prikazima beležaka. Hide tab i + rade i kad su svi tabovi sakriveni ili beleška nije izabrana. Na dve probne knjige provereni su snimanje, ponovno učitavanje i vraćanje tabova. Skrivanje tokom uređivanja čuva otvoreni unos datuma i porodične veze. Kada je Details sakriven, novi događaj otvara postojeći prozor za datume.

> **2026-11-19 — Skrivanje tabova po knjizi.** Desni klik na tab nudi Hide tab. Postojeći + vraća skrivene tabove na njihova mesta, uključujući beleške otvorene kao tab. Provereno u Chrome-u na dve probne knjige, uz snimanje i ponovno učitavanje.

> **2026-11-19 — Ignorisanje beleške pri automatskom linkovanju.** Stavka „Ignore in auto-linking“ u meniju beleške izuzima njen naslov i aliase iz predloga pri svakom Save u celoj knjizi. Deca foldera i druge istoimene beleške ostaju zasebni ciljevi. Postojeće veze i ručni izbor su sačuvani. Na probnom projektu u Chrome-u provereni su uključivanje, dva snimanja, ponovno učitavanje i isključivanje.

> **2026-11-19 — Relationships u Codexu.** Direktne veze se vide ako oba lika pripadaju istom postojećem stablu knjige. Izvedeno srodstvo se računa iz tih veza. Provereni su stari zapisi sa stablom u korpi, ispražnjena korpa, zajednička veza u više stabala, ugnježdeno stablo i vraćanje posle ponovnog učitavanja. Prikaz samo čita postojeće podatke.

> **2026-11-19 — Porodično stablo u korpi.** Pre brisanja korisnik vidi koliko direktnih veza nestaje iz Codexa. Veze koje prikazuje drugo stablo ostaju aktivne. Korpa čuva stablo sa vezama za vraćanje, uključujući ugnježdene grane. Chrome provera na probnoj porodici pokriva otkazivanje, potvrdu, čuvanje, ponovno otvaranje i vraćanje iz korpe.

> **2026-11-19 — Timeline u Details:** Standardni blok sadrži ceo editor datuma i može da se sakrije, vrati, skupi ili premesti po belešci. Plus je odmah iznad leve ivice kartice Created/Updated i dostupan je pri skrolovanju. Raniji rasporedi sa tri bloka ostaju čitljivi. Provereni su čuvanje i vraćanje rasporeda, neprimenjen unos pri skrivanju i promeni kartice, postojeća pravila za datume i otvaranje novih događaja na širokom i uskom prikazu.

> **2026-11-19 — Zum porodičnog stabla:** Ctrl + skrol iznad Family Tree grafikona uvećava ili umanjuje prikaz oko kursora. Donja granica uzima u obzir dimenzije stabla i radne površine. Chrome provera sa 50 sintetičkih likova pokriva celo stablo, otvaranje umanjene kartice, običan skrol i izolaciju od zuma editora.

> **2026-11-19 — Raspored porodica:** Family Tree slaže likove bez vidljive ručno unete veze u jednu levu kolonu, a svaku povezanu porodicu raspoređuje zasebno desno. Dodavanje i uklanjanje veze odmah računa novi raspored. Browser test sa osam probnih likova potvrđuje roditelja iznad dvoje dece, nezavisnu drugu porodicu, vraćanje u kolonu i ponovno otvaranje. Menja se isključivo prikaz.

> **2026-11-19 — Graf porodice i veze u Codexu:** Graf crta ručno unete veze pravouglim granama. Details ispod Aliases prikazuje ulogu lika i link ka rođaku za ručno uneto i automatsko srodstvo u istoj knjizi. Provereni su smer veze, zajedničko grananje, uklanjanje veze i ponovno učitavanje na sintetičkoj porodici od tri generacije.

> **2026-11-19 — Automatsko srodstvo:** Family Tree izvodi braću i sestre iz zajedničkog roditelja, a babe, dede i unuke iz dve roditeljske veze. Graf i Relationships koriste iste veze knjige i kada posrednik nije u prikazanom stablu. Ručni unos ima prednost. Izvedene veze se računaju pri prikazu. Ciljani testovi i Chrome na sintetičkoj knjizi proverili su oba prikaza, uklanjanje roditeljske veze, čuvanje i ponovno učitavanje.

> **2026-11-19 — Porodične veze:** Relationships ima pretragu 138 naziva srodstva i slobodan unos za dodatne nazive. Smer i obostrane veze koriste ista pravila u svim stablima knjige. Provereni su duplikati, petlje u poreklu, raniji zapisi, JSON, cloud i izbor tastaturom na sintetičkom stablu.

> **2026-11-19 — Family Tree:** svaka beleška u novom tabu bira osobe iz Codexa iste knjige. Graf i standardni desni panel sa dodatkom Family koriste zajedničke veze roditelj–dete i partnerstvo. Uklanjanje osobe iz prikaza čuva lik i veze. Provere obuhvataju ugnježdene beleške, dve porodice, izolaciju knjiga, preimenovanje, Trash/restore, stare projekte, JSON i cloud čuvanje/učitavanje.

> **2026-11-19 — Pretraga projekta tastaturom:** Ctrl+Shift+F fokusira postojeći Search. Strelice pomeraju izbor kroz vidljive rezultate, Enter otvara belešku u aktivnom editoru, a Esc vraća kursor na prethodno mesto u tekstu. Provereno ciljanim testom i u Chrome-u na sintetičkom projektu, uključujući Split, Focus i zatvoren levi panel.

> **2026-11-19 — Čistiji Timeline grafikon:** uklonjeno uputstvo ispod ose. Ctrl + skrol i dalje zumira oko kursora, što je potvrđeno ciljanim testom i u Chrome-u.

> **2026-11-19 — Ctrl + skrol na Timeline osi:** zum vremenskog opsega oko kursora radi iznad grafikona. Običan skrol je nativan, a datumi i zoom panela se ne menjaju. Potvrđeno ciljanim testovima i u Chrome-u na sintetičkom projektu.

> **2026-11-18 — Calendar bez gornje navigacije:** strelice meseca, skok na datum i First event premešteni su u postojeći meni ⋯. Mreža dana počinje odmah ispod glavnih tabova. Ciljani testovi potvrđuju navigaciju, zadržavanje meseca i filtere, a Chrome provera potvrđuje raspored i meni.

> **2026-11-18 — Calendar bez No exact day:** uklonjen je izdvojeni blok iznad mreže dana. Događaji sa preciznošću meseca ili godine ostaju u podacima, stablu i na Timeline osi. Ciljani test i Chrome provera sa sintetičkim beleškama potvrđuju da mreža i datirani događaji rade.

> **2026-11-18 — Timeline bez gornja dva reda:** grafikon počinje odmah ispod glavnih tabova. Podešavanja, dodavanje, uvoz, filteri, skala i zum dostupni su iz menija ⋯ pored donjih Timeline prikaza. Calendar zadržava navigaciju meseci. Ciljani testovi za prikaz, filtere i uvoz prolaze, a Chrome provera na sintetičkom projektu potvrđuje prikaz i meni.

> **2026-11-18 — Tri Timeline prikaza:** uklonjen Outline režim iz radne površine i natpis Chronology sa donje trake. Timeline, Calendar i Cards su dostupni. Ranije sačuvan Outline se pri prikazu čita kao Timeline osa, bez prepisivanja preference ili izmene beleški. Ciljani testovi za prikaze, status, kalendar i cloud validaciju prolaze; potvrđeno i na sintetičkom projektu u Chrome-u.

> **2026-11-18 — Clone to project za radne tabove:** desni klik na tab nudi izbor drugog aktivnog projekta i vidljivog odredišnog taba. Kopije sa novim ID-jevima i očuvanim podstablom dodaju se pod Sort This; postojeći Sort This se ponovo koristi. Interne veze se preusmeravaju na kopije, a tekst veza van izabranog sadržaja ostaje sačuvan. Timeline i Trash nisu izvor ni odredište. Projektni prilozi iz Storage nisu deo kloniranja. Ciljani testovi pokrivaju strukturu, vidljive tabove, validaciju i integritet izvora; izolovani Chrome je potvrdio meni, izbor odredišta i cloud potvrdu upisa na sintetičkom backendu. App TypeScript i Sites build prolaze, a puni tsc ima dve postojeće greške u examples/websocket.

> **2026-11-18 — Lokalni oporavak u My Account → Storage:** uklonjen stalni plutajući blok iz radne površine. Storage prikazuje upozorenje i komande za proveru, oporavak, izvoz i odbacivanje nacrta potvrđenog naloga. Radna površina prikazuje kratko obaveštenje samo kada postoji nacrt ili lokalna greška. Ako biblioteka ne može da se otvori, a nalog je potvrđen, oporavak je dostupan na ekranu greške. Ciljani testovi proveravaju prikaz i izolaciju identiteta, uz postojeće testove čuvanja i oporavka.

### 2026-11-18 — Calendar zadržava pregledani mesec pri filtriranju
- Grupni filter i Show all ne pomeraju datum pregledanja, čak ni kad nema rezultata. Ako se knjiga prvi put otvori s potpuno skrivenim događajima, prikaz koristi stvarni datum postojećeg događaja u opsegu umesto skoka na 1 CE.
- Strelice, Go to date, First event, druga knjiga i izmena Time System zadržavaju namerno kretanje. Regresije i sintetički browser potvrđuju delimičan/prazan filter, reset, prelazak preko granice godine i prikaz na 390 px. Nema izmene sadržaja ili upisanih datuma.

### 2026-11-18 — Vidljivo stanje grupnog filtera
- U zatvorenim View options piše koliko je grupa skriveno u Timeline, Calendar i Cards. Outline nema oznaku jer ne primenjuje grupni filter. Postojeći Show all groups i izbor note ostaju isti.
- Sintetička regresija i browser pokrivaju delimičan i prazan rezultat, reset, prelazak između prikaza i dve knjige s istim ID-jevima grupa. Bez promene sadržaja, datuma ili podataka.

### 2026-11-18 — Donji Timeline red bez preklapanja
- Timeline brojač reči/znakova ostaje levo dok nema prostora za centriranje pored svih Workspace kontrola. Timeline, Calendar, Cards i Outline zadržavaju isto ponašanje i sve komande.
- Browser na sintetici potvrdio preklapanje pri 704 px pre izmene i razdvojen brojač nakon izmene, uz kratku i dugu oznaku cilja na okolnim širinama. Bez promene rukopisa, panelâ ili šeme.

### 2026-11-18 — Unos datuma posle eksplicitnog Add
- Add event i Time Period otvaraju postojeći Timeline tab odabrane note; na užem ekranu koriste postojeći Edit dates dijalog. Redovan izbor postojećih nota ne menja inspector tab. Novoj noti se ne upisuje datum; iz mobilnog pregleda uklonjen je prikaz podrazumevanog datuma dok datum nije odabran.
- Regresija i sintetički browser potvrđuju oba tipa, običan izbor i zatvaranje na širini 390 px. Nema promene šeme, stvarnih beležaka ili drugih knjiga.

### 2026-11-18 — Ograničenje JSON rezervne kopije
- Pre JSON izvoza u podešavanjima projekta, meniju biblioteke i potvrdi brisanja piše da se zasebno otpremljene datoteke ne uključuju. Dok je projekat otvoren, My Account → Storage → Project files preuzima svaku datoteku klikom na naziv. Pomoć više ne opisuje izvoz kao potpunu kopiju.
- Sintetički browser i regresije potvrđuju napomenu pre izvoza, nepromenjen JSON (uključujući uvezanu naslovnicu) i postojeće odvojeno preuzimanje originalnog priloga. Bez izmene formata, skladištenja ili produkcijskih podataka.

### 2026-11-18 — Čitljiviji Timeline i jasna navigacija
- Outline razdvaja opseg od filtera, ima jasno brisanje filtera i pri povratku na širi opseg ne prenosi prethodni filter.
- Izbor kalendarskog događaja privremeno otvara njegovu granu u stablu i označava notu. Datumi i sačuvano stanje grane ostaju nepromenjeni; odvojene oznake Chronology i Workspace i prelom dugih raspona ne uklanjaju nijednu kontrolu ili prikaz.
- Sintetički browser QA za Outline, Calendar, dugačak BCE–CE raspon i oba donja reda. Regresije pokrivaju drugi roman, preklapanje prikaza i ponovno biranje događaja posle zatvaranja grane. Test kreiranja note sada koristi postojeće kontekst menije umesto uklonjenog dugmeta. Bez promene šeme ili produkcijskih podataka.

### 2026-11-18 — Jedan Timeline tab standardnog inspectora
- Uklonjen dupli gornji Timeline blok; sve kontrole sada su u jednom novom tabu uz očuvane Info/Details/Mentions i donji metadata bar.
- Ispravljena potvrđena curenja lokalne forme između knjiga i između izabranih beležaka, plus osvežavanje event/links vrednosti iz drugih editora.
- Ciljane regresije, synthetic cloud/recovery roundtrip, izolovani browser QA četiri režima i build uspešni; nema migracije ili izmene korisničkih podataka.


- **2026-11-18:** Opcija 1 lokalnog oporavka završena: serverski potvrđen vlasnik, plaintext IndexedDB, ručni recovery u kopije, atomic generation cleanup i sintetičke regresije. Detalji i ograničenja u najnovijem statusu iznad.

- **2026-11-18 — Provera bezbednosti teksta:** popravljeni i testovima reprodukovani delayed reload i same-account reauthentication overwrite; CAS i izolacija naloga očuvani. Browser QA potvrđuje nov unos kroz odloženo učitavanje i ponovno otvaranje. Izmene samo cloud-library i regresije, bez promene izgleda/kontrola, store šeme ili korisničkog sadržaja.

- **2026-11-18 — Zahtevi, timeout i N+1:** uzorak produkcionih logova (12 account + 12 library zahteva, bez 5xx u dostupnom prozoru) pokazao je account 985–1012 ms i library 1446–1562 ms pri proveri na 4 s. Sveža autorizacija sada je jedan JOIN umesto pet upita; last_seen se ažurira najviše jednom u minutu, a inicijalizacija šeme samo jednom po DB binding-u (ne kešira se dozvola pristupa). Idle refresh koristi jedan authenticated revision zahtev umesto dva HTTP zahteva/11 SQL upita; pri istoj reviziji radi 2 SQL čitanja, bez R2/transporta rukopisa. Save otkazuje spor pozadinski refresh. API klijent ima 30 s rok za zaglavlje i telo, odnosno 60 s za demo/priloge; nema automatskog ponavljanja mutacija. Nečitljiv JSON ili nevažeća save revizija ne potvrđuje čuvanje i zadržava pending tekst. Import 1.000 pozivnica prebačen sa 1.005 na 3 SQL poziva, bez ponovnih upisa neizmenjenih redova i bez resetovanja suspension statusa; accounts_email_idx uklanja full scan korelisanih email lookup-a. Server-Timing i X-Katchamak-Request povezuju anonimne sporije/5xx trace zapise sa DB/R2 operacijama, bez SQL parametara/sadržaja. Sintetički replay pokriva zaglavljena zaglavlja/telo, 503, network failure, lažni 200 ACK, izgubljen ACK posle uspešnog upisa, CAS, otkazivanje refresh-a i Retry. Browser QA potvrđuje dva uzastopna neuspeha, očuvan tekst, uspešan Retry i isti tekst posle reload-a. Account/Cloud/demo/Gmail/folder/request testovi i app tsc prolaze; Sites build uspešan, puni tsc samo poznate examples/socket.io greške. Novi testovi dodati CI-ju. Produkcijski rukopis nije menjan; nema nove store šeme. Brojevi upita su iz izolovane SQLite/D1 simulacije, nisu tvrdnja o novoj produkcionoj latenciji.

- **2026-11-18 — Timeline cleanup — ZAVRŠENO:** forme su jedini izvor promena datuma; read-only osa, tačne granice i zasebni redovi, validacija roditelja/potomaka, kalendarska preciznost, stabilan kontekst, sažete kartice i hronološki Outline. Testovi i browser QA navedeni u aktuelnom statusu; bez migracije i produkcijskih izmena sadržaja.

### 2026-11-18 — Sinhronizovan status i aktivna nota

- Outline status ranije menjao dete dok inspector ostajao na roditelju. Sada bira uređenu notu i zadržava postojeći pregled kartica, bez širenja statusa na druge note.
- Provereni stvarni NotesSection/Outline/metadata/List u svim sekcijama, oba smera promene, uklanjanje, sačuvani roundtrip, nested period, split pane B i izlazak kroz stablo.
- Timeline inspector/hierarchy, app TypeScript i Sites build uspešni. Puni tsc: samo postojeći examples/socket.io nedostaci. Browser probni projekat: isti status kartice/inspectora posle osvežavanja, screenshot sačuvan. Nema izmene produkcijskog rukopisa ni šeme.

- **2026-11-13 — Preview koristi dozvolu stvarnog foldera:** zamenjen automatski memory fallback top-level permission handoff-om; dodate provere naloga/porekla i čitanje diska pri povratku u prozor. Native picker u cloud QA blokira host; ovaj test nije predstavljen kao uspešan.
- **2026-11-11 — Account 0.2.4:** povezana sva četiri taba sa lokalnim profilom, temom, veličinom, lokacijom i nezavisnim backup kopijama. Dodati testovi lokalnih podešavanja, oporavka pri neuspelom upisu, čuvanja rukopisa i provere izdanja; Rust proverava zadržavanje i izolaciju backup kopija.

- **2026-11-11 (okruženje — vraćanje na korenski raspored) — ZAVRŠENO:** nova sandbox sesija došla je prazna; repo kloniran sa GitHub-a (`abca6b1`) u podfolder `katchamak/`, pa **vraćen u koren radnog prostora `/home/z/my-project`** — dokumentovani raspored koji očekuju `scripts/backup.sh` (`cd /home/z/my-project`), `scripts/crop_bottom.py` (putanje ka `upload/` i `scripts/crops`), restore postupak i sve putanje u kontekst-dokumentima. Pri spajanju fascikli platforma je forsirala exec bit na `upload/download.png` (ostali fajlovi u `upload/` već imaju 755 u indeksu — platformski mount) — usklađen `update-index --chmod=+x`, **sadržaj svih Nikolaovih ulaznih materijala netaknut**. Posle vraćanja: build čist (build `0f192a23cbdb`), aplikacija served iz korena, backup skripta radi na pravom mestu (snapshot 32M, kopije u `download/` i `public/` osvežene, auto-backup commit `7bd1ba9` push-ovan). Kredencijal ponovo u `~/.git-credentials` (0600, van projekta), dnevni backup cron ponovo kreiran (ID 524156, 03:00 Europe/Belgrade) — stari je nestao sa starom sesijom.
- **2026-11-11 (tačka 8 — Toolbar dopune) — URADENO, LOKALNO TESTIRANO:** po spec §8 na postojećoj formatnoj traci (traka 2, dizajn nepromenjen) dodato: **Text Style dropdown ISpred font kontrola**, podrazumevano „Normal" (opcije: Normal, Heading 1–6, Quote — spec ne nabraja opcije, ovaj skup je predlog za potvrdu; primenjuje `formatBlock` na blok u kome je kursor/selekcija; Chrome-ov podrazumevani blok `div` tretira se kao Normal; dropdown prati blok selekcije kroz `selectionchange` + `queryCommandValue('formatBlock')`) i grupa **Copy, Delete, Link** odmah iza font kontrola (iza razdelnika, pre B I U S): Copy = `execCommand('copy')` nad selekcijom (ToolBtn već čuva selekciju preko `onMouseDown preventDefault`), Delete = `execCommand('delete')`, Link = `window.prompt` za URL (prazno/Esc = odustajanje) pa `createLink`. Store NIJE diran (nema promene šeme — stilovi žive u HTML sadržaju note). Verifikacija: `bun run build` čist (49 assets, build `103ae99c2d6f`); `bunx tsc --noEmit` čist (samo postojeće 2 greške u `examples/websocket`); production build na localhost:3000 kroz agent-browser: Text Style je prvi u traci; selektovan tekst → „Heading 1" daje `<h1>…</h1>`, „Normal" vraća `<p>`, dropdown se osvežava na promenu selekcije; Link ubacuje `<a href>` i sadržaj je sačuvan u store-u (provereno u localStorage); Delete briše selektovanu reč; Copy kroz stvarni klik (trusted gesture) vraća `execCommand('copy') = true` (sistemsko ograničenje headless-a: čitanje clipboarda van klika nije moguće, pa je proverena povratna vrednost komande). Screenshot-provera trake urađena (`/tmp/toolbar-crop.png`). Repo je pre zadatka sinhronizovan sa `origin/main` (`abca6b1`), kredencijal u `~/.git-credentials` (0600, van projekta).
- **2026-11-11 (tačka 7 — Inspector reorg) — OBJAVLJENO NA GITHUB:** po arhitekturi §11 završena reorganizacija desnog panela. **Info tab:** Synopsis i Notes vertikalno, svako polje skroluje svoj sadržaj nezavisno; između njih **draggable razdelnik** (1px linija, `role="separator"`, po defaultu 50%/50%, granice 15–85%, vuče se gore/dole — isti obrazac pointer-capture stilova kao postojeći vertikalni Resizer-i panela). Proporcija se čuva kao nova preferencija `infoSynopsisRatio` (`?? 0.5` za stare store-ove) i preživi reload. **Details tab:** sada povezuje notu sa **Codex notama** — lista „Linked Codex notes“ (ikona + naslov rešen uživo iz Codex sekcije pa se preimenovanja provlače; klik na red otvara Codex notu — prelazak na Codex tab + selekcija; X skida vezu; obrisana Codex nota ostaje kao „missing note“ dok se veza ne skine) + **pretraživi birač** „Link a Codex note“ (pretraga po naslovu, bez ove note i bez već povezanih, max 8 rezultata, klik povezuje i čisti polje). Osnovni podaci note (Type/Words/Created/Updated/Sub-notes) ostaju ispod veza — postojeći prikaz, ništa nije uklonjeno. **Store v6→v7:** `NoteNode.links?: string[]` (opciono polje, bez data migracije — stari store-ovi i backupovi ga jednostavno nemaju; `duplicateNode`, JSON eksport i import prenose veze automatski). Mentions tab i collapsible ponašanje panela nisu menjani (već postojali). Verifikacija: `bunx tsc --noEmit` čist; `bun run build` prolazi (49 assets, build `99ebfb402c18`); Playwright E2E (`scripts/verify_inspector.py`): vučenje razdelnika 50%→68.6%, persist posle reload-a, pretraga „dec“ → „Declan“, povezivanje, persist veze posle reload-a, klik na vezu → prelazak na Codex tab — **sve PASS**; screenshotovi u `scripts/inspector7/`. Nikola je odobrio trenutno stanje i naredio prenos na GitHub („sada treba da se apdejtuje i github — ako tamo ne bude ovo sada čemu sve ovo“). Push iz GLM okruženja: commit `e3045257e263d8353710e18e424aa04ffc19c1d9`, fast-forward `fea7ee0..e304525` na `main`, bez force-a; remote SHA verifikovan API-jem; identitet objave potvrđen i na sajtu — `/api/app-version` i `/app-version.json` vraćaju isti `sourceCommit` `8c10d1c…` i `sourceTree` `68e11ebf77a2e33e1e953808ce1d9210a4e73d14529f45d9d8da17ca6c34dc3f` kao lokalna CI-simulacija (sadržajni hash ulaza, `dirty:false`; napomena: `sourceTree` NIJE git tree hash vec sadržajni hash iz `source-version.mjs`). Uz Inspektor izmene, commit sadrži i `DashboardLibrary.tsx` iz trenutnog stanja (sklonjene Cover-size dugmadi, „Library“ dugme u sidebaru, Folder ikona uz naslov „Collections“) i ovu evidenciju. Sajt-side potvrdu identiteta daje Kachamak alat u razgovoru (`/api/app-version`) kada Actions objava stigne.
- **2026-11-11 (automatizacija razvoja i objave) — ZAVRŠENO:** uveden GitHub Actions → OIDC → R2 tok na istom Sites-u. Prihvata samo konfigurisan repozitorijum, `main` i workflow, proverava potpis, identitet i sadržaj, upisuje sve resurse pre atomske aktivacije, odbija starije workflow-e i zadržava prethodnu verziju pri neuspehu. Produkcioni prikaz učitava isti paket preko sajta i MCP iframe-a; proverava se nova verzija na 15s uz odlaganje tokom uređivanja/dijaloga/nesačuvanog postojećeg browser stanja. `sync-workspace` preuzima tuđe izmene sa `main`, prethodno čuva lokalne commitove u recovery grani i radni sadržaj u stash-u, bez force-pusha i izmene `upload/`. Završene lokalne izmene automatski proverava, commit-uje, gradi i push-uje. `bun run dev` uključuje ovu sinhronizaciju, a u postojećem okruženju pokrenut je zaseban watcher; pauza za agentski rad je dokumentovana. Unit testovi koriste stvarne RSA potpise i izolovane git repozitorijume; svi testovi i TypeScript/build prolaze lokalno i na GitHubu. Native Sites adapter v172 uspešno objavljen. Stvaran GitHub workflow `42998803144` samostalno je objavio commit `42ecfbb`, proverio učitane app reference i identične JS/CSS fajlove, a MCP potvrdio isti commit/build. Završna evidencija ide kroz lokalnu automatiku kao dodatna provera commit/push toka. R2 nije skladište korisničkih projekata. Konačan JSON sistem i prazna početna biblioteka su poseban kasniji zadatak po Nikolinoj odluci; u ovom zadatku nisu menjani editor, rukopisi ni njihov store.

- **2026-11-11 (usaglašavanje aplikacije, prikaza u razgovoru i GitHub-a) — ZAVRŠENO:** GitHub `main` ažuriran bez force-pusha. Novi Dashboard i kompletan postojeći aplikacioni kod preneti u postojeći Sites izvor, uz očuvanje njegove istorije i javnog pristupa. Aplikacioni commit `10691ff7c50d2c41f97e60dfd4eddf9156c01a0d`; Sites source commit `be5c47ddf955ac04668d2c5f58add0c03d778066`; objavljena verzija 171. `bun run typecheck`, rehydration i library testovi, build i `check:release` prolaze. Dodati `/app-version.json`, identitet source-a u Sites `/api/app-version` i u odgovoru `open_novel_studio`, provera izvornog koda/paketa pre objave, i uputstvo za preuzimanje i nastavak rada. Izmenjen postojeći GitHub Actions workflow da koristi istu proveru tipova aplikacije i proverava kolekcije i release paket. Posle prvobitnog odbijanja automatske provere, Nikola izričito odobrio objavu verzije 171; Sites deployment `appgdep_6af43201a9c08191885406f0e26e036a` uspešan. Poziv postojećeg Kachamak alata posle objave potvrdio source tree `1cfc2c7be69fc4a5d685b1dbdf94f126d83c9cbaa5a84aaeff554769e3cfd6e0` i build `347f181ec8264fc73516a739579933376382c925d8fdee81e7669b102f69f55c`, identične proverenom paketu. Baza podataka nije dodavana; rukopisi i editor ostaju na postojećem lokalnom sistemu. Završni commit dokumentacije beleži ovu objavu, bez izmene aplikacionog paketa.

- **2026-11-11 (Dashboard — biblioteka projekata) — SPREMNO ZA PREGLED, NIJE OBJAVLJENO:**
  `DashboardLibrary.tsx` prikazuje stablo podkolekcija/projekata i neposredni sadržaj otvorene lokacije. Root prikazuje glavne kolekcije i projekte bez kolekcije. Native DnD i alternativni „Move to“ meni premeštaju foldere/projekte između oba prikaza; ciklusi se odbijaju. Postojeće višestruko članstvo ostaje očuvano; premeštanje projekta u root uklanja članstva, a brisanje kolekcije promoviše njen sadržaj roditelju bez brisanja projekata. Kreiranje i uvoz koriste postojeće akcije; novi projekat se smešta u otvorenu kolekciju. Sačuvani su Account, Help, eksport, pretraga, sortiranje i grupisanje. Collections storage ključ ostaje isti, verzija je 2 uz v1 migraciju; nove UI preference imaju poseban ključ. Dashboard pri prvom prikazu koristi postojeći Save mehanizam da početni ID-evi projekata ostanu trajni pre povezivanja sa kolekcijama. Unit provere pokrivaju 50 nivoa, cikluse, migraciju, članstva, pomeranje, brisanje i reload. Browser provere pokrivaju oba smera DnD, root drop, Grid/List/zoom, promenu broja kolona, razdelnik i reload, nezavisno skrolovanje, legacy podatke, otvaranje starog i novog projekta, import/eksport, rename/delete i širine 390–1440px. `bun run build` prolazi; `bunx tsc --noEmit` prijavljuje samo nedostajuće socket.io pakete u dva postojeća websocket primera. Nije rađen Sites save/deploy ni GitHub push: čekaju Nikolaov pregled i odobrenje. Razvojni Preview u panelu nije dostupan zbog Sites relay/browser infrastrukture; lokalna aplikacija radi na portu 3000.

- **2026-11-10 (GitHub verzija preneta u ChatGPT) — ZAVRŠENO:** po Nikolinoj naredbi stari Sites frontend/worker/testovi zamenjeni kodom iz privatnog repozitorijuma `moranabloodline-cloud/katchamak`, osnova `cbf05c1a6a4e6dd80bb9eb50ff6b78568970b33f`. Sačuvan identitet postojeće aplikacije i njen pristup; GitHub istorija i izvorni upload materijali ostaju netaknuti. Dodati `scripts/preview-next.mjs` (prihvata host/port iz ChatGPT pregleda), `scripts/build-project.mjs` (standardni standalone build van Sites-a; statički export i Worker pakovanje uz hosting manifest), `scripts/package-sites.mjs` i `scripts/sites-runtime.mjs` (serviranje identičnog Next builda i postojeći `open_novel_studio` alat). Google fontovi koriste sistemske TLS sertifikate; Prisma klijent generisan prilikom instalacije. Bez promena izgleda, store-a, migracija ili funkcija editora. `bun run build` prošao, Sites build prošao (47 resursa), MCP smoke provera prošla; `bunx tsc --noEmit` ima samo dve postojeće greške u websocket primerima (socket.io paketi), bez grešaka u `src/`. U browseru provereni dashboard → projekat → beleška i editor. Dalji rad nastavlja se na ovoj GitHub osnovi.

- **2026-11-10 (Dashboard — ispravka proporcija) — ZAVRŠENO:** Nikola uporedio
  fazu 1 sa referencom i tražio ispravke SAMO donjeg dela. Izmereno sa
  reference (piksel-analiza, referenca 1672px vs ekran 1920px → sve ×1.148):
  sidebar `w-[280px]` → **`w-[19%]`** (min 230px); pozadina donjeg dela
  `#17110b` → **`#0a0c10`** + sidebar `#090b0f` (referenca je skoro-crna,
  ne toplo-braon — boje merene: #080b0f/#0b0c0e); header stabla krupniji
  (serif 19px, folder 24px, + dugme 40x40, separator linija ispod);
  „All Projects“ serif **30px** + ikona 32px; toolbar **h-11** dugmad (text-
  base, ikone 20px), pretraga **310px**, Sort/Group u desnoj grupi,
  **Grid/List zlatni segmented** (aktivni zlatni fill + tamna ikona, zlatni
  obrub, 52px segmenti) **skroz desno**; kartice **h-230px** (ref ~200px na
  1672 → ×1.148), cover **44%** širine (min 160/max 250) sa zlatnim
  separatorom, naslov **serif 24px bijel**, redovi **16px** skoro-bijeli
  (#d4d1c9) sa zlatnim ikonama 20px, zlatni obrub #a97f33/60 + hover
  #f0b018. JEDINA izmena iznad bannera: donji gradijent prelaza
  `from-[#17110b]` → `from-[#0a0c10]` (da nema šava prema novoj pozadini —
  banner slika netaknuta). Bez izmišljenih kolekcija/projekata — i dalje
  „No collections yet.“ + postojeća 2 projekta. **Turbopack/Tailwind v4 dev
  keš podmukao:** nove Tailwind klase nisu ulazile u CSS ni posle restarta
  dev servera (DOM imao klasu, CSS pravilo nedostajalo, kartice 170px);
  rešeno **`rm -rf .next`** + restart — zapisati ako se ponovi. Verifikacija:
  navigacija kartica→Workspace→„Back to dashboard“ radi, konzola bez
  grešaka; `tsc` čist (samo 3 poznate greške u examples/ i skills/);
  `build` čist; screenshot 1920x1080 + side-by-side poređenje sa referencom
  u `/tmp/render/compare-final.png` (proporcije poklapaju se).
- **2026-11-10 (Dashboard — faza 1) — ZAVRŠENO:** po Nikolinoj referenci
  (screenshot) napravljen Dashboard kao **početni ekran**. NOVO:
  `src/components/kachamak/Dashboard.tsx`; `page.tsx` renderuje Dashboard
  umesto starog Home kad nema aktivnog romana (**Home.tsx ostaje netaknut u
  kodu** — stari kod se ne briše pre Nikolinet potvrde). **Gornji deo:** top
  bar (Feather + „KATCHAMAK“ serif zlatno levo; Help i Account desno — samo
  vizuelno), naslov „My Collections“ (serif) + podnaslov, **dekorativni
  statični banner** — AI slika `public/dashboard-banner.png` (2880x640,
  generisan `scripts/dashboard/gen_banner_wide.ts`; pet kartica Books/Games/
  Software/Movies/Cartoons sa tačnim pluralom, planine levo i dvorac desno do
  ivica; JEDNA slika, bez kartica/komponenti/funkcionalnosti). **Donji deo:**
  levo stablo Collections (faza 1 prazno — „No collections yet.“, bez demo
  podataka; kod za hijerarhiju/izbor spreman za fazu 2), desno „All Projects“
  + toolbar: + Collection i + Project (zlatne), Import (outline), Search,
  Sort, Group, Grid/List toggle — **svi samo vizuelno** (Nikolina tačka 4).
  Projekti = postojeći romani (sort po updatedAt), **horizontalne kartice**:
  cover levo (postojeći `n.cover.bg`+`icon` — podaci netaknuti), desno naslov
  serif, „Novel“, broj reči (`novelWords`), „Modified X“ (`relativeTime`
  helper u komponenti), ⋮ vizuelno. **Minimalna funkcionalnost radi:** klik na
  karticu = `openNovel` → Workspace; postojeće „Back to dashboard“ dugme
  (`closeNovel`) vraća na Dashboard. Store/schema/migracije NIJE diran;
  Workspace/editor netaknuti. Verifikacija: `build` + `tsc` čisti; konzola
  bez grešaka; screenshotovi 1440x900 (hero ~438px ≈ referenca, donji deo
  staje bez skrola) i 1366x768 u `scripts/dashboard/`. Banner iteriran: v1
  1440x704 (singular „project“ na 2 kartice) → ogledalo-extend neispravan
  (odražavao kartice) → usvojen wide 2880x640 (tačni tekstovi, pejzaž do
  ivica).
- **2026-11-10 (trajna GitHub veza — merge + push cele istorije) — ZAVRŠENO:**
  Nikola napravio fine-grained PAT (samo repo `katchamak`, Contents: Read and
  write) i poslao ga u chatu. Token upisan **isključivo u `~/.git-credentials`**
  (IZVAN projektnog foldera, dozvole 0600) + `credential.helper store` globalno;
  remote URL čist (bez tokena). Provereno pre pusha: **`.env` u git istoriji**
  (bio u Initial commit `dd8b046`, izbačen u `11b00a2`) sadrži **SAMO lokalnu
  putanju** `DATABASE_URL=file:…/db/custom.db` — bez mrežnog kredencijala, bez
  lozinke → bezbedno, bez prepisivanja istorije. Spajanje: `git fetch` →
  `merge origin/main --allow-unrelated-histories` (README commit `4366e1e`; merge
  `6243ecb`, obe istorije sačuvane, README dodata lokalno bez konflikta) →
  **`git push origin main` uspeo: `4366e1e..6243ecb`, fast-forward, BEZ
  force-pusha**. Verifikacija na remote: 57 commitova; `src/` 74 fajla;
  `PROJECT_STATUS.md`, `AGENTS.md`, `db/`, `prisma/`, `README.md` prisutni;
  remote hash == lokalni HEAD. AGENTS.md dopunjen po Nikolinoj naredbi (tačka
  5): posle svakog završenog i testiranog zadatka → commit **+ push origin
  main** (§3.9, §4 GitHub veza, §5 checklist). Kredencijal nikad u repo/istoriju;
  token može regenerisati samo Nikola. Aplikativni kod NIJE diran.
- **2026-11-10 (GitHub push — opcija A, ZIP fallback) — ZAVRŠENO:** Nikola:
  „Sačuvaj trenutnu verziju aplikacije na GitHub takvu kakva jeste; izostavi
  nepotrebne ZIP arhive i tajne, ali sačuvaj kompletan izvorni kod; ako auth
  nije dostupna, napravi ZIP za ručni upload". Ustanovljeno pre odluke: commit
  `6133e1f` („Dashboard verzija") **ne postoji** u repozitorijumu (provereno
  cat-file/reflog/grane/stash — poslednji HEAD je `53af13c`; Dashboard komponenti
  nema ni u radnom stablu) → Nikola izabrao **opciju A**: čuvamo trenutni main.
  Auth ka GitHubu nedostupna (privatan repo: `git ls-remote` → „could not read
  Username"; nema credential helpera, gh CLI ni tokena) → po naredbi **ZIP
  fallback**: `git archive` HEAD → `download/katchamak-source-2026-11-10.zip`
  (sadržaj = baš git tree: kompletan izvorni kod, bez backups/*.zip, bez .env,
  bez node_modules/.next; `unzip -t` čist). **backups/ izbačen iz git praćenja**
  (`git rm -r --cached backups`, 12 zipova ostaje na disku; `.gitignore` +
  `backups/`). **Dopuna istog zadatka:** u prvom ZIP snimku našle su se i 4
  generisane `.zip` arhive iz `download/`, `public/` i `upload/` (16,5 MB,
  uključujući dve identične kopije `kachamak-aplikacija.zip` od 8,1 MB) — sve
  izbačene iz praćenja (`git rm --cached`, lokalno ostaju), `.gitignore` +
  `*.zip`; finalni snimak `katchamak-source-2026-11-10.zip` je bez ijednog
  zipa i bez tajni. Push čeka auth (fine-grained PAT, Contents: Read and write):
  tada `fetch` → `merge origin/main --allow-unrelated-histories` (README,
  obe istorije sačuvane) → `push origin main` → verifikacija na GitHubu;
  bez force-pusha. Aplikativni kod NIJE diran.
- **2026-11-09 (lenjir u svakoj površini + odvojen zoom po površini) — ZAVRŠENO:**
  Nikola ispravio sebe: „sve je dobro ali lenjir mora da ide svaka radna
  površina da ima svoj kako bi svaka radna površina imala odvojen zoom“:
  (1) **LENJIR U SVAKOJ POVRŠINI** — `RulerRow` vraćen iz jednog pune-širine
  reda U svaki panel: `SplitEditors` panel = kontejner (klik-bira, zlatna
  linija, širina iz splitRatio) → zoom omot → `RulerRow` + `EditorPage` (ili
  `EmptyPaneBody` — prazna površina IMA lenjir, „dva identična ekrana“ u svakom
  stanju). Lenjir je i dalje bez pozadine (boja površine) i poravnat sa stubcem
  svoje strane (min(48rem, 100%) u širini PANELA, ne cele radne površine);
  razdelnik sada seče i kroz red lenjira (kao u Scriveneru — svaki editor svoj
  lenjir). (2) **ODVOJENI ZOOM PO POVRŠINI** — novi `paneAZoom`/`paneBZoom` u
  store-u (number|null, persist; `setPanelZoom` proširen sa
  „left|mid|right“ na + „paneA|paneB“); `CtrlZoom` izdvojen u `CtrlZoom.tsx`
  (isti native wheel listener) i kačen na OBA pane kontejnera; kad zoom
  površine još nije podešen (null) čita se midZoom — bez skoka pri prelasku
  iz Write moda, prvi Ctrl+skrol nad površinom je zauvek odvaja;
  `stopPropagation` u wheel handleru da event ne „probije“ do main listenera
  (koji bi menjao midZoom). Zoom omot je unutar panela — širine panela i
  razdelnik ostaju u pravim pikselima (drag računanje jednostavnije).
  **VERIFIKACIJA (uživo):** screenshot — traka 2 TAČNO JEDNOM, dva lenjira
  (svaki sa okom, iznad svoje strane); Ctrl+skrol nad B ×3 → `paneBZoom=1.3`,
  A i midZoom netaknuti; piksel: lenjir B viši (y85–110) od A (y80–103),
  tekst B veći; Ctrl+skrol nad A → `paneAZoom=1.1` uz B ostao 1.3; razdelnik
  0.499→0.604 (A=443px) → vraćeno 0.5; test zoomovi resetovani na null/null;
  Write mod neizmenjen (jedan lenjir, midZoom); Grid/List netaknuti; traka 2
  y=79: **894/894 = 100%** na 1440px; boja iza lenjira = površina
  (13,13,13 = 13,13,13); nema duplirane trake (y=119 prazno); tsc 0 grešaka
  (src/), build čist, konzola bez grešaka.

- **2026-11-09 (ispravka Split-a: formatna traka fiksna, lenjir = traka 3) — ZAVRŠENO:**
  po Nikolinoj ispravci „ne treba da dupliraš formatting bar — on stoji fiksan
  stalno, na njega utiču jedino bočni paneli kad se pomeraju; radna površina
  ispod lenjira se deli; lenjir je ustvari treća traka ali nema pozadinu pa se
  traka ne vidi“: (1) **TRAKA 2 — JEDNA INSTANTA**: formatna traka je izvučena
  IZ `WriteArea` u novi `EditorToolbar` (isti izgled, ista visina h-10 i
  border-b) i renderuje je `NotesSection` JEDNOM, iznad sadržaja — u Write
  modu sa otvorenom notom i u Split modu (uvek, i kad su paneli prazni); u
  Grid/List/Write-bez-selekcije ostaje stari prazan h-10 red koji drži njenu
  donju liniju. Font/veličina/prored su prešli u store (`editorFont`/
  `editorSize`/`editorSpacing` + setteri, persist, `?? default`) — traka je
  sada globalna pa i ta podešavanja važe za stranu u Write i OBA Split panela
  (i više se ne resetuju pri promeni note). (2) **TRAKA 3 — LENJIR IZNAD
  OBA PANELA**: novi `RulerRow` (providan red h-7, bez pozadine/ivica — ista
  boja kao površina, zato se traka ne vidi; unutra `RulerStrip` + oko) stoji
  JEDAN put iznad razdeljenih površina, u `SplitEditors` I u `WriteArea`;
  **deli se samo radna površina ISPOD lenjira**: `SplitEditors` = RulerRow pa
  flex red [pane A | razdelnik | pane B], paneli su čiste strane — novi
  `EditorPage` (naslov + RichEditor, skroler po panelu) umesto punog
  WriteArea, `EmptyPane` bez lažnog h-10 reda (više nije potreban). Zoom
  srednjeg panela (CSS `zoom`) i dalje važi za lenjir + površine, NE i za
  traku 2 (linije ostaju poravnate). **VERIFIKACIJA (uživo):** Split — traka
  2 na ekranu TAČNO JEDNOM (piksel-provera: nema linije na y≈119 u panelima,
  gde bi bila dupla traka); lenjir JEDAN red preko cele širine, boja iza
  njega = radna površina (13,13,13 = 13,13,13) na 1280 i 1440; razdelnik
  počinje TEK ISPOD lenjira (y=104 još površina); klik na desnu površinu pa
  na „Scene 1“ (The Tether) → ušla SAMO u B (ID proveren), A zadržao „The
  third dial waited.“; klik na levu pa na „Scene 1“ (The Cemetery) → SAMO u
  A (ID proveren), B netaknut; drag razdelnika 624→560 → ratio 0.5→0.413,
  širine A/B = 303/430, vraćeno na 0.5; oko sakriva/prikazuje lenjir; Write
  mod ista arhitektura (traka + lenjir + strana), Grid/List neizmenjeni;
  traka 2 y=79: **894/894 = 100%** na 1440px; tsc 0 grešaka (src/), build
  čist, konzola bez grešaka.

- **2026-11-09 (Split — dva nezavisna editora kao u Scriveneru) — ZAVRŠENO:**
  po Nikolinoj naredbi „pritiskom na Split, radna površina se podeli na dva
  identična ekrana koja mogu da se šire i skupljaju kao u Scriveneru; kada
  klikneš na površinu koju izabereš i onda klikneš na neki note ona se menja,
  a druga ne — i naravno to važi i za drugu“ (uz uputu: ne brinuti o sadržaju
  projekta dok aplikacija ne radi kako treba):
  (1) **STORE** — novi `paneAId`/`paneBId` (nota u levom/desnom editoru),
  `activePane` („a“|„b“), `splitRatio` (0.2–0.8) + `setActivePane`/
  `setSplitRatio` — sve persist, čita se sa `?? default` (stari store-ovi OK).
  `select()` otvara notu u FOKUSIRANOM editoru (drugi zadržava svoju);
  `setActivePane` postavlja i `selectedNodeId` — inspector, brojač na dnu i
  highlight u stablu prate fokusiranu površinu; `setView("split")` pri prvom
  ulasku klonira otvorenu notu u OBA editora, `SplitEditors` isto pri mount-u
  posle reload-a kad su paneli prazni; `addNode` novu notu otvara u aktivnoj;
  `deleteNode` čisti panele koji su pokazivali na obrisano (bez duhova);
  openNovel/closeNovel/createNovel/importNovel resetuju panele pri promeni
  romana. (2) **NOVA KOMPONENTA `SplitEditors.tsx`** — dva identična WriteArea
  (svaki sa svojim toolbarom, linealom i okom) + `SplitResizer` (vuče se
  levo/desno, isti pattern kao resizer panela; try/catch oko
  setPointerCapture) + `EmptyPane` (prazna površina sa h-10 redom da linija
  trake 2 ostane neprekinuta). Fokusirana površina ima tanku zlatnu liniju na
  vrhu (2px overlay — ne pomera layout ni linije). U `NotesSection`: view
  „split“ renderuje SplitEditors; centralni prazan h-10 red se u split-u
  preskače (paneli ga sami drže). Write/Grid/List neizmenjeni.
  **VERIFIKACIJA (uživo):** split 50/50 — oba editora kloniraju notu; klik na
  desnu površinu pa na „Scene 1“ u stablu → desna se menja, LEVA OSTAJE; klik
  na levu pa na „The Query“ → samo leva (brojač 40 words = reči te note);
  drag razdelnika 160px → ratio 0.5→0.678, širine 606/287; posle reload-a sve
  ostaje (note, aktivna površina, širine); nova nota ide u aktivnu; brisanje
  otvorene note prazni panel bez duhova; promena romana resetuje panele;
  traka 2 y=79: 1440/1440 = 100%; pozadina iza OBA lineala = boja površine
  (13,13,13); oko lineala radi (preferenca zajednička, kao i do sad); tsc 0,
  build čist, konzola čista. Test note u CASHABLANCA obrisane, Trash
  ispražnjen (roman 0/0 kao pre testa). Nikolaovo stanje vraćeno: split 50/50,
  „The third dial waited.“ u oba panela.

- **2026-11-09 (sitnice posle rulera: pozadina iza lineala + brojač reči) — ZAVRŠENO:**
  po Nikolinoj naredbi „u delu iza rulera promenio si boju pozadine, mora da
  bude isto kao i radne površine; a word count i dalje ne radi kako treba":
  (1) **POZADINA IZA LINEALA** — red lineala imao je `bg-background`
  (oklch(0.145) ≈ rgb(10,10,10)), a radna površina je `#0d0d0d` (rgb(13,13,13))
  sa Workspace roota — vidljiva traka drugačijeg tona. Skinut `bg-background`
  (i nepotrebni `sticky`/`z-10` — red je IZNAD skrolera, tekst ne može da
  „curi“ ispod njega); red je sada providan i nasleđuje TAČNU boju radne
  površine. `RulerStrip` (telо lineala) ostaje kako jeste. Piksel-verifikacija:
  iza rulera = rgb(13,13,13) = radna površina, na 1280 i na 1440.
  (2) **BROJAČ REČI** — bio je tehnički ispravan (uživo se menjao, zbir celog
  romana nezavisno potvrđen 61=61), ALI je prikazivao ZBIR ROMANA i dok je
  nota otvorena — zato „i dalje ne radi kako treba“ (u Scriveneru brojač
  pokazuje otvoreni dokument). Sada: kad je nota selektovana pokazuje
  `ownWords(selected)` (content + Synopsis + Notes — isto što i „Words“ u
  Details tabu), zbir celog romana samo kad ništa nije selektovano; tooltip
  „Words in the selected note“ / „Total words in the novel“. Testirano uživo:
  „The third dial waited.“ → „4 words“; +3 otkucane → „7“; prazna Scene 1 →
  „0“; kucanje u Synopsis/Notes se isto uključuje; Home ekran i dalje pokazuje
  ukupni zbir. Test unosi obrisani — store vraćen na originalne podatke.
  Verifikacija: tsc 0 grešaka (src/), build čist, oko lineala radi
  (sakrij/prikaži), donja linija trake 2 y=79: 1440/1440 = 100%, konzola
  bez grešaka.

- **2026-11-09 (zoom po panelu + drag & drop nota na svakom panelu) — ZAVRŠENO:**
  po Nikolinoj naredbi „svaki panel treba da ima svoj zaseban zoom koji radi
  tako što držiš ctrl i skroluješ, a tekstovi unutar se prilagođavaju“ i „notes
  treba da mogu da se drag and drop na svakom panelu... kada se promeni položaj
  može da promeni time i hijerarhiju isto kao što u Scriveneru može“:
  (1) **ZOOM PO PANELU** — nova preferenca u store-u `leftZoom`/`midZoom`/
  `rightZoom` (0.5–2.0, korak 0.1, clamp u `setPanelZoom`, persist u
  localStorage, čita se sa `?? 1` za stare store-ove). Nova komponenta
  `CtrlZoom` u `NotesSection` kači NATIVAN `wheel` listener sa `passive:false`
  na `<aside>`/`<main>` (React onWheel je pasivan — preventDefault, kojim se
  gaši zoom pregledača, ne bi radio); male delte se sabiraju (trackpad) — jedan
  skok točkića = jedan korak. Zoom (CSS `zoom`) važi za SADRŽINU panela, ne i
  za trake: u levom panelu stablo, u srednjem lineal+strana (toolbar/traka 2
  van zooma) i kartice Grid-a i redovi Liste, u desnom sadržina ispod tabova —
  visine traka 2 i donjih traka su NEPROMENJENE pa linije ostaju poravnate.
  `WriteArea`: ruler je prebačen u sticky na vrhu skrolera (isti kontekst
  širine + scrollbar) i stubac teksta je `min(48rem, 100%)` — ruler i tekst su
  poravnati pri SVAKOM zoomu i ni na jednoj širini panela (pre je scrollbar
  pravio ~10px razliku na užim panelima). (2) **DRAG & DROP** — u stablu
  (`NoteTree`): svaki red je draggable; gore 30% reda = „pre“, sredina = „u“
  (postaje sub-strana), dole 30% = „posle“; indikatori — zlatna linija
  iznad/ispod (`#ad7e2e`) i okvir za „u“; drop na prazan prostor stabla = vrh
  sekcije (kraj liste); zabranjeno spuštanje u sopstveno podstablo; računa se
  nad STVARNIM stablom sekcije (radi i kad Tree Scope prikazuje filtrirane
  klonove); srcId putuje kroz ref (dataTransfer se ne čita u dragover).
  U Gridu (`Corkboard`): kartica je podeljena na trećine — leva „pre“, sredina
  „u karticu“ (nest — novi, Scrivener potez), desna „posle“ (postojeći reorder
  sačuvan); indikator za „u“ = zlatni okvir oko cele kartice. U Listi
  (`ListView`): redovi draggable, gore/dole trećine = pre/posle (indeks preko
  nove `locateNode` util-a nad stvarnim stablom), sredina = u notu.
  (3) **next.config.ts: `devIndicators: false`** — Next 16 je počeo da prikazuje
  „N“ devtools dugme u uglu produkcije; ugašeno radi čistog izgleda.
  **Verifikacija u browseru:** zoom levog 1.3 / srednjeg 1.3 / desnog 1.2 →
  screenshot (tekst veći, trake i dalje u istom redu); reload → sve ostalo
  sačuvano; reset Ctrl+skrolom nazad na 1; `defaultPrevented: true` na
  wheel event-u (browser zoom ne skače). DnD testovi sintetskim DragEvent-
  ovima + provera strukture u localStorage: Scene 1 → The Cemetery (nest ✓),
  The Cemetery pre The Tether (reorder ✓), Act 1 na sopstvenu sub-stranu
  ODBIJENO ✓, Chapter 4 na prazan prostor → root Binder-a ✓, Grid: Chapter 5
  na sredinu The Tether kartice → sub-strana ✓, Lista: The third dial waited.
  → Act 3 ✓. `tsc` (src: 0) + `build` čisti; konzola bez grešaka; traka 2
  1440/1440 (100%); brojač reči i dalje 61 (pomeranje ne menja tekst).

- **2026-11-09 (ruler kao u Scriveneru iznad naslova) — ZAVRŠENO:** po Nikolinoj
  naredbi „svaka strana treba da ima ruler kao u Scriveneru iznad naslova koji
  na kraju ima oko da se sakrije ili pojavi ponovo“: (1) **novi `RulerStrip` u
  `WriteArea`** — horizontalni lineal u širini stubca teksta (`max-w-3xl`,
  poravnat tačno sa naslovom i tekstom ispod), sa sitnim podelacima na svakih
  8px, većim na svakih 40px, brojevima iznad velikih podelaka, zasenjenim
  zonama margina (48px levo/desno) i trouglastim markerima margina — izgled
  Scrivener lineala prilagođen tamnoj temi; (2) **oko na kraju lineala**
  (lucide `Eye`/`EyeOff`, smešteno u desnoj margini lineala) ga sakriva i
  ponovo prikazuje — kad je sakriven, ostaje samo oko na istom mestu; (3)
  **nova preferenca `rulerVisible` u store-u** (persist u localStorage; čita
  se sa `?? true` da stari sačuvani store ne bi sakrio lineal posle update-a;
  verzija šeme se NE menja — nema nove migracione grane, šema podataka ista).
  Ruler je na SVAKOJ strani: `WriteArea` je jedini page editor (Split/Write,
  sve sekcije i tabovi); Grid/List ga nemaju jer tamo nema strane. Testirano
  u browseru: The Query → lineal iznad naslova; klik na oko → nestaje, EyeOff
  ostaje; ponovni klik → vraća se; reload → stanje sačuvano (ostao sakriven);
  Scene 1 i Codex tab → lineal tu; 1100px → skuplja se sa stubcem, poravnato.
  `tsc` (src: 0) + `build` čisti; konzola bez grešaka; linija trake 2 i dalje
  100% kontinuirana (piksel-provera 1440/1440 na y=79).

- **2026-11-09 (label iznad prozora + tačan brojač reči) — ZAVRŠENO:** po
  Nikolinoj naredbi: (1) **uklonjen narandžasti natpis vrste** („Act“ /
  „Chapter“ / „Scene“ / „Folder“ / „Note“) iznad naslova u editoru — naslov
  sada počinje direktno na vrhu strane, bez labele koja je kvarila izgled;
  (2) **brojač reči na dnu radne površine sada pokazuje TAČAN broj** — bio je
  bug: `novelWords` je brojao SAMO Binder sekciju i SAMO `content` polje
  (prikazivalo „4 words“ iako je u romanu očigledno više teksta). Sada:
  nova `ownWords(n)` = content + **Synopsis** + **Notes** (sve što je na noti
  napisano), `nodeWords` = ownWords + podstablo, `novelWords` = **sve sekcije**
  („everything is a note“ — Codex/Planning/… se takođe računaju). Usklađeni i
  ostali prikazi da broje isto: ListView kolona „Words“ (list = ownWords,
  kontejner = podstablo) i Details „Words“ u desnom panelu (ownWords).
  **Nezavisna verifikacija u browseru:** izračun iz localStorage podataka =
  **61** (4 scena + 17 Act 1 synopsis + 40 The Query synopsis) = prikazano na
  dnu i na dashboardu („21 scenes · 61 words“). Test uživo: kucanje reči
  61 → 62, brisanje → 61. `tsc` (src: 0) + `build` čisti; linija trake 2 i
  dalje 100% kontinuirana (piksel-provera 1440/1440).

- **2026-11-09 (selekcija preživi prelazak na tab) — ZAVRŠENO:** po Nikolinoj
  prijavi „tekst editor iz druge trake ne treba da nestaje kada nešto nije
  selektovano prelaskom na novi tab; radna površina se ne menja dok se ne
  klikne na levi panel gde biramo novu“: (1) **`setTab` više NE briše
  `selectedNodeId`** (briše samo inline preimenovanje) — prelazak na drugi tab
  ne menja radnu površinu; (2) **nova util `findNodeInNovel(novel, id)`** —
  nota se traži u celom romanu, ne samo u tekućoj sekciji, i vraća njenu
  **matičnu sekciju**; `NotesSection` prosleđuje tu matičnu sekciju
  (`selectedSection`) u WriteArea / RightPanel / NoteMetaBar, pa izmene uvek
  pogađaju sekciju gde nota stvarno živi (ranije bi update na „tuđoj“ noti
  bio tih no-op). Editor toolbar (traka 2) tako ostaje vertikalan kroz sve
  tabove. Grid/List ostaju sekciski pregledi (nivo Grid-a prati selekciju
  samo unutar tekućeg taba). Testirano u browseru: The Query (Binder) →
  prelazak na Codex → editor i desni panel NEIZMENJENI, Codex stablo ništa ne
  ističe; klik na Codex notu „Syntax“ → editor prelazi na nju; izmena naslova
  na Codex tabu → sačuvana u Codex sekciji (stablo pokazuje izmenu); povratak
  na Binder → editor i dalje drži istu notu. `tsc` (src: 0) + `build` čisti;
  piksel-provera donje linije trake 2 i dalje 1440/1440.

- **2026-11-09 (linija trake 2 + dno levog panela) — ZAVRŠENO:** po Nikolinoj
  prijavi „donja linija treba da bude u jednoj ravni od početka do kraja“ i
  „desni hide panel ne treba da bude zalepljen uz ove“: (1) **donja linija
  trake 2 sada ide od leve do desne ivice ekrana bez prekida** — `border-b
  border-white/10` dodat na header stabla (NoteTree) i na Info/Details/Mentions
  red (RightPanel) i na prazno stanje desnog panela; editor toolbar ju je već
  imao; u srednjoj zoni se kad toolbar nije prikazan (Grid / List / bez
  selekcije) crta prazan h-10 red sa istom linijom; zatvoreni paneli dobili
  h-10 red sa border-b u uskoj traci (chevron sada centriran u traci 2).
  **Piksel-verifikovano:** na y=79 svetli 1440/1440 px (i 1100/1100 na užem
  ekranu), u sva četri stanja (Write, Grid, desni zatvoren, levi zatvoren).
  (2) **„Hide panel“ desnog panela skroz desno** u istom redu sa tabovima
  (`ml-auto`; box x=1402, 14px od desne ivice, ista y-visina) — više nije
  zalepljen uz „Mentions“. (3) **Expand all / Collapse all premešteni** iz reda
  ispod headera stabla u **donju traku levog panela**: ⓘ ostaje levo (left
  align), dugmad idu skroz desno u istom redu (ml-auto); red ispod headera
  uklonjen, stablo počinje direktno ispod trake 2; meni „⋯“ zadržava iste
  stavke. Funkcionalnost testirana: Collapse all → 3 vidljiva root-a, Expand
  all → 45 redova. `tsc` (src: 0 grešaka) + `build` čisti.
- **2026-11-09 (poravnanje trake 2 + Info/Details/Mentions tabovi) — ZAVRŠENO:**
  po Nikolinoj prijavi „nisu dve poravnane trake“ + screenshot: (1) **obe trake
  sada h-10 (40px)** — header (Workspace), header stabla (NoteTree, pl-3 da se
  ‹ poravna sa Home), editor toolbar (WriteArea: uklonjen flex-wrap → jedan
  red + horizontalni skrol, px-4 kao tabovi, `[&>*]:shrink-0`), red sa tabovima
  (RightPanel, pl-3.5 kao scope dropdown iznad); (2) **Info/Details/Mentions
  prepravljeni u tabove po Nikoli** — bez ikonica, bez okvira i pozadine kod
  neselektovanih (samo prigušen tekst), selektovani svetli zlatnom pilulom
  (`border-[#ad7e2e]/80 bg-[#3a2c18] text-[#fbe4a6]` — isti aktivni jezik kao
  tabovi u topbaru; dodati `dark:` parnjaci jer dark: varijante iz
  `ui/tabs.tsx` inače pobeđuju). Prazno stanje desnog panela takođe h-10 bez
  kutije. Testirano: klik Info↔Details (svetli prađa selekciju, sadržaj se
  menja), 1440 i 1100px. `tsc`+`build` čisti.
- **2026-11-09 (ISUPRAVKA — top bar vraćen u jednu traku) — ZAVRŠENO:** moja
  prethodna izmena je pogrešno podelila top bar u dve posebne trake (pa je
  sa editor toolbar-om ukupno bilo 3 trake). Nikola poslao screenshot kao
  cilj: **tabovi idu na najvišu traku**, zajedno sa Home+Search levo i
  Scope+Save+Account+Settings desno — sve u jednom redu; **druga traka je
  red panela + editor toolbar** (već postoji: header stabla | Normal/Segoe
  UI/BIUS/align/liste | Info/Details/Mentions). Vraćen header iz commit-a
  `224b376` u jednoredni oblik (novi commit), zadržan `whitespace-nowrap`+
  horizontalni skrol da tabovi nikad ne prelome u dva reda. Ukupno: **2
  trake**. Na Nikolovom screenshotu se vidé i „Chapter 2 - The Tether“
  dropdown umesto Tree Scope (= tačka 10, Current Note) i „Normal“+copy/
  delete/link u toolbaru (= tačka 8) — NIJE rađeno bez njegove reči, čeka
  red (“ajmo redom”).
- **2026-11-09 (Label i Status — wrap oko teksta) — ZAVRŠENO:** po Nikolinoj
  naredbi u `NoteMetaBar` (dno desnog panela): Label input više nije `flex-1`
  (razvlačio se preko celog panela) ni Status fiksiran na 110px — sada **oba
  „wrap“ oko svog teksta** (Label: `size` po broju znakova, min 8 = dužina
  „No Label“; Status: `w-fit` iz baze, bez fiksne širine) i stoje **uz levu
  ivicu desnog panela**, prazno desno kad je panel širok. Na uzom panelu se
  oba proporcionalno skupljaju i čisto seku (`overflow-hidden` na traci) —
  po Nikolinoj reči „izgubiće se“ ako se panel suzi. Boja-dot ostaje odmah
  iza. Testirano u browseru: kucan dug label (raste sa tekstom), sužen i
  raširen panel, label vraćen na prazno. `tsc`+`build` čisti; store/schema
  netaknuti (samo klase + `size` atribut).
- **2026-11-09 (raspored dugmića + dvoredni top bar) — ZAVRŠENO:** po Nikolinoj
  naredbi dve izmene rasporeda, bez diranja funkcionalnosti i podataka:
  (1) **Split/Write/Grid/List premešteni** — bili su u donjoj traci levog panela
  (uz njenu desnu ivicu), sada stoje **uz desnu ivicu srednjeg panela radne
  površine, skroz na donjoj traci** (`absolute right-2`, pa word count ostaje
  tačno u sredini); ⓘ u levom panelu ostaje na svom mestu; (2) **top bar sada
  ima dve trake** — traka 1: Home+Search (zona levog panela) i Tree Scope +
  Save + Account + Settings (zona desnog panela), sredina prazna; traka 2:
  **svih 7 tabova u jednom redu**, poravnato sa radnom površinom; vertikalne
  linije panela produžene kroz obe trake (zone `panelWidth+1` u obe), tabovi
  `whitespace-nowrap` + horizontalni skrol samo ako prozor bude suviše uzan —
  nikad se ne lome u dva reda. Oba reda `h-10` (40px, na 4/8 skali).
  Verifikacija: `tsc` + `build` čisti; screenshotovi 1440/1366/1100px + klik
  test Grid/Split iz nove pozicije (radi). Store/schema: netaknuti.
- **2026-11-09 (UI polish prolaz) — ZAVRŠENO:** Finalni vizuelni prolaz bez
  redizajna — samo className izmene u 10 komponenti: (1) **selekcija u zlatnoj
  boji** — NoteTree red i ListView red su bili ZELENI (green-500), sada
  `amber-400/10` (+ border `amber-400/40` u stablu) u skladu sa sistemom
  „zlato za aktivno/selektovano“; (2) **uniformne ikonice** — ⓘ u donjoj traci
  18px → 16px (`h-4 w-4`), Settings u topbaru (skupljena traka) 16px → 20px
  kao ostale u topbaru; (3) **border konsistencija** — Tree Scope dropdown
  `white/20` → `white/15` (par sa search poljem, `--input` token), focus
  filtera u Trash-u `orange-500/50` → `amber-500/50` (isti fokus jezik kao
  search); (4) **mikro-interakcije** — `transition-colors` dodat na ~40
  interaktivnih elemenata (redovi, ikonice-dugmad, pilule, meni-tačke,
  pickeri, dugmad dijaloša, „+ New note“ kartica, Restore/Delete); radii i
  spacing već bili na koherentnoj skali (tokeni `--radius`, 4/8 baza sa 2px
  mikro-koracima) — netaknuti; Scrivener kartice namerno `rounded-[3px]`.
  Verifikacija: `tsc` + `build` čisti; izračunato potvrđene boje selekcije
  (amber/10+/40), veličine ikonica (16/20px) i tranzicije; screenshotovi
  pre/posle u `scripts/polish/` (home, workspace, grid, list, write) —
  raspored neizmenjen, editor i dalje dominantan. Funkcionalnost i podaci
  netaknuti (samo klase).
- **2026-11-09 (kontinuitet/backup sesija) — ZAVRŠENO:** Kreirani `AGENTS.md`
  (stalna pravila + obavezan redosled čitanja) i `PROJECT_STATUS.md` (ovaj
  fajl); napisan `scripts/backup.sh` (snapshot + secrets-guard + download/public
  kopije + rotacija 12 + git commit); konfigurisan dnevni cron 03:00
  Europe/Belgrade (ID 517453); **sigurnosni fix:** `.env` (sadrži
  `DATABASE_URL`) izbačen iz git indeksa i iz oba zipa — zipovi rebuildovani,
  sve tri kopije identične (MD5 proveren). Verifikacija: snapshot
  `backups/kachamak-2026-11-09_094037.zip` (4,7M), `unzip -t` čist,
  restore-drill u /tmp čist (133 fajla, diff bez razlike u izvornom kodu), i
  nezavisni test „nove sesije" prošao — nova sesija je iz dokumenata
  rekonstruisala projekat, status, sledeći zadatak (tačku 7), restore postupak
  i pravila. Aplikativni kod NIJE diran.
- **2026-11-09 ~08:02 (prethodni deo sesije, commit `9457ee5`):** Ispravka po
  Nikolinoj prijavi — naziv mode-a vraćen na **„Grid"** (zabrana preimenovanja
  u „Corkboard"); checkpoint commit platforme.


### 2026-11-11 — Dnevnik: prelazak na lokalni Windows razvoj

- Autoritativna radna kopija `C:\Katchamak`, postojeći GitHub main `c703f1e` i sačuvana Sites istorija; originalni checkout i upload materijali nisu menjani.
- Tauri 2, statični Next.js izvoz, fontovi sa postojećim unicode podskupovima i OFL licencom; desktop ne pokreće Sites adapter ni proveru oblačnih verzija.
- Izgrađeni `src-tauri/target/release/katchamak.exe` i NSIS installer sa offline WebView2 paketom. Single-instance čuva jedan aktivni prozor. Postojeći store i migracije ostaju isti.
- UI provera kroz Windows computer-use: pokretanje sa neispravnim HTTP proxyjem, prikaz Dashboarda, kreiranje probnog projekta i Binder beleške, postojeći editor/Inspector; odvojeni `.desktop-runtime/qa-profile` za test podatke. Dalji unos u prozor preuzeo je korisnik; ponovni start, JSON izvoz/uvoz i svi prikazi nisu zasebno proveravani kroz native UI. Čuvanje, rehidracija i import validacija provereni postojećim testovima.
- Prošli su `typecheck`, rehydration, library, dashboard-zoom, release-store, application-updates, workspace-sync, desktop-sync, statički build, check-desktop i nativni release build. Git test koristi LF u izolovanim checkout-ima radi Windows kompatibilnosti.
- Automatika radi tokom razvojne sesije, posle 30s mirovanja i punih provera, čuva korisnički rad pri remote konfliktu i nikada ne radi force-push. GitHub CI više ne objavljuje desktop izmene na Sites i dodatno gradi Windows installer.
- GitHub backup koda je odvojen od WebView2 rukopisa i JSON backupa. Sites podatke treba preneti postojećim JSON izvozom i uvozom. Detalji i komande u DESKTOP.md.

- **Dorada oporavka mreže:** regresioni test potvrđuje da odbijen push i naredni neuspešan fetch ne gube identitet proverenog lokalnog commita; posle povratka mreže šalje se isti commit bez dupliranja i bez slanja rukopisa.


### 2026-11-11 — Dnevnik: korisnički projektni folderi i prazna distribucija

- Uklonjen sadržaj privatnih početnih projekata iz aktivnog seed modula; postojeća biblioteka se ne briše. Nova instalacija ima nula projekata i praznog podrazumevanog autora. Interne dokumente desktop build više ne kopira u distribuciju; check-desktop odbija poznati privatni sadržaj.
- Nativni projekat je zaseban `.katchamak` folder sa `project.json`. Kreiranje traži lokaciju; Open i nedavne putanje čitaju stvarne fajlove. Registar u AppData sadrži ID i putanju, a ne ugrađene rukopise. Korisnički projektni folder unutar izvornog repozitorijuma je blokiran.
- Zasebni upisi koriste privremeni fajl, prethodnu `.bak` kopiju i proveru revizije radi zaštite od spoljnih izmena. Pri zatvaranju se završava upis; neuspeh ostavlja prozor otvoren. Keš je samo oporavak; prethodna sesija se bez prepisivanja čuva u AppData recovery kada se razlikuje od diska.
- Stara biblioteka dobija izbor lokacije i prenosi se u zasebne foldere sa očuvanjem ID-a i sadržaja. Otkazivanje prenosa ništa ne briše. Uklanjanje projekta iz biblioteke čuva njegov folder i omogućava ponovno otvaranje.
- Prošli novi testovi: prazna instalacija, otkazan izbor lokacije, prenos stare biblioteke, zaseban upis, ponovno otvaranje preko putanje, neuspešan upis i oporavak, uvoz i bezbedno uklanjanje iz biblioteke. Rust testovi rade sa stvarnim fajlovima: čuvanje/backup, ponovno čitanje registra, odbijanje zastarelog upisa i neispravnog stabla.
- Windows UI QA u izolovanom profilu i sa blokiranom HTTP mrežom: nova biblioteka prazna; izbor foldera pravi `Local files test.katchamak/project.json` u privremenoj korisničkoj lokaciji; beleška je automatski upisana u fajl. Posle zatvaranja, probna beleška promenjena je direktno na disku; ponovno pokretanje prikazuje novu vrednost sa diska, čime je potvrđeno da se ne otvara stara kopija iz keša. Korisnički projekti nisu korišćeni za testiranje.
- Stari installer 0.2.1 sa primerima izdvojen u ignorisani private-artifacts, nije za deljenje. Izvorni executable starog otvorenog programa ostavljen netaknut; novi build koristi `src-tauri/target/project-files`, a Start skripta i CI prate novu putanju.

- Build dodatno odbija korisničke projektne fajlove i arhive izvornog koda u distribuciji; source backup izostavlja runtime/profile/target foldere i korisničke projektne foldere.


### 2026-11-11 — Dnevnik: Dashboard Help padajući meni

- Zamenjen raniji Dashboard help dijalog panelom HelpCenter, vezanim za postojeće Help dugme. Tamna podloga, zaobljen okvir, žute ikonice, grupisane stavke i tipografija prate referencu.
- Lokalna pretraga filtrira naslove, opise i tekst članaka. Svih devet stavki imaju lokalni sadržaj; About prikazuje verziju iz package.json. Nije izmišljena adresa podrške niti se bilo šta šalje drugim servisima.
- Provereno u izolovanoj Windows aplikaciji uz blokiranu mrežu: otvaranje, vizuelni raspored svih stavki, pretraga keyboard, otvaranje članka Keyboard Shortcuts i zatvaranje Escape tasterom. TypeScript i statički build prolaze; sledi standardna završna provera, commit/push i installer.




> **2026-11-28 — Registracija za nove korisnike.** My Account prikazuje Google i registraciju mejlom. Formulari na domenu aplikacije zadržavaju Origin potreban za slanje, a zahtevi sa drugih domena podležu postojećoj proveri.
>
> **2026-11-28 — Demo u radnom prostoru.** Posle prijave otvara se Draftopus sa svim radnim tabovima i objavljenom kopijom Morrigan’s Ocean. Navigacija, pretraga i prikazi su dostupni, a uređivanje, premeštanje sadržaja i čuvanje projekta su zaključani.
>


## Dnevnik izmena — 05.12.2026, AI povezivanje

- Implementacija i tačne granice: `docs/ai-connectivity/README.md` i `DEVELOPERS.md`.
- Provere: nova protokolska/bezbednosna celina, postojeći Project API, Administration/brisanje naloga, 57 CI test fajlova i 18 izabranih regresija, stvarni izolovani PostgreSQL, oba TypeScript pregleda, lint i build. Detalji i ograničenja su u `VALIDATION.md`.
- Pripremljeni sintetički demo, korisnička uputstva, vlasnička lista za Grok Bot, marketplace nacrt i Author Update materijali; bez slanja poruka ili prihvatanja uslova.
- Nema produkcijske objave ili migracije. Uputstvo za kontrolisanu objavu i rollback: `DEPLOYMENT.md` u istom folderu.

- Dopunska CI provera: reprodukovani i popravljeni zastareli testni MediaQueryList objekti, nedostajući Page Format browser objekat i nevažeća R2 putanja u performance fixture-u. Produkcijski interfejs nije menjan tim ispravkama. Lokalni test renderovanih publikacija blokira nedostajući Chromium; taj rezultat se ne prijavljuje kao prolazan.

- Završna CI dopuna: fixture za pakovanu Cloud proveru podržava listanje skladišta koje koristi postojeći project-copy poller, čime je uklonjen sintetički 503 i preveliki log. Svih 49 odbijanja i šest import/save/reload provera prolaze. GitHub provera gotovih EPUB/PDF publikacija prošla je na `9c971ff`.

## Dnevnik izmena — 05.12.2026, hosted AI staging

- Zaseban Sites projekat `appgprj_6b145d9ec56c819185af06b372cbee69`; novi D1/R2, samo sintetička lična kopija, bez produkcijskih servisa, naplate, admina, uvoza ili privatnih rukopisa.
- Stvarni hosted pregled je otkrio i potvrdio ispravke Origin politike i nativnih D1 objekata. SDK upis i recovery/opoziv sada rade. 15/15 fokusiranih testova i tracing prolaze; CI 551 zelen, privremeni posao za deblokadu reda uklonjen.
- Dodati reproducibilni staging build, hosted verifier, mobilni viewport i direktni Connect Your AI/Publish linkovi. Dokumenti STAGING.md i THOMAS_TEST.md sadrže tačne granice i korake.
- Bez kontakta sa Thomasom, marketplace prijave ili promene produkcije/licenci. Stvarni Grok Bot ostaje za proveru korisnika.

## Dnevnik izmena — 06.12.2026, čišćenje dupliranja

- Uklonjeni lokalni `flatten` iz ListView i `findTitle` iz NoteTree; koriste postojeće `forEachNode` i `findNode`.
- Zajednički `updateLibraryAppearance` zadržava redosled, identitete neizmenjenih stavki, validaciju i eksplicitno uklanjanje boje preko `undefined`. Oba store-a izbegavaju upis za nevažeću, nepostojeću ili neizmenjenu stavku.
- Jedna interna Membership komponenta iscrtava identične redove detalja za vlasnički Cloud pristup i licencu.
- Uklonjeni neimportovani `src/components/ui/separator.tsx` i `@radix-ui/react-separator` iz manifest-a/lockfile-a; frozen lockfile provera prolazi bez ažuriranja drugih paketa.
- Provere: build preko Bun-a; app i puni `tsc --noEmit`; lint izmenjenih fajlova; library, web-library, tree-safety, tree-multimove, note-tree-add, note-tree-keyboard i binder-split-count regresije. Dopunjene postojeće appearance provere za identitet niza, neispravan patch, nepostojeći ID i uklanjanje boje uz očuvanu ikonicu.
- Sintetički DOM pre/posle za stvarne ListView i MembershipSettings komponente identičan na širinama 1440 i 390; izbor ugnežđene note zadržava isti opseg. Ovo nije screenshot poređenje: lokalni Chromium nema izvršni fajl, download vraća 403, a cloud browser ne može do lokalnog test servera. Vizuelna screenshot provera ostaje nepotvrđena.
- Cloud koordinacija, postojeće migracije i namenski entry-point fajlovi ostaju zaštićeni od ovog čišćenja. Nema produkcijske objave niti izmene korisničkih projekata.
