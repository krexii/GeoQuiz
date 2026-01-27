import express from 'express';
import cors from 'cors';
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
// Vercel serverless funkcijose path'ai skiriasi
const DATA_PATH = process.env.DATA_PATH || (process.env.VERCEL 
  ? join(process.cwd(), 'data', 'questions.json')
  : join(__dirname, '../data/questions.json'));

// Middleware
app.use(cors());
app.use(express.json());

// Simple session storage (in-memory, for production use proper session store)
const sessions = new Map();

// Helper: check if user is authenticated
function requireAuth(req, res, next) {
  const token = req.headers.authorization?.replace('Bearer ', '') || req.headers['x-auth-token'];
  if (!token || !sessions.has(token)) {
    return res.status(401).json({ error: 'Reikalingas prisijungimas' });
  }
  next();
}

// Helper funkcija - skaito klausimus iš JSON
function readQuestions() {
  try {
    // Bandyti skaityti iš skirtingų vietų (Vercel vs local)
    const possiblePaths = [
      DATA_PATH,
      join(process.cwd(), 'data', 'questions.json'),
      join(__dirname, '../data/questions.json'),
      join(__dirname, '../../data/questions.json'),
    ];
    
    for (const path of possiblePaths) {
      if (existsSync(path)) {
        const data = readFileSync(path, 'utf-8');
        const parsed = JSON.parse(data);
        console.log(`Klausimai nuskaityti iš: ${path}, rasta: ${parsed.length}`);
        return parsed;
      }
    }
    
    // Jei failas nerastas, sukurti tuščią
    console.warn(`Klausimų failas nerastas. Bandyti sukurti: ${DATA_PATH}`);
    const defaultQuestions = [];
    try {
      writeFileSync(DATA_PATH, JSON.stringify(defaultQuestions, null, 2));
    } catch (e) {
      console.error('Nepavyko sukurti failo:', e);
    }
    return defaultQuestions;
  } catch (error) {
    console.error('Klaida skaitant klausimus:', error);
    return [];
  }
}

// Helper funkcija - rašo klausimus į JSON
function writeQuestions(questions) {
  try {
    writeFileSync(DATA_PATH, JSON.stringify(questions, null, 2), 'utf-8');
    return true;
  } catch (error) {
    console.error('Klaida rašant klausimus:', error);
    return false;
  }
}

// GET /api/questions - grąžina visus klausimus
// Vercel serverless funkcijose path'as yra su /api prefix'u
app.get('/api/questions', (req, res) => {
  try {
    const questions = readQuestions();
    console.log(`GET /api/questions: grąžinama ${questions.length} klausimų`);
    res.json(questions);
  } catch (error) {
    console.error('Klaida GET /api/questions:', error);
    res.status(500).json({ error: 'Klaida skaitant klausimus', details: error.message });
  }
});

// GET /api/questions/:id - grąžina vieną klausimą
app.get('/api/questions/:id', (req, res) => {
  const questions = readQuestions();
  const question = questions.find((q) => q.id === req.params.id);

  if (!question) {
    return res.status(404).json({ error: 'Klausimas nerastas' });
  }

  res.json(question);
});

// POST /api/questions - sukuria naują klausimą arba atnaujina, jei ID jau egzistuoja (protected)

// POST /api/answer - tikrina atsakymą
app.post('/api/answer', (req, res) => {
  try {
    const { questionId, clickedLat, clickedLng, textAnswer } = req.body;

    console.log('Answer request:', { questionId, clickedLat, clickedLng, textAnswer });

    if (!questionId) {
      return res.status(400).json({ error: 'Trūksta questionId' });
    }

    const questions = readQuestions();
    console.log('Total questions:', questions.length);
    
    const question = questions.find((q) => q.id === questionId);

    if (!question) {
      console.error('Question not found:', questionId);
      return res.status(404).json({ error: 'Klausimas nerastas' });
    }

    // Patikrinti, ar klausimas reikalauja teksto ar lokacijos
    const answerType = question.answerType || 'location';
    
    let correct = false;
    let distanceKm = undefined;
    let inside = undefined;
    let explanation = '';

    if (answerType === 'text') {
      // Teksto atsakymas
      if (!textAnswer || typeof textAnswer !== 'string') {
        return res.status(400).json({ error: 'Trūksta textAnswer' });
      }
      
      const correctAnswer = question.correctAnswer || '';
      // Palyginti case-insensitive, su normalizavimu
      const normalizedUser = textAnswer.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const normalizedCorrect = correctAnswer.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      correct = normalizedUser === normalizedCorrect;
      
      explanation = correct 
        ? 'Teisingai!' 
        : `Neteisingai. Teisingas atsakymas: ${correctAnswer}`;
      
      console.log('Text check:', { userAnswer: textAnswer, correctAnswer, normalizedUser, normalizedCorrect, correct });
    } else {
      // Lokacijos atsakymas
      if (typeof clickedLat !== 'number' || typeof clickedLng !== 'number') {
        return res.status(400).json({ error: 'Trūksta clickedLat arba clickedLng' });
      }

      const { geometry } = question;
      if (!geometry) {
        return res.status(400).json({ error: 'Klausimas neturi geometrijos' });
      }

      if (geometry.kind === 'point') {
        distanceKm = calculateDistance(clickedLat, clickedLng, geometry.lat, geometry.lng);
        // Padidintas spindulys iki 200 km
        const maxRadius = Math.max(geometry.radiusKm || 200, 200);
        correct = distanceKm <= maxRadius;
        console.log('Point check:', { distanceKm, radiusKm: geometry.radiusKm, maxRadius, correct });
        explanation = correct
          ? 'Teisingai!'
          : `Netikslu. Atstumas: ${distanceKm.toFixed(1)} km (leidžiama: ${maxRadius} km)`;
      } else if (geometry.kind === 'polygon') {
        inside = pointInPolygon([clickedLat, clickedLng], geometry.coordinates);
        correct = inside;
        console.log('Polygon check:', { inside, correct });
        explanation = correct
          ? 'Teisingai!'
          : 'Netikslu. Taškas nepatenka į teisingą sritį.';
      } else {
        console.error('Unknown geometry kind:', geometry.kind);
        return res.status(400).json({ error: 'Neteisingas geometrijos tipas' });
      }
    }

    // Scoring: teisingas = 0 (nekeičia), neteisingas = -1
    const score = correct ? 0 : -1;

    const response = {
      correct,
      score,
      distanceKm,
      inside,
      geometryType: answerType === 'text' ? undefined : (question.geometry?.kind || 'point'),
      correctLocation: answerType === 'text' 
        ? undefined 
        : (question.geometry?.kind === 'point'
            ? { lat: question.geometry.lat, lng: question.geometry.lng }
            : { polygonBBox: polygonBounds(question.geometry.coordinates) }),
      explanation,
    };

    res.json(response);
  } catch (error) {
    console.error('Error in /answer endpoint:', error);
    res.status(500).json({ error: 'Vidinė serverio klaida', details: error.message });
  }
});

// Helper funkcija poligono riboms
function polygonBounds(coordinates) {
  let minLat = Infinity;
  let minLng = Infinity;
  let maxLat = -Infinity;
  let maxLng = -Infinity;

  for (const [lat, lng] of coordinates) {
    minLat = Math.min(minLat, lat);
    minLng = Math.min(minLng, lng);
    maxLat = Math.max(maxLat, lat);
    maxLng = Math.max(maxLng, lng);
  }

  return [minLat, minLng, maxLat, maxLng];
}

// Helper funkcija distanceKm
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRadians(degrees) {
  return degrees * (Math.PI / 180);
}

function pointInPolygon(point, polygon) {
  const [x, y] = point;
  let inside = false;

  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i];
    const [xj, yj] = polygon[j];

    const intersect =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;

    if (intersect) {
      inside = !inside;
    }
  }

  return inside;
}

// GET /api/settings - grąžina nustatymus
app.get('/api/settings', (req, res) => {
  try {
    const possiblePaths = [
      process.env.DATA_PATH ? join(dirname(process.env.DATA_PATH), 'settings.json') : null,
      process.env.VERCEL ? join(process.cwd(), 'data', 'settings.json') : null,
      join(__dirname, '../data/settings.json'),
    ].filter(Boolean);
    
    for (const settingsPath of possiblePaths) {
      if (existsSync(settingsPath)) {
        const data = readFileSync(settingsPath, 'utf-8');
        res.json(JSON.parse(data));
        return;
      }
    }
    
    res.json({ initialScore: 100 });
  } catch (error) {
    console.error('Klaida skaitant nustatymus:', error);
    res.json({ initialScore: 100 });
  }
});

// POST /api/settings - išsaugo nustatymus
app.post('/api/settings', requireAuth, (req, res) => {
  try {
    const { initialScore } = req.body;
    
    if (typeof initialScore !== 'number' || initialScore < 0) {
      return res.status(400).json({ error: 'Neteisingas initialScore' });
    }

    const settings = { initialScore };
    const settingsPath = process.env.VERCEL 
      ? join(process.cwd(), 'data', 'settings.json')
      : join(__dirname, '../data/settings.json');
    
    writeFileSync(settingsPath, JSON.stringify(settings, null, 2), 'utf-8');
    res.json(settings);
  } catch (error) {
    console.error('Klaida rašant nustatymus:', error);
    res.status(500).json({ error: 'Nepavyko išsaugoti nustatymų' });
  }
});

// POST /api/auth/login - prisijungimas
app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body;
  
  // Test credentials: test:pip
  if (username === 'test' && password === 'pip') {
    const token = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
    sessions.set(token, { username, loginTime: Date.now() });
    
    // Cleanup old sessions (older than 24 hours)
    const now = Date.now();
    for (const [t, session] of sessions.entries()) {
      if (now - session.loginTime > 24 * 60 * 60 * 1000) {
        sessions.delete(t);
      }
    }
    
    res.json({ token, username });
  } else {
    res.status(401).json({ error: 'Neteisingi prisijungimo duomenys' });
  }
});

// POST /api/auth/logout - atsijungimas
app.post('/api/auth/logout', requireAuth, (req, res) => {
  const token = req.headers.authorization?.replace('Bearer ', '') || req.headers['x-auth-token'];
  if (token) {
    sessions.delete(token);
  }
  res.json({ success: true });
});

// GET /api/auth/check - patikrina ar vartotojas prisijungęs
app.get('/api/auth/check', requireAuth, (req, res) => {
  const token = req.headers.authorization?.replace('Bearer ', '') || req.headers['x-auth-token'];
  const session = sessions.get(token);
  res.json({ authenticated: true, username: session?.username });
});

// POST /api/generate - generuoja klausimus iš script'o
app.post('/api/generate', requireAuth, async (req, res) => {
  try {
    const scriptPath = process.env.VERCEL
      ? join(process.cwd(), 'seed', 'generate_high_quality.js')
      : join(__dirname, '../seed/generate_high_quality.js');
    
    if (!existsSync(scriptPath)) {
      return res.status(404).json({ error: 'Generavimo script\'as nerastas' });
    }

    console.log('Paleidžiamas generavimo script\'as:', scriptPath);
    
    // Paleisti script'ą
    const { stdout, stderr } = await execAsync(`node "${scriptPath}"`, {
      cwd: process.env.VERCEL ? process.cwd() : join(__dirname, '..'),
      maxBuffer: 10 * 1024 * 1024, // 10MB
    });

    if (stderr && !stderr.includes('✓')) {
      console.warn('Script stderr:', stderr);
    }

    console.log('Script output:', stdout);

    // Nukopijuoti questions_1000.json į questions.json
    const sourcePath = process.env.VERCEL
      ? join(process.cwd(), 'data', 'questions_1000.json')
      : join(__dirname, '../data/questions_1000.json');
    
    const targetPath = DATA_PATH;

    if (existsSync(sourcePath)) {
      const generatedQuestions = JSON.parse(readFileSync(sourcePath, 'utf-8'));
      writeFileSync(targetPath, JSON.stringify(generatedQuestions, null, 2), 'utf-8');
      
      res.json({ 
        success: true, 
        message: `Sugeneruota ${generatedQuestions.length} klausimų`,
        count: generatedQuestions.length
      });
    } else {
      res.status(500).json({ error: 'Sugeneruotas failas nerastas' });
    }
  } catch (error) {
    console.error('Klaida generuojant klausimus:', error);
    res.status(500).json({ 
      error: 'Nepavyko generuoti klausimų', 
      details: error.message 
    });
  }
});

// Protected admin endpoints
app.post('/api/questions', requireAuth, (req, res) => {
  // Move existing POST /questions logic here
  const questions = readQuestions();
  const questionData = req.body;
  
  // Jei turi ID, bandyti atnaujinti
  if (questionData.id) {
    const index = questions.findIndex((q) => q.id === questionData.id);
    if (index !== -1) {
      // Atnaujinti esamą
      const { id, title, type, geometry, description, difficulty } = questionData;
      
      // Validacija
      if (!title || !type || !geometry) {
        return res.status(400).json({ error: 'Trūksta privalomų laukų' });
      }

      if (geometry.kind === 'point') {
        if (
          typeof geometry.lat !== 'number' ||
          typeof geometry.lng !== 'number' ||
          typeof geometry.radiusKm !== 'number' ||
          geometry.radiusKm <= 0
        ) {
          return res.status(400).json({ error: 'Neteisingos point geometrijos duomenys' });
        }
      } else if (geometry.kind === 'polygon') {
        if (!Array.isArray(geometry.coordinates) || geometry.coordinates.length < 3) {
          return res.status(400).json({ error: 'Poligonas turi turėti bent 3 taškus' });
        }
      }

      questions[index] = {
        id,
        title,
        type,
        geometry,
        ...(description !== undefined && { description }),
        ...(difficulty !== undefined && { difficulty }),
      };
      
      writeQuestions(questions);
      return res.json(questions[index]);
    }
  }

  // Sukurti naują
  const { title, type, geometry, description, difficulty } = questionData;

  // Validacija
  if (!title || !type || !geometry) {
    return res.status(400).json({ error: 'Trūksta privalomų laukų' });
  }

  if (geometry.kind === 'point') {
    if (
      typeof geometry.lat !== 'number' ||
      typeof geometry.lng !== 'number' ||
      typeof geometry.radiusKm !== 'number' ||
      geometry.radiusKm <= 0
    ) {
      return res.status(400).json({ error: 'Neteisingos point geometrijos duomenys' });
    }
  } else if (geometry.kind === 'polygon') {
    if (!Array.isArray(geometry.coordinates) || geometry.coordinates.length < 3) {
      return res.status(400).json({ error: 'Poligonas turi turėti bent 3 taškus' });
    }
  } else {
    return res.status(400).json({ error: 'Neteisingas geometry.kind' });
  }

  // Generuojame ID, jei nėra
  const id = questionData.id || `${type}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

  const newQuestion = {
    id,
    title,
    type,
    geometry,
    ...(description && { description }),
    ...(difficulty && { difficulty }),
  };

  questions.push(newQuestion);
  writeQuestions(questions);

  res.status(201).json(newQuestion);
});

app.put('/api/questions/:id', requireAuth, (req, res) => {
  const questions = readQuestions();
  const index = questions.findIndex((q) => q.id === req.params.id);

  if (index === -1) {
    return res.status(404).json({ error: 'Klausimas nerastas' });
  }

  const { title, type, geometry, description, difficulty } = req.body;

  // Validacija
  if (geometry) {
    if (geometry.kind === 'point') {
      if (
        typeof geometry.lat !== 'number' ||
        typeof geometry.lng !== 'number' ||
        typeof geometry.radiusKm !== 'number' ||
        geometry.radiusKm <= 0
      ) {
        return res.status(400).json({ error: 'Neteisingos point geometrijos duomenys' });
      }
    } else if (geometry.kind === 'polygon') {
      if (!Array.isArray(geometry.coordinates) || geometry.coordinates.length < 3) {
        return res.status(400).json({ error: 'Poligonas turi turėti bent 3 taškus' });
      }
    }
  }

  questions[index] = {
    ...questions[index],
    ...(title && { title }),
    ...(type && { type }),
    ...(geometry && { geometry }),
    ...(description !== undefined && { description }),
    ...(difficulty !== undefined && { difficulty }),
  };

  writeQuestions(questions);
  res.json(questions[index]);
});

app.delete('/api/questions/:id', requireAuth, (req, res) => {
  const questions = readQuestions();
  const filtered = questions.filter((q) => q.id !== req.params.id);

  if (filtered.length === questions.length) {
    return res.status(404).json({ error: 'Klausimas nerastas' });
  }

  writeQuestions(filtered);
  res.json({ success: true });
});

// Vercel serverless export
// Vercel serverless funkcijose path'as yra su /api prefix'u
// Todėl visi route'ai turi būti su /api prefix'u
export default app;
