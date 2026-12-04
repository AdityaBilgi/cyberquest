import type {
  ActiveDraftGame,
  AgeGroup,
  AnswerRecord,
  BadgeId,
  CyberInterest,
  GameId,
  GameSessionRecord,
  LeaderboardEntry,
  SkillLevel,
  UserStatePayload,
  UserType,
} from '@shared/types';

export interface GuestMigrationInput {
  username?: string;
  userType?: UserType | null;
  age?: number | null;
  ageGroup?: AgeGroup | null;
  interests?: CyberInterest[];
  skillLevel?: SkillLevel;
  onboardingCompleted?: boolean;
  sessions?: Array<{
    gameId: GameId;
    difficulty: SkillLevel;
    score: number;
    maxScore: number;
    accuracy: number;
    correctCount: number;
    incorrectCount: number;
    bonusPoints: number;
    durationSeconds: number;
    completed: boolean;
    conceptsLearned: string[];
    areasToImprove: string[];
    answers: AnswerRecord[];
    createdAt: string;
  }>;
  activeDraft?: ActiveDraftGame | null;
  character?: {
    characterId?: string;
    outfitId?: string;
    backpackId?: string;
    accessoryId?: string;
    shoesId?: string;
  };
}

export class ApiError extends Error {
  status: number;
  retryAfterSeconds?: number;

  constructor(message: string, status: number, retryAfterSeconds?: number) {
    super(message);
    this.status = status;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers ?? {}),
    },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(
      typeof data.error === 'string' ? data.error : 'Request failed.',
      res.status,
      typeof data.retryAfterSeconds === 'number' ? data.retryAfterSeconds : undefined,
    );
  }
  return data as T;
}

export const api = {
  getSession: () =>
    requestJson<{ authenticated: boolean; userState: UserStatePayload | null }>('/api/auth/session'),

  getMe: () => requestJson<{ userState: UserStatePayload }>('/api/me'),

  getProvidersStatus: () =>
    requestJson<{
      googleConfigured: boolean;
      googleRedirectUri: string;
      mobileOtpConfigured: boolean;
      mobileOtpProviderMode?: 'twilio_verify' | 'twilio_sms' | 'webhook' | 'unconfigured';
    }>('/api/auth/providers/status'),

  signup: (payload: {
    email: string;
    password: string;
    username?: string;
    userType?: UserType | null;
    guestMigration?: GuestMigrationInput;
  }) =>
    requestJson<{ token: string; userState: UserStatePayload }>('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { email: string; password: string }) =>
    requestJson<{ token: string; userState: UserStatePayload }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getGoogleOAuthStatus: () =>
    requestJson<{ configured: boolean; redirectUri: string }>('/api/auth/google/status'),

  prepareGoogleOAuth: (
    userType?: UserType | null,
    guestMigration?: GuestMigrationInput,
  ) =>
    requestJson<{ state: string; configured: boolean; redirectUri: string }>(
      '/api/auth/google/prepare',
      {
        method: 'POST',
        body: JSON.stringify({ userType, guestMigration }),
      },
    ),

  requestMobileOtp: (payload: { countryCode: string; phoneNumber: string }) =>
    requestJson<{
      ok: boolean;
      maskedPhone: string;
      expiresInSeconds: number;
      resendCooldownSeconds: number;
    }>('/api/auth/mobile/request-otp', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  verifyMobileOtp: (payload: {
    countryCode: string;
    phoneNumber: string;
    code: string;
    userType?: UserType | null;
    guestMigration?: GuestMigrationInput;
  }) =>
    requestJson<{ token: string; userState: UserStatePayload; isNewUser: boolean }>(
      '/api/auth/mobile/verify-otp',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    ),

  forgotPassword: (email: string) =>
    requestJson<{ message: string; simulatedInboxCode: string }>('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),

  resetPassword: (payload: { email: string; code: string; newPassword: string }) =>
    requestJson<{ message: string }>('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  logout: () => requestJson<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),

  saveProfileSetup: (payload: {
    displayName?: string;
    dateOfBirth?: string;
    age?: number | null;
    userType: UserType;
  }) =>
    requestJson<{ userState: UserStatePayload }>('/api/me/profile-setup', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  saveOnboarding: (payload: {
    username?: string;
    ageGroup?: AgeGroup;
    age?: number | null;
    dateOfBirth?: string;
    userType?: UserType | null;
    interests: CyberInterest[];
    skillLevel: SkillLevel;
  }) =>
    requestJson<{ userState: UserStatePayload }>('/api/me/onboarding', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  updateProfile: (payload: {
    username?: string;
    userType?: UserType | null;
    age?: number | null;
    dateOfBirth?: string;
    ageGroup?: AgeGroup | null;
    interests?: CyberInterest[];
    skillLevel?: SkillLevel;
    leaderboardOptIn?: boolean;
  }) =>
    requestJson<{ userState: UserStatePayload }>('/api/me/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  updateCharacter: (payload: {
    characterId?: string;
    outfitId?: string;
    backpackId?: string;
    accessoryId?: string;
    shoesId?: string;
  }) =>
    requestJson<{ userState: UserStatePayload }>('/api/me/character', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  resetProgress: () =>
    requestJson<{ userState: UserStatePayload }>('/api/me/reset-progress', { method: 'POST' }),

  deleteAccount: () => requestJson<{ ok: boolean }>('/api/me', { method: 'DELETE' }),

  saveDraft: (draft: Omit<ActiveDraftGame, 'updatedAt'>) =>
    requestJson<{ userState: UserStatePayload }>('/api/games/draft', {
      method: 'PUT',
      body: JSON.stringify(draft),
    }),

  clearDraft: () =>
    requestJson<{ userState: UserStatePayload }>('/api/games/draft', { method: 'DELETE' }),

  submitSession: (payload: {
    gameId: GameId;
    difficulty: SkillLevel;
    score: number;
    maxScore: number;
    accuracy: number;
    correctCount: number;
    incorrectCount: number;
    bonusPoints: number;
    durationSeconds: number;
    completed: boolean;
    conceptsLearned: string[];
    areasToImprove: string[];
    answers: AnswerRecord[];
  }) =>
    requestJson<{
      session: GameSessionRecord;
      newlyUnlockedBadges: BadgeId[];
      missionXpAwarded: number;
      userState: UserStatePayload;
    }>('/api/games/sessions', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getLeaderboard: () => requestJson<{ entries: LeaderboardEntry[] }>('/api/leaderboard'),
};
