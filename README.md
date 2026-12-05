# Draftopus

Draftopus je radni prostor za pisanje, organizovanje i izvoz rukopisa. Web aplikacija je na [app.draftopus.com](https://app.draftopus.com), a izvor je u repozitorijumu `moranabloodline-cloud/katchamak`. Windows izdanje koristi isti izvor i ima [poseban lokalni postupak](DESKTOP.md).

Pre rada pročitati `AGENTS.md`, `PROJEKT-KONTEKST.md`, `PROJECT_STATUS.md` i `KACHAMAK-ARHITEKTURA.md`.

## Pokretanje i provere

GitHub CI koristi Node.js 24, Bun 1.4.4 i postojeći lockfile.

```sh
bun install --frozen-lockfile
bun run dev:local --host 127.0.0.1
```

`dev:local` pokreće Next.js razvojni server. Sites Worker obrađuje produkcijske naloge, naplatu i Cloud API. Provere tih funkcija koriste posebne testne podatke.

```sh
bun run typecheck
bun run tests/rehydration.test.mjs
bun run tests/library.test.mjs
bun run build:sites
```

`bun run build` u lokalnom Windows okruženju podrazumevano gradi statički frontend za desktop. `bun run build:sites` eksplicitno gradi web paket.

## Nalozi, projekti i naplata

Web izdanje koristi Draftopus naloge, demo za čitanje, Lifetime licencu za uređivanje i opcionu Cloud pretplatu. Lokalni projekti se čuvaju u pregledaču, a korisnik bira koje projekte sinhronizuje na Cloud. Postojeće biblioteke imaju svoje puteve za učitavanje i uvoz. Izvoz projekta i rukopisa služi za prenos podataka.

Operativno uputstvo za Lifetime, Cloud, Paddle webhook i provere je u [PADDLE-COMMERCE.md](PADDLE-COMMERCE.md). Produkcijska podešavanja i tajni ključevi čuvaju se van izvornog koda i build paketa.

## Kompatibilnost sa ranijim izdanjima

[Project API](https://app.draftopus.com/docs/project-api) koristi HTTPS adresu
`https://app.draftopus.com/api/v1/projects/{projectId}`. Stare adrese na Sites
domenu prihvataju iste projektne ključeve. Postojeća Draftopus MCP veza i dalje
otvara radni prostor. MCP alat koji direktno čita rukopis može da koristi
adresu iz **Settings → Connect Your AI → Advanced Settings → API Keys** sa ključem u zaglavlju
`Authorization`.

Aktuelni Administration koristi `/api/admin/members`. Stari GET endpointi
`/api/admin/users` i `/api/admin/licenses` ostaju dostupni samo administratoru
zbog kompatibilnosti sa ranijim klijentima.

Stari browser modul za povezivanje lokalnog foldera i njegove provere čuvaju
se zbog postojeće podrške za ranije biblioteke. Aktuelni web interfejs koristi
lokalnu biblioteku u pregledaču i sinhronizaciju pojedinačnih projekata. Za
prenos koristi postojeći izvoz i uvoz projekata.

## Objava web izdanja

1. Uskladiti izmene sa GitHub granom `main` i poslati proveren kod. Workflow `.github/workflows/build.yml` pokreće testove i proveru paketa.
2. Isti skup izmena preneti u izvor postojećeg Sites projekta iz `.openai/hosting.json`. Iz commitovanog izvora pokrenuti `bun run build:sites:release <arhiva trenutno objavljene verzije>`. Po potrebi dodati jednu stariju arhivu kao drugi argument. Komanda prenosi verzionisane statičke fajlove i proverava da Worker služi njihov originalni sadržaj. Običan `bun run build:sites` služi za lokalni i CI build.
3. Sačuvati i objaviti verziju kroz Sites sa manifestom i Workerom na putanji `dist/server/index.js`. Zadržati postojeću publiku projekta.
4. Proveriti produkciju preko `/api/app-version`. `sourceCommit`, `sourceTree` i `buildId` identifikuju stvarno objavljeni paket. Isti paket koristi MCP alat `open_novel_studio`.

GitHub čuva izvor aplikacije. Projekti i prilozi pripadaju korisničkom skladištu i prenose se izvozom iz aplikacije.

## AI connections — preview

Nova zajednička veza za spoljne asistente koristi `/api/mcp`, OAuth autorizaciju i eksplicitan izbor projekata/dozvole za izmene. Podrazumevano je isključena; `DRAFTOPUS_AI_CONNECTIONS=preview` služi kontrolisanom testnom izdanju. Postojeći `/mcp` i projektni ključevi zadržavaju svoje ponašanje.

[Izveštaj implementacije](docs/ai-connectivity/README.md) sadrži proverene mogućnosti, rezultate testova, ograničenja, demo, uputstva i plan objave/povratka. Stvarni Grok Bot još mora biti proveren pre objave podrške ili marketplace prijave.
