import { useState, useEffect } from 'react';
import QuizCard from './components/QuizCard';
import AdminForm from './components/AdminForm';
import Scoreboard from './components/Scoreboard';
import LoginForm from './components/LoginForm';
import { useQuiz } from './hooks/useQuiz';
import type { AnswerResponse } from './types';
import './App.css';

type Mode = 'quiz' | 'admin' | 'login';

function App() {
  const [mode, setMode] = useState<Mode>('quiz');
  const [authToken, setAuthToken] = useState<string | null>(null);
  const { currentQuestion, currentIndex, score, initialScore, totalQuestions, isLoading, handleAnswer, handleSkip, handleNext } = useQuiz();

  // Check authentication on mount
  useEffect(() => {
    const token = localStorage.getItem('authToken');
    if (token) {
      // Verify token is still valid
      fetch('/api/auth/check', {
        headers: { 'Authorization': `Bearer ${token}`, 'x-auth-token': token }
      })
        .then(res => {
          if (res.ok) {
            setAuthToken(token);
          } else {
            localStorage.removeItem('authToken');
            setAuthToken(null);
          }
        })
        .catch((err) => {
          console.error('Auth check error:', err);
          // Jei backend neveikia, vis tiek leisti naudoti token (development)
          // Bet production'e reikėtų pašalinti
          if (process.env.NODE_ENV === 'development') {
            console.warn('Backend nepasiekiamas, bet leidžiame naudoti token development režime');
            setAuthToken(token);
          } else {
            localStorage.removeItem('authToken');
            setAuthToken(null);
          }
        });
    }
  }, []);

  const handleLogin = (token: string) => {
    setAuthToken(token);
    setMode('admin');
  };

  const handleLogout = async () => {
    const token = localStorage.getItem('authToken');
    if (token) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${token}`, 'x-auth-token': token }
        });
      } catch (err) {
        console.error('Logout error:', err);
      }
    }
    localStorage.removeItem('authToken');
    setAuthToken(null);
    setMode('quiz');
  };

  const handleAnswerWrapper = (response: AnswerResponse) => {
    handleAnswer(response);
  };

  const handleAdminSave = () => {
    // Atnaujinti klausimus po išsaugojimo
    window.location.reload();
  };

  if (isLoading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <div style={{ fontSize: '18px' }}>Kraunama...</div>
      </div>
    );
  }

  // Show login if trying to access admin without auth
  if (mode === 'admin' && !authToken) {
    return <LoginForm onLogin={handleLogin} />;
  }

  if (mode === 'admin' && authToken) {
    return (
      <div style={{ minHeight: '100vh', backgroundColor: '#f5f5f5' }}>
        <div style={{ padding: '16px', backgroundColor: 'white', borderBottom: '1px solid #e5e7eb' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
            <h1 style={{ margin: 0, fontSize: typeof window !== 'undefined' && window.innerWidth < 768 ? '20px' : '24px' }}>GeoQuiz - Admin</h1>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button
                onClick={() => setMode('quiz')}
                style={{
                  padding: typeof window !== 'undefined' && window.innerWidth < 768 ? '10px 14px' : '8px 16px',
                  backgroundColor: '#3b82f6',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontSize: typeof window !== 'undefined' && window.innerWidth < 768 ? '14px' : '16px',
                  minHeight: '44px',
                  touchAction: 'manipulation',
                }}
              >
                Quiz režimas
              </button>
              <button
                onClick={handleLogout}
                style={{
                  padding: typeof window !== 'undefined' && window.innerWidth < 768 ? '10px 14px' : '8px 16px',
                  backgroundColor: '#ef4444',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontSize: typeof window !== 'undefined' && window.innerWidth < 768 ? '14px' : '16px',
                  minHeight: '44px',
                  touchAction: 'manipulation',
                }}
              >
                Atsijungti
              </button>
            </div>
          </div>
        </div>
        <AdminForm onSave={handleAdminSave} authToken={authToken} />
      </div>
    );
  }

  if (totalQuestions === 0) {
    return (
      <div style={{ minHeight: '100vh', backgroundColor: '#f5f5f5', padding: '24px' }}>
        <div style={{ maxWidth: '800px', margin: '0 auto' }}>
          <div
            style={{
              backgroundColor: 'white',
              padding: '32px',
              borderRadius: '12px',
              boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
              textAlign: 'center',
            }}
          >
            <h1 style={{ marginBottom: '24px' }}>Nėra klausimų</h1>
            <p style={{ marginBottom: '24px', color: '#6b7280' }}>
              Sukurkite klausimus Admin režime.
            </p>
            <button
              type="button"
              onClick={() => {
                console.log('Admin režimas mygtukas paspaustas');
                const token = localStorage.getItem('authToken');
                if (token) {
                  setAuthToken(token);
                  setMode('admin');
                } else {
                  setMode('login');
                }
              }}
              style={{
                padding: '12px 24px',
                backgroundColor: '#10b981',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '16px',
                fontWeight: 'bold',
                position: 'relative',
                zIndex: 1000,
              }}
            >
              Admin režimas
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'login') {
    return <LoginForm onLogin={handleLogin} />;
  }

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f5f5f5' }}>
      {/* Header */}
      <div style={{ 
        padding: typeof window !== 'undefined' && window.innerWidth < 768 ? '12px' : '16px', 
        backgroundColor: 'white', 
        borderBottom: '1px solid #e5e7eb' 
      }}>
        <div style={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center', 
          maxWidth: '1200px', 
          margin: '0 auto',
          flexWrap: 'wrap',
          gap: '8px'
        }}>
          <h1 style={{ margin: 0, fontSize: typeof window !== 'undefined' && window.innerWidth < 768 ? '20px' : '24px' }}>GeoQuiz</h1>
          <div style={{ 
            display: 'flex', 
            gap: typeof window !== 'undefined' && window.innerWidth < 768 ? '8px' : '12px', 
            alignItems: 'center',
            flexWrap: 'wrap',
            position: 'relative',
            zIndex: 1000,
          }}>
            {typeof window !== 'undefined' && window.innerWidth >= 768 && (
              <Scoreboard score={score} initialScore={initialScore} total={totalQuestions} currentIndex={currentIndex + 1} />
            )}
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                const token = localStorage.getItem('authToken');
                if (token) {
                  setAuthToken(token);
                  setMode('admin');
                } else {
                  setMode('login');
                }
              }}
              onMouseDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
              }}
              onTouchStart={(e) => {
                e.preventDefault();
                e.stopPropagation();
              }}
              style={{
                padding: typeof window !== 'undefined' && window.innerWidth < 768 ? '10px 14px' : '8px 16px',
                backgroundColor: '#6366f1',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: typeof window !== 'undefined' && window.innerWidth < 768 ? '14px' : '16px',
                minHeight: '44px',
                minWidth: '80px',
                touchAction: 'manipulation',
                fontWeight: '500',
                boxShadow: '0 1px 2px rgba(0,0,0,0.1)',
                position: 'relative',
                zIndex: 1001,
                pointerEvents: 'auto',
              }}
            >
              Admin
            </button>
          </div>
        </div>
        {typeof window !== 'undefined' && window.innerWidth < 768 && (
          <div style={{ marginTop: '8px' }}>
            <Scoreboard score={score} initialScore={initialScore} total={totalQuestions} currentIndex={currentIndex + 1} />
          </div>
        )}
      </div>

      {/* Main content */}
      <div style={{ 
        maxWidth: '1200px', 
        margin: '0 auto', 
        padding: typeof window !== 'undefined' && window.innerWidth < 768 ? '12px' : '24px' 
      }}>
        {currentQuestion && (
          <div
            style={{
              backgroundColor: 'white',
              padding: typeof window !== 'undefined' && window.innerWidth < 768 ? '16px' : '24px',
              borderRadius: '12px',
              boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
              minHeight: typeof window !== 'undefined' && window.innerWidth < 768 ? 'auto' : '600px',
            }}
          >
            <QuizCard
              question={currentQuestion}
              questionNumber={currentIndex + 1}
              totalQuestions={totalQuestions}
              onAnswer={handleAnswerWrapper}
              onSkip={handleSkip}
              onNext={handleNext}
            />
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
