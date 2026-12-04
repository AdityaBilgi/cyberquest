export type SkillLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type UserType = 'student' | 'staff' | 'general_public';

export type AgeGroup =
  | 'Under 13'
  | '13-17'
  | '18-24'
  | '25-44'
  | '45+';

export type CyberInterest =
  | 'Online scams'
  | 'Password security'
  | 'Phishing and suspicious messages'
  | 'Public Wi-Fi safety'
  | 'Social media privacy'
  | 'Device security';

export type GameId =
  | 'scam-spotter'
  | 'password-forge'
  | 'wifi-detective'
  | 'privacy-protector'
  | 'lost-device-mission'
  | 'cyber-detective';

export type BadgeId =
  | 'phishing-pro'
  | 'password-master'
  | 'wifi-watcher'
  | 'privacy-protector'
  | 'device-defender'
  | 'cyber-detective'
  | 'perfect-score'
  | 'daily-streak';

export interface UserProfile {
  id: string;
  email: string | null;
  phone: string | null;
  username: string;
  authProvider: 'email' | 'google' | 'mobile' | 'guest';
  isGuest: boolean;
  userType: UserType | null;
  age: number | null;
  ageGroup: AgeGroup | null;
  profileCompleted: boolean;
  onboardingCompleted: boolean;
  interests: CyberInterest[];
  skillLevel: SkillLevel;
  totalXp: number;
  currentStreak: number;
  lastActiveDate: string | null;
  leaderboardOptIn: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface GameDefinition {
  id: GameId;
  title: string;
  category: string;
  interestTag: CyberInterest;
  shortDescription: string;
  estimatedMinutes: number;
  baseDifficulty: SkillLevel;
  interactionStyle: string;
  concepts: string[];
  accentColor: 'cyan' | 'emerald' | 'amber';
  challengeCount: number;
}

export interface AnswerRecord {
  challengeId: string;
  challengeTitle: string;
  correct: boolean;
  pointsEarned: number;
  xpEarned: number;
  userChoiceSummary: string;
  expectedSummary: string;
  concept: string;
}

export interface GameSessionRecord {
  id: string;
  gameId: GameId;
  difficulty: SkillLevel;
  score: number;
  maxScore: number;
  accuracy: number;
  correctCount: number;
  incorrectCount: number;
  xpEarned: number;
  durationSeconds: number;
  completed: boolean;
  conceptsLearned: string[];
  areasToImprove: string[];
  answers: AnswerRecord[];
  createdAt: string;
}

export interface ActiveDraftGame {
  gameId: GameId;
  difficulty: SkillLevel;
  currentStep: number;
  totalSteps: number;
  currentScore: number;
  updatedAt: string;
}

export interface BadgeDefinition {
  id: BadgeId;
  name: string;
  description: string;
  criteria: string;
  accentColor: 'cyan' | 'emerald' | 'amber';
}

export interface UnlockedBadge {
  badgeId: BadgeId;
  unlockedAt: string;
}

export interface DailyMissionDefinition {
  id: string;
  title: string;
  description: string;
  category: string;
  targetGameId: GameId | 'any';
  metric: 'sessions' | 'correct_answers' | 'high_accuracy';
  targetCount: number;
  xpReward: number;
}

export interface DailyMissionProgress {
  mission: DailyMissionDefinition;
  currentCount: number;
  completed: boolean;
  claimedAt: string | null;
}

export interface LevelInfo {
  levelNumber: number;
  title: string;
  minXp: number;
  nextLevelXp: number | null;
  progressPercent: number;
}

export interface CyberSafetyBreakdown {
  overallScore: number;
  accuracyComponent: number;
  coverageComponent: number;
  completionComponent: number;
  improvementComponent: number;
  playedCategories: number;
  totalCategories: number;
  explanation: string;
}

export interface CategoryPerformance {
  gameId: GameId;
  title: string;
  category: string;
  sessionsPlayed: number;
  bestAccuracy: number;
  averageAccuracy: number;
  bestScore: number;
  lastPlayedAt: string | null;
}

export interface LeaderboardEntry {
  rank: number;
  username: string;
  levelTitle: string;
  totalXp: number;
  cyberSafetyScore: number;
  isSample: boolean;
  isCurrentUser: boolean;
}

export type CharacterSlot = 'character' | 'outfit' | 'backpack' | 'accessory' | 'shoes';

export interface CharacterItemDefinition {
  id: string;
  slot: CharacterSlot;
  name: string;
  description: string;
  colorHex: string;
  accentHex: string;
  unlockCriteriaLabel: string;
  minXp?: number;
  requiredBadge?: BadgeId;
  minGames?: number;
  minBadges?: number;
}

export interface CharacterCustomizationState {
  characterId: string;
  outfitId: string;
  backpackId: string;
  accessoryId: string;
  shoesId: string;
  unlockedItemIds: string[];
}

export interface WeeklyChallengeProgress {
  id: string;
  weekKey: string;
  title: string;
  description: string;
  currentCount: number;
  targetCount: number;
  xpReward: number;
  completed: boolean;
}

export interface UserStatePayload {
  user: UserProfile;
  level: LevelInfo;
  cyberSafety: CyberSafetyBreakdown;
  badges: UnlockedBadge[];
  sessions: GameSessionRecord[];
  categoryPerformance: CategoryPerformance[];
  dailyMissions: DailyMissionProgress[];
  weeklyChallenge: WeeklyChallengeProgress;
  character: CharacterCustomizationState;
  activityDates: string[];
  activeDraft: ActiveDraftGame | null;
}
