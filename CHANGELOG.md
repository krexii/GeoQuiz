# Changelog

## [1.0.0] - 2026-01-27

### Pridėta
- ✅ Topografinis žemėlapis (Esri World Physical Map) be teksto
- ✅ Aiškios valstybių sienos (overlay layer)
- ✅ Dviejų tipų atsakymai:
  - Lokacijos atsakymai (spėti vietą ant žemėlapio)
  - Teksto atsakymai (šalių sostinės klausimams)
- ✅ Padidintas geo lokacijų spindulys iki 200 km
- ✅ Random klausimų eiliškumas (Fisher-Yates shuffle algoritmas)
- ✅ Neribotas klausimų ciklas
- ✅ Kontinento rodymas prie klausimo (Afrika/Pietų Amerika)
- ✅ Admin login forma (test:pip)
- ✅ Klausimų generavimas iš admin UI (1000 klausimų)
- ✅ Configurable initial score (default: 100)
- ✅ Skip question funkcija (-1 taškas)
- ✅ Mobile-first responsive dizainas
- ✅ Vercel deployment konfigūracija

### Pakeista
- 🔄 Klausimų generavimo logika - šalių/sostinių klausimai naudoja teksto atsakymus
- 🔄 Žemėlapis - topografinis be teksto, su aiškiomis sienomis
- 🔄 Taškų sistema - pradžia su 100 taškų, -1 už neteisingą/praleistą

### Pataisyta
- 🐛 Vercel routing problemos (404 errors)
- 🐛 TypeScript compilation errors
- 🐛 localStorage būsenos atkūrimas po initialScore pakeitimų

## Techninė informacija

### Stack
- Frontend: React 18 + TypeScript + Vite
- Backend: Express.js (Node.js) + Vercel serverless functions
- Maps: Leaflet + Esri World Physical Map
- Deployment: Vercel

### Duomenys
- 1000 klausimų (500 Afrikos + 500 Pietų Amerikos)
- 5 kategorijos: kalnai, upės/ežerai, jūros, salos, šalys/sostinės
- JSON failinė saugykla (`/data/questions.json`)
