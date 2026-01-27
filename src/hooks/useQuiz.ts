import { useState, useEffect } from 'react';
import type { Question, QuizState, AnswerResponse, QuizSettings } from '../types';

const STORAGE_KEY = 'geoquiz-state';
const SETTINGS_KEY = 'geoquiz-settings';
const DEFAULT_INITIAL_SCORE = 100;

export function useQuiz() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [shuffledQuestions, setShuffledQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [initialScore, setInitialScore] = useState(DEFAULT_INITIAL_SCORE);
  const [score, setScore] = useState(DEFAULT_INITIAL_SCORE);
  const [answers, setAnswers] = useState<QuizState['answers']>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isFinished, setIsFinished] = useState(false);

  // Užkrauti klausimus ir nustatymus
  useEffect(() => {
    const loadData = async () => {
      try {
        // Užkrauti klausimus
        const questionsResponse = await fetch('/api/questions');
        if (!questionsResponse.ok) {
          console.error('GET /api/questions failed:', questionsResponse.status, questionsResponse.statusText);
          const errorText = await questionsResponse.text().catch(() => '');
          console.error('Error response:', errorText);
          setQuestions([]);
          setIsLoading(false);
          return;
        }
        const questionsData = await questionsResponse.json();
        if (!Array.isArray(questionsData)) {
          console.error('Invalid questions data:', questionsData);
          setQuestions([]);
          setShuffledQuestions([]);
        } else {
          setQuestions(questionsData);
          // Sumaišyti klausimus atsitiktine tvarka (Fisher-Yates shuffle)
          const shuffled = [...questionsData];
          for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
          }
          setShuffledQuestions(shuffled);
          console.log('Klausimai sumaišyti:', {
            total: shuffled.length,
            africa: shuffled.filter(q => q.continent === 'africa').length,
            southAmerica: shuffled.filter(q => q.continent === 'south-america').length,
            first5: shuffled.slice(0, 5).map(q => ({ title: q.title, continent: q.continent }))
          });
        }

        // Užkrauti nustatymus
        try {
          const settingsResponse = await fetch('/api/settings');
          if (settingsResponse.ok) {
            const settingsData: QuizSettings = await settingsResponse.json();
            setInitialScore(settingsData.initialScore || DEFAULT_INITIAL_SCORE);
          }
        } catch (e) {
          console.warn('Nepavyko užkrauti nustatymų, naudojami numatytieji');
        }

        setIsLoading(false);

        // Užkrauti nustatymus ir atnaujinti initialScore
        try {
          const settingsResponse = await fetch('/api/settings');
          if (settingsResponse.ok) {
            const settingsData: QuizSettings = await settingsResponse.json();
            const newInitialScore = settingsData.initialScore || DEFAULT_INITIAL_SCORE;
            setInitialScore(newInitialScore);
            // Išsaugoti į localStorage
            localStorage.setItem(SETTINGS_KEY, JSON.stringify({ initialScore: newInitialScore }));
          }
        } catch (e) {
          console.warn('Nepavyko užkrauti nustatymų, naudojami numatytieji');
        }

        // Atkurti būseną iš localStorage (bet ne shuffledQuestions, nes jie turi būti naujai sumaišyti)
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved && shuffledQuestions.length > 0) {
          try {
            const parsed: QuizState = JSON.parse(saved);
            // Patikrinti, ar initialScore atitinka esamą
            const savedSettings = localStorage.getItem(SETTINGS_KEY);
            if (savedSettings) {
              try {
                const settings: QuizSettings = JSON.parse(savedSettings);
                const savedInitialScore = settings.initialScore || DEFAULT_INITIAL_SCORE;
                if (savedInitialScore !== parsed.initialScore) {
                  // Jei initialScore pasikeitė, atnaujinti score
                  const scoreDiff = savedInitialScore - parsed.initialScore;
                  parsed.score = parsed.score + scoreDiff;
                  parsed.initialScore = savedInitialScore;
                }
              } catch (e) {
                // Ignore
              }
            }
            // Patikrinti, ar currentIndex yra validus naujam shuffledQuestions masyvui
            if (parsed.currentIndex < shuffledQuestions.length) {
              setCurrentIndex(parsed.currentIndex);
              setScore(parsed.score);
              setInitialScore(parsed.initialScore || DEFAULT_INITIAL_SCORE);
              setAnswers(parsed.answers);
            } else {
              // Jei currentIndex per didelis, pradėti nuo 0
              setCurrentIndex(0);
              setScore(parsed.score);
              setInitialScore(parsed.initialScore || DEFAULT_INITIAL_SCORE);
              setAnswers(parsed.answers);
            }
          } catch (e) {
            console.error('Klaida atkuriant būseną:', e);
          }
        } else {
          // Jei nėra išsaugotos būsenos, nustatyti pradinius taškus
          const savedSettings = localStorage.getItem(SETTINGS_KEY);
          if (savedSettings) {
            try {
              const settings: QuizSettings = JSON.parse(savedSettings);
              setInitialScore(settings.initialScore || DEFAULT_INITIAL_SCORE);
              setScore(settings.initialScore || DEFAULT_INITIAL_SCORE);
            } catch (e) {
              // Ignore
            }
          }
        }
      } catch (error) {
        console.error('Klaida užkraunant duomenis:', error);
        setIsLoading(false);
      }
    };

    loadData();
  }, []);

  // Išsaugoti būseną į localStorage
  useEffect(() => {
    if (questions.length > 0) {
      const state: QuizState = {
        currentIndex,
        score,
        initialScore,
        answers,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    }
  }, [currentIndex, score, initialScore, answers, questions.length]);

  const handleAnswer = (response: AnswerResponse) => {
    const currentQ = shuffledQuestions[currentIndex];
    if (!currentQ) return;
    
    const newAnswer = {
      questionId: currentQ.id,
      correct: response.correct,
      skipped: false,
      score: response.score,
    };

    setAnswers([...answers, newAnswer]);
    setScore(score + response.score);
  };

  const handleSkip = () => {
    const currentQ = shuffledQuestions[currentIndex];
    if (!currentQ) return;
    
    const newAnswer = {
      questionId: currentQ.id,
      correct: false,
      skipped: true,
      score: -1, // -1 taškas už praleistą klausimą
    };

    setAnswers([...answers, newAnswer]);
    setScore(score - 1);
    handleNext();
  };

  const handleNext = () => {
    if (shuffledQuestions.length === 0) return;
    
    // Neribotas ciklas su random eiliškumu
    // Kai pasiekiamas paskutinis klausimas, sumaišyti iš naujo
    const nextIndex = (currentIndex + 1) % shuffledQuestions.length;
    if (nextIndex === 0 && shuffledQuestions.length > 0) {
      // Sumaišyti iš naujo, kai grįžtame prie pirmojo (Fisher-Yates shuffle)
      const reshuffled = [...shuffledQuestions];
      for (let i = reshuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [reshuffled[i], reshuffled[j]] = [reshuffled[j], reshuffled[i]];
      }
      setShuffledQuestions(reshuffled);
      console.log('Klausimai sumaišyti iš naujo:', {
        total: reshuffled.length,
        africa: reshuffled.filter(q => q.continent === 'africa').length,
        southAmerica: reshuffled.filter(q => q.continent === 'south-america').length,
        first5: reshuffled.slice(0, 5).map(q => ({ title: q.title, continent: q.continent }))
      });
    }
    setCurrentIndex(nextIndex);
  };

  const reset = () => {
    // Sumaišyti klausimus iš naujo (Fisher-Yates shuffle)
    if (questions.length > 0) {
      const shuffled = [...questions];
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }
      setShuffledQuestions(shuffled);
    }
    setCurrentIndex(0);
    setScore(initialScore);
    setAnswers([]);
    setIsFinished(false);
    localStorage.removeItem(STORAGE_KEY);
  };

  const updateSettings = (settings: QuizSettings) => {
    setInitialScore(settings.initialScore);
    setScore(settings.initialScore);
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    // Išsaugoti į serverį
    fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(settings),
    }).catch(console.error);
  };

  const currentQuestion = shuffledQuestions[currentIndex] || null;
  const totalQuestions = shuffledQuestions.length;

  return {
    questions,
    currentQuestion,
    currentIndex,
    score,
    initialScore,
    answers,
    totalQuestions,
    isLoading,
    isFinished,
    handleAnswer,
    handleSkip,
    handleNext,
    reset,
    updateSettings,
  };
}
