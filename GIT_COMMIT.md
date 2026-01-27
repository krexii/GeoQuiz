# Git Commit Instrukcijos

## Pirmas commit

```bash
cd /Users/domantasstanelis/Projects/opencode/GeoQuiz

# Inicializuokite git repository (jei dar nepadaryta)
git init

# Pridėkite visus failus
git add .

# Sukurkite pirmą commit
git commit -m "feat: Initial GeoQuiz project with full functionality

- Topografinis žemėlapis (Esri World Physical Map) be teksto
- Dviejų tipų atsakymai: location ir text
- Random klausimų eiliškumas (Fisher-Yates shuffle)
- Admin režimas su login (test:pip)
- Klausimų generavimas iš admin UI (1000 klausimų)
- Configurable initial score
- Skip question funkcija
- Mobile-first responsive dizainas
- Vercel deployment ready

Stack: React 18 + TypeScript + Vite + Express + Leaflet
Deployment: Vercel serverless functions"

# Pridėkite remote repository (jei turite)
# git remote add origin <your-repo-url>
# git push -u origin main
```

## Commit message formatas

Naudokite [Conventional Commits](https://www.conventionalcommits.org/) formatą:

```
<type>(<scope>): <subject>

<body>

<footer>
```

### Types:
- `feat`: Nauja funkcija
- `fix`: Bug fix
- `docs`: Dokumentacijos pakeitimai
- `style`: Formatavimas, stiliaus pakeitimai
- `refactor`: Kodo refaktoravimas
- `test`: Testų pridėjimas arba pakeitimai
- `chore`: Build procesų arba priklausomybių pakeitimai

### Pavyzdžiai:

```bash
# Nauja funkcija
git commit -m "feat: Add text answer support for country/capital questions"

# Bug fix
git commit -m "fix: Resolve Vercel 404 routing issues"

# Dokumentacija
git commit -m "docs: Update README with new features and deployment info"

# Stiliaus pakeitimai
git commit -m "style: Improve mobile responsiveness for quiz card"

# Refaktoravimas
git commit -m "refactor: Extract quiz logic into custom hook"
```

## Rekomenduojamas commit workflow

1. **Pakeitimai:**
   ```bash
   git add .
   git commit -m "feat: <description>"
   ```

2. **Push į remote:**
   ```bash
   git push origin main
   ```

3. **Jei reikia atnaujinti remote:**
   ```bash
   git pull origin main
   git push origin main
   ```

## Svarbūs failai commit'inti

✅ **Commit'inti:**
- Visi source failai (`/src`, `/server`, `/api`)
- Konfigūracijos (`package.json`, `tsconfig.json`, `vite.config.ts`, `vercel.json`)
- Dokumentacija (`README.md`, `CHANGELOG.md`, `DEPLOYMENT.md`)
- Seed scriptai (`/seed`)
- `.cursorrules` (jei norite)
- `.env.example` (bet ne `.env`!)

❌ **NE commit'inti:**
- `node_modules/`
- `.env` (su tikrais credentials)
- `dist/` (build output)
- `.vercel/` (Vercel konfigūracija)
- `*.log` failai

## Branch strategija (optional)

Jei naudojate branches:

```bash
# Sukurkite feature branch
git checkout -b feature/new-feature

# Darykite pakeitimus ir commit'inkite
git add .
git commit -m "feat: Add new feature"

# Push į remote
git push origin feature/new-feature

# Merge į main (per GitHub/GitLab UI arba)
git checkout main
git merge feature/new-feature
```
