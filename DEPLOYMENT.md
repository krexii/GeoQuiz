# Deployment instrukcijos

## Vercel (Rekomenduojama)

Vercel yra lengviausias būdas publikuoti projektą internete.

### 1. Paruošimas

```bash
# Įdiekite Vercel CLI
npm i -g vercel

# Prisijunkite
vercel login
```

### 2. Deployment

```bash
# Eikite į projekto katalogą
cd GeoQuiz

# Paleiskite deployment
vercel

# Sekite instrukcijas:
# - Set up and deploy? Y
# - Which scope? (pasirinkite savo)
# - Link to existing project? N
# - Project name? geoquiz (arba kitas)
# - Directory? ./
# - Override settings? N
```

### 3. Production deployment

```bash
vercel --prod
```

### 4. Environment variables

Jei reikia, pridėkite environment variables Vercel dashboard:

```bash
vercel env add PORT
vercel env add DATA_PATH
```

Arba per Vercel dashboard: Settings → Environment Variables

## Alternatyvūs būdai

### Netlify

1. Sukurkite `netlify.toml`:
```toml
[build]
  command = "npm run build"
  publish = "dist"

[[redirects]]
  from = "/api/*"
  to = "/.netlify/functions/server/:splat"
  status = 200
```

2. Deploy per Netlify dashboard arba CLI

### Railway

1. Prisijunkite prie Railway
2. Sukurkite naują projektą
3. Connect GitHub repo
4. Railway automatiškai aptiks Node.js projektą

### Render

1. Sukurkite naują Web Service
2. Connect GitHub repo
3. Build command: `npm run build`
4. Start command: `npm start`

## Pastabos

- Backend API veiks kaip serverless funkcijos Vercel
- Duomenys (`/data/questions.json`) bus saugomi projekto faile
- Jei reikia duomenų bazės, galite naudoti Railway, Render arba kitą platformą su PostgreSQL

## Troubleshooting

Jei API neveikia:
1. Patikrinkite, ar `vercel.json` yra teisingai sukonfigūruotas
2. Patikrinkite server logs Vercel dashboard
3. Įsitikinkite, kad visi environment variables nustatyti
