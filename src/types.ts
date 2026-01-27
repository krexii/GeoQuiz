/**
 * Geografijos viktorinos tipai
 */

export type QuestionType =
  | 'river'
  | 'lake'
  | 'mountain'
  | 'desert'
  | 'country'
  | 'bay'
  | 'plateau'
  | 'island'
  | 'custom';

export type GeometryKind = 'point' | 'polygon';

export interface PointGeometry {
  kind: 'point';
  lat: number;
  lng: number;
  radiusKm: number;
}

export interface PolygonGeometry {
  kind: 'polygon';
  coordinates: [number, number][]; // [lat, lng] poros
}

export type Geometry = PointGeometry | PolygonGeometry;

export type AnswerType = 'location' | 'text';

export interface Question {
  id: string;
  title: string;
  type: QuestionType;
  geometry?: Geometry; // Optional, jei answerType === 'text'
  answerType?: AnswerType; // 'location' (default) arba 'text'
  correctAnswer?: string; // Teisingas atsakymas, jei answerType === 'text'
  description?: string;
  difficulty?: 1 | 2 | 3;
  continent?: 'africa' | 'south-america';
  category?: string;
}

export interface AnswerPayload {
  questionId: string;
  clickedLat?: number;
  clickedLng?: number;
  textAnswer?: string; // Teksto atsakymas, jei answerType === 'text'
}

export interface AnswerResponse {
  correct: boolean;
  score: number; // -1, 0, arba 1
  distanceKm?: number;
  inside?: boolean;
  correctLocation: { lat: number; lng: number } | { polygonBBox: [number, number, number, number] };
  explanation?: string;
  geometryType: GeometryKind;
}

export interface QuizState {
  currentIndex: number;
  score: number;
  initialScore: number;
  answers: Array<{
    questionId: string;
    correct: boolean;
    skipped: boolean;
    score: number;
  }>;
}

export interface QuizSettings {
  initialScore: number;
}
