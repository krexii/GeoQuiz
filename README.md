# GeoQuiz - Geografijos viktorina

Interaktyvi geografijos viktorina su Leaflet žemėlapiais. Mokiniai spėja geografinių objektų vietas ant žemėlapio arba įveda tekstinius atsakymus.

## Funkcijos

- 🗺️ **Topografinis žemėlapis be teksto** - Esri World Physical Map su aiškiomis valstybių sienomis
- 📍 **Dviejų tipų klausimai:**
  - **Lokacijos klausimai** - spėti vietą ant žemėlapio (kalnai, upės, ežerai, jūros, salos)
  - **Teksto klausimai** - įvesti atsakymą teksto lauke (šalių sostinės)
- ✅ **Automatinis atsakymų tikrinimas** su 200 km spinduliu lokacijoms
- 📊 **Taškų sekimas ir progresas** - pradžia su 100 taškų (keičiama admin)
- 🔄 **Neribotas klausimų ciklas** su atsitiktine tvarka (Fisher-Yates shuffle)
- 👨‍💼 **Admin režimas** su login forma (test:pip)
- 🎲 **Klausimų generavimas** iš admin UI (1000 klausimų: 500 Afrikos + 500 Pietų Amerikos)
- 💾 **LocalStorage** - progresas išlieka po puslapio atnaujinimo
- 📱 **Pilnai pritaikyta mobiliesiems telefonams**
- 🌍 **Kontinento rodymas** - kiekvienas klausimas rodo, iš kurio pool (Afrika/Pietų Amerika)

## Technologijos

- **Frontend**: React 18 + TypeScript + Vite
- **Backend**: Express.js (Node.js) - serverless funkcijos Vercel
- **Žemėlapiai**: Leaflet + Esri World Physical Map (topografinis, be teksto)
- **Duomenys**: JSON failas (`/data/questions.json`)
- **Deployment**: Vercel (serverless functions + static hosting)

## Instaliavimas

1. **Įdiekite priklausomybes:**
   ```bash
   npm install
   ```

2. **Sukurkite .env failą:**
   ```bash
   cp .env.example .env
   ```

3. **Paleiskite projektą:**
   ```bash
   npm run dev
   ```

4. **Atidarykite naršyklėje:**
   - Frontend: http://localhost:5173
   - Backend API: http://localhost:3001

## Komandos

- `npm run dev` - Paleidžia frontend (Vite) ir backend (Express) vienu metu
- `npm run dev:server` - Paleidžia tik backend serverį (port 3001)
- `npm run dev:client` - Paleidžia tik frontend (Vite dev server, port 5173)
- `npm run build` - Sukuria production build (TypeScript + Vite)
- `npm start` - Paleidžia production serverį (lokaliai)
- `node seed/generate_high_quality.js` - Generuoja 1000 klausimų į `data/questions_1000.json`

## Projekto struktūra

```
GeoQuiz/
├── api/
│   └── index.js          # Vercel serverless function (production)
├── server/
│   └── index.js          # Express API serveris (local development)
├── src/
│   ├── components/        # React komponentai
│   │   ├── Map.tsx       # Leaflet žemėlapis (topografinis, be teksto)
│   │   ├── QuizCard.tsx  # Klausimo kortelė (location/text atsakymai)
│   │   ├── AdminForm.tsx # Admin forma (klausimų valdymas, generavimas)
│   │   ├── LoginForm.tsx # Login forma (test:pip)
│   │   └── Scoreboard.tsx # Taškų lenta
│   ├── hooks/
│   │   └── useQuiz.ts    # Quiz būsenos hook (random order, localStorage)
│   ├── lib/
│   │   └── geo.ts        # Geografijos algoritmai (Haversine, point-in-polygon)
│   ├── types.ts          # TypeScript tipai
│   ├── App.tsx           # Pagrindinis komponentas
│   └── main.tsx          # Entry point
├── data/
│   ├── questions.json    # Aktyvūs klausimai (naudojami žaidime)
│   ├── questions_1000.json # Sugeneruoti klausimai (1000 vnt.)
│   └── settings.json     # Nustatymai (initialScore)
├── seed/
│   ├── generate_high_quality.js # Klausimų generatorius (1000 klausimų)
│   └── polygons_booster.js      # Papildomi poligoniniai klausimai
├── vercel.json           # Vercel konfigūracija
└── dist/                 # Build output
```

## API Endpoints

### Klausimai
- `GET /api/questions` - Grąžina visus klausimus
- `GET /api/questions/:id` - Grąžina vieną klausimą
- `POST /api/questions` - Sukuria naują klausimą (protected - reikalauja auth)
- `PUT /api/questions/:id` - Atnaujina klausimą (protected)
- `DELETE /api/questions/:id` - Ištrina klausimą (protected)

### Atsakymai
- `POST /api/answer` - Tikrina atsakymą
  - Body: `{ questionId: string, clickedLat?: number, clickedLng?: number, textAnswer?: string }`
  - Response: `{ correct: boolean, score: number, distanceKm?: number, explanation: string }`

### Nustatymai
- `GET /api/settings` - Grąžina nustatymus (initialScore)
- `POST /api/settings` - Išsaugo nustatymus (protected)

### Autentifikacija
- `POST /api/auth/login` - Prisijungimas (test:pip)
- `POST /api/auth/logout` - Atsijungimas

### Klausimų generavimas
- `POST /api/generate` - Paleidžia `seed/generate_high_quality.js` (protected)

## Klausimų formatas

### Lokacijos klausimas (location)
```json
{
  "id": "africa-mountains-kilimanjaro",
  "title": "Pažymėk Kilimandžaro kalną",
  "type": "mountain",
  "answerType": "location",
  "continent": "africa",
  "category": "mountains",
  "geometry": {
    "kind": "point",
    "lat": -3.076,
    "lng": 37.353,
    "radiusKm": 200
  },
  "description": "Aukščiausias kalnas Afrikoje",
  "difficulty": 1
}
```

### Teksto klausimas (text)
```json
{
  "id": "africa-countries-capitals-egypt",
  "title": "Kas yra Egipto sostinė?",
  "type": "country",
  "answerType": "text",
  "correctAnswer": "Kairas",
  "continent": "africa",
  "category": "countries-capitals",
  "geometry": {
    "kind": "point",
    "lat": 30.0,
    "lng": 31.2,
    "radiusKm": 200
  }
}
```

### Poligoninis klausimas
```json
{
  "id": "africa-deserts-sahara",
  "title": "Kur yra Saharos dykuma?",
  "type": "desert",
  "answerType": "location",
  "geometry": {
    "kind": "polygon",
    "coordinates": [[lat1, lng1], [lat2, lng2], ...]
  }
}
```

## Naudojimas

### Quiz režimas
1. **Lokacijos klausimams:**
   - Pasirinkite vietą ant žemėlapio (spustelėkite)
   - Spustelėkite "Tikrinti" arba paspauskite `Enter`
   - Peržiūrėkite rezultatą (teisingas/neteisingas, atstumas)
   - Spustelėkite "Tęsti" arba paspauskite `N` kitam klausimui

2. **Teksto klausimams (šalių sostinės):**
   - Įveskite atsakymą teksto lauke
   - Spustelėkite "Tikrinti" arba paspauskite `Enter`
   - Peržiūrėkite rezultatą
   - Spustelėkite "Tęsti" arba paspauskite `N`

3. **Praleisti klausimą:**
   - Spustelėkite "Praleisti (-1)" arba paspauskite `S`
   - Prarandate 1 tašką

### Admin režimas
1. Spustelėkite "Admin" mygtuką
2. **Prisijunkite:**
   - Username: `test`
   - Password: `pip`
3. **Klausimų valdymas:**
   - Užpildykite formą naujam klausimui
   - Poligonams: spustelėkite žemėlapyje, kad pridėtumėte taškus
   - Spustelėkite "Pridėti klausimą"
4. **Klausimų generavimas:**
   - Spustelėkite "Generuoti klausimus" - sukurs 1000 klausimų
   - Sugeneruoti klausimai automatiškai tampa pasiekiami žaidime
5. **Nustatymai:**
   - Pakeiskite pradinius taškus (default: 100)
   - Spustelėkite "Išsaugoti nustatymus"
6. **Import/Export:**
   - Eksportuokite/importuokite JSON failus

## Klaviatūros trumpiniai

- `Enter` - Tikrinti atsakymą (kai yra spėjimas arba tekstas)
- `S` - Praleisti klausimą (-1 taškas)
- `N` - Tęsti prie kito klausimo (po atsakymo)

## Deployment (Publikuoti internete)

### Vercel (Rekomenduojama)

1. **Įdiekite Vercel CLI:**
   ```bash
   npm i -g vercel
   ```

2. **Prisijunkite:**
   ```bash
   vercel login
   ```

3. **Pirmas deploy (preview):**
   ```bash
   cd GeoQuiz
   vercel
   ```

4. **Production deploy:**
   ```bash
   vercel --prod
   ```

5. **Atnaujinti po pakeitimų:**
   ```bash
   vercel --prod
   ```

**Svarbu:**
- Vercel naudoja `/api/index.js` kaip serverless function
- Statiniai failai (frontend) automatiškai deploy'inami iš `/dist`
- `vercel.json` konfigūruoja routing ir build komandas
- Duomenys (`/data`) turi būti commit'inti į git, kad būtų pasiekiami Vercel

Daugiau informacijos: žr. `DEPLOYMENT.md`

## Mobilusis dizainas

Projektas yra pilnai pritaikytas mobiliesiems telefonams:
- **Responsive dizainas** - pritaikytas visiems ekranų dydžiams
- **Touch-friendly mygtukai** - minimum 44px aukštis, didesni tarpai
- **Optimizuotas žemėlapis** - pritaikytas dydis mobiliesiems (400px aukštis)
- **Pritaikytas tekstas** - dinamiški fontų dydžiai pagal ekraną
- **Klaviatūros navigacija** - veikia ir mobiliuose įrenginiuose
- **PWA-ready** - galima pridėti kaip app (jei reikia)

## Žemėlapio konfigūracija

- **Pagrindinis layer**: Esri World Physical Map (topografinis, be teksto)
- **Overlay layer**: CARTO light_nolabels (aiškios sienos, opacity 0.2)
- **Full opacity**: Pagrindinis žemėlapis su opacity=1
- **Be teksto**: Naudojami tik nolabels tile layer variantai
- **Topografinis**: Rodo kalnus, lygumas, reljefą

## Klausimų generavimas

### Automatinis generavimas (Admin UI)
1. Prisijunkite į Admin režimą (test:pip)
2. Spustelėkite "Generuoti klausimus"
3. Palaukite, kol sugeneruojami 1000 klausimų
4. Sugeneruoti klausimai automatiškai tampa pasiekiami žaidime

### Rankinis generavimas (CLI)
```bash
node seed/generate_high_quality.js
```
Sukuria `data/questions_1000.json` su 1000 klausimų:
- 500 Afrikos klausimų (100 kiekvienai kategorijai)
- 500 Pietų Amerikos klausimų (100 kiekvienai kategorijai)

Kategorijos:
- Kalnai ir kalnynai
- Upės ir ežerai
- Vandenynai, jūros ir jų dalys
- Salos ir pusiasaliai
- Valstybės ir jų sostinės (teksto atsakymai)

## Taškų sistema

- **Pradžia**: 100 taškų (keičiama Admin → Nustatymai)
- **Teisingas atsakymas**: 0 taškų (nekeičia)
- **Neteisingas atsakymas**: -1 taškas
- **Praleistas klausimas**: -1 taškas
- **Lokacijos paklaida**: 200 km spindulys (minimum)

## Funkcijų sąrašas

✅ Topografinis žemėlapis be teksto  
✅ Aiškios valstybių sienos  
✅ Dviejų tipų atsakymai (location/text)  
✅ Random klausimų eiliškumas (Fisher-Yates)  
✅ Neribotas klausimų ciklas  
✅ Kontinento rodymas prie klausimo  
✅ Admin login (test:pip)  
✅ Klausimų generavimas iš admin UI  
✅ Configurable initial score  
✅ Skip question funkcija  
✅ LocalStorage progreso saugojimas  
✅ Mobile-first responsive dizainas  
✅ Vercel deployment ready

## Licencija

MIT
