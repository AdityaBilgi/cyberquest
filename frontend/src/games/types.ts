import type { AnswerRecord, GameId, SkillLevel } from '@shared/types';

export interface GameHudState {
  currentStep: number;
  totalSteps: number;
  score: number;
  maxScore: number;
  remainingSeconds?: number | null;
  paused: boolean;
}

export interface GameCompletionPayload {
  score: number;
  maxScore: number;
  accuracy: number;
  correctCount: number;
  incorrectCount: number;
  bonusPoints: number;
  durationSeconds: number;
  conceptsLearned: string[];
  areasToImprove: string[];
  answers: AnswerRecord[];
}

export interface GameModuleProps {
  difficulty: SkillLevel;
  paused: boolean;
  initialStep?: number;
  onHudUpdate: (hud: Omit<GameHudState, 'paused'>) => void;
  onFinish: (result: GameCompletionPayload) => void;
}

export interface FeedbackBannerData {
  correct: boolean;
  title: string;
  explanation: string;
  principle: string;
  saferAlternative: string;
  pointsDelta: number;
}

export function getNextGameId(current: GameId): GameId {
  const order: GameId[] = [
    'scam-spotter',
    'password-forge',
    'wifi-detective',
    'privacy-protector',
    'lost-device-mission',
    'cyber-detective',
  ];
  const idx = order.indexOf(current);
  return order[(idx + 1) % order.length];
}
