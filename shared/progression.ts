import type {
  AgeGroup,
  BadgeDefinition,
  BadgeId,
  CategoryPerformance,
  CharacterCustomizationState,
  CharacterItemDefinition,
  CyberInterest,
  CyberSafetyBreakdown,
  DailyMissionDefinition,
  DailyMissionProgress,
  GameDefinition,
  GameId,
  GameSessionRecord,
  LevelInfo,
  SkillLevel,
  UnlockedBadge,
  UserType,
  WeeklyChallengeProgress,
} from './types.ts';

export interface UserTypeDefinition {
  id: UserType;
  label: string;
  summary: string;
  personalizationNote: string;
  priorityOrder: GameId[];
  defaultInterests: CyberInterest[];
}

export const VALID_USER_TYPES: UserType[] = ['student', 'staff', 'general_public'];

export const USER_TYPE_CATALOG: UserTypeDefinition[] = [
  {
    id: 'student',
    label: 'Student',
    summary: 'For school and college students.',
    personalizationNote: 'Student-focused phishing checks, campus Wi-Fi safety, scholarship scams, and social privacy scenarios.',
    priorityOrder: [
      'scam-spotter',
      'privacy-protector',
      'password-forge',
      'wifi-detective',
      'lost-device-mission',
      'cyber-detective',
    ],
    defaultInterests: ['Phishing and suspicious messages', 'Social media privacy', 'Password security'],
  },
  {
    id: 'staff',
    label: 'Staff',
    summary: 'For teachers, faculty, and institutional staff.',
    personalizationNote: 'Staff-focused workplace email forensics, institutional credential hygiene, travel Wi-Fi, and incident triage.',
    priorityOrder: [
      'cyber-detective',
      'scam-spotter',
      'password-forge',
      'wifi-detective',
      'lost-device-mission',
      'privacy-protector',
    ],
    defaultInterests: ['Phishing and suspicious messages', 'Password security', 'Device security'],
  },
  {
    id: 'general_public',
    label: 'General Public',
    summary: 'For people who want to learn everyday cybersecurity and online safety.',
    personalizationNote: 'Everyday digital banking scams, public cafe Wi-Fi safety, social account lock-down, and lost phone protection.',
    priorityOrder: [
      'scam-spotter',
      'wifi-detective',
      'privacy-protector',
      'lost-device-mission',
      'password-forge',
      'cyber-detective',
    ],
    defaultInterests: ['Online scams', 'Public Wi-Fi safety', 'Device security'],
  },
];

export interface CountryDialOption {
  code: string;
  country: string;
  shortLabel: string;
  minDigits: number;
  maxDigits: number;
}

export const COUNTRY_CODES: CountryDialOption[] = [
  { code: '+91', country: 'India (+91)', shortLabel: 'IN +91', minDigits: 10, maxDigits: 10 },
  { code: '+1', country: 'United States / Canada (+1)', shortLabel: 'US +1', minDigits: 10, maxDigits: 10 },
  { code: '+44', country: 'United Kingdom (+44)', shortLabel: 'UK +44', minDigits: 10, maxDigits: 11 },
  { code: '+61', country: 'Australia (+61)', shortLabel: 'AU +61', minDigits: 9, maxDigits: 9 },
  { code: '+65', country: 'Singapore (+65)', shortLabel: 'SG +65', minDigits: 8, maxDigits: 8 },
  { code: '+971', country: 'United Arab Emirates (+971)', shortLabel: 'AE +971', minDigits: 9, maxDigits: 9 },
];

export function deriveAgeGroupFromAge(age: number): AgeGroup {
  if (age < 13) return 'Under 13';
  if (age <= 17) return '13-17';
  if (age <= 24) return '18-24';
  if (age <= 44) return '25-44';
  return '45+';
}

export function validateAgeValue(age: number): {
  valid: boolean;
  age: number | null;
  error?: string;
} {
  if (!Number.isFinite(age) || !Number.isInteger(age)) {
    return { valid: false, age: null, error: 'Please select or enter a valid whole-number age.' };
  }
  if (age < 5 || age > 120) {
    return {
      valid: false,
      age: null,
      error: 'Age must be between 5 and 120 years.',
    };
  }
  return { valid: true, age };
}

export function calculateAgeFromDob(
  dobIso: string,
  now: Date = new Date(),
): { valid: boolean; age: number | null; error?: string } {
  const trimmed = dobIso.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) {
    return { valid: false, age: null, error: 'Enter a valid date of birth (YYYY-MM-DD).' };
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day
  ) {
    return { valid: false, age: null, error: 'The selected date of birth does not exist.' };
  }

  const todayUtc = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
  if (probe.getTime() > todayUtc.getTime()) {
    return { valid: false, age: null, error: 'Date of birth cannot be in the future.' };
  }

  let age = todayUtc.getUTCFullYear() - year;
  const monthDiff = todayUtc.getUTCMonth() - (month - 1);
  if (monthDiff < 0 || (monthDiff === 0 && todayUtc.getUTCDate() < day)) {
    age -= 1;
  }

  return validateAgeValue(age);
}

export function getAgeGuidanceNote(age: number | null): string {
  if (age === null) {
    return 'Explanations adapt as you progress through real-world safety missions.';
  }
  if (age < 13) {
    return 'Age-appropriate guidance active: clear examples with private-by-default profile protection.';
  }
  if (age <= 17) {
    return 'Teen safety examples active: social accounts, gaming scams, and study device protection.';
  }
  if (age <= 24) {
    return 'Young adult focus active: campus networks, UPI/payment links, and career portal defense.';
  }
  return 'Practical real-world safety explanations enabled without restricting challenge difficulty.';
}

export function getUserTypeLabel(userType: UserType | null): string {
  return USER_TYPE_CATALOG.find((item) => item.id === userType)?.label ?? 'Learner';
}

export function getUserTypeScenarioTip(
  gameId: GameId,
  userType: UserType | null,
  age: number | null,
): string {
  if (userType === 'student') {
    const studentTips: Record<GameId, string> = {
      'scam-spotter': 'Student Focus: Spot fake scholarship grants and urgent university portal resets.',
      'password-forge': 'Student Focus: Keep college, exam, and gaming logins completely separate.',
      'wifi-detective': 'Student Focus: Verify campus and library hotspots before entering SSO logins.',
      'privacy-protector': 'Student Focus: Lock down dorm tags, student ID photos, and classmate DMs.',
      'lost-device-mission': 'Student Focus: Secure a misplaced laptop or phone on campus immediately.',
      'cyber-detective': 'Student Focus: Connect clues across student email, campus Wi-Fi, and shared accounts.',
    };
    return studentTips[gameId];
  }
  if (userType === 'staff') {
    const staffTips: Record<GameId, string> = {
      'scam-spotter': 'Staff Focus: Flag spoofed faculty payroll, IT helpdesk, and invoice attachments.',
      'password-forge': 'Staff Focus: Guard gradebook, HR, and administrative portals with phishing-resistant MFA.',
      'wifi-detective': 'Staff Focus: Avoid rogue conference, airport, and hotel access points while traveling.',
      'privacy-protector': 'Staff Focus: Prevent staff badge leaks and workspace metadata oversharing.',
      'lost-device-mission': 'Staff Focus: Remotely wipe work-synced tablets and revoke institutional tokens.',
      'cyber-detective': 'Staff Focus: Trace multi-stage organizational credential and network compromises.',
    };
    return staffTips[gameId];
  }
  if (age !== null && age < 18) {
    return 'Youth Safety Example: Recognize red flags in everyday apps, chats, and games safely.';
  }
  return 'Everyday Focus: Real-world scams, digital payments, home/cafe Wi-Fi, and personal privacy.';
}

export const GAME_CATALOG: GameDefinition[] = [
  {
    id: 'scam-spotter',
    title: 'Scam Spotter',
    category: 'Fraud and Phishing Detection',
    interestTag: 'Phishing and suspicious messages',
    shortDescription:
      'Inspect incoming emails, SMS alerts, and chat messages to classify risk and pinpoint forensic warning signs before the timer runs out.',
    estimatedMinutes: 5,
    baseDifficulty: 'Beginner',
    interactionStyle: 'Communications Forensics Client',
    concepts: [
      'Sender domain inspection',
      'Urgency and fear manipulation',
      'Link destination verification',
      'Credential and OTP protection',
    ],
    accentColor: 'cyan',
    challengeCount: 6,
  },
  {
    id: 'password-forge',
    title: 'Password Forge',
    category: 'Password Security',
    interestTag: 'Password security',
    shortDescription:
      'Build resilient passphrases in a simulated lab, compare credential entropy, select secure vault storage, and respond to exposed accounts.',
    estimatedMinutes: 5,
    baseDifficulty: 'Beginner',
    interactionStyle: 'Cryptanalysis Bench & Vault Simulator',
    concepts: [
      'Passphrase length over complexity tricks',
      'Unique credentials per account',
      'Password manager safety',
      'Multi-factor authentication strength',
    ],
    accentColor: 'emerald',
    challengeCount: 5,
  },
  {
    id: 'wifi-detective',
    title: 'Wi-Fi Detective',
    category: 'Public Wi-Fi Safety',
    interestTag: 'Public Wi-Fi safety',
    shortDescription:
      'Scan networks in airports, cafes, and transit hubs to avoid rogue hotspots, fake login portals, malicious certificates, and auto-connect traps.',
    estimatedMinutes: 5,
    baseDifficulty: 'Intermediate',
    interactionStyle: 'Spatial Network Radar & OS Guard',
    concepts: [
      'Evil twin network identification',
      'Captive portal credential traps',
      'Unknown root certificate risks',
      'Mobile hotspot fallback for sensitive tasks',
    ],
    accentColor: 'amber',
    challengeCount: 6,
  },
  {
    id: 'privacy-protector',
    title: 'Privacy Protector',
    category: 'Unsafe Sharing and Social Media Privacy',
    interestTag: 'Social media privacy',
    shortDescription:
      'Triage risky posts, boarding pass leaks, and stranger DMs, then lock down an exposed social media profile using live privacy controls.',
    estimatedMinutes: 6,
    baseDifficulty: 'Beginner',
    interactionStyle: 'Social Feed Triage & Profile Hardener',
    concepts: [
      'Boarding pass and barcode metadata leaks',
      'Live location oversharing risks',
      'Social engineering via DM requests',
      'Profile audience and search controls',
    ],
    accentColor: 'cyan',
    challengeCount: 6,
  },
  {
    id: 'lost-device-mission',
    title: 'Lost Device Mission',
    category: 'Lost Device Security',
    interestTag: 'Device security',
    shortDescription:
      'Navigate a branching recovery simulation when a smartphone goes missing in public without compromising your accounts or personal safety.',
    estimatedMinutes: 6,
    baseDifficulty: 'Intermediate',
    interactionStyle: 'Branching Incident Response Console',
    concepts: [
      'Remote locate and Lost Mode',
      'Session revocation and password rotation',
      'Carrier SIM protection',
      'Safe non-confrontational recovery steps',
    ],
    accentColor: 'amber',
    challengeCount: 6,
  },
  {
    id: 'cyber-detective',
    title: 'Cyber Detective',
    category: 'Mixed Cybersecurity Challenges',
    interestTag: 'Online scams',
    shortDescription:
      'Investigate a multi-stage security incident across phishing headers, access logs, rogue Wi-Fi, social leaks, and a missing tablet.',
    estimatedMinutes: 8,
    baseDifficulty: 'Advanced',
    interactionStyle: 'Multi-Stage Case File & Evidence Board',
    concepts: [
      'Cross-channel incident correlation',
      'Email header and SPF inspection',
      'Network and account log analysis',
      'Coordinated containment reporting',
    ],
    accentColor: 'emerald',
    challengeCount: 5,
  },
];

export const BADGE_CATALOG: BadgeDefinition[] = [
  {
    id: 'phishing-pro',
    name: 'Phishing Pro',
    description: 'Identified fraudulent alerts and subtle spear-phishing indicators.',
    criteria: 'Complete Scam Spotter with at least 80% accuracy.',
    accentColor: 'cyan',
  },
  {
    id: 'password-master',
    name: 'Password Master',
    description: 'Built resilient credentials and selected strong multi-factor protection.',
    criteria: 'Complete Password Forge with at least 80% accuracy.',
    accentColor: 'emerald',
  },
  {
    id: 'wifi-watcher',
    name: 'Wi-Fi Watcher',
    description: 'Avoided rogue public access points, fake portals, and unsafe certificates.',
    criteria: 'Complete Wi-Fi Detective with at least 80% accuracy.',
    accentColor: 'amber',
  },
  {
    id: 'privacy-protector',
    name: 'Privacy Protector',
    description: 'Prevented oversharing leaks and hardened social media privacy controls.',
    criteria: 'Complete Privacy Protector with at least 80% accuracy.',
    accentColor: 'cyan',
  },
  {
    id: 'device-defender',
    name: 'Device Defender',
    description: 'Executed a calm, methodical recovery plan for a missing device.',
    criteria: 'Complete Lost Device Mission with at least 80% accuracy.',
    accentColor: 'amber',
  },
  {
    id: 'cyber-detective',
    name: 'Cyber Detective',
    description: 'Connected clues across all five security domains to close the breach case.',
    criteria: 'Complete Cyber Detective with at least 80% accuracy.',
    accentColor: 'emerald',
  },
  {
    id: 'perfect-score',
    name: 'Perfect Score',
    description: 'Finished an entire simulation without a single unsafe decision.',
    criteria: 'Achieve 100% accuracy in any mini-game.',
    accentColor: 'cyan',
  },
  {
    id: 'daily-streak',
    name: 'Daily Streak',
    description: 'Practiced cyber-safety skills consistently across multiple days.',
    criteria: 'Reach a 3-day activity streak or finish all 3 daily missions in one day.',
    accentColor: 'emerald',
  },
];

export const LEVEL_THRESHOLDS: Array<{ levelNumber: number; title: string; minXp: number }> = [
  { levelNumber: 1, title: 'Cyber Rookie', minXp: 0 },
  { levelNumber: 2, title: 'Scam Scout', minXp: 250 },
  { levelNumber: 3, title: 'Digital Defender', minXp: 600 },
  { levelNumber: 4, title: 'Cyber Guardian', minXp: 1200 },
  { levelNumber: 5, title: 'Security Expert', minXp: 2000 },
];

export function computeLevelInfo(totalXp: number): LevelInfo {
  let current = LEVEL_THRESHOLDS[0];
  let next: (typeof LEVEL_THRESHOLDS)[number] | null = LEVEL_THRESHOLDS[1];

  for (let i = 0; i < LEVEL_THRESHOLDS.length; i += 1) {
    if (totalXp >= LEVEL_THRESHOLDS[i].minXp) {
      current = LEVEL_THRESHOLDS[i];
      next = LEVEL_THRESHOLDS[i + 1] ?? null;
    }
  }

  if (!next) {
    return {
      levelNumber: current.levelNumber,
      title: current.title,
      minXp: current.minXp,
      nextLevelXp: null,
      progressPercent: 100,
    };
  }

  const span = next.minXp - current.minXp;
  const gained = Math.max(0, totalXp - current.minXp);
  const progressPercent = Math.min(100, Math.round((gained / span) * 100));

  return {
    levelNumber: current.levelNumber,
    title: current.title,
    minXp: current.minXp,
    nextLevelXp: next.minXp,
    progressPercent,
  };
}

export const DAILY_MISSION_POOL: DailyMissionDefinition[] = [
  {
    id: 'mission-scam-3',
    title: 'Spot Three Risky Messages',
    description: 'Make 3 correct classification decisions in Scam Spotter.',
    category: 'Fraud and Phishing Detection',
    targetGameId: 'scam-spotter',
    metric: 'correct_answers',
    targetCount: 3,
    xpReward: 60,
  },
  {
    id: 'mission-password-1',
    title: 'Forge Resilient Credentials',
    description: 'Complete one Password Forge simulation.',
    category: 'Password Security',
    targetGameId: 'password-forge',
    metric: 'sessions',
    targetCount: 1,
    xpReward: 70,
  },
  {
    id: 'mission-wifi-1',
    title: 'Secure Public Connectivity',
    description: 'Finish one Wi-Fi Detective mission.',
    category: 'Public Wi-Fi Safety',
    targetGameId: 'wifi-detective',
    metric: 'sessions',
    targetCount: 1,
    xpReward: 75,
  },
  {
    id: 'mission-privacy-1',
    title: 'Audit Social Exposure',
    description: 'Complete one Privacy Protector challenge set.',
    category: 'Social Media Privacy',
    targetGameId: 'privacy-protector',
    metric: 'sessions',
    targetCount: 1,
    xpReward: 70,
  },
  {
    id: 'mission-device-1',
    title: 'Contain a Missing Device',
    description: 'Complete Lost Device Mission to practice incident response.',
    category: 'Device Security',
    targetGameId: 'lost-device-mission',
    metric: 'sessions',
    targetCount: 1,
    xpReward: 80,
  },
  {
    id: 'mission-detective-1',
    title: 'Close a Mixed Case File',
    description: 'Complete one Cyber Detective investigation.',
    category: 'Mixed Cybersecurity Challenges',
    targetGameId: 'cyber-detective',
    metric: 'sessions',
    targetCount: 1,
    xpReward: 100,
  },
  {
    id: 'mission-accuracy-80',
    title: 'Precision Defense',
    description: 'Finish any mini-game with at least 80% accuracy.',
    category: 'Overall Mastery',
    targetGameId: 'any',
    metric: 'high_accuracy',
    targetCount: 1,
    xpReward: 85,
  },
];

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function selectDailyMissions(dateKey: string): DailyMissionDefinition[] {
  // Deterministic 3-mission rotation by calendar date across distinct categories
  const numericSeed = dateKey
    .split('-')
    .reduce((acc, part) => acc * 31 + Number(part || 0), 7);
  const firstPool = DAILY_MISSION_POOL.slice(0, 6);
  const idxA = Math.abs(numericSeed) % firstPool.length;
  const idxB = (idxA + 2) % firstPool.length;
  const missionC = DAILY_MISSION_POOL[6];
  return [firstPool[idxA], firstPool[idxB], missionC];
}

export function evaluateDailyMissions(
  sessions: GameSessionRecord[],
  dateKey: string,
  claimedMap: Record<string, string> = {},
): DailyMissionProgress[] {
  const todaysMissions = selectDailyMissions(dateKey);
  const todaysSessions = sessions.filter((s) => s.createdAt.slice(0, 10) === dateKey && s.completed);

  return todaysMissions.map((mission) => {
    const matching =
      mission.targetGameId === 'any'
        ? todaysSessions
        : todaysSessions.filter((s) => s.gameId === mission.targetGameId);

    let currentCount = 0;
    if (mission.metric === 'sessions') {
      currentCount = matching.length;
    } else if (mission.metric === 'correct_answers') {
      currentCount = matching.reduce((sum, s) => sum + s.correctCount, 0);
    } else if (mission.metric === 'high_accuracy') {
      currentCount = matching.filter((s) => s.accuracy >= 80).length;
    }

    const completed = currentCount >= mission.targetCount;
    return {
      mission,
      currentCount: Math.min(currentCount, mission.targetCount),
      completed,
      claimedAt: claimedMap[mission.id] ?? (completed ? dateKey : null),
    };
  });
}

export function computeCategoryPerformance(sessions: GameSessionRecord[]): CategoryPerformance[] {
  return GAME_CATALOG.map((game) => {
    const gameSessions = sessions.filter((s) => s.gameId === game.id && s.completed);
    if (gameSessions.length === 0) {
      return {
        gameId: game.id,
        title: game.title,
        category: game.category,
        sessionsPlayed: 0,
        bestAccuracy: 0,
        averageAccuracy: 0,
        bestScore: 0,
        lastPlayedAt: null,
      };
    }

    const bestAccuracy = Math.max(...gameSessions.map((s) => s.accuracy));
    const averageAccuracy = Math.round(
      gameSessions.reduce((sum, s) => sum + s.accuracy, 0) / gameSessions.length,
    );
    const bestScore = Math.max(...gameSessions.map((s) => s.score));
    const sorted = [...gameSessions].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    return {
      gameId: game.id,
      title: game.title,
      category: game.category,
      sessionsPlayed: gameSessions.length,
      bestAccuracy,
      averageAccuracy,
      bestScore,
      lastPlayedAt: sorted[0]?.createdAt ?? null,
    };
  });
}

export function computeCyberSafetyScore(
  sessions: GameSessionRecord[],
  streakDays: number,
): CyberSafetyBreakdown {
  const completedSessions = sessions.filter((s) => s.completed);
  const totalCategories = GAME_CATALOG.length;

  if (completedSessions.length === 0) {
    return {
      overallScore: 0,
      accuracyComponent: 0,
      coverageComponent: 0,
      completionComponent: 0,
      improvementComponent: 0,
      playedCategories: 0,
      totalCategories,
      explanation:
        'Calculated from 40% accuracy, 30% category coverage across all 6 domains, 20% challenge completion, and 10% replay improvement and streak consistency. This is an educational practice metric and not a real-world certification.',
    };
  }

  const perGame = computeCategoryPerformance(completedSessions);
  const playedGames = perGame.filter((p) => p.sessionsPlayed > 0);
  const playedCategories = playedGames.length;

  const avgBestAccuracy =
    playedGames.reduce((sum, g) => sum + g.bestAccuracy, 0) / playedGames.length;
  const accuracyComponent = Math.round((avgBestAccuracy / 100) * 40);

  const coverageComponent = Math.round((playedCategories / totalCategories) * 30);

  const totalAttempts = sessions.length;
  const completionRate = totalAttempts > 0 ? completedSessions.length / totalAttempts : 1;
  const completionComponent = Math.round(completionRate * 20);

  // Measure improvement across replayed games plus streak bonus
  let replayBonusPoints = 0;
  for (const game of GAME_CATALOG) {
    const ordered = completedSessions
      .filter((s) => s.gameId === game.id)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    if (ordered.length >= 2 && ordered[ordered.length - 1].accuracy >= ordered[0].accuracy) {
      replayBonusPoints += 3;
    }
  }
  const streakPoints = Math.min(4, streakDays);
  const improvementComponent = Math.min(10, replayBonusPoints + streakPoints);

  const overallScore = Math.min(
    100,
    accuracyComponent + coverageComponent + completionComponent + improvementComponent,
  );

  return {
    overallScore,
    accuracyComponent,
    coverageComponent,
    completionComponent,
    improvementComponent,
    playedCategories,
    totalCategories,
    explanation:
      'Calculated from 40% demonstrated accuracy, 30% domain coverage across all 6 games, 20% completion rate, and 10% replay improvement and streak consistency. This reflects practice inside CyberQuest scenarios and is not a real-world cybersecurity certification.',
  };
}

export function evaluateEarnedBadges(
  sessions: GameSessionRecord[],
  existingBadges: UnlockedBadge[],
  streakDays: number,
  dailyMissionsCompletedCount: number,
): BadgeId[] {
  const existingSet = new Set(existingBadges.map((b) => b.badgeId));
  const newlyUnlocked: BadgeId[] = [];

  const grant = (id: BadgeId) => {
    if (!existingSet.has(id) && !newlyUnlocked.includes(id)) {
      newlyUnlocked.push(id);
    }
  };

  const completed = sessions.filter((s) => s.completed);
  const bestFor = (gameId: GameId) =>
    completed
      .filter((s) => s.gameId === gameId)
      .reduce((max, s) => Math.max(max, s.accuracy), 0);

  if (bestFor('scam-spotter') >= 80) grant('phishing-pro');
  if (bestFor('password-forge') >= 80) grant('password-master');
  if (bestFor('wifi-detective') >= 80) grant('wifi-watcher');
  if (bestFor('privacy-protector') >= 80) grant('privacy-protector');
  if (bestFor('lost-device-mission') >= 80) grant('device-defender');
  if (bestFor('cyber-detective') >= 80) grant('cyber-detective');
  if (completed.some((s) => s.accuracy === 100)) grant('perfect-score');
  if (streakDays >= 3 || dailyMissionsCompletedCount >= 3) grant('daily-streak');

  return newlyUnlocked;
}

export function calculateSessionXp(
  sessionInput: {
    gameId: GameId;
    difficulty: SkillLevel;
    correctCount: number;
    bonusPoints: number;
    accuracy: number;
    completed: boolean;
  },
  previousBestAccuracy: number | null,
): number {
  const difficultyMultiplier =
    sessionInput.difficulty === 'Advanced'
      ? 1.35
      : sessionInput.difficulty === 'Intermediate'
        ? 1.15
        : 1;

  // Prevent rewarding random guessing: require at least 1 correct decision
  if (sessionInput.correctCount <= 0) {
    return 0;
  }

  const baseDecisionXp = sessionInput.correctCount * 22;
  const warningSignBonusXp = Math.min(75, Math.round(sessionInput.bonusPoints * 0.5));
  const completionBonus = sessionInput.completed && sessionInput.accuracy >= 50 ? 35 : 0;
  const improvementBonus =
    previousBestAccuracy !== null && sessionInput.accuracy > previousBestAccuracy ? 25 : 0;

  return Math.round(
    (baseDecisionXp + warningSignBonusXp + completionBonus) * difficultyMultiplier + improvementBonus,
  );
}

export function recommendGamesForUser(
  interests: CyberInterest[],
  skillLevel: SkillLevel,
  userType: UserType | null = null,
  age: number | null = null,
): Array<{ game: GameDefinition; recommendedDifficulty: SkillLevel; reason: string; scenarioTip: string }> {
  const pathOrder = USER_TYPE_CATALOG.find((item) => item.id === userType)?.priorityOrder;

  const ranked = [...GAME_CATALOG].sort((a, b) => {
    const aMatch = interests.includes(a.interestTag) ? 1 : 0;
    const bMatch = interests.includes(b.interestTag) ? 1 : 0;
    if (aMatch !== bMatch) return bMatch - aMatch;
    if (pathOrder) {
      const aPos = pathOrder.indexOf(a.id);
      const bPos = pathOrder.indexOf(b.id);
      if (aPos !== bPos) return aPos - bPos;
    }
    if (a.baseDifficulty === skillLevel && b.baseDifficulty !== skillLevel) return -1;
    if (b.baseDifficulty === skillLevel && a.baseDifficulty !== skillLevel) return 1;
    return 0;
  });

  return ranked.slice(0, 3).map((game) => {
    const matchedInterest = interests.includes(game.interestTag);
    const recommendedDifficulty: SkillLevel =
      game.id === 'cyber-detective' && skillLevel === 'Beginner' ? 'Intermediate' : skillLevel;
    const typeLabel = userType ? getUserTypeLabel(userType) : null;
    return {
      game,
      recommendedDifficulty,
      reason: matchedInterest
        ? `Matches your interest in ${game.interestTag}`
        : typeLabel
          ? `Recommended for your ${typeLabel} path`
          : `Calibrated for ${skillLevel} skill progression`,
      scenarioTip: getUserTypeScenarioTip(game.id, userType, age),
    };
  });
}

export const SAMPLE_LEADERBOARD_PROFILES: Array<{
  username: string;
  totalXp: number;
  cyberSafetyScore: number;
}> = [
  { username: 'Kiran_Lab', totalXp: 1420, cyberSafetyScore: 84 },
  { username: 'NadiaSec', totalXp: 980, cyberSafetyScore: 76 },
  { username: 'Devon_Net', totalXp: 640, cyberSafetyScore: 68 },
  { username: 'PriyaOps', totalXp: 310, cyberSafetyScore: 54 },
];

export const DEFAULT_CHARACTER_CUSTOMIZATION: Omit<CharacterCustomizationState, 'unlockedItemIds'> = {
  characterId: 'char-guardian',
  outfitId: 'outfit-cyan',
  backpackId: 'pack-grid',
  accessoryId: 'acc-pulse',
  shoesId: 'shoes-street',
};

export const CHARACTER_GEAR_CATALOG: CharacterItemDefinition[] = [
  // Characters
  {
    id: 'char-guardian',
    slot: 'character',
    name: 'Cyber Guardian',
    description: 'Street-smart cyber defender wired with neon pulse telemetry.',
    colorHex: '#22D3EE',
    accentHex: '#38BDF8',
    unlockCriteriaLabel: 'Starter Character',
    minXp: 0,
  },
  {
    id: 'char-volt',
    slot: 'character',
    name: 'Volt Runner',
    description: 'High-speed arcade runner tuned for vault and password defense.',
    colorHex: '#34D399',
    accentHex: '#A3E635',
    unlockCriteriaLabel: 'Reach 250 XP (Scam Scout)',
    minXp: 250,
  },
  {
    id: 'char-blaze',
    slot: 'character',
    name: 'Signal Blazer',
    description: 'Urban transit guardian built for wireless and mobile defense.',
    colorHex: '#FB923C',
    accentHex: '#FACC15',
    unlockCriteriaLabel: 'Reach 600 XP (Digital Defender)',
    minXp: 600,
  },
  {
    id: 'char-apex',
    slot: 'character',
    name: 'Apex Sentinel',
    description: 'Elite cyber detective armed with golden tactical holo-gear.',
    colorHex: '#FACC15',
    accentHex: '#22D3EE',
    unlockCriteriaLabel: 'Reach 1,200 XP (Cyber Guardian)',
    minXp: 1200,
  },
  // Outfits (Jackets)
  {
    id: 'outfit-cyan',
    slot: 'outfit',
    name: 'Electric Cyan Jacket',
    description: 'Signature deep-blue streetwear hoodie with cyan trim.',
    colorHex: '#0284C7',
    accentHex: '#22D3EE',
    unlockCriteriaLabel: 'Starter Outfit',
    minXp: 0,
  },
  {
    id: 'outfit-emerald',
    slot: 'outfit',
    name: 'Volt Green Bomber',
    description: 'High-visibility arcade bomber wired with vault circuits.',
    colorHex: '#059669',
    accentHex: '#A3E635',
    unlockCriteriaLabel: '250 XP or Password Master badge',
    minXp: 250,
    requiredBadge: 'password-master',
  },
  {
    id: 'outfit-orange',
    slot: 'outfit',
    name: 'Solar Blaze Parka',
    description: 'Bold tangerine city parka with safety beacon stripes.',
    colorHex: '#EA580C',
    accentHex: '#FBBF24',
    unlockCriteriaLabel: '600 XP or Wi-Fi Watcher badge',
    minXp: 600,
    requiredBadge: 'wifi-watcher',
  },
  {
    id: 'outfit-gold',
    slot: 'outfit',
    name: 'Champion Gold Coat',
    description: 'Prestigious armored cyber trench in gold and obsidian.',
    colorHex: '#CA8A04',
    accentHex: '#38BDF8',
    unlockCriteriaLabel: '1,200 XP or Cyber Detective badge',
    minXp: 1200,
    requiredBadge: 'cyber-detective',
  },
  // Backpacks
  {
    id: 'pack-grid',
    slot: 'backpack',
    name: 'Grid Data Pack',
    description: 'Compact cyber runner pack with signal antenna.',
    colorHex: '#0EA5E9',
    accentHex: '#67E8F9',
    unlockCriteriaLabel: 'Starter Backpack',
    minXp: 0,
  },
  {
    id: 'pack-shield',
    slot: 'backpack',
    name: 'Holo-Shield Pack',
    description: 'Projects a hexagonal energy core along the backplate.',
    colorHex: '#10B981',
    accentHex: '#6EE7B7',
    unlockCriteriaLabel: 'Complete 2 mini-games',
    minGames: 2,
  },
  {
    id: 'pack-thruster',
    slot: 'backpack',
    name: 'Arcade Jet Pack',
    description: 'Dual amber boost vents unlocked by top accuracy.',
    colorHex: '#F59E0B',
    accentHex: '#FEF08A',
    unlockCriteriaLabel: '800 XP or Perfect Score badge',
    minXp: 800,
    requiredBadge: 'perfect-score',
  },
  // Accessories (Headphones & Visors)
  {
    id: 'acc-pulse',
    slot: 'accessory',
    name: 'Pulse Headphones',
    description: 'Bass-tuned cyber headphones with glowing cyan rings.',
    colorHex: '#22D3EE',
    accentHex: '#0EA5E9',
    unlockCriteriaLabel: 'Starter Headphones',
    minXp: 0,
  },
  {
    id: 'acc-visor',
    slot: 'accessory',
    name: 'Scanner Visor + Cans',
    description: 'Amber HUD scanning shades paired with cyber headphones.',
    colorHex: '#FB923C',
    accentHex: '#FACC15',
    unlockCriteriaLabel: '300 XP or Phishing Pro badge',
    minXp: 300,
    requiredBadge: 'phishing-pro',
  },
  {
    id: 'acc-halo',
    slot: 'accessory',
    name: 'Sentinel Crown Headset',
    description: 'Gold tactical antenna visor for master defenders.',
    colorHex: '#FACC15',
    accentHex: '#34D399',
    unlockCriteriaLabel: '1,500 XP or 5 badges unlocked',
    minXp: 1500,
    minBadges: 5,
  },
  // Sneakers
  {
    id: 'shoes-street',
    slot: 'shoes',
    name: 'Cyber High-Tops',
    description: 'Cushioned arcade sneakers with cyan neon soles.',
    colorHex: '#0284C7',
    accentHex: '#67E8F9',
    unlockCriteriaLabel: 'Starter Sneakers',
    minXp: 0,
  },
  {
    id: 'shoes-lime',
    slot: 'shoes',
    name: 'Volt Dash Kicks',
    description: 'Bright green street kicks built for fast navigation.',
    colorHex: '#22C55E',
    accentHex: '#BEF264',
    unlockCriteriaLabel: '400 XP or Privacy Protector badge',
    minXp: 400,
    requiredBadge: 'privacy-protector',
  },
  {
    id: 'shoes-flare',
    slot: 'shoes',
    name: 'Solar Boost Sneakers',
    description: 'High-contrast orange and gold kicks for streak runners.',
    colorHex: '#F97316',
    accentHex: '#FACC15',
    unlockCriteriaLabel: '900 XP or Daily Streak badge',
    minXp: 900,
    requiredBadge: 'daily-streak',
  },
];

export function computeUnlockedCharacterItems(
  totalXp: number,
  badges: UnlockedBadge[],
  completedGamesCount: number,
): string[] {
  const badgeSet = new Set(badges.map((b) => b.badgeId));
  return CHARACTER_GEAR_CATALOG.filter((item) => {
    if (
      item.minXp === 0 &&
      !item.requiredBadge &&
      !item.minGames &&
      !item.minBadges
    ) {
      return true;
    }
    if (typeof item.minXp === 'number' && totalXp >= item.minXp) return true;
    if (item.requiredBadge && badgeSet.has(item.requiredBadge)) return true;
    if (typeof item.minGames === 'number' && completedGamesCount >= item.minGames) return true;
    if (typeof item.minBadges === 'number' && badges.length >= item.minBadges) return true;
    return false;
  }).map((item) => item.id);
}

export function getIsoWeekKey(date: Date = new Date()): string {
  const temp = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = temp.getUTCDay() || 7;
  temp.setUTCDate(temp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(temp.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((temp.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${temp.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function evaluateWeeklyChallenge(
  sessions: GameSessionRecord[],
  referenceDate: Date = new Date(),
): WeeklyChallengeProgress {
  const weekKey = getIsoWeekKey(referenceDate);
  const completedInWeek = sessions.filter((s) => {
    if (!s.completed) return false;
    const dt = new Date(s.createdAt);
    return getIsoWeekKey(dt) === weekKey;
  });

  const uniqueGamesPlayed = new Set(completedInWeek.map((s) => s.gameId)).size;
  const targetCount = 3;
  return {
    id: 'weekly-multi-arena',
    weekKey,
    title: 'Weekly World Tour',
    description: 'Complete 3 different CyberQuest game portals this week.',
    currentCount: Math.min(targetCount, uniqueGamesPlayed),
    targetCount,
    xpReward: 150,
    completed: uniqueGamesPlayed >= targetCount,
  };
}

export function getEstimatedPortalXp(game: GameDefinition): number {
  return calculateSessionXp(
    {
      gameId: game.id,
      difficulty: game.baseDifficulty,
      correctCount: game.challengeCount,
      bonusPoints: game.challengeCount * 10,
      accuracy: 100,
      completed: true,
    },
    null,
  );
}
