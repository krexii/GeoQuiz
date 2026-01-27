# GeoQuiz - Projekto Santrauka

## Apžvalga

GeoQuiz yra interaktyvi geografijos viktorina, kurioje mokiniai spėja geografinių objektų vietas ant topografinio žemėlapio arba įveda tekstinius atsakymus (šalių sostinės).

## Pagrindinės funkcijos

### Žemėlapis
- **Topografinis žemėlapis** (Esri World Physical Map) - rodo kalnus, lygumas, reljefą
- **Be teksto** - naudojami tik nolabels tile layer variantai
- **Aiškios sienos** - overlay layer paryškina valstybių ribas
- **Full opacity** - pilnai matomas, nepermatomas

### Klausimų tipai
1. **Lokacijos klausimai** (location):
   - Kalnai, upės, ežerai, jūros, salos
   - Spėti vietą ant žemėlapio
   - 200 km spindulys (minimum)

2. **Teksto klausimai** (text):
   - Šalių sostinės
   - Įvesti atsakymą teksto lauke
   - Case-insensitive palyginimas

### Quiz funkcijos
- **Random eiliškumas** - Fisher-Yates shuffle algoritmas
- **Neribotas ciklas** - klausimai kartojasi be galo
- **Kontinento rodymas** - kiekvienas klausimas rodo pool (Afrika/Pietų Amerika)
- **Skip question** - praleisti klausimą (-1 taškas)
- **Configurable score** - pradžia su 100 taškų (keičiama admin)

### Admin režimas
- **Login** - test:pip
- **Klausimų valdymas** - CRUD operacijos
- **Klausimų generavimas** - 1000 klausimų iš admin UI
- **Nustatymai** - initialScore keitimas
- **Import/Export** - JSON failų valdymas

## Technologijų stack

- **Frontend**: React 18 + TypeScript + Vite
- **Backend**: Express.js (Node.js)
- **Maps**: Leaflet + Esri World Physical Map
- **Deployment**: Vercel (serverless functions)
- **State**: LocalStorage (progreso saugojimas)

## Duomenys

- **1000 klausimų** (500 Afrikos + 500 Pietų Amerikos)
- **5 kategorijos**: kalnai, upės/ežerai, jūros, salos, šalys/sostinės
- **JSON failinė saugykla** (`/data/questions.json`)

## Deployment

- **Vercel** - serverless functions + static hosting
- **Automatinis build** - `npm run build`
- **API routing** - `/api/*` → serverless function

## Dokumentacija

- **README.md** - Pilna dokumentacija (320+ eilučių)
- **QUICK_START.md** - Greitas paleidimas (5 min)
- **DEPLOYMENT.md** - Deployment instrukcijos
- **CHANGELOG.md** - Pakeitimų istorija
- **GIT_COMMIT.md** - Git commit instrukcijos
- **PROJECT_SUMMARY.md** - Šis failas

## Versija

**v1.0.0** - 2026-01-27

## Autorius

GeoQuiz projektas - interaktyvi geografijos viktorina

## Licencija

MIT
