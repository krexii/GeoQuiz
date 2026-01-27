import { useState } from 'react';
import Map from './Map';
import type { Question, AnswerResponse } from '../types';

interface QuizCardProps {
  question: Question;
  questionNumber: number;
  totalQuestions: number;
  onAnswer: (response: AnswerResponse) => void;
  onNext: () => void;
  onSkip: () => void;
}

export default function QuizCard({
  question,
  questionNumber,
  totalQuestions,
  onAnswer,
  onNext,
  onSkip,
}: QuizCardProps) {
  const answerType = question.answerType || 'location';
  const isTextAnswer = answerType === 'text';
  const [guessedPosition, setGuessedPosition] = useState<{ lat: number; lng: number } | null>(null);
  const [textAnswer, setTextAnswer] = useState<string>('');
  const [answerResponse, setAnswerResponse] = useState<AnswerResponse | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [hasAnswered, setHasAnswered] = useState(false);

  const handleMapClick = (lat: number, lng: number) => {
    if (!hasAnswered && answerType === 'location') {
      setGuessedPosition({ lat, lng });
    }
  };

  const handleCheck = async () => {
    if (hasAnswered) return;
    
    if (answerType === 'text' && !textAnswer.trim()) {
      alert('Įveskite atsakymą');
      return;
    }
    
    if (answerType === 'location' && !guessedPosition) {
      alert('Pažymėkite vietą žemėlapyje');
      return;
    }

    setIsChecking(true);
    try {
      const response = await fetch('/api/answer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionId: question.id,
          ...(answerType === 'text' 
            ? { textAnswer: textAnswer.trim() }
            : { clickedLat: guessedPosition!.lat, clickedLng: guessedPosition!.lng }
          ),
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('API klaida:', response.status, errorText);
        throw new Error(`API klaida: ${response.status} - ${errorText}`);
      }

      const data: AnswerResponse = await response.json();
      setAnswerResponse(data);
      setHasAnswered(true);
      onAnswer(data);
    } catch (error) {
      console.error('Klaida tikrinant atsakymą:', error);
      alert(`Nepavyko patikrinti atsakymo: ${error instanceof Error ? error.message : 'Nežinoma klaida'}`);
    } finally {
      setIsChecking(false);
    }
  };

  const handleNext = () => {
    setGuessedPosition(null);
    setTextAnswer('');
    setAnswerResponse(null);
    setHasAnswered(false);
    onNext();
  };

  // Klaviatūros navigacija
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !hasAnswered) {
      if (isTextAnswer && textAnswer.trim()) {
        handleCheck();
      } else if (!isTextAnswer && guessedPosition) {
        handleCheck();
      }
    } else if (e.key === 's' || e.key === 'S') {
      if (!hasAnswered) {
        onSkip();
      }
    } else if (e.key === 'n' || e.key === 'N') {
      if (hasAnswered) {
        handleNext();
      }
    }
  };

  return (
    <div
      onKeyDown={handleKeyDown}
      tabIndex={0}
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        gap: '16px',
      }}
    >
      {/* Progresas */}
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: typeof window !== 'undefined' && window.innerWidth < 768 ? '6px' : '8px',
        fontSize: typeof window !== 'undefined' && window.innerWidth < 768 ? '14px' : '16px'
      }}>
        <div style={{ fontWeight: 'bold' }}>
          Klausimas {questionNumber} / {totalQuestions}
        </div>
        {question.difficulty && (
          <div style={{ 
            fontSize: typeof window !== 'undefined' && window.innerWidth < 768 ? '11px' : '14px',
            padding: typeof window !== 'undefined' && window.innerWidth < 768 ? '4px 8px' : '6px 12px',
            backgroundColor: '#e5e7eb',
            borderRadius: '12px',
            fontWeight: '500'
          }}>
            {question.difficulty === 1 ? '⭐ Lengvas' : question.difficulty === 2 ? '⭐⭐ Vidutinis' : '⭐⭐⭐ Sunkus'}
          </div>
        )}
      </div>

      {/* Klausimas */}
      <div
        style={{
          padding: typeof window !== 'undefined' && window.innerWidth < 768 ? '14px' : '18px',
          backgroundColor: '#f9fafb',
          borderRadius: '10px',
          fontSize: typeof window !== 'undefined' && window.innerWidth < 768 ? '17px' : '20px',
          fontWeight: 'bold',
          border: '2px solid #e5e7eb',
          lineHeight: '1.5',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: question.continent ? '8px' : '0' }}>
          <span>{question.title}</span>
          {question.continent && (
            <span
              style={{
                padding: '4px 10px',
                backgroundColor: question.continent === 'africa' ? '#fef3c7' : '#dbeafe',
                color: question.continent === 'africa' ? '#92400e' : '#1e40af',
                borderRadius: '6px',
                fontSize: typeof window !== 'undefined' && window.innerWidth < 768 ? '11px' : '13px',
                fontWeight: '600',
                whiteSpace: 'nowrap',
              }}
            >
              {question.continent === 'africa' ? '🌍 Afrika' : '🌎 Pietų Amerika'}
            </span>
          )}
        </div>
        {question.description && (
          <div style={{ 
            fontSize: typeof window !== 'undefined' && window.innerWidth < 768 ? '13px' : '15px', 
            fontWeight: 'normal', 
            marginTop: typeof window !== 'undefined' && window.innerWidth < 768 ? '10px' : '12px', 
            color: '#6b7280',
            lineHeight: '1.4'
          }}>
            {question.description}
          </div>
        )}
      </div>

      {/* Atsakymo būsena */}
      {answerResponse && (
        <div
          style={{
            padding: typeof window !== 'undefined' && window.innerWidth < 768 ? '14px' : '16px',
            borderRadius: '10px',
            backgroundColor: answerResponse.correct ? '#d1fae5' : '#fee2e2',
            color: answerResponse.correct ? '#065f46' : '#991b1b',
            fontWeight: 'bold',
            fontSize: typeof window !== 'undefined' && window.innerWidth < 768 ? '16px' : '18px',
            border: `2px solid ${answerResponse.correct ? '#10b981' : '#ef4444'}`,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: typeof window !== 'undefined' && window.innerWidth < 768 ? '20px' : '24px' }}>
              {answerResponse.correct ? '✓' : '✗'}
            </span>
            <span>{answerResponse.correct ? 'Teisingai!' : 'Neteisingai'}</span>
          </div>
          {!answerResponse.correct && answerResponse.distanceKm && (
            <div style={{ 
              fontSize: typeof window !== 'undefined' && window.innerWidth < 768 ? '13px' : '14px', 
              marginTop: '8px', 
              fontWeight: 'normal' 
            }}>
              Atstumas: {answerResponse.distanceKm.toFixed(1)} km
            </div>
          )}
          {answerResponse.explanation && (
            <div style={{ 
              fontSize: typeof window !== 'undefined' && window.innerWidth < 768 ? '13px' : '14px', 
              marginTop: '8px', 
              fontWeight: 'normal' 
            }}>
              {answerResponse.explanation}
            </div>
          )}
        </div>
      )}

      {/* Teksto įvedimas arba Žemėlapis */}
      {isTextAnswer ? (
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
        }}>
          <label style={{
            fontSize: typeof window !== 'undefined' && window.innerWidth < 768 ? '16px' : '18px',
            fontWeight: '600',
            color: '#374151',
          }}>
            Įveskite atsakymą:
          </label>
          <input
            type="text"
            value={textAnswer}
            onChange={(e) => setTextAnswer(e.target.value)}
            disabled={hasAnswered || isChecking}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !hasAnswered && textAnswer.trim()) {
                handleCheck();
              }
            }}
            placeholder="Įveskite atsakymą..."
            style={{
              padding: typeof window !== 'undefined' && window.innerWidth < 768 ? '14px' : '16px',
              fontSize: typeof window !== 'undefined' && window.innerWidth < 768 ? '16px' : '18px',
              border: '2px solid #d1d5db',
              borderRadius: '8px',
              width: '100%',
              boxSizing: 'border-box',
              outline: 'none',
              transition: 'border-color 0.2s',
            }}
            onFocus={(e) => {
              e.target.style.borderColor = '#3b82f6';
            }}
            onBlur={(e) => {
              e.target.style.borderColor = '#d1d5db';
            }}
          />
        </div>
      ) : (
        <div style={{ 
          height: typeof window !== 'undefined' && window.innerWidth < 768 ? '400px' : '500px', 
          width: '100%', 
          border: '1px solid #ddd', 
          borderRadius: '8px', 
          overflow: 'hidden', 
          position: 'relative',
          touchAction: 'none' // Prevents scrolling when interacting with map
        }}>
          <Map
            guessedPosition={guessedPosition}
            correctGeometry={hasAnswered ? question.geometry : null}
            onMapClick={handleMapClick}
            showCorrectAnswer={hasAnswered}
          />
        </div>
      )}

      {/* Mygtukai */}
      <div style={{ 
        display: 'flex', 
        gap: typeof window !== 'undefined' && window.innerWidth < 768 ? '8px' : '12px', 
        justifyContent: typeof window !== 'undefined' && window.innerWidth < 768 ? 'stretch' : 'flex-end',
        flexDirection: typeof window !== 'undefined' && window.innerWidth < 768 ? 'column' : 'row',
        flexWrap: 'wrap'
      }}>
        {!hasAnswered && (
          <button
            onClick={onSkip}
            disabled={isChecking}
            style={{
              padding: typeof window !== 'undefined' && window.innerWidth < 768 ? '14px 20px' : '12px 24px',
              backgroundColor: '#f59e0b',
              color: 'white',
              border: 'none',
              borderRadius: '6px',
              cursor: isChecking ? 'not-allowed' : 'pointer',
              fontSize: '16px',
              fontWeight: 'bold',
              minHeight: '44px',
              touchAction: 'manipulation',
              flex: typeof window !== 'undefined' && window.innerWidth < 768 ? 1 : 'none',
              opacity: isChecking ? 0.6 : 1,
            }}
          >
            Praleisti (-1)
          </button>
        )}
        <button
          onClick={handleCheck}
          disabled={
            hasAnswered || 
            isChecking || 
            (isTextAnswer ? !textAnswer.trim() : !guessedPosition)
          }
          style={{
            padding: typeof window !== 'undefined' && window.innerWidth < 768 ? '14px 20px' : '12px 24px',
            backgroundColor: (
              (isTextAnswer && textAnswer.trim()) || 
              (!isTextAnswer && guessedPosition)
            ) && !hasAnswered ? '#3b82f6' : '#9ca3af',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            cursor: (
              (isTextAnswer && textAnswer.trim()) || 
              (!isTextAnswer && guessedPosition)
            ) && !hasAnswered ? 'pointer' : 'not-allowed',
            fontSize: '16px',
            fontWeight: 'bold',
            minHeight: '44px',
            touchAction: 'manipulation',
            flex: typeof window !== 'undefined' && window.innerWidth < 768 ? 1 : 'none',
          }}
        >
          {isChecking ? 'Tikrinama...' : 'Tikrinti'}
        </button>
        {hasAnswered && (
          <button
            onClick={handleNext}
            style={{
              padding: typeof window !== 'undefined' && window.innerWidth < 768 ? '14px 20px' : '12px 24px',
              backgroundColor: '#10b981',
              color: 'white',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
              fontSize: '16px',
              fontWeight: 'bold',
              minHeight: '44px',
              touchAction: 'manipulation',
              flex: typeof window !== 'undefined' && window.innerWidth < 768 ? 1 : 'none',
            }}
          >
            Tęsti
          </button>
        )}
      </div>

      {/* Pagalba */}
      {typeof window !== 'undefined' && window.innerWidth >= 768 && (
        <div style={{ 
          fontSize: '12px', 
          color: '#9ca3af', 
          textAlign: 'center',
          padding: '8px'
        }}>
          Enter = Tikrinti | S = Praleisti | N = Tęsti
        </div>
      )}
    </div>
  );
}
