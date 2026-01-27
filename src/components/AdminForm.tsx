import { useState, useEffect } from 'react';
import Map from './Map';
import type { Question, QuestionType, Geometry } from '../types';

interface AdminFormProps {
  onSave: () => void;
  authToken: string | null;
}

export default function AdminForm({ onSave, authToken }: AdminFormProps) {
  const [title, setTitle] = useState('');
  const [type, setType] = useState<QuestionType>('custom');
  const [geometryKind, setGeometryKind] = useState<'point' | 'polygon'>('point');
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [radiusKm, setRadiusKm] = useState('');
  const [polygonPoints, setPolygonPoints] = useState<[number, number][]>([]);
  const [description, setDescription] = useState('');
  const [difficulty, setDifficulty] = useState<1 | 2 | 3 | undefined>(undefined);
  const [isSaving, setIsSaving] = useState(false);
  const [initialScore, setInitialScore] = useState(100);
  const [isLoadingSettings, setIsLoadingSettings] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);

  // Užkrauti nustatymus
  useEffect(() => {
    const loadSettings = async () => {
      try {
        const response = await fetch('/api/settings');
        if (response.ok) {
          const data = await response.json();
          setInitialScore(data.initialScore || 100);
        }
      } catch (error) {
        console.error('Klaida užkraunant nustatymus:', error);
      } finally {
        setIsLoadingSettings(false);
      }
    };
    loadSettings();
  }, []);

  const handleSaveSettings = async () => {
    if (!authToken) {
      alert('Reikalingas prisijungimas');
      return;
    }
    try {
      const response = await fetch('/api/settings', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`,
          'x-auth-token': authToken
        },
        body: JSON.stringify({ initialScore: Number(initialScore) }),
      });
      if (response.ok) {
        const data = await response.json();
        // Atnaujinti local state
        setInitialScore(data.initialScore || initialScore);
        // Išsaugoti į localStorage
        localStorage.setItem('geoquiz-settings', JSON.stringify({ initialScore: data.initialScore || initialScore }));
        alert('Nustatymai išsaugoti!');
        // Perkrauti puslapį, kad atsinaujintų score
        window.location.reload();
      } else {
        const errorData = await response.json().catch(() => ({}));
        console.error('Settings save error:', response.status, errorData);
        alert(errorData.error || `Nepavyko išsaugoti nustatymų (${response.status})`);
      }
    } catch (error) {
      console.error('Klaida:', error);
      alert('Nepavyko išsaugoti nustatymų: ' + (error instanceof Error ? error.message : 'Nežinoma klaida'));
    }
  };

  const handleGenerate = async () => {
    if (!authToken) {
      alert('Reikalingas prisijungimas');
      return;
    }
    
    const confirmed = confirm('Ar tikrai norite generuoti 1000 klausimų? Tai gali užtrukti kelias minutes ir pakeis esamus klausimus.');
    if (!confirmed) return;

    setIsGenerating(true);
    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`,
          'x-auth-token': authToken
        },
      });

      if (response.ok) {
        const data = await response.json();
        alert(`Sėkmė! ${data.message || `Sugeneruota ${data.count || 0} klausimų`}`);
        onSave(); // Atnaujinti klausimus
      } else {
        const data = await response.json().catch(() => ({}));
        alert(data.error || 'Nepavyko generuoti klausimų');
      }
    } catch (error) {
      console.error('Klaida generuojant:', error);
      alert('Nepavyko generuoti klausimų. Patikrinkite konsolę dėl detalių.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePolygonPointClick = (clickedLat: number, clickedLng: number) => {
    if (geometryKind === 'polygon') {
      setPolygonPoints([...polygonPoints, [clickedLat, clickedLng]]);
    }
  };

  const handleClosePolygon = () => {
    if (polygonPoints.length >= 3) {
      // Uždarome poligoną (pridedame pirmą tašką pabaigoje)
      const closed = [...polygonPoints, polygonPoints[0]];
      setPolygonPoints(closed);
    }
  };

  const handleClearPolygon = () => {
    setPolygonPoints([]);
  };

  const handleSave = async () => {
    // Validacija
    if (!title || !type) {
      alert('Užpildykite privalomus laukus');
      return;
    }

    if (geometryKind === 'point') {
      if (!lat || !lng || !radiusKm || parseFloat(radiusKm) <= 0) {
        alert('Užpildykite teisingas point geometrijos duomenis');
        return;
      }
    } else {
      if (polygonPoints.length < 3) {
        alert('Poligonas turi turėti bent 3 taškus');
        return;
      }
    }

    setIsSaving(true);
    try {
      const geometry: Geometry =
        geometryKind === 'point'
          ? {
              kind: 'point',
              lat: parseFloat(lat),
              lng: parseFloat(lng),
              radiusKm: parseFloat(radiusKm),
            }
          : {
              kind: 'polygon',
              coordinates: polygonPoints,
            };

      const questionData: Omit<Question, 'id'> = {
        title,
        type,
        geometry,
        ...(description && { description }),
        ...(difficulty && { difficulty }),
      };

      const headers: HeadersInit = { 'Content-Type': 'application/json' };
      if (authToken) {
        headers['Authorization'] = `Bearer ${authToken}`;
        headers['x-auth-token'] = authToken;
      }

      const response = await fetch('/api/questions', {
        method: 'POST',
        headers,
        body: JSON.stringify(questionData),
      });

      if (!response.ok) {
        throw new Error('Nepavyko išsaugoti klausimo');
      }

      // Išvalyti formą
      setTitle('');
      setType('custom');
      setGeometryKind('point');
      setLat('');
      setLng('');
      setRadiusKm('');
      setPolygonPoints([]);
      setDescription('');
      setDifficulty(undefined);

      alert('Klausimas išsaugotas!');
      onSave();
    } catch (error) {
      console.error('Klaida:', error);
      alert('Nepavyko išsaugoti klausimo');
    } finally {
      setIsSaving(false);
    }
  };

  const handleExport = async () => {
    try {
      const response = await fetch('/api/questions');
      const questions = await response.json();
      const dataStr = JSON.stringify(questions, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(dataBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'questions.json';
      link.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Klaida eksportuojant:', error);
      alert('Nepavyko eksportuoti');
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const questions = JSON.parse(text);

      // Validacija
      if (!Array.isArray(questions)) {
        alert('Netinkamas failo formatas. Turi būti JSON masyvas.');
        return;
      }

      // Validuoti kiekvieną klausimą
      for (const q of questions) {
        if (!q.id || !q.title || !q.type || !q.geometry) {
          alert(`Netinkamas klausimas: trūksta privalomų laukų (id, title, type, geometry)`);
          return;
        }
        if (q.geometry.kind === 'point') {
          if (typeof q.geometry.lat !== 'number' || typeof q.geometry.lng !== 'number' || typeof q.geometry.radiusKm !== 'number') {
            alert(`Netinkamas klausimas ${q.id}: neteisinga point geometrija`);
            return;
          }
        } else if (q.geometry.kind === 'polygon') {
          if (!Array.isArray(q.geometry.coordinates) || q.geometry.coordinates.length < 3) {
            alert(`Netinkamas klausimas ${q.id}: poligonas turi turėti bent 3 taškus`);
            return;
          }
        }
      }

      // Patvirtinti importavimą
      const confirmed = confirm(
        `Rasta ${questions.length} klausimų. Ar tikrai norite importuoti? (Esami klausimai bus pakeisti)`
      );

      if (!confirmed) return;

      // Siųsti į API - naudosime PUT arba POST kiekvienam klausimui
      // Arba geriau - sukurti bulk import endpoint'ą
      let successCount = 0;
      let errorCount = 0;

      for (const question of questions) {
        try {
          const headers: HeadersInit = { 'Content-Type': 'application/json' };
          if (authToken) {
            headers['Authorization'] = `Bearer ${authToken}`;
            headers['x-auth-token'] = authToken;
          }

          // Bandyti atnaujinti, jei egzistuoja
          const existingResponse = await fetch(`/api/questions/${question.id}`);
          if (existingResponse.ok) {
            // Atnaujinti
            const updateResponse = await fetch(`/api/questions/${question.id}`, {
              method: 'PUT',
              headers,
              body: JSON.stringify(question),
            });
            if (updateResponse.ok) {
              successCount++;
            } else {
              errorCount++;
            }
          } else {
            // Sukurti naują
            const createResponse = await fetch('/api/questions', {
              method: 'POST',
              headers,
              body: JSON.stringify(question),
            });
            if (createResponse.ok) {
              successCount++;
            } else {
              errorCount++;
            }
          }
        } catch (err) {
          console.error(`Klaida importuojant klausimą ${question.id}:`, err);
          errorCount++;
        }
      }

      alert(`Importavimas baigtas: ${successCount} sėkmingai, ${errorCount} klaidų`);
      
      // Atnaujinti puslapį
      onSave();
      
      // Išvalyti input
      e.target.value = '';
    } catch (error) {
      console.error('Klaida importuojant:', error);
      alert(`Nepavyko importuoti failo: ${error instanceof Error ? error.message : 'Nežinoma klaida'}`);
    }
  };

  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', padding: isMobile ? '12px' : '16px' }}>
      <h2 style={{ fontSize: isMobile ? '20px' : '24px', margin: 0 }}>Admin - Klausimų valdymas</h2>

      {/* Nustatymai */}
      <div style={{ 
        padding: isMobile ? '12px' : '16px', 
        backgroundColor: 'white', 
        borderRadius: '8px', 
        border: '1px solid #e5e7eb',
        marginBottom: '16px'
      }}>
        <h3 style={{ fontSize: isMobile ? '16px' : '18px', marginTop: 0, marginBottom: '12px' }}>Žaidimo nustatymai</h3>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            Pradiniai taškai:
            <input
              type="number"
              min="0"
              value={initialScore}
              onChange={(e) => setInitialScore(parseInt(e.target.value) || 100)}
              style={{ 
                padding: '8px', 
                width: '100px',
                border: '1px solid #ddd',
                borderRadius: '4px'
              }}
            />
          </label>
          <button
            onClick={handleSaveSettings}
            disabled={isLoadingSettings}
            style={{
              padding: '8px 16px',
              backgroundColor: '#3b82f6',
              color: 'white',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
              fontSize: '14px',
              minHeight: '44px',
              touchAction: 'manipulation',
            }}
          >
            Išsaugoti nustatymus
          </button>
        </div>
      </div>

      {/* Generavimas */}
      <div style={{ 
        padding: isMobile ? '12px' : '16px', 
        backgroundColor: 'white', 
        borderRadius: '8px', 
        border: '1px solid #e5e7eb',
        marginBottom: '16px'
      }}>
        <h3 style={{ fontSize: isMobile ? '16px' : '18px', marginTop: 0, marginBottom: '12px' }}>Klausimų generavimas</h3>
        <p style={{ fontSize: '14px', color: '#666', marginBottom: '12px' }}>
          Generuoti 1000 klausimų iš Wikidata (Afrika + Pietų Amerika). Tai gali užtrukti kelias minutes.
        </p>
        <button
          onClick={handleGenerate}
          disabled={isGenerating || !authToken}
          style={{
            padding: '12px 24px',
            backgroundColor: isGenerating || !authToken ? '#9ca3af' : '#10b981',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            cursor: isGenerating || !authToken ? 'not-allowed' : 'pointer',
            fontSize: '16px',
            fontWeight: 'bold',
            minHeight: '44px',
            touchAction: 'manipulation',
          }}
        >
          {isGenerating ? 'Generuojama...' : 'Generuoti 1000 klausimų'}
        </button>
      </div>

      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', 
        gap: '16px' 
      }}>
        {/* Kairė pusė - Forma */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div>
            <label>
              Klausimas: *
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                style={{ width: '100%', padding: '8px', marginTop: '4px' }}
                placeholder="pvz. Kur yra Kongo baseinas?"
              />
            </label>
          </div>

          <div>
            <label>
              Tipas: *
              <select
                value={type}
                onChange={(e) => setType(e.target.value as QuestionType)}
                style={{ width: '100%', padding: '8px', marginTop: '4px' }}
              >
                <option value="river">Upė</option>
                <option value="lake">Ežeras</option>
                <option value="mountain">Kalnas</option>
                <option value="desert">Dykuma</option>
                <option value="country">Valstybė</option>
                <option value="bay">Įlanka</option>
                <option value="plateau">Kalnynas</option>
                <option value="island">Sala</option>
                <option value="custom">Kita</option>
              </select>
            </label>
          </div>

          <div>
            <label>
              Geometrijos tipas: *
              <select
                value={geometryKind}
                onChange={(e) => {
                  setGeometryKind(e.target.value as 'point' | 'polygon');
                  if (e.target.value === 'polygon') {
                    setPolygonPoints([]);
                  }
                }}
                style={{ width: '100%', padding: '8px', marginTop: '4px' }}
              >
                <option value="point">Taškas (su spinduliu)</option>
                <option value="polygon">Poligonas (sritis)</option>
              </select>
            </label>
          </div>

          {geometryKind === 'point' ? (
            <>
              <div>
                <label>
                  Platuma (lat): *
                  <input
                    type="number"
                    step="any"
                    value={lat}
                    onChange={(e) => setLat(e.target.value)}
                    style={{ width: '100%', padding: '8px', marginTop: '4px' }}
                    placeholder="-3.076"
                  />
                </label>
              </div>
              <div>
                <label>
                  Ilguma (lng): *
                  <input
                    type="number"
                    step="any"
                    value={lng}
                    onChange={(e) => setLng(e.target.value)}
                    style={{ width: '100%', padding: '8px', marginTop: '4px' }}
                    placeholder="37.353"
                  />
                </label>
              </div>
              <div>
                <label>
                  Spindulys (km): *
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={radiusKm}
                    onChange={(e) => setRadiusKm(e.target.value)}
                    style={{ width: '100%', padding: '8px', marginTop: '4px' }}
                    placeholder="70"
                  />
                </label>
              </div>
            </>
          ) : (
            <div>
              <div style={{ marginBottom: '8px' }}>
                <button
                  onClick={handleClosePolygon}
                  disabled={polygonPoints.length < 3}
                  style={{
                    padding: '8px 16px',
                    marginRight: '8px',
                    backgroundColor: polygonPoints.length >= 3 ? '#10b981' : '#9ca3af',
                    color: 'white',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: polygonPoints.length >= 3 ? 'pointer' : 'not-allowed',
                  }}
                >
                  Uždaryti poligoną
                </button>
                <button
                  onClick={handleClearPolygon}
                  style={{
                    padding: '8px 16px',
                    backgroundColor: '#ef4444',
                    color: 'white',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: 'pointer',
                  }}
                >
                  Išvalyti
                </button>
              </div>
              <div style={{ fontSize: '14px', color: '#666' }}>
                Taškų: {polygonPoints.length} (reikia min. 3)
                <br />
                Spustelėkite žemėlapyje, kad pridėtumėte taškus
              </div>
            </div>
          )}

          <div>
            <label>
              Aprašymas:
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                style={{ width: '100%', padding: '8px', marginTop: '4px', minHeight: '60px' }}
                placeholder="Papildomas aprašymas (nebūtinas)"
              />
            </label>
          </div>

          <div>
            <label>
              Sunkumas:
              <select
                value={difficulty || ''}
                onChange={(e) => setDifficulty(e.target.value ? (parseInt(e.target.value) as 1 | 2 | 3) : undefined)}
                style={{ width: '100%', padding: '8px', marginTop: '4px' }}
              >
                <option value="">Nenurodytas</option>
                <option value="1">Lengvas</option>
                <option value="2">Vidutinis</option>
                <option value="3">Sunkus</option>
              </select>
            </label>
          </div>

          <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
            <button
              onClick={handleSave}
              disabled={isSaving}
              style={{
                padding: '12px 24px',
                backgroundColor: '#3b82f6',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                cursor: isSaving ? 'not-allowed' : 'pointer',
                fontWeight: 'bold',
              }}
            >
              {isSaving ? 'Išsaugoma...' : 'Pridėti klausimą'}
            </button>
            <button
              onClick={handleExport}
              style={{
                padding: '12px 24px',
                backgroundColor: '#10b981',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
              }}
            >
              Eksportuoti JSON
            </button>
            <label
              style={{
                padding: '12px 24px',
                backgroundColor: '#6366f1',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                textAlign: 'center',
              }}
            >
              Importuoti JSON
              <input type="file" accept=".json" onChange={handleImport} style={{ display: 'none' }} />
            </label>
          </div>
        </div>

        {/* Dešinė pusė - Žemėlapis */}
        <div style={{ 
          height: isMobile ? '400px' : '500px', 
          border: '1px solid #ddd', 
          borderRadius: '8px', 
          overflow: 'hidden' 
        }}>
          <Map
            isAdmin={true}
            onPolygonPointClick={handlePolygonPointClick}
            polygonPoints={polygonPoints}
          />
        </div>
      </div>
    </div>
  );
}
