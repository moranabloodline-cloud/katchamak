# Draftopus — proizvodni smer

Aktuelne odluke su ažurirane 30.11.2026. Datirane nadogradnje ispod beleže razvoj proizvoda.

## Osnova

Piscu treba jedan miran prostor u kome piše, organizuje rukopis, vodi Codex i istraživanja, povezuje podatke i izvozi rad. Svaka stavka ostaje Note sa sopstvenim tekstom, metapodacima i decom. Nazive, ikone, boje i smisao određuje autor. Linkovi koriste identitete nota, ne njihove promenljive naslove.

- Prompts sastavlja uputstva i kontekst za kopiranje u AI alat koji pisac izabere.
- Web izdanje nudi samostalan Draftopus nalog, demo za čitanje, Lifetime licencu za uređivanje i opcionu Cloud sinhronizaciju. Windows izdanje ima zaseban lokalni tok.
- Publish priprema PDF, EPUB, DOCX i HTML iz izabranih delova rukopisa. Timeline datume menja kroz formu događaja ili perioda.

Postupak objave je u [README.md](README.md), a stanje rada u [PROJECT_STATUS.md](PROJECT_STATUS.md).

## Pregledani izvori

Pregledani su dostupni projektni razgovori i dokumentacija u repozitorijumu. Katalog chatova nije isto što i pročitan kompletan sadržaj; deo istorije servis vraća skraćeno. Ovaj zapis se oslanja na stvarno pročitane relevantne poruke, bez tvrdnje da je pročitana svaka privatna sesija.

- [Dokumentacija izrade Scrivenera](https://chatgpt.com/c/6af4a3b3-2844-83ed-ba27-91a2ed441d7e): jednostavan tok, Binder/Codex/Trash, otvoreni pogledi na foldere, bez kopiranja sadržaja.
- [Objasni Katchamak aplikaciju](https://chatgpt.com/c/6af0fdae-fd48-83eb-90ff-f650b915b1df): univerzalna Note struktura, tri panela i klasični Corkboard umesto beskonačnog kanvasa.
- [Projektna dokumentacija aplikacije](https://chatgpt.com/c/6af4d53b-3270-83ed-9fbd-5fe2d1c2ef48): prirodna hijerarhija kolekcija, jednostavno kreiranje i organizovanje.
- [Novel Studio Development Lab](https://chatgpt.com/c/6ad35506-c104-83eb-ac40-e58bc750b2f8): program treba da služi autoru; dobar Codex i pregledan UI imaju prednost nad komplikacijama i tržištem promptova.
- [Povezivanje Legend Keepera](https://chatgpt.com/c/6adbeb72-9ef0-83ed-a016-e1fd4f8cc5d6): uočljivi plavi linkovi i lako kretanje kroz znanje.
- [Planiranje aplikacije Kačamak](https://chatgpt.com/c/6af5cf19-9b04-83ed-a1ec-384b5131aef9), [Provera poslednje verzije](https://chatgpt.com/c/6af4a73f-8b5c-83ed-a950-fa75c45d1a50), [Procena komponenti aplikacije](https://chatgpt.com/c/6af47902-3584-83eb-ac6b-b71f023a0f6a): sistematičan razvoj i poliranje postojeće funkcionalne osnove.
- Ovaj chat i najnoviji zahtevi: isti Preview/browser, cloud po nalogu, pamćenje radne lokacije, prazni redovi pri paste-u, plus unutar izabrane note i sada samostalno poboljšavanje proizvoda.

## Isporučena celina 0.3.0

1. **Povezano znanje:** Details povezuje note iz bilo koje sekcije. Stare veze ka Codexu ostaju iste. Link ne kopira ciljnu notu.
2. **Aliasi:** autor unosi druge nazive, nadimke i varijante pisanja. Koriste ih pretraga i prepoznavanje pominjanja. Store v8 dodaje opciono polje; stare podatke i Trash čuva.
3. **Povratne reference:** Mentions prikazuje note koje se pozivaju na trenutnu notu, odvojeno od Codex imena koja se pominju u njenom tekstu. Poklapanja poštuju granice reči i Unicode; Ann ne znači annex.
4. **Kontrolisano povezivanje teksta:** Codex imena i aliasi dobijaju plavo označavanje bez prepisivanja teksta. Autor bira cilj dvosmislenog pominjanja ili preskače pojedinačno pominjanje. Sačuvani izbori ostaju vezani za identitet note kroz preimenovanje. Formatiranje i prazni pasusi ostaju.
5. **Inline veze:** Link ili Ctrl+K umeće vezu ka noti ili sajtu na mestu kursora/selekcije. Ctrl+click otvara internu notu po ID-u. Preimenovanje ne prekida vezu. Quick preview pokazuje referencu pre napuštanja trenutnog rada.
6. **Pretraga i prečice:** naslovi i aliasi imaju viši rang od teksta. Pretražuje se ceo projekat. Strelice i Enter biraju rezultat; Ctrl+Shift+F otvara pretragu, Ctrl+S završava Save.
7. **Izvoz rukopisa:** Settings → Export manuscript bira Binder note u postojećem redosledu i izvozi HTML ili Markdown. Codex i istraživanja ne ulaze u knjigu. JSON backup ostaje namenjen kompletnom projektu.
8. **Poliranje i stabilnost:** sinopsisi u List/Corkboard više ne prikazuju HTML kod. Reči potomaka ne sabiraju se dva puta; dodavanje inline linkova ne povećava broj reči. Učitani rich text se sanitizuje. Obaveštenje o novoj verziji nudi Save & reload umesto samovoljnog reload-a tokom pisanja.

9. **Tabovi foldera:** Binder, Codex i Trash ostaju stalni. Folder može da se otvori kao zaseban tab bez kopiranja podataka; zatvaranje taba ne briše note. Postojeće sekcije mogu da se sakriju i ponovo prikažu.
10. **Outline (raniji Timeline):** sekvencijalni pregled nota i sinopsisa prati trenutnu sekciju ili otvoreni folder, sa statusima, promenom redosleda i dodavanjem podnota.

## Provera

- TypeScript i produkcijski Sites build.
- Regresije: migracija v7, stari linkovi i tekst, Unicode i granice reči, aliasi, rang pretrage, deterministički linkovi, dvosmislenost, idempotentnost, bezbedan paste i Ctrl+click.
- Izvoz: redosled Binder-a, izbor nota, isključivanje Codexa, brojanje sopstvenog teksta bez dupliranja.
- Browser QA koristi poseban lokalni probni server i sintetičku biblioteku. Korisnikovi projekti nisu testni fixture-i i nisu menjani radi provera.
- GitHub čuva izvor aplikacije. Privatni cloud podaci korisnika ostaju van repozitorijuma i instalacionih/build paketa.

## Nadogradnja 0.3.1 — Codex uz rukopis

- Iz označenog teksta Link/Ctrl+K bira postojeću notu ili pravi novu praznu Codex notu; naslov i roditelj su izbor autora. Nema posebnih Character/Place klasa niti generisanja sadržaja.
- Nova nota se povezuje sa izvornom, a rukopis ostaje otvoren. HTML selekcije, prazni pasusi i granice reči ostaju sačuvani.
- Klik na ručno umetnut link daje pregled; Open beside radi u oba smera između bilo kojih nota. Strelica za povratak vraća prethodni tab foldera, note i Write/Split raspored. Trag je kratkotrajan i ne menja šemu projekta.
- Mentions izdvaja reference iz rukopisa i filtrira po naslovu, putanji ili isečku. Novi pregled koristi isti Note sistem i prikazuje sinopsis, tekst i aliase.
- Regresije pokrivaju kreiranje podnote bez gubitka izvornog teksta, nevažeće ciljeve, povratak u oba Split panela, obrisane note i odvajanje projekata. React test proverava stvarni dialog i DOM selekciju; browser provera potvrđuje Save/reload i očuvan sadržaj povezane note.

## Nadogradnja 0.3.2 — hronologija i kalendar

- Najnoviji zahtev: Timeline po uzoru na LegendKeeper, sa opcijama kalendara. Jedna aktivna knjiga, tri prikaza istih događaja: vremenska osa, mesečni kalendar i hronološka lista. Dosadašnji pregled redosleda rukopisa ostaje kao Outline.
- Svaki događaj je obična Note, sa opcionim početkom, krajem, preciznošću dan/vreme i grupom. Postojeća nota može da dobije datum bez kopiranja. Open note i povratak koriste postojeću navigaciju. Uklanjanje datuma čuva notu; uklanjanje grupe čuva događaje.
- Osa prikazuje trajanja i preklapanja, ima obojene grupe, filtere, zum, pomeranje, Fit events i Go to date. Za promenu datuma koristi se forma događaja. Kalendar prikazuje i događaje koji traju više dana.
- Calendar settings: gregorijanski ili prilagođeni predložak, broj/nazivi/dužine meseci, dani nedelje, početni dan nedelje, sati u danu, minuti u satu, nazivi era pre/posle početka kalendara i periodično pravilo prestupnih dana sa izuzecima. Događaji čuvaju apsolutne minute; promena kalendara preračunava datume, ne menja njihovu vremensku poziciju.
- Store v9 dodaje isključivo opcione podatke. Starim notama se ne izmišljaju datumi. Metapodaci prolaze JSON/cloud save, ponovno učitavanje i Trash/Restore; kalendar ne uvodi drugo skladište sadržaja.
- Provere: kalendarska aritmetika (Gregorijanske granice, BCE/CE, prilagođeni sati, nedelja i prestupni ciklusi, 4.048 povratnih konverzija), rasponi, grupisanje, obuhvat nota, nepromenjen redosled rukopisa, neispravan uvoz, migracija v8 i cloud roundtrip.
- Ova nadogradnja ne uvodi mesečeve faze, ponavljajuće događaje niti više paralelnih kalendara u jednoj knjizi.

## Podešavanja romana 0.3.4

Zupčanik podešava otvoreni roman: naslov, autorsko ime, seriju i indeks, koricu, arhivu i brisanje. Serije su obični nazivi metapodataka postojećih projekata. Korica je optimizovana raster-slika uključena u privatni cloud snimak i JSON backup; stara ikonica/pozadina ostaju sačuvane. Arhivirani projekti su dostupni iz Archived i vraćaju se bez menjanja nota. Delete traži naslov za potvrdu i nudi backup; neuspešan cloud upis vraća lokalni projekat i članstva. Izvoz i import ostaju u istom prozoru. Sve note i njihove veze ostaju iste.

## AI povezivanje — 05.12.2026.

Spoljni asistenti mogu dobiti izričito odobren pristup izabranim projektima za čitanje i podržane izmene. Nova zajednička MCP/OAuth veza pripremljena je iza isključenog preview podešavanja; ne uvodi Draftopus AI pretplatu niti kredite. Osnovna aplikacija ostaje samostalno upotrebljiva bez AI-ja. Stari API ključevi ne dobijaju automatski pravo upisa. Publish agentu izlaže pripremu izbora; generisanje fajlova ostaje u postojećem browser toku. Grok Bot i tvrdnja o jednom kliku zahtevaju stvarnu proveru klijenta pre javne objave.
