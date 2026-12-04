import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import {
  calculateSessionXp,
  CHARACTER_GEAR_CATALOG,
  computeCategoryPerformance,
  computeCyberSafetyScore,
  computeLevelInfo,
  computeUnlockedCharacterItems,
  DEFAULT_CHARACTER_CUSTOMIZATION,
  evaluateDailyMissions,
  evaluateEarnedBadges,
  evaluateWeeklyChallenge,
  getLocalDateKey,
  SAMPLE_LEADERBOARD_PROFILES,
} from '../../shared/progression.ts';
import type {
  ActiveDraftGame,
  AgeGroup,
  AnswerRecord,
  BadgeId,
  CharacterCustomizationState,
  CyberInterest,
  GameId,
  GameSessionRecord,
  LeaderboardEntry,
  SkillLevel,
  UnlockedBadge,
  UserProfile,
  UserStatePayload,
  UserType,
} from '../../shared/types.ts';

interface UserRow {
  id: string;
  email: string | null;
  phone: string | null;
  google_sub: string | null;
  username: string;
  password_hash: string | null;
  auth_provider: 'email' | 'google' | 'mobile';
  user_type: UserType | null;
  age: number | null;
  age_group: AgeGroup | null;
  onboarding_completed: number;
  interests_json: string;
  skill_level: SkillLevel;
  total_xp: number;
  current_streak: number;
  last_active_date: string | null;
  leaderboard_opt_in: number;
  created_at: string;
  updated_at: string;
}

interface SessionRow {
  id: string;
  user_id: string;
  game_id: GameId;
  difficulty: SkillLevel;
  score: number;
  max_score: number;
  accuracy: number;
  correct_count: number;
  incorrect_count: number;
  xp_earned: number;
  duration_seconds: number;
  completed: number;
  concepts_json: string;
  improve_json: string;
  answers_json: string;
  created_at: string;
}

function parseJsonArray<T>(raw: string, fallback: T[] = []): T[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : fallback;
  } catch {
    return fallback;
  }
}

export function computeConsecutiveStreak(dateKeys: string[], referenceDate: string): number {
  if (dateKeys.length === 0) return 0;
  const dateSet = new Set(dateKeys);

  const shiftDate = (dateStr: string, deltaDays: number): string => {
    const [y, m, d] = dateStr.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
    return dt.toISOString().slice(0, 10);
  };

  let cursor = referenceDate;
  if (!dateSet.has(cursor)) {
    const yesterday = shiftDate(referenceDate, -1);
    if (!dateSet.has(yesterday)) {
      return 0;
    }
    cursor = yesterday;
  }

  let streak = 0;
  while (dateSet.has(cursor)) {
    streak += 1;
    cursor = shiftDate(cursor, -1);
  }
  return streak;
}

export function getUserSessions(db: DatabaseSync, userId: string): GameSessionRecord[] {
  const rows = db
    .prepare('SELECT * FROM game_sessions WHERE user_id = ? ORDER BY created_at DESC')
    .all(userId) as unknown as SessionRow[];

  return rows.map((row) => ({
    id: row.id,
    gameId: row.game_id,
    difficulty: row.difficulty,
    score: row.score,
    maxScore: row.max_score,
    accuracy: row.accuracy,
    correctCount: row.correct_count,
    incorrectCount: row.incorrect_count,
    xpEarned: row.xp_earned,
    durationSeconds: row.duration_seconds,
    completed: row.completed === 1,
    conceptsLearned: parseJsonArray<string>(row.concepts_json),
    areasToImprove: parseJsonArray<string>(row.improve_json),
    answers: parseJsonArray<AnswerRecord>(row.answers_json),
    createdAt: row.created_at,
  }));
}

export function buildUserState(db: DatabaseSync, userId: string): UserStatePayload | null {
  const userRow = db
    .prepare('SELECT * FROM users WHERE id = ?')
    .get(userId) as unknown as UserRow | undefined;

  if (!userRow) return null;

  const sessions = getUserSessions(db, userId);

  const badgeRows = db
    .prepare('SELECT badge_id, unlocked_at FROM user_badges WHERE user_id = ? ORDER BY unlocked_at DESC')
    .all(userId) as Array<{ badge_id: BadgeId; unlocked_at: string }>;

  const badges: UnlockedBadge[] = badgeRows.map((b) => ({
    badgeId: b.badge_id,
    unlockedAt: b.unlocked_at,
  }));

  const activityRows = db
    .prepare('SELECT date_key FROM activity_days WHERE user_id = ? ORDER BY date_key ASC')
    .all(userId) as Array<{ date_key: string }>;
  const activityDates = activityRows.map((r) => r.date_key);

  const todayKey = getLocalDateKey();
  const streak = computeConsecutiveStreak(activityDates, todayKey);
  if (streak !== userRow.current_streak) {
    db.prepare('UPDATE users SET current_streak = ? WHERE id = ?').run(streak, userId);
  }

  const claimRows = db
    .prepare('SELECT mission_id, claimed_at FROM daily_mission_claims WHERE user_id = ? AND mission_date = ?')
    .all(userId, todayKey) as Array<{ mission_id: string; claimed_at: string }>;
  const claimedMap: Record<string, string> = {};
  for (const row of claimRows) {
    claimedMap[row.mission_id] = row.claimed_at;
  }

  const dailyMissions = evaluateDailyMissions(sessions, todayKey, claimedMap);
  const weeklyChallenge = evaluateWeeklyChallenge(sessions);
  const categoryPerformance = computeCategoryPerformance(sessions);
  const cyberSafety = computeCyberSafetyScore(sessions, streak);
  const level = computeLevelInfo(userRow.total_xp);

  const completedGamesCount = sessions.filter((s) => s.completed).length;
  const unlockedItemIds = computeUnlockedCharacterItems(
    userRow.total_xp,
    badges,
    completedGamesCount,
  );
  const unlockedSet = new Set(unlockedItemIds);

  const charRow = db
    .prepare('SELECT * FROM character_customization WHERE user_id = ?')
    .get(userId) as
    | {
        character_id: string;
        outfit_id: string;
        backpack_id: string;
        accessory_id: string;
        shoes_id: string;
      }
    | undefined;

  const pickUnlocked = (candidate: string | undefined, fallback: string) =>
    candidate && unlockedSet.has(candidate) ? candidate : fallback;

  const character: CharacterCustomizationState = {
    characterId: pickUnlocked(charRow?.character_id, DEFAULT_CHARACTER_CUSTOMIZATION.characterId),
    outfitId: pickUnlocked(charRow?.outfit_id, DEFAULT_CHARACTER_CUSTOMIZATION.outfitId),
    backpackId: pickUnlocked(charRow?.backpack_id, DEFAULT_CHARACTER_CUSTOMIZATION.backpackId),
    accessoryId: pickUnlocked(charRow?.accessory_id, DEFAULT_CHARACTER_CUSTOMIZATION.accessoryId),
    shoesId: pickUnlocked(charRow?.shoes_id, DEFAULT_CHARACTER_CUSTOMIZATION.shoesId),
    unlockedItemIds,
  };

  const draftRow = db
    .prepare('SELECT * FROM active_drafts WHERE user_id = ?')
    .get(userId) as
    | {
        game_id: GameId;
        difficulty: SkillLevel;
        current_step: number;
        total_steps: number;
        current_score: number;
        updated_at: string;
      }
    | undefined;

  const activeDraft: ActiveDraftGame | null = draftRow
    ? {
        gameId: draftRow.game_id,
        difficulty: draftRow.difficulty,
        currentStep: draftRow.current_step,
        totalSteps: draftRow.total_steps,
        currentScore: draftRow.current_score,
        updatedAt: draftRow.updated_at,
      }
    : null;

  const hasValidName =
    typeof userRow.username === 'string' && userRow.username.trim().length >= 2;
  const hasValidAge =
    typeof userRow.age === 'number' && userRow.age >= 5 && userRow.age <= 120;
  const hasValidType =
    userRow.user_type === 'student' ||
    userRow.user_type === 'staff' ||
    userRow.user_type === 'general_public';

  const user: UserProfile = {
    id: userRow.id,
    email: userRow.email ?? null,
    phone: userRow.phone ?? null,
    username: userRow.username,
    authProvider: userRow.auth_provider,
    isGuest: false,
    userType: hasValidType ? userRow.user_type : null,
    age: hasValidAge ? userRow.age : null,
    ageGroup: userRow.age_group,
    profileCompleted: Boolean(hasValidName && hasValidAge && hasValidType),
    onboardingCompleted: userRow.onboarding_completed === 1,
    interests: parseJsonArray<CyberInterest>(userRow.interests_json),
    skillLevel: userRow.skill_level,
    totalXp: userRow.total_xp,
    currentStreak: streak,
    lastActiveDate: userRow.last_active_date,
    leaderboardOptIn: userRow.leaderboard_opt_in === 1,
    createdAt: userRow.created_at,
    updatedAt: userRow.updated_at || userRow.created_at,
  };

  return {
    user,
    level,
    cyberSafety,
    badges,
    sessions,
    categoryPerformance,
    dailyMissions,
    weeklyChallenge,
    character,
    activityDates,
    activeDraft,
  };
}

export interface RecordSessionInput {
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
  createdAt?: string;
}

export function recordGameSession(
  db: DatabaseSync,
  userId: string,
  input: RecordSessionInput,
): {
  session: GameSessionRecord;
  newlyUnlockedBadges: BadgeId[];
  missionXpAwarded: number;
  userState: UserStatePayload;
} {
  const existingSessions = getUserSessions(db, userId);
  const previousForGame = existingSessions.filter((s) => s.gameId === input.gameId && s.completed);
  const previousBestAccuracy =
    previousForGame.length > 0 ? Math.max(...previousForGame.map((s) => s.accuracy)) : null;

  const sessionXp = calculateSessionXp(
    {
      gameId: input.gameId,
      difficulty: input.difficulty,
      correctCount: input.correctCount,
      bonusPoints: input.bonusPoints,
      accuracy: input.accuracy,
      completed: input.completed,
    },
    previousBestAccuracy,
  );

  const nowIso = input.createdAt ?? new Date().toISOString();
  const dateKey = nowIso.slice(0, 10);
  const sessionId = crypto.randomUUID();

  db.prepare(
    `INSERT INTO game_sessions (
      id, user_id, game_id, difficulty, score, max_score, accuracy,
      correct_count, incorrect_count, xp_earned, duration_seconds,
      completed, concepts_json, improve_json, answers_json, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    sessionId,
    userId,
    input.gameId,
    input.difficulty,
    input.score,
    input.maxScore,
    input.accuracy,
    input.correctCount,
    input.incorrectCount,
    sessionXp,
    input.durationSeconds,
    input.completed ? 1 : 0,
    JSON.stringify(input.conceptsLearned),
    JSON.stringify(input.areasToImprove),
    JSON.stringify(input.answers),
    nowIso,
  );

  // Record activity day and clear matching draft
  db.prepare('INSERT OR IGNORE INTO activity_days (user_id, date_key) VALUES (?, ?)').run(
    userId,
    dateKey,
  );
  db.prepare('DELETE FROM active_drafts WHERE user_id = ? AND game_id = ?').run(
    userId,
    input.gameId,
  );

  const updatedSessions = getUserSessions(db, userId);
  const activityRows = db
    .prepare('SELECT date_key FROM activity_days WHERE user_id = ?')
    .all(userId) as Array<{ date_key: string }>;
  const streak = computeConsecutiveStreak(
    activityRows.map((r) => r.date_key),
    getLocalDateKey(),
  );

  // Evaluate daily missions for the session date
  const todayKey = getLocalDateKey();
  const claimRows = db
    .prepare('SELECT mission_id, claimed_at FROM daily_mission_claims WHERE user_id = ? AND mission_date = ?')
    .all(userId, todayKey) as Array<{ mission_id: string; claimed_at: string }>;
  const claimedMap: Record<string, string> = {};
  for (const row of claimRows) {
    claimedMap[row.mission_id] = row.claimed_at;
  }

  const missionProgress = evaluateDailyMissions(updatedSessions, todayKey, claimedMap);
  let missionXpAwarded = 0;
  for (const mp of missionProgress) {
    if (mp.completed && !claimedMap[mp.mission.id]) {
      db.prepare(
        'INSERT OR IGNORE INTO daily_mission_claims (user_id, mission_date, mission_id, xp_awarded, claimed_at) VALUES (?, ?, ?, ?, ?)',
      ).run(userId, todayKey, mp.mission.id, mp.mission.xpReward, nowIso);
      missionXpAwarded += mp.mission.xpReward;
    }
  }

  const completedTodayCount = missionProgress.filter((m) => m.completed).length;

  // Evaluate weekly challenge claim
  const weeklyEval = evaluateWeeklyChallenge(updatedSessions);
  if (weeklyEval.completed) {
    const existingWeekly = db
      .prepare('SELECT mission_id FROM weekly_mission_claims WHERE user_id = ? AND week_key = ? AND mission_id = ?')
      .get(userId, weeklyEval.weekKey, weeklyEval.id);
    if (!existingWeekly) {
      db.prepare(
        'INSERT OR IGNORE INTO weekly_mission_claims (user_id, week_key, mission_id, xp_awarded, claimed_at) VALUES (?, ?, ?, ?, ?)',
      ).run(userId, weeklyEval.weekKey, weeklyEval.id, weeklyEval.xpReward, nowIso);
      missionXpAwarded += weeklyEval.xpReward;
    }
  }

  // Evaluate newly earned badges
  const existingBadgeRows = db
    .prepare('SELECT badge_id, unlocked_at FROM user_badges WHERE user_id = ?')
    .all(userId) as Array<{ badge_id: BadgeId; unlocked_at: string }>;
  const existingBadges: UnlockedBadge[] = existingBadgeRows.map((b) => ({
    badgeId: b.badge_id,
    unlockedAt: b.unlocked_at,
  }));

  const newlyUnlockedBadges = evaluateEarnedBadges(
    updatedSessions,
    existingBadges,
    streak,
    completedTodayCount,
  );

  for (const badgeId of newlyUnlockedBadges) {
    db.prepare('INSERT OR IGNORE INTO user_badges (user_id, badge_id, unlocked_at) VALUES (?, ?, ?)').run(
      userId,
      badgeId,
      nowIso,
    );
  }

  db.prepare(
    'UPDATE users SET total_xp = total_xp + ?, current_streak = ?, last_active_date = ? WHERE id = ?',
  ).run(sessionXp + missionXpAwarded, streak, dateKey, userId);

  const userState = buildUserState(db, userId)!;
  const createdSession = userState.sessions.find((s) => s.id === sessionId)!;

  return {
    session: createdSession,
    newlyUnlockedBadges,
    missionXpAwarded,
    userState,
  };
}

export function buildLeaderboard(
  db: DatabaseSync,
  currentUserId?: string | null,
): LeaderboardEntry[] {
  const rows = db
    .prepare(
      'SELECT id, username, total_xp, current_streak FROM users WHERE leaderboard_opt_in = 1 ORDER BY total_xp DESC LIMIT 50',
    )
    .all() as Array<{ id: string; username: string; total_xp: number; current_streak: number }>;

  const realEntries: Array<Omit<LeaderboardEntry, 'rank'>> = rows.map((row) => {
    const sessions = getUserSessions(db, row.id);
    const safety = computeCyberSafetyScore(sessions, row.current_streak);
    const lvl = computeLevelInfo(row.total_xp);
    return {
      username: row.username,
      levelTitle: lvl.title,
      totalXp: row.total_xp,
      cyberSafetyScore: safety.overallScore,
      isSample: false,
      isCurrentUser: currentUserId === row.id,
    };
  });

  const sampleEntries: Array<Omit<LeaderboardEntry, 'rank'>> = SAMPLE_LEADERBOARD_PROFILES.map(
    (sample) => ({
      username: sample.username,
      levelTitle: computeLevelInfo(sample.totalXp).title,
      totalXp: sample.totalXp,
      cyberSafetyScore: sample.cyberSafetyScore,
      isSample: true,
      isCurrentUser: false,
    }),
  );

  const merged = [...realEntries, ...sampleEntries].sort((a, b) => {
    if (b.totalXp !== a.totalXp) return b.totalXp - a.totalXp;
    return b.cyberSafetyScore - a.cyberSafetyScore;
  });

  return merged.map((entry, idx) => ({
    ...entry,
    rank: idx + 1,
  }));
}

export function updateCharacterCustomization(
  db: DatabaseSync,
  userId: string,
  selection: Partial<Omit<CharacterCustomizationState, 'unlockedItemIds'>>,
): { error?: string; status?: number; userState?: UserStatePayload } {
  const currentState = buildUserState(db, userId);
  if (!currentState) {
    return { error: 'User not found.', status: 404 };
  }

  const unlockedSet = new Set(currentState.character.unlockedItemIds);
  const catalogById = new Map(CHARACTER_GEAR_CATALOG.map((item) => [item.id, item]));

  const checks: Array<{
    slot: 'character' | 'outfit' | 'backpack' | 'accessory' | 'shoes';
    val: string | undefined;
  }> = [
    { slot: 'character', val: selection.characterId },
    { slot: 'outfit', val: selection.outfitId },
    { slot: 'backpack', val: selection.backpackId },
    { slot: 'accessory', val: selection.accessoryId },
    { slot: 'shoes', val: selection.shoesId },
  ];

  for (const check of checks) {
    if (!check.val) continue;
    const def = catalogById.get(check.val);
    if (!def || def.slot !== check.slot) {
      return { error: `Invalid item selection for ${check.slot}.`, status: 400 };
    }
    if (!unlockedSet.has(check.val)) {
      return { error: `Item ${def.name} is still locked. Earn XP or badges to unlock it.`, status: 403 };
    }
  }

  const nextCharId = selection.characterId ?? currentState.character.characterId;
  const nextOutfitId = selection.outfitId ?? currentState.character.outfitId;
  const nextBackpackId = selection.backpackId ?? currentState.character.backpackId;
  const nextAccId = selection.accessoryId ?? currentState.character.accessoryId;
  const nextShoesId = selection.shoesId ?? currentState.character.shoesId;

  db.prepare(
    `INSERT OR REPLACE INTO character_customization (
      user_id, character_id, outfit_id, backpack_id, accessory_id, shoes_id, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    userId,
    nextCharId,
    nextOutfitId,
    nextBackpackId,
    nextAccId,
    nextShoesId,
    new Date().toISOString(),
  );

  return { userState: buildUserState(db, userId)! };
}
