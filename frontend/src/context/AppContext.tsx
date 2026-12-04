import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  calculateSessionXp,
  CHARACTER_GEAR_CATALOG,
  computeCategoryPerformance,
  computeCyberSafetyScore,
  computeLevelInfo,
  computeUnlockedCharacterItems,
  DEFAULT_CHARACTER_CUSTOMIZATION,
  deriveAgeGroupFromAge,
  evaluateDailyMissions,
  evaluateEarnedBadges,
  evaluateWeeklyChallenge,
  getLocalDateKey,
  VALID_USER_TYPES,
} from '@shared/progression';
import type {
  ActiveDraftGame,
  AgeGroup,
  AnswerRecord,
  BadgeId,
  CharacterCustomizationState,
  CyberInterest,
  GameId,
  GameSessionRecord,
  SkillLevel,
  UnlockedBadge,
  UserStatePayload,
  UserType,
} from '@shared/types';
import { api, type GuestMigrationInput } from '@/lib/api';

const GUEST_STORAGE_KEY = 'cyberquest_guest_session_v1';
const PENDING_USER_TYPE_KEY = 'cyberquest_pending_user_type_v1';

interface StoredGuestRaw {
  username: string;
  userType?: UserType | null;
  age?: number | null;
  ageGroup: AgeGroup | null;
  interests: CyberInterest[];
  skillLevel: SkillLevel;
  onboardingCompleted: boolean;
  leaderboardOptIn: boolean;
  sessions: Array<GameSessionRecord & { bonusPoints?: number }>;
  badges: UnlockedBadge[];
  activityDates: string[];
  claimedMissions: Record<string, string>;
  claimedWeeklyKeys: string[];
  character: Omit<CharacterCustomizationState, 'unlockedItemIds'>;
  totalXp: number;
  activeDraft: ActiveDraftGame | null;
  createdAt: string;
}

function createEmptyGuestRaw(userType: UserType | null = null): StoredGuestRaw {
  return {
    username: 'Guest_Player',
    userType,
    age: null,
    ageGroup: null,
    interests: ['Phishing and suspicious messages', 'Password security'],
    skillLevel: 'Beginner',
    onboardingCompleted: false,
    leaderboardOptIn: false,
    sessions: [],
    badges: [],
    activityDates: [],
    claimedMissions: {},
    claimedWeeklyKeys: [],
    character: { ...DEFAULT_CHARACTER_CUSTOMIZATION },
    totalXp: 0,
    activeDraft: null,
    createdAt: new Date().toISOString(),
  };
}

function computeGuestStatePayload(raw: StoredGuestRaw): UserStatePayload {
  const todayKey = getLocalDateKey();
  const streak = raw.activityDates.includes(todayKey) ? 1 : 0;
  const dailyMissions = evaluateDailyMissions(raw.sessions, todayKey, raw.claimedMissions);
  const weeklyChallenge = evaluateWeeklyChallenge(raw.sessions);
  const categoryPerformance = computeCategoryPerformance(raw.sessions);
  const cyberSafety = computeCyberSafetyScore(raw.sessions, streak);
  const level = computeLevelInfo(raw.totalXp);
  const completedCount = raw.sessions.filter((s) => s.completed).length;
  const unlockedItemIds = computeUnlockedCharacterItems(raw.totalXp, raw.badges, completedCount);
  const unlockedSet = new Set(unlockedItemIds);
  const char = raw.character ?? DEFAULT_CHARACTER_CUSTOMIZATION;
  const character: CharacterCustomizationState = {
    characterId: unlockedSet.has(char.characterId)
      ? char.characterId
      : DEFAULT_CHARACTER_CUSTOMIZATION.characterId,
    outfitId: unlockedSet.has(char.outfitId)
      ? char.outfitId
      : DEFAULT_CHARACTER_CUSTOMIZATION.outfitId,
    backpackId: unlockedSet.has(char.backpackId)
      ? char.backpackId
      : DEFAULT_CHARACTER_CUSTOMIZATION.backpackId,
    accessoryId: unlockedSet.has(char.accessoryId)
      ? char.accessoryId
      : DEFAULT_CHARACTER_CUSTOMIZATION.accessoryId,
    shoesId: unlockedSet.has(char.shoesId)
      ? char.shoesId
      : DEFAULT_CHARACTER_CUSTOMIZATION.shoesId,
    unlockedItemIds,
  };

  return {
    user: {
      id: 'guest-local',
      email: null,
      phone: null,
      username: raw.username,
      authProvider: 'guest',
      isGuest: true,
      userType: raw.userType ?? null,
      age: raw.age ?? null,
      ageGroup: raw.ageGroup,
      profileCompleted: true,
      onboardingCompleted: raw.onboardingCompleted,
      interests: raw.interests,
      skillLevel: raw.skillLevel,
      totalXp: raw.totalXp,
      currentStreak: streak,
      lastActiveDate: raw.activityDates[raw.activityDates.length - 1] ?? null,
      leaderboardOptIn: raw.leaderboardOptIn,
      createdAt: raw.createdAt,
      updatedAt: raw.createdAt,
    },
    level,
    cyberSafety,
    badges: raw.badges,
    sessions: raw.sessions,
    categoryPerformance,
    dailyMissions,
    weeklyChallenge,
    character,
    activityDates: raw.activityDates,
    activeDraft: raw.activeDraft,
  };
}

function loadGuestRawFromStorage(): StoredGuestRaw | null {
  try {
    const raw = sessionStorage.getItem(GUEST_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as StoredGuestRaw;
  } catch {
    return null;
  }
}

export interface SubmitGamePayload {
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
}

export interface SubmitGameResult {
  session: GameSessionRecord;
  newlyUnlockedBadges: BadgeId[];
  missionXpAwarded: number;
}

interface AppContextValue {
  userState: UserStatePayload | null;
  loadingAuth: boolean;
  splashDone: boolean;
  pendingUserType: UserType;
  setPendingUserType: (type: UserType) => void;
  markSplashDone: () => void;
  startGuestMode: (userType?: UserType | null) => void;
  getGuestMigrationPayload: () => GuestMigrationInput | undefined;
  clearGuestStorage: () => void;
  setAuthenticatedState: (state: UserStatePayload) => void;
  refreshUserState: () => Promise<void>;
  saveProfileSetup: (payload: {
    displayName?: string;
    dateOfBirth?: string;
    age?: number | null;
    userType: UserType;
  }) => Promise<UserStatePayload>;
  saveOnboarding: (payload: {
    username?: string;
    ageGroup?: AgeGroup;
    age?: number | null;
    dateOfBirth?: string;
    userType?: UserType | null;
    interests: CyberInterest[];
    skillLevel: SkillLevel;
  }) => Promise<void>;
  updateProfile: (payload: {
    username?: string;
    userType?: UserType | null;
    age?: number | null;
    dateOfBirth?: string;
    ageGroup?: AgeGroup | null;
    interests?: CyberInterest[];
    skillLevel?: SkillLevel;
    leaderboardOptIn?: boolean;
  }) => Promise<void>;
  updateCharacter: (payload: {
    characterId?: string;
    outfitId?: string;
    backpackId?: string;
    accessoryId?: string;
    shoesId?: string;
  }) => Promise<void>;
  submitGameSession: (payload: SubmitGamePayload) => Promise<SubmitGameResult>;
  saveActiveDraft: (draft: Omit<ActiveDraftGame, 'updatedAt'>) => Promise<void>;
  clearActiveDraft: () => Promise<void>;
  resetProgress: () => Promise<void>;
  logout: () => Promise<void>;
  deleteAccount: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

function loadPendingUserType(): UserType {
  try {
    const raw = sessionStorage.getItem(PENDING_USER_TYPE_KEY) as UserType | null;
    if (raw && VALID_USER_TYPES.includes(raw)) {
      return raw;
    }
  } catch {
    // ignore storage errors
  }
  return 'student';
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [userState, setUserState] = useState<UserStatePayload | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [splashDone, setSplashDone] = useState(false);
  const [pendingUserType, setPendingUserTypeState] = useState<UserType>(loadPendingUserType);

  const setPendingUserType = useCallback((nextType: UserType) => {
    setPendingUserTypeState(nextType);
    try {
      sessionStorage.setItem(PENDING_USER_TYPE_KEY, nextType);
    } catch {
      // ignore storage errors
    }
  }, []);

  const refreshUserState = useCallback(async () => {
    try {
      const { authenticated, userState: serverState } = await api.getSession();
      if (authenticated && serverState) {
        setUserState(serverState);
        return;
      }
      const guestRaw = loadGuestRawFromStorage();
      if (guestRaw) {
        setUserState(computeGuestStatePayload(guestRaw));
      } else {
        setUserState(null);
      }
    } catch {
      const guestRaw = loadGuestRawFromStorage();
      if (guestRaw) {
        setUserState(computeGuestStatePayload(guestRaw));
      } else {
        setUserState(null);
      }
    } finally {
      setLoadingAuth(false);
    }
  }, []);

  useEffect(() => {
    void refreshUserState();
  }, [refreshUserState]);

  const markSplashDone = useCallback(() => setSplashDone(true), []);

  const persistGuestRaw = (next: StoredGuestRaw) => {
    sessionStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(next));
    setUserState(computeGuestStatePayload(next));
  };

  const startGuestMode = useCallback((userType?: UserType | null) => {
    const existing = loadGuestRawFromStorage();
    const guestRaw = existing ?? createEmptyGuestRaw(userType ?? null);
    if (userType && guestRaw.userType !== userType) {
      guestRaw.userType = userType;
    }
    persistGuestRaw(guestRaw);
  }, []);

  const clearGuestStorage = useCallback(() => {
    sessionStorage.removeItem(GUEST_STORAGE_KEY);
  }, []);

  const getGuestMigrationPayload = useCallback((): GuestMigrationInput | undefined => {
    const guestRaw = loadGuestRawFromStorage();
    if (!guestRaw) return undefined;
    return {
      username: guestRaw.username !== 'Guest_Player' ? guestRaw.username : undefined,
      userType: guestRaw.userType ?? null,
      age: guestRaw.age ?? null,
      ageGroup: guestRaw.ageGroup,
      interests: guestRaw.interests,
      skillLevel: guestRaw.skillLevel,
      onboardingCompleted: guestRaw.onboardingCompleted,
      sessions: guestRaw.sessions.map((s) => ({
        gameId: s.gameId,
        difficulty: s.difficulty,
        score: s.score,
        maxScore: s.maxScore,
        accuracy: s.accuracy,
        correctCount: s.correctCount,
        incorrectCount: s.incorrectCount,
        bonusPoints: s.bonusPoints ?? 0,
        durationSeconds: s.durationSeconds,
        completed: s.completed,
        conceptsLearned: s.conceptsLearned,
        areasToImprove: s.areasToImprove,
        answers: s.answers,
        createdAt: s.createdAt,
      })),
      activeDraft: guestRaw.activeDraft,
      character: guestRaw.character,
    };
  }, []);

  const setAuthenticatedState = useCallback((state: UserStatePayload) => {
    sessionStorage.removeItem(GUEST_STORAGE_KEY);
    setUserState(state);
  }, []);

  const saveProfileSetup = useCallback(
    async (payload: {
      displayName?: string;
      dateOfBirth?: string;
      age?: number | null;
      userType: UserType;
    }) => {
      const { userState: updated } = await api.saveProfileSetup(payload);
      setUserState(updated);
      return updated;
    },
    [],
  );

  const saveOnboarding = useCallback(
    async (payload: {
      username?: string;
      ageGroup?: AgeGroup;
      age?: number | null;
      dateOfBirth?: string;
      userType?: UserType | null;
      interests: CyberInterest[];
      skillLevel: SkillLevel;
    }) => {
      if (userState?.user.isGuest) {
        const current = loadGuestRawFromStorage() ?? createEmptyGuestRaw();
        persistGuestRaw({
          ...current,
          username: payload.username ?? current.username,
          userType: payload.userType !== undefined ? payload.userType : current.userType,
          age: payload.age !== undefined ? payload.age : current.age,
          ageGroup:
            payload.ageGroup ??
            (payload.age ? deriveAgeGroupFromAge(payload.age) : current.ageGroup),
          interests: payload.interests,
          skillLevel: payload.skillLevel,
          onboardingCompleted: true,
        });
        return;
      }
      const { userState: updated } = await api.saveOnboarding(payload);
      setUserState(updated);
    },
    [userState?.user.isGuest],
  );

  const updateProfile = useCallback(
    async (payload: {
      username?: string;
      userType?: UserType | null;
      age?: number | null;
      dateOfBirth?: string;
      ageGroup?: AgeGroup | null;
      interests?: CyberInterest[];
      skillLevel?: SkillLevel;
      leaderboardOptIn?: boolean;
    }) => {
      if (userState?.user.isGuest) {
        const current = loadGuestRawFromStorage() ?? createEmptyGuestRaw();
        const nextAge = payload.age !== undefined ? payload.age : (current.age ?? null);
        persistGuestRaw({
          ...current,
          username: payload.username ?? current.username,
          userType: payload.userType !== undefined ? payload.userType : current.userType,
          age: nextAge,
          ageGroup:
            payload.ageGroup !== undefined
              ? payload.ageGroup
              : typeof nextAge === 'number'
                ? deriveAgeGroupFromAge(nextAge)
                : current.ageGroup,
          interests: payload.interests ?? current.interests,
          skillLevel: payload.skillLevel ?? current.skillLevel,
          leaderboardOptIn:
            payload.leaderboardOptIn !== undefined
              ? payload.leaderboardOptIn
              : current.leaderboardOptIn,
        });
        return;
      }
      const { userState: updated } = await api.updateProfile(payload);
      setUserState(updated);
    },
    [userState?.user.isGuest],
  );

  const updateCharacter = useCallback(
    async (payload: {
      characterId?: string;
      outfitId?: string;
      backpackId?: string;
      accessoryId?: string;
      shoesId?: string;
    }) => {
      if (userState?.user.isGuest) {
        const current = loadGuestRawFromStorage() ?? createEmptyGuestRaw();
        const completedCount = current.sessions.filter((s) => s.completed).length;
        const unlocked = new Set(
          computeUnlockedCharacterItems(current.totalXp, current.badges, completedCount),
        );
        const byId = new Map(CHARACTER_GEAR_CATALOG.map((i) => [i.id, i]));
        for (const [slot, val] of [
          ['character', payload.characterId],
          ['outfit', payload.outfitId],
          ['backpack', payload.backpackId],
          ['accessory', payload.accessoryId],
          ['shoes', payload.shoesId],
        ] as const) {
          if (!val) continue;
          const item = byId.get(val);
          if (!item || item.slot !== slot) {
            throw new Error(`Invalid item for ${slot}.`);
          }
          if (!unlocked.has(val)) {
            throw new Error(`${item.name} is locked.`);
          }
        }
        const prevChar = current.character ?? DEFAULT_CHARACTER_CUSTOMIZATION;
        persistGuestRaw({
          ...current,
          character: {
            characterId: payload.characterId ?? prevChar.characterId,
            outfitId: payload.outfitId ?? prevChar.outfitId,
            backpackId: payload.backpackId ?? prevChar.backpackId,
            accessoryId: payload.accessoryId ?? prevChar.accessoryId,
            shoesId: payload.shoesId ?? prevChar.shoesId,
          },
        });
        return;
      }
      const { userState: updated } = await api.updateCharacter(payload);
      setUserState(updated);
    },
    [userState?.user.isGuest],
  );

  const submitGameSession = useCallback(
    async (payload: SubmitGamePayload): Promise<SubmitGameResult> => {
      if (userState?.user.isGuest) {
        const current = loadGuestRawFromStorage() ?? createEmptyGuestRaw();
        const prevBest = current.sessions
          .filter((s) => s.gameId === payload.gameId && s.completed)
          .reduce<number | null>(
            (max, s) => (max === null || s.accuracy > max ? s.accuracy : max),
            null,
          );
        const xpEarned = calculateSessionXp(
          {
            gameId: payload.gameId,
            difficulty: payload.difficulty,
            correctCount: payload.correctCount,
            bonusPoints: payload.bonusPoints,
            accuracy: payload.accuracy,
            completed: payload.completed,
          },
          prevBest,
        );
        const nowIso = new Date().toISOString();
        const dateKey = getLocalDateKey();
        const newSession: GameSessionRecord & { bonusPoints?: number } = {
          id: `guest-sess-${Date.now()}`,
          gameId: payload.gameId,
          difficulty: payload.difficulty,
          score: payload.score,
          maxScore: payload.maxScore,
          accuracy: payload.accuracy,
          correctCount: payload.correctCount,
          incorrectCount: payload.incorrectCount,
          xpEarned,
          bonusPoints: payload.bonusPoints,
          durationSeconds: payload.durationSeconds,
          completed: payload.completed,
          conceptsLearned: payload.conceptsLearned,
          areasToImprove: payload.areasToImprove,
          answers: payload.answers,
          createdAt: nowIso,
        };
        const updatedSessions = [newSession, ...current.sessions];
        const nextDates = current.activityDates.includes(dateKey)
          ? current.activityDates
          : [...current.activityDates, dateKey];

        const missionEval = evaluateDailyMissions(
          updatedSessions,
          dateKey,
          current.claimedMissions,
        );
        let missionXpAwarded = 0;
        const nextClaims = { ...current.claimedMissions };
        for (const mp of missionEval) {
          if (mp.completed && !nextClaims[mp.mission.id]) {
            nextClaims[mp.mission.id] = nowIso;
            missionXpAwarded += mp.mission.xpReward;
          }
        }
        const completedTodayCount = missionEval.filter((m) => m.completed).length;
        const weeklyEval = evaluateWeeklyChallenge(updatedSessions);
        const claimedWeeks = Array.isArray(current.claimedWeeklyKeys)
          ? [...current.claimedWeeklyKeys]
          : [];
        if (weeklyEval.completed && !claimedWeeks.includes(weeklyEval.weekKey)) {
          claimedWeeks.push(weeklyEval.weekKey);
          missionXpAwarded += weeklyEval.xpReward;
        }
        const newBadges = evaluateEarnedBadges(
          updatedSessions,
          current.badges,
          1,
          completedTodayCount,
        );
        const nextBadges = [
          ...current.badges,
          ...newBadges.map((badgeId) => ({ badgeId, unlockedAt: nowIso })),
        ];

        persistGuestRaw({
          ...current,
          sessions: updatedSessions,
          activityDates: nextDates,
          claimedMissions: nextClaims,
          claimedWeeklyKeys: claimedWeeks,
          badges: nextBadges,
          totalXp: current.totalXp + xpEarned + missionXpAwarded,
          activeDraft:
            current.activeDraft?.gameId === payload.gameId ? null : current.activeDraft,
        });

        return {
          session: newSession,
          newlyUnlockedBadges: newBadges,
          missionXpAwarded,
        };
      }

      const res = await api.submitSession(payload);
      setUserState(res.userState);
      return {
        session: res.session,
        newlyUnlockedBadges: res.newlyUnlockedBadges,
        missionXpAwarded: res.missionXpAwarded,
      };
    },
    [userState?.user.isGuest],
  );

  const saveActiveDraft = useCallback(
    async (draft: Omit<ActiveDraftGame, 'updatedAt'>) => {
      if (userState?.user.isGuest) {
        const current = loadGuestRawFromStorage() ?? createEmptyGuestRaw();
        persistGuestRaw({
          ...current,
          activeDraft: { ...draft, updatedAt: new Date().toISOString() },
        });
        return;
      }
      if (!userState) return;
      const { userState: updated } = await api.saveDraft(draft);
      setUserState(updated);
    },
    [userState],
  );

  const clearActiveDraft = useCallback(async () => {
    if (userState?.user.isGuest) {
      const current = loadGuestRawFromStorage() ?? createEmptyGuestRaw();
      persistGuestRaw({ ...current, activeDraft: null });
      return;
    }
    if (!userState) return;
    const { userState: updated } = await api.clearDraft();
    setUserState(updated);
  }, [userState]);

  const resetProgress = useCallback(async () => {
    if (userState?.user.isGuest) {
      const current = loadGuestRawFromStorage() ?? createEmptyGuestRaw();
      persistGuestRaw({
        ...createEmptyGuestRaw(),
        username: current.username,
        ageGroup: current.ageGroup,
        interests: current.interests,
        skillLevel: current.skillLevel,
        onboardingCompleted: current.onboardingCompleted,
      });
      return;
    }
    const { userState: updated } = await api.resetProgress();
    setUserState(updated);
  }, [userState?.user.isGuest]);

  const logout = useCallback(async () => {
    if (userState?.user.isGuest) {
      sessionStorage.removeItem(GUEST_STORAGE_KEY);
      setUserState(null);
      return;
    }
    await api.logout();
    setUserState(null);
  }, [userState?.user.isGuest]);

  const deleteAccount = useCallback(async () => {
    if (userState?.user.isGuest) {
      sessionStorage.removeItem(GUEST_STORAGE_KEY);
      setUserState(null);
      return;
    }
    await api.deleteAccount();
    setUserState(null);
  }, [userState?.user.isGuest]);

  return (
    <AppContext.Provider
      value={{
        userState,
        loadingAuth,
        splashDone,
        pendingUserType,
        setPendingUserType,
        markSplashDone,
        startGuestMode,
        getGuestMigrationPayload,
        clearGuestStorage,
        setAuthenticatedState,
        refreshUserState,
        saveProfileSetup,
        saveOnboarding,
        updateProfile,
        updateCharacter,
        submitGameSession,
        saveActiveDraft,
        clearActiveDraft,
        resetProgress,
        logout,
        deleteAccount,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
