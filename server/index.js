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
const PORT = process.env.PORT || 3001;
const DATA_PATH = process.env.DATA_PATH || join(__dirname, '../data/questions.json');

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(join(__dirname, '../dist')));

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
    if (!existsSync(DATA_PATH)) {
      writeFileSync(DATA_PATH, JSON.stringify([], null, 2));
      return [];
    }
    const data = readFileSync(DATA_PATH, 'utf-8');
    return JSON.parse(data);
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

// POST /api/questions, PUT /api/questions/:id, DELETE /api/questions/:id - moved below with requireAuth

// POST /api/answer - tikrina atsakymą
app.post('/api/answer', (req, res) => {
  const { questionId, clickedLat, clickedLng, textAnswer } = req.body;

  if (!questionId) {
    return res.status(400).json({ error: 'Trūksta questionId' });
  }

  const questions = readQuestions();
  const question = questions.find((q) => q.id === questionId);

  if (!question) {
    return res.status(404).json({ error: 'Klausimas nerastas' });
  }

  // Patikrinti, ar klausimas reikalauja teksto ar lokacijos
  const answerType = question.answerType || 'location';
  
  let correct = false;
  let calculatedDistance = undefined;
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
      calculatedDistance = distanceKm(clickedLat, clickedLng, geometry.lat, geometry.lng);
      // Padidintas spindulys iki 200 km
      const maxRadius = Math.max(geometry.radiusKm || 200, 200);
      correct = calculatedDistance <= maxRadius;
      explanation = correct
        ? 'Teisingai!'
        : `Netikslu. Atstumas: ${calculatedDistance.toFixed(1)} km (leidžiama: ${maxRadius} km)`;
    } else if (geometry.kind === 'polygon') {
      inside = pointInPolygon([clickedLat, clickedLng], geometry.coordinates);
      correct = inside;
      explanation = correct
        ? 'Teisingai!'
        : 'Netikslu. Taškas nepatenka į teisingą sritį.';
    }
  }

  // Scoring: teisingas = 0 (nekeičia), neteisingas = -1
  const score = correct ? 0 : -1;

  const response = {
    correct,
    score,
    distanceKm: calculatedDistance,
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
});

// Helper funkcija poligono riboms (naudojama tik atsakyme)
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

// Helper funkcija distanceKm (importuojama iš geo.ts, bet čia dublikuojame dėl Node.js)
function distanceKm(lat1, lon1, lat2, lon2) {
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
    const settingsPath = join(__dirname, '../data/settings.json');
    if (existsSync(settingsPath)) {
      const data = readFileSync(settingsPath, 'utf-8');
      res.json(JSON.parse(data));
    } else {
      res.json({ initialScore: 100 });
    }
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
    const settingsPath = join(__dirname, '../data/settings.json');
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
    const scriptPath = join(__dirname, '../seed/generate_high_quality.js');
    
    if (!existsSync(scriptPath)) {
      return res.status(404).json({ error: 'Generavimo script\'as nerastas' });
    }

    console.log('Paleidžiamas generavimo script\'as:', scriptPath);
    
    // Paleisti script'ą
    const { stdout, stderr } = await execAsync(`node "${scriptPath}"`, {
      cwd: join(__dirname, '..'),
      maxBuffer: 10 * 1024 * 1024, // 10MB
    });

    if (stderr && !stderr.includes('✓')) {
      console.warn('Script stderr:', stderr);
    }

    console.log('Script output:', stdout);

    // Nukopijuoti questions_1000.json į questions.json
    const sourcePath = join(__dirname, '../data/questions_1000.json');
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

// Serve frontend (jei yra build)
app.get('*', (req, res) => {
  res.sendFile(join(__dirname, '../dist/index.html'));
});

// Vercel serverless funkcijoms
export default app;

// Local development
if (process.env.NODE_ENV !== 'production' || !process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`🚀 Serveris veikia http://localhost:${PORT}`);
    console.log(`📁 Duomenys: ${DATA_PATH}`);
  });
}
