# Quick Start Guide

## Greitas paleidimas (5 min)

### 1. Instaliacija
```bash
cd GeoQuiz
npm install
cp .env.example .env
```

### 2. Paleidimas
```bash
npm run dev
```

Atidarykite: http://localhost:5173

### 3. Pirmas naudojimas

**Quiz režimas:**
- Spustelėkite ant žemėlapio, kad pasirinktumėte vietą
- Spustelėkite "Tikrinti" arba paspauskite `Enter`
- Spustelėkite "Tęsti" arba paspauskite `N` kitam klausimui

**Admin režimas:**
- Spustelėkite "Admin" mygtuką
- Prisijunkite: `test` / `pip`
- Spustelėkite "Generuoti klausimus" (sukurs 1000 klausimų)
- Klausimai automatiškai tampa pasiekiami žaidime

## Deployment į Vercel

```bash
# Įdiekite Vercel CLI
npm i -g vercel

# Prisijunkite
vercel login

# Deploy
vercel --prod
```

## Svarbiausios funkcijos

✅ **Topografinis žemėlapis** - be teksto, aiškios sienos  
✅ **Dviejų tipų atsakymai** - location (žemėlapis) arba text (sostinės)  
✅ **Random eiliškumas** - klausimai sumaišyti atsitiktine tvarka  
✅ **Neribotas ciklas** - klausimai kartojasi be galo  
✅ **Mobile-friendly** - veikia telefone  

## Troubleshooting

**Žemėlapis nerodo:**
- Patikrinkite, ar backend veikia (port 3001)
- Perkraukite puslapį (Ctrl+Shift+R)

**API 404 error:**
- Patikrinkite `vercel.json` konfigūraciją
- Įsitikinkite, kad `/api/index.js` egzistuoja

**Klausimų nėra:**
- Eikite į Admin režimą
- Spustelėkite "Generuoti klausimus"
- Palaukite, kol sugeneruojami (1-2 min)

## Daugiau informacijos

- **README.md** - Pilna dokumentacija
- **DEPLOYMENT.md** - Deployment instrukcijos
- **CHANGELOG.md** - Pakeitimų istorija
- **GIT_COMMIT.md** - Git commit instrukcijos
