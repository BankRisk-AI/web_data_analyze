# eba-ingest-ui: interfața modulului 1 (încărcarea)

Interfață React (TypeScript) **separată**, care are doar ce face backendul acum: încărcarea fișierelor EBA originale, lista importurilor, raportul unui import și ștergerea tabelelor de pregătire. Nu are autentificare, explorare de date, prelucrare sau validare: acestea apar odată cu modulele corespunzătoare.

## Ce poți face în interfață
| Ecran | Ce face | Funcția backendului |
|---|---|---|
| **Load files** | Alegi sau tragi fișierele `.csv` / `.xlsx` originale; vezi cum va trata serverul fiecare fișier; opțional o etichetă de ediție; bară de progres la încărcare; la final, raportul importului | `ingest` |
| **Raport** (după încărcare și la `/imports/<id>`) | Fișiere, tip recunoscut, codificare, dimensiune, rânduri, rânduri agregate, tabela de pregătire; pentru fiecare fișier de date, perechile (an, trimestru) cu numărul de bănci și de rânduri; avertismente | `get_import` |
| **Imports** | Lista importurilor, starea, dacă tabelele de pregătire există încă; „Drop staging” cu confirmare | `list_imports`, `drop_staging` |

Refuzurile serverului apar cu titlul și detaliul din `problem+json`: fișier deja încărcat (409), prea mare (413), ilizibil (422). Interfața avertizează și înainte de încărcare (extensie nepermisă, peste limită, nume nerecunoscut), dar serverul decide.

## Rulare (două terminale)
1. Backendul (vezi `eba_ingest`): `export EBA_DSN="postgresql://utilizator:parola@localhost/baza"`, apoi `python -m eba_ingest init-db` (o dată) și `python -m eba_ingest serve --storage ./storage` (portul 8000).
2. Interfața: `npm install`, apoi `npm run dev` și deschizi http://localhost:5173 (`/api` este trimis către portul 8000; pentru altă adresă: `API_TARGET=http://alt-host:8000 npm run dev`).

**Un singur proces:** `npm run build`, apoi `python -m eba_ingest serve --storage ./storage --ui-dir ./dist` și deschizi http://localhost:8000.

## Teste
- `npm test`: 12 teste (indicii de nume, raportul, încărcarea cu progres, refuzul 409, limita de dimensiune, lista și ștergerea tabelelor de pregătire, mesajul „fără autentificare”).
- `npm run build`: verificare de tipuri și construire (aproximativ 58 kB comprimat).
- `npm run e2e -- <folder cu fișierele originale> <dsn>`: 15 verificări în Chromium pe stack-ul real (interfață, adaptor HTTP, modul, PostgreSQL), cu fișierele originale din 2020. Pornește întâi un backend pe 8000 și altul pe 8001 cu `--max-mb 1`, pe o bază goală; capturile ajung în `e2e/screenshots/`.

## Structură
```
src/api/         types.ts (oglinda modelelor backendului), client.ts (fetch, XHR cu progres, erori problem+json), classify.ts (indicii de nume)
src/components/  ImportReport (raportul), Common
src/pages/       UploadPage, ImportsPages (lista și detaliul)
src/test/        helpers.ts, loading.test.tsx
e2e/             run_e2e.py, screenshots/
```

## Authentication

The browser uses the backend's HttpOnly cookie session. The Vite development server
proxies `/api` to `http://localhost:8000` (override with `API_TARGET`), so cookies
remain same-origin. Sign in at `/login`; the `user` and `admin` roles control
navigation and admin controls, while the backend remains authoritative.

CSRF tokens are kept in memory and sent only on state-changing requests. Refresh
is coordinated across tabs with `navigator.locks` and `BroadcastChannel`. Regenerate
the contract types with `npm run gen:api`; the source contract is `openapi.yaml`.
Administrators can manage users, inspect the audit log, manage imports, and perform
the protected ML operations.

## Limite
- Încărcarea este sincronă: după ce fișierele ajung pe server, interfața așteaptă finalul procesării (circa 6 secunde pentru cele 5 fișiere din 2020, cam 75 MB) și afișează doar un mesaj, fără progres pentru partea de pe server.
- Nu are autentificare; adaptorul trebuie rulat doar pe un calculator de încredere.
- Nu se poate vedea conținutul tabelelor de pregătire: previzualizarea lor aparține modulului de prelucrare.
- Textele sunt în engleză, ca în restul aplicației.
