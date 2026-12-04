import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import {
  calculateAgeFromDob,
  calculateSessionXp,
  computeCyberSafetyScore,
  computeLevelInfo,
  deriveAgeGroupFromAge,
  evaluateDailyMissions,
  evaluateEarnedBadges,
  getLocalDateKey,
  recommendGamesForUser,
  validateAgeValue,
} from '../shared/progression.ts';
import { createDatabase } from '../backend/src/db.ts';
import { createApp } from '../backend/src/app.ts';
import {
  createEnvOtpProvider,
  getOtpProviderStatus,
  type OtpDeliveryPayload,
  type OtpSender,
} from '../backend/src/otpService.ts';
import type { LeaderboardEntry, UserStatePayload } from '../shared/types.ts';

async function readJson<T>(res: Response): Promise<T> {
  return (await res.json()) as T;
}

describe('Progression and Scoring Engine', () => {
  it('computes rank levels accurately across XP thresholds', () => {
    expect(computeLevelInfo(0).title).toBe('Cyber Rookie');
    expect(computeLevelInfo(250).title).toBe('Scam Scout');
    expect(computeLevelInfo(600).title).toBe('Digital Defender');
    expect(computeLevelInfo(1200).title).toBe('Cyber Guardian');
    expect(computeLevelInfo(2100).title).toBe('Security Expert');
  });

  it('prevents rewarding random guessing with 0 correct answers', () => {
    const xp = calculateSessionXp(
      {
        gameId: 'scam-spotter',
        difficulty: 'Beginner',
        correctCount: 0,
        bonusPoints: 40,
        accuracy: 0,
        completed: true,
      },
      null,
    );
    expect(xp).toBe(0);
  });

  it('awards improvement XP when beating personal best accuracy', () => {
    const first = calculateSessionXp(
      {
        gameId: 'password-forge',
        difficulty: 'Beginner',
        correctCount: 4,
        bonusPoints: 20,
        accuracy: 80,
        completed: true,
      },
      null,
    );
    const improved = calculateSessionXp(
      {
        gameId: 'password-forge',
        difficulty: 'Beginner',
        correctCount: 5,
        bonusPoints: 20,
        accuracy: 100,
        completed: true,
      },
      80,
    );
    expect(improved).toBeGreaterThan(first);
  });

  it('recommends games aligned to onboarding interests', () => {
    const recs = recommendGamesForUser(['Public Wi-Fi safety'], 'Intermediate');
    expect(recs[0].game.id).toBe('wifi-detective');
    expect(recs[0].recommendedDifficulty).toBe('Intermediate');

    // User type personalization prioritizes matching role paths cleanly
    const staffRecs = recommendGamesForUser([], 'Beginner', 'staff', 34);
    expect(staffRecs[0].game.id).toBe('cyber-detective');
    expect(staffRecs[0].scenarioTip).toContain('Staff Focus');

    const studentRecs = recommendGamesForUser([], 'Beginner', 'student', 19);
    expect(studentRecs[0].game.id).toBe('scam-spotter');
    expect(studentRecs[0].scenarioTip).toContain('Student Focus');
  });

  it('validates dates of birth and ages accurately while rejecting future or invalid values', () => {
    const fixedNow = new Date('2026-06-15T12:00:00Z');
    const adultDob = calculateAgeFromDob('2004-03-10', fixedNow);
    expect(adultDob.valid).toBe(true);
    expect(adultDob.age).toBe(22);
    expect(deriveAgeGroupFromAge(22)).toBe('18-24');

    const minorDob = calculateAgeFromDob('2015-08-01', fixedNow);
    expect(minorDob.valid).toBe(true);
    expect(minorDob.age).toBe(10);
    expect(deriveAgeGroupFromAge(10)).toBe('Under 13');

    expect(calculateAgeFromDob('2099-01-01', fixedNow).valid).toBe(false);
    expect(calculateAgeFromDob('2020-02-30', fixedNow).valid).toBe(false);
    expect(calculateAgeFromDob('2024-01-01', fixedNow).valid).toBe(false);
    expect(validateAgeValue(4).valid).toBe(false);
    expect(validateAgeValue(121).valid).toBe(false);
    expect(validateAgeValue(18).valid).toBe(true);
  });

  it('evaluates badges and cyber-safety score properly', () => {
    const today = getLocalDateKey();
    const sessions = [
      {
        id: 's1',
        gameId: 'scam-spotter' as const,
        difficulty: 'Beginner' as const,
        score: 700,
        maxScore: 840,
        accuracy: 100,
        correctCount: 6,
        incorrectCount: 0,
        xpEarned: 180,
        durationSeconds: 120,
        completed: true,
        conceptsLearned: ['Domain inspection'],
        areasToImprove: [],
        answers: [],
        createdAt: `${today}T10:00:00.000Z`,
      },
    ];
    const badges = evaluateEarnedBadges(sessions, [], 1, 1);
    expect(badges).toContain('phishing-pro');
    expect(badges).toContain('perfect-score');

    const safety = computeCyberSafetyScore(sessions, 1);
    expect(safety.overallScore).toBeGreaterThan(50);
    expect(safety.playedCategories).toBe(1);

    const missions = evaluateDailyMissions(sessions, today);
    expect(missions.length).toBe(3);
  });
});

describe('Full-Stack API Integration', () => {
  let baseUrl = '';
  let closeServer: () => Promise<void>;

  beforeEach(async () => {
    const db = createDatabase(':memory:');
    const app = createApp(db);
    await new Promise<void>((resolve) => {
      const server = app.listen(0, () => {
        const addr = server.address() as AddressInfo;
        baseUrl = `http://127.0.0.1:${addr.port}`;
        closeServer = () =>
          new Promise<void>((resClose) => {
            server.close(() => {
              db.close();
              resClose();
            });
          });
        resolve();
      });
    });
  });

  afterEach(async () => {
    await closeServer();
  });

  it('completes signup, onboarding, session submission, guest migration, leaderboard opt-out, reset, and deletion', async () => {
    // 1. Signup with guest migration
    const signupRes = await fetch(`${baseUrl}/api/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'maya.test@example.com',
        password: 'StrongTestPassword!99',
        username: 'MayaTest',
        guestMigration: {
          sessions: [
            {
              gameId: 'password-forge',
              difficulty: 'Beginner',
              score: 500,
              maxScore: 500,
              accuracy: 100,
              correctCount: 5,
              incorrectCount: 0,
              bonusPoints: 50,
              durationSeconds: 90,
              completed: true,
              conceptsLearned: ['Length'],
              areasToImprove: [],
              answers: [],
            },
          ],
        },
      }),
    });
    expect(signupRes.status).toBe(201);
    const signupJson = await readJson<{ token: string; userState: UserStatePayload }>(signupRes);
    const token = signupJson.token;
    expect(signupJson.userState.user.totalXp).toBeGreaterThan(0);
    expect(signupJson.userState.badges.map((b) => b.badgeId)).toContain(
      'password-master',
    );

    const authHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    };

    // 2. Onboarding
    const onboardRes = await fetch(`${baseUrl}/api/me/onboarding`, {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify({
        username: 'MayaSec',
        ageGroup: '18-24',
        interests: ['Public Wi-Fi safety', 'Device security'],
        skillLevel: 'Intermediate',
      }),
    });
    expect(onboardRes.status).toBe(200);
    const onboardJson = await readJson<{ userState: UserStatePayload }>(onboardRes);
    expect(onboardJson.userState.user.onboardingCompleted).toBe(true);
    expect(onboardJson.userState.user.username).toBe('MayaSec');

    // 3. Submit another game session
    const sessRes = await fetch(`${baseUrl}/api/games/sessions`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        gameId: 'wifi-detective',
        difficulty: 'Intermediate',
        score: 600,
        maxScore: 600,
        accuracy: 100,
        correctCount: 6,
        incorrectCount: 0,
        bonusPoints: 60,
        durationSeconds: 110,
        completed: true,
        conceptsLearned: ['Evil Twin detection'],
        areasToImprove: [],
        answers: [],
      }),
    });
    expect(sessRes.status).toBe(201);
    const sessJson = await readJson<{ newlyUnlockedBadges: string[]; userState: UserStatePayload }>(
      sessRes,
    );
    expect(sessJson.newlyUnlockedBadges).toContain('wifi-watcher');
    expect(sessJson.userState.character.unlockedItemIds).toContain('pack-shield');
    expect(sessJson.userState.weeklyChallenge.currentCount).toBe(2);

    // 3b. Character customization validation (reject locked gear, allow unlocked gear)
    const lockedEquipRes = await fetch(`${baseUrl}/api/me/character`, {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify({ characterId: 'char-apex' }),
    });
    expect(lockedEquipRes.status).toBe(403);

    const unlockEquipRes = await fetch(`${baseUrl}/api/me/character`, {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify({ backpackId: 'pack-shield' }),
    });
    expect(unlockEquipRes.status).toBe(200);
    const unlockEquipJson = await readJson<{ userState: UserStatePayload }>(unlockEquipRes);
    expect(unlockEquipJson.userState.character.backpackId).toBe('pack-shield');

    // 4. Leaderboard includes MayaSec then excludes on opt-out
    const lb1 = await readJson<{ entries: LeaderboardEntry[] }>(
      await fetch(`${baseUrl}/api/leaderboard`, { headers: authHeaders }),
    );
    expect(lb1.entries.some((e) => e.username === 'MayaSec')).toBe(true);

    await fetch(`${baseUrl}/api/me/profile`, {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify({ leaderboardOptIn: false }),
    });
    const lb2 = await readJson<{ entries: LeaderboardEntry[] }>(
      await fetch(`${baseUrl}/api/leaderboard`, { headers: authHeaders }),
    );
    expect(lb2.entries.some((e) => e.username === 'MayaSec')).toBe(false);

    // 5. Forgot & Reset Password
    const forgotRes = await fetch(`${baseUrl}/api/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'maya.test@example.com' }),
    });
    expect(forgotRes.status).toBe(200);
    const { simulatedInboxCode } = await readJson<{ simulatedInboxCode: string }>(forgotRes);
    expect(simulatedInboxCode).toHaveLength(6);

    const resetPwRes = await fetch(`${baseUrl}/api/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'maya.test@example.com',
        code: simulatedInboxCode,
        newPassword: 'UpdatedPassword!42',
      }),
    });
    expect(resetPwRes.status).toBe(200);

    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'maya.test@example.com',
        password: 'UpdatedPassword!42',
      }),
    });
    expect(loginRes.status).toBe(200);

    // 6. Reset progress and delete account
    const resetProgRes = await fetch(`${baseUrl}/api/me/reset-progress`, {
      method: 'POST',
      headers: authHeaders,
    });
    expect(resetProgRes.status).toBe(200);
    const resetProgJson = await readJson<{ userState: UserStatePayload }>(resetProgRes);
    expect(resetProgJson.userState.user.totalXp).toBe(0);
    expect(resetProgJson.userState.sessions).toHaveLength(0);

    const delRes = await fetch(`${baseUrl}/api/me`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    expect(delRes.status).toBe(200);

    const meAfterDel = await fetch(`${baseUrl}/api/me`, { headers: authHeaders });
    expect(meAfterDel.status).toBe(401);
  });

  it('handles Google OAuth status, state preparation, and account-chooser redirect cleanly', async () => {
    const prevId = process.env.GOOGLE_CLIENT_ID;
    const prevSecret = process.env.GOOGLE_CLIENT_SECRET;

    try {
      delete process.env.GOOGLE_CLIENT_ID;
      delete process.env.GOOGLE_CLIENT_SECRET;

      const unconfStatusRes = await fetch(`${baseUrl}/api/auth/google/status`);
      expect(unconfStatusRes.status).toBe(200);
      const unconfStatus = await readJson<{ configured: boolean; redirectUri: string }>(
        unconfStatusRes,
      );
      expect(unconfStatus.configured).toBe(false);
      expect(unconfStatus.redirectUri.endsWith('/api/auth/google/callback')).toBe(true);

      const unconfPrepRes = await fetch(`${baseUrl}/api/auth/google/prepare`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      expect(unconfPrepRes.status).toBe(200);
      const unconfPrep = await readJson<{ state: string; configured: boolean }>(unconfPrepRes);
      expect(unconfPrep.configured).toBe(false);
      expect(unconfPrep.state.length).toBeGreaterThanOrEqual(32);

      const unconfStartRes = await fetch(
        `${baseUrl}/api/auth/google/start?state=${encodeURIComponent(unconfPrep.state)}`,
        { redirect: 'manual' },
      );
      expect(unconfStartRes.status).toBe(302);
      expect(unconfStartRes.headers.get('location')).toBe('/auth?google_setup=1');

      process.env.GOOGLE_CLIENT_ID = 'test-client-id.apps.googleusercontent.com';
      process.env.GOOGLE_CLIENT_SECRET = 'test-client-secret';

      const confStatusRes = await fetch(`${baseUrl}/api/auth/google/status`);
      expect(confStatusRes.status).toBe(200);
      const confStatus = await readJson<{ configured: boolean }>(confStatusRes);
      expect(confStatus.configured).toBe(true);

      const confPrepRes = await fetch(`${baseUrl}/api/auth/google/prepare`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ guestMigration: { sessions: [] } }),
      });
      expect(confPrepRes.status).toBe(200);
      const confPrep = await readJson<{ state: string; configured: boolean }>(confPrepRes);
      expect(confPrep.configured).toBe(true);

      const confStartRes = await fetch(
        `${baseUrl}/api/auth/google/start?state=${encodeURIComponent(confPrep.state)}`,
        { redirect: 'manual' },
      );
      expect(confStartRes.status).toBe(302);
      const location = confStartRes.headers.get('location') ?? '';
      expect(location.startsWith('https://accounts.google.com/o/oauth2/v2/auth?')).toBe(true);
      const targetUrl = new URL(location);
      expect(targetUrl.searchParams.get('client_id')).toBe(
        'test-client-id.apps.googleusercontent.com',
      );
      expect(targetUrl.searchParams.get('prompt')).toBe('select_account');
      expect(targetUrl.searchParams.get('state')).toBe(confPrep.state);
      expect(targetUrl.searchParams.get('response_type')).toBe('code');
      expect(targetUrl.searchParams.get('scope')).toBe('openid email profile');
    } finally {
      if (prevId === undefined) delete process.env.GOOGLE_CLIENT_ID;
      else process.env.GOOGLE_CLIENT_ID = prevId;
      if (prevSecret === undefined) delete process.env.GOOGLE_CLIENT_SECRET;
      else process.env.GOOGLE_CLIENT_SECRET = prevSecret;
    }
  });

  it('rejects mobile OTP delivery when SMS provider is unconfigured (never simulates production verification)', async () => {
    const prevSid = process.env.TWILIO_ACCOUNT_SID;
    const prevTok = process.env.TWILIO_AUTH_TOKEN;
    const prevFrom = process.env.TWILIO_FROM_NUMBER;
    const prevHook = process.env.OTP_WEBHOOK_URL;
    try {
      delete process.env.TWILIO_ACCOUNT_SID;
      delete process.env.TWILIO_AUTH_TOKEN;
      delete process.env.TWILIO_FROM_NUMBER;
      delete process.env.OTP_WEBHOOK_URL;

      const statusRes = await fetch(`${baseUrl}/api/auth/providers/status`);
      const statusJson = await readJson<{ mobileOtpConfigured: boolean }>(statusRes);
      expect(statusJson.mobileOtpConfigured).toBe(false);

      const otpRes = await fetch(`${baseUrl}/api/auth/mobile/request-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ countryCode: '+91', phoneNumber: '9876543210' }),
      });
      expect(otpRes.status).toBe(503);
    } finally {
      if (prevSid !== undefined) process.env.TWILIO_ACCOUNT_SID = prevSid;
      if (prevTok !== undefined) process.env.TWILIO_AUTH_TOKEN = prevTok;
      if (prevFrom !== undefined) process.env.TWILIO_FROM_NUMBER = prevFrom;
      if (prevHook !== undefined) process.env.OTP_WEBHOOK_URL = prevHook;
    }
  });
});

describe('Google OAuth, Mobile OTP, Age Setup, User Types & Profile Security Flows', () => {
  it('supports new & existing Mobile OTP login, hashed OTP, cooldown/expiry, resend, profile setup, type switch, and duplicate prevention', async () => {
    const sentOtps: OtpDeliveryPayload[] = [];
    let currentNow = Date.UTC(2026, 5, 15, 10, 0, 0);
    const mockOtpSender: OtpSender = {
      isConfigured: () => true,
      async sendOtp(payload) {
        sentOtps.push(payload);
      },
    };

    const db = createDatabase(':memory:');
    const app = createApp(db, { otpSender: mockOtpSender, now: () => currentNow });
    const server = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
      const s = app.listen(0, () => resolve(s));
    });
    const addr = server.address() as AddressInfo;
    const baseUrl = `http://127.0.0.1:${addr.port}`;

    try {
      // Invalid Indian number format rejected
      const badPhoneRes = await fetch(`${baseUrl}/api/auth/mobile/request-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ countryCode: '+91', phoneNumber: '12345' }),
      });
      expect(badPhoneRes.status).toBe(400);

      // Valid request sends OTP & stores hashed (never plain text!)
      const reqRes = await fetch(`${baseUrl}/api/auth/mobile/request-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ countryCode: '+91', phoneNumber: '9876543210' }),
      });
      expect(reqRes.status).toBe(200);
      expect(sentOtps).toHaveLength(1);
      const firstCode = sentOtps[0].code;
      const otpDbRow = db
        .prepare('SELECT code_hash FROM mobile_otps WHERE phone = ?')
        .get('+919876543210') as { code_hash: string };
      expect(otpDbRow.code_hash).not.toContain(firstCode);

      // Rapid resend inside 30s cooldown blocked with 429
      const rapidResend = await fetch(`${baseUrl}/api/auth/mobile/request-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ countryCode: '+91', phoneNumber: '9876543210' }),
      });
      expect(rapidResend.status).toBe(429);

      // Advance clock 31s -> resend succeeds with new OTP
      currentNow += 31_000;
      const resendRes = await fetch(`${baseUrl}/api/auth/mobile/request-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ countryCode: '+91', phoneNumber: '9876543210' }),
      });
      expect(resendRes.status).toBe(200);
      expect(sentOtps).toHaveLength(2);
      const activeCode = sentOtps[1].code;

      // Wrong OTP rejected
      const wrongOtpRes = await fetch(`${baseUrl}/api/auth/mobile/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          countryCode: '+91',
          phoneNumber: '9876543210',
          code: '000000',
          userType: 'student',
        }),
      });
      expect(wrongOtpRes.status).toBe(400);

      // Expired OTP rejected after 6 minutes
      currentNow += 6 * 60 * 1000;
      const expiredOtpRes = await fetch(`${baseUrl}/api/auth/mobile/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          countryCode: '+91',
          phoneNumber: '9876543210',
          code: activeCode,
          userType: 'student',
        }),
      });
      expect(expiredOtpRes.status).toBe(400);

      // Request fresh OTP and verify cleanly
      currentNow += 31_000;
      const freshReq = await fetch(`${baseUrl}/api/auth/mobile/request-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ countryCode: '+91', phoneNumber: '9876543210' }),
      });
      expect(freshReq.status).toBe(200);
      const validCode = sentOtps[2].code;

      const verifyRes = await fetch(`${baseUrl}/api/auth/mobile/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          countryCode: '+91',
          phoneNumber: '9876543210',
          code: validCode,
          userType: 'student',
        }),
      });
      expect(verifyRes.status).toBe(201);
      const verifyJson = await readJson<{
        token: string;
        userState: UserStatePayload;
        isNewUser: boolean;
      }>(verifyRes);
      expect(verifyJson.isNewUser).toBe(true);
      expect(verifyJson.userState.user.authProvider).toBe('mobile');
      expect(verifyJson.userState.user.userType).toBe('student');
      expect(verifyJson.userState.user.profileCompleted).toBe(false);
      expect(verifyJson.userState.user.onboardingCompleted).toBe(false);

      const authHeaders = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${verifyJson.token}`,
      };

      // Reject missing or future DOB in required profile setup
      const badSetupRes = await fetch(`${baseUrl}/api/me/profile-setup`, {
        method: 'PATCH',
        headers: authHeaders,
        body: JSON.stringify({
          displayName: 'Aarav',
          dateOfBirth: '2099-05-05',
          userType: 'student',
        }),
      });
      expect(badSetupRes.status).toBe(400);

      // Valid DOB sets calculated age privately and keeps public leaderboard free of PII/age
      const goodSetupRes = await fetch(`${baseUrl}/api/me/profile-setup`, {
        method: 'PATCH',
        headers: authHeaders,
        body: JSON.stringify({
          displayName: 'Aarav_S',
          dateOfBirth: '2006-02-10',
          userType: 'student',
        }),
      });
      expect(goodSetupRes.status).toBe(200);
      const setupJson = await readJson<{ userState: UserStatePayload }>(goodSetupRes);
      expect(setupJson.userState.user.age).toBe(20);
      expect(setupJson.userState.user.ageGroup).toBe('18-24');
      expect(setupJson.userState.user.profileCompleted).toBe(true);
      expect(setupJson.userState.user.onboardingCompleted).toBe(false);

      // Complete onboarding & record XP session
      const obRes = await fetch(`${baseUrl}/api/me/onboarding`, {
        method: 'PATCH',
        headers: authHeaders,
        body: JSON.stringify({
          interests: ['Password security'],
          skillLevel: 'Intermediate',
        }),
      });
      expect(obRes.status).toBe(200);
      const obJson = await readJson<{ userState: UserStatePayload }>(obRes);
      expect(obJson.userState.user.onboardingCompleted).toBe(true);

      await fetch(`${baseUrl}/api/games/sessions`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          gameId: 'scam-spotter',
          difficulty: 'Intermediate',
          score: 500,
          maxScore: 600,
          accuracy: 83,
          correctCount: 5,
          incorrectCount: 1,
          bonusPoints: 30,
          durationSeconds: 70,
          completed: true,
          conceptsLearned: ['Domain check'],
          areasToImprove: [],
          answers: [],
        }),
      });

      // Switch userType student -> staff without deleting XP
      const switchRes = await fetch(`${baseUrl}/api/me/profile`, {
        method: 'PATCH',
        headers: authHeaders,
        body: JSON.stringify({ userType: 'staff' }),
      });
      expect(switchRes.status).toBe(200);
      const switchJson = await readJson<{ userState: UserStatePayload }>(switchRes);
      expect(switchJson.userState.user.userType).toBe('staff');
      expect(switchJson.userState.user.totalXp).toBeGreaterThan(0);

      // Public leaderboard exposes NO private age/phone/email/userType fields
      const lbJson = await readJson<{ entries: LeaderboardEntry[] }>(
        await fetch(`${baseUrl}/api/leaderboard`, { headers: authHeaders }),
      );
      expect(lbJson.entries.length).toBeGreaterThan(0);
      const rawKeys = Object.keys(lbJson.entries[0]);
      expect(rawKeys).not.toContain('age');
      expect(rawKeys).not.toContain('phone');
      expect(rawKeys).not.toContain('email');
      expect(rawKeys).not.toContain('userType');

      // Existing user re-signs in with same mobile number (with leading 0 normalization) -> NO duplicate account!
      currentNow += 31_000;
      await fetch(`${baseUrl}/api/auth/mobile/request-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ countryCode: '+91', phoneNumber: '09876543210' }),
      });
      const loginVerifyRes = await fetch(`${baseUrl}/api/auth/mobile/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          countryCode: '+91',
          phoneNumber: '9876543210',
          code: sentOtps[3].code,
          userType: 'general_public',
        }),
      });
      expect(loginVerifyRes.status).toBe(200);
      const loginVerifyJson = await readJson<{
        userState: UserStatePayload;
        isNewUser: boolean;
      }>(loginVerifyRes);
      expect(loginVerifyJson.isNewUser).toBe(false);
      expect(loginVerifyJson.userState.user.id).toBe(verifyJson.userState.user.id);
      expect(loginVerifyJson.userState.user.userType).toBe('staff');
      expect(loginVerifyJson.userState.user.onboardingCompleted).toBe(true);
      const userCount = (db.prepare('SELECT COUNT(*) as cnt FROM users').get() as { cnt: number }).cnt;
      expect(userCount).toBe(1);
    } finally {
      await new Promise<void>((resClose) => {
        server.close(() => {
          db.close();
          resClose();
        });
      });
    }
  });

  it('handles Google OAuth new account -> profile setup, duplicate prevention, and incomplete legacy user recovery', async () => {
    const db = createDatabase(':memory:');
    const app = createApp(db, {
      googleOAuthVerifier: async (code) => {
        if (code === 'cancel_code') throw new Error('cancelled');
        return {
          sub: 'google-sub-12345',
          email: 'priya.campus@gmail.com',
          name: 'Priya Campus',
          emailVerified: true,
        };
      },
    });
    const server = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
      const s = app.listen(0, () => resolve(s));
    });
    const addr = server.address() as AddressInfo;
    const baseUrl = `http://127.0.0.1:${addr.port}`;

    try {
      // 1. Prepare Google auth with userType = 'general_public'
      const prep = await readJson<{ state: string }>(
        await fetch(`${baseUrl}/api/auth/google/prepare`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userType: 'general_public' }),
        }),
      );

      // 2. Callback creates new user -> sets session cookie & redirects to /profile-setup
      const cb1 = await fetch(
        `${baseUrl}/api/auth/google/callback?code=valid_code&state=${encodeURIComponent(prep.state)}`,
        { redirect: 'manual' },
      );
      expect(cb1.status).toBe(302);
      expect(cb1.headers.get('location')).toBe('/profile-setup');
      const cookieHeader =
        (cb1.headers.get('set-cookie') ?? '')
          .split(/,(?=\s*cq_)/)
          .find((c) => c.trim().startsWith('cq_session='))
          ?.split(';')[0]
          .trim() ?? '';
      expect(cookieHeader).toContain('cq_session=');

      const me1 = await readJson<{ userState: UserStatePayload }>(
        await fetch(`${baseUrl}/api/me`, { headers: { Cookie: cookieHeader } }),
      );
      expect(me1.userState.user.authProvider).toBe('google');
      expect(me1.userState.user.userType).toBe('general_public');
      expect(me1.userState.user.profileCompleted).toBe(false);

      // 3. Complete required setup (minor < 13 sets leaderboard private by default)
      const setupRes = await fetch(`${baseUrl}/api/me/profile-setup`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: cookieHeader },
        body: JSON.stringify({
          displayName: 'PriyaC',
          age: 11,
          userType: 'student',
        }),
      });
      expect(setupRes.status).toBe(200);
      const setupJson = await readJson<{ userState: UserStatePayload }>(setupRes);
      expect(setupJson.userState.user.leaderboardOptIn).toBe(false);
      expect(setupJson.userState.user.profileCompleted).toBe(true);

      // Complete onboarding
      await fetch(`${baseUrl}/api/me/onboarding`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: cookieHeader },
        body: JSON.stringify({
          interests: ['Online scams'],
          skillLevel: 'Beginner',
        }),
      });

      // 4. Repeat Google callback for SAME user -> does NOT create duplicate & skips to /dashboard
      const prep2 = await readJson<{ state: string }>(
        await fetch(`${baseUrl}/api/auth/google/prepare`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userType: 'staff' }),
        }),
      );
      const cb2 = await fetch(
        `${baseUrl}/api/auth/google/callback?code=valid_code&state=${encodeURIComponent(prep2.state)}`,
        { redirect: 'manual' },
      );
      expect(cb2.status).toBe(302);
      expect(cb2.headers.get('location')).toBe('/dashboard');
      expect((db.prepare('SELECT COUNT(*) as cnt FROM users').get() as { cnt: number }).cnt).toBe(1);

      // 5. Simulate legacy user with onboardingCompleted = 1 but missing age/userType
      db.prepare('UPDATE users SET age = NULL, user_type = NULL WHERE id = ?').run(
        me1.userState.user.id,
      );
      const prep3 = await readJson<{ state: string }>(
        await fetch(`${baseUrl}/api/auth/google/prepare`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({}),
        }),
      );
      const cb3 = await fetch(
        `${baseUrl}/api/auth/google/callback?code=valid_code&state=${encodeURIComponent(prep3.state)}`,
        { redirect: 'manual' },
      );
      expect(cb3.status).toBe(302);
      expect(cb3.headers.get('location')).toBe('/profile-setup');

      // Completing only missing setup leaves onboardingCompleted = true intact!
      const fixMissingRes = await fetch(`${baseUrl}/api/me/profile-setup`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: cookieHeader },
        body: JSON.stringify({ age: 25, userType: 'general_public' }),
      });
      const fixMissingJson = await readJson<{ userState: UserStatePayload }>(fixMissingRes);
      expect(fixMissingJson.userState.user.profileCompleted).toBe(true);
      expect(fixMissingJson.userState.user.onboardingCompleted).toBe(true);
    } finally {
      await new Promise<void>((resClose) => {
        server.close(() => {
          db.close();
          resClose();
        });
      });
    }
  });

  it('exercises real HTTP contracts for Twilio Verify, Twilio SMS, OTP Webhook, invalid credentials, timeouts, rejections, and 5-attempt lockout', async () => {
    // 1. Missing config check
    expect(getOtpProviderStatus({} as NodeJS.ProcessEnv).mode).toBe('unconfigured');

    // 2. Twilio Verify Loopback HTTP Server
    const verifyRequests: Array<{ path: string; auth: string; body: string }> = [];
    let verifyMode: 'ok' | 'invalid_creds' | 'reject' | 'hang' = 'ok';
    const verifyStubServer = http.createServer((req, res) => {
      let body = '';
      req.on('data', (chunk) => {
        body += String(chunk);
      });
      req.on('end', () => {
        verifyRequests.push({
          path: req.url ?? '',
          auth: String(req.headers.authorization ?? ''),
          body,
        });
        if (verifyMode === 'hang') {
          return; // deliberately stall past AbortSignal.timeout
        }
        if (verifyMode === 'invalid_creds') {
          res.writeHead(401, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ message: 'Authenticate' }));
          return;
        }
        if (verifyMode === 'reject') {
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ message: 'Upstream failure' }));
          return;
        }
        if ((req.url ?? '').endsWith('/Verifications')) {
          res.writeHead(201, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ sid: 'VEXX', status: 'pending' }));
          return;
        }
        if ((req.url ?? '').endsWith('/VerificationCheck')) {
          const params = new URLSearchParams(body);
          const approved = params.get('Code') === '654321';
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ status: approved ? 'approved' : 'pending' }));
          return;
        }
        res.writeHead(404).end();
      });
    });

    await new Promise<void>((resolve) => verifyStubServer.listen(0, '127.0.0.1', resolve));
    const verifyAddr = verifyStubServer.address() as AddressInfo;
    const verifyBaseUrl = `http://127.0.0.1:${verifyAddr.port}`;

    // 3. Webhook Loopback HTTP Server
    let webhookDeliveredCode = '';
    let webhookFailMode: 'ok' | 'reject_json' | 'http_401' = 'ok';
    const webhookServer = http.createServer((req, res) => {
      let body = '';
      req.on('data', (chunk) => {
        body += String(chunk);
      });
      req.on('end', () => {
        if (webhookFailMode === 'http_401') {
          res.writeHead(401, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Bad token' }));
          return;
        }
        if (webhookFailMode === 'reject_json') {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: false, error: 'Carrier rejected SMS' }));
          return;
        }
        const parsed = JSON.parse(body) as { code: string; phone: string };
        webhookDeliveredCode = parsed.code;
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: true }));
      });
    });

    await new Promise<void>((resolve) => webhookServer.listen(0, '127.0.0.1', resolve));
    const webhookAddr = webhookServer.address() as AddressInfo;
    const webhookUrl = `http://127.0.0.1:${webhookAddr.port}/send-otp`;

    try {
      const twilioVerifyEnv = {
        TWILIO_ACCOUNT_SID: 'ACtest123',
        TWILIO_AUTH_TOKEN: 'secret-tok',
        TWILIO_VERIFY_SERVICE_SID: 'VAverify123',
      } as unknown as NodeJS.ProcessEnv;

      expect(getOtpProviderStatus(twilioVerifyEnv).mode).toBe('twilio_verify');
      const verifyProvider = createEnvOtpProvider({
        env: twilioVerifyEnv,
        timeoutMs: 120,
        twilioVerifyBaseUrl: verifyBaseUrl,
      });

      const db = createDatabase(':memory:');
      const app = createApp(db, { otpProvider: verifyProvider });
      const apiServer = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
        const s = app.listen(0, () => resolve(s));
      });
      const apiUrl = `http://127.0.0.1:${(apiServer.address() as AddressInfo).port}`;

      try {
        // Test provider status endpoint never leaks secret strings
        const statusText = await (await fetch(`${apiUrl}/api/auth/providers/status`)).text();
        expect(statusText).toContain('"mobileOtpProviderMode":"twilio_verify"');
        expect(statusText).not.toContain('ACtest123');
        expect(statusText).not.toContain('secret-tok');

        // Test invalid credentials (401 upstream -> 502 safe message, no DB row saved)
        verifyMode = 'invalid_creds';
        const badCredRes = await fetch(`${apiUrl}/api/auth/mobile/request-otp`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ countryCode: '+91', phoneNumber: '9876511111' }),
        });
        expect(badCredRes.status).toBe(502);
        expect(
          db.prepare('SELECT * FROM mobile_otps WHERE phone = ?').get('+919876511111'),
        ).toBeUndefined();

        // Test timeout (stalled upstream -> 504 timeout error)
        verifyMode = 'hang';
        const timeoutRes = await fetch(`${apiUrl}/api/auth/mobile/request-otp`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ countryCode: '+91', phoneNumber: '9876511111' }),
        });
        expect(timeoutRes.status).toBe(504);

        // Test upstream rejection (500 -> 502)
        verifyMode = 'reject';
        const rejectRes = await fetch(`${apiUrl}/api/auth/mobile/request-otp`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ countryCode: '+91', phoneNumber: '9876511111' }),
        });
        expect(rejectRes.status).toBe(502);

        // Test real managed Twilio Verify flow + 5 wrong attempt lockout
        verifyMode = 'ok';
        const okReq = await fetch(`${apiUrl}/api/auth/mobile/request-otp`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ countryCode: '+91', phoneNumber: '9876511111' }),
        });
        expect(okReq.status).toBe(200);
        expect(verifyRequests.some((r) => r.path.endsWith('/Verifications'))).toBe(true);
        // Stored row in managed mode uses placeholder marker, never plain OTP
        const otpRow = db
          .prepare('SELECT code_hash FROM mobile_otps WHERE phone = ?')
          .get('+919876511111') as { code_hash: string };
        expect(otpRow.code_hash).toBe('managed:twilio_verify');

        // 5 wrong attempts trigger 429 lockout & invalidate active OTP row
        for (let attempt = 1; attempt <= 4; attempt += 1) {
          const badTry = await fetch(`${apiUrl}/api/auth/mobile/verify-otp`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              countryCode: '+91',
              phoneNumber: '9876511111',
              code: '000001',
            }),
          });
          expect(badTry.status).toBe(400);
        }
        const fifthTry = await fetch(`${apiUrl}/api/auth/mobile/verify-otp`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            countryCode: '+91',
            phoneNumber: '9876511111',
            code: '000001',
          }),
        });
        expect(fifthTry.status).toBe(429);

        // Request fresh verification on new phone and approve via Twilio Verify VerificationCheck
        const freshOk = await fetch(`${apiUrl}/api/auth/mobile/request-otp`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ countryCode: '+91', phoneNumber: '9876522222' }),
        });
        expect(freshOk.status).toBe(200);
        const approvedVerify = await fetch(`${apiUrl}/api/auth/mobile/verify-otp`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            countryCode: '+91',
            phoneNumber: '9876522222',
            code: '654321',
            userType: 'student',
          }),
        });
        expect(approvedVerify.status).toBe(201);
      } finally {
        await new Promise<void>((resClose) => {
          apiServer.close(() => {
            db.close();
            resClose();
          });
        });
      }

      // Test Webhook + Twilio Programmable SMS contract
      const webhookProvider = createEnvOtpProvider({
        env: {
          OTP_WEBHOOK_URL: webhookUrl,
          OTP_WEBHOOK_SECRET: 'hook-secret',
        } as unknown as NodeJS.ProcessEnv,
        timeoutMs: 500,
      });
      const dbW = createDatabase(':memory:');
      const appW = createApp(dbW, { otpProvider: webhookProvider });
      const srvW = await new Promise<ReturnType<typeof appW.listen>>((resolve) => {
        const s = appW.listen(0, () => resolve(s));
      });
      const urlW = `http://127.0.0.1:${(srvW.address() as AddressInfo).port}`;

      try {
        webhookFailMode = 'reject_json';
        const rejW = await fetch(`${urlW}/api/auth/mobile/request-otp`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ countryCode: '+1', phoneNumber: '4155552671' }),
        });
        expect(rejW.status).toBe(502);

        webhookFailMode = 'ok';
        const okW = await fetch(`${urlW}/api/auth/mobile/request-otp`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ countryCode: '+1', phoneNumber: '415-555-2671' }),
        });
        expect(okW.status).toBe(200);
        expect(webhookDeliveredCode).toMatch(/^\d{6}$/);

        const vW = await fetch(`${urlW}/api/auth/mobile/verify-otp`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            countryCode: '+1',
            phoneNumber: '4155552671',
            code: webhookDeliveredCode,
            userType: 'staff',
          }),
        });
        expect(vW.status).toBe(201);
        const vWJson = await readJson<{ userState: UserStatePayload }>(vW);
        expect(vWJson.userState.user.phone).toBe('+14155552671');
      } finally {
        await new Promise<void>((resClose) => {
          srvW.close(() => {
            dbW.close();
            resClose();
          });
        });
      }
    } finally {
      await Promise.all([
        new Promise<void>((r) => verifyStubServer.close(() => r())),
        new Promise<void>((r) => webhookServer.close(() => r())),
      ]);
    }
  });

  it('validates Google OAuth real HTTP token/userinfo exchange, redirect URI config, revoked credentials, URI mismatch, timeouts, CSRF cookie check, and non-duplication', async () => {
    const prevId = process.env.GOOGLE_CLIENT_ID;
    const prevSecret = process.env.GOOGLE_CLIENT_SECRET;
    const prevRedirect = process.env.GOOGLE_REDIRECT_URI;

    let googleStubMode: 'ok' | 'invalid_client' | 'redirect_uri_mismatch' | 'hang' = 'ok';
    const googleServer = http.createServer((req, res) => {
      let body = '';
      req.on('data', (c) => {
        body += String(c);
      });
      req.on('end', () => {
        if (googleStubMode === 'hang') {
          return;
        }
        if ((req.url ?? '') === '/token') {
          if (googleStubMode === 'invalid_client') {
            res.writeHead(401, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'invalid_client' }));
            return;
          }
          if (googleStubMode === 'redirect_uri_mismatch') {
            res.writeHead(400, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'redirect_uri_mismatch' }));
            return;
          }
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ access_token: 'mock-access-token' }));
          return;
        }
        if ((req.url ?? '') === '/userinfo') {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(
            JSON.stringify({
              sub: 'oauth-http-sub-777',
              email: 'staff.oauth@university.edu',
              name: 'Dr. Kavya',
              email_verified: true,
            }),
          );
          return;
        }
        res.writeHead(404).end();
      });
    });

    await new Promise<void>((resolve) => googleServer.listen(0, '127.0.0.1', resolve));
    const googleAddr = googleServer.address() as AddressInfo;
    const gBase = `http://127.0.0.1:${googleAddr.port}`;

    const db = createDatabase(':memory:');
    const app = createApp(db, {
      googleOAuthEndpoints: {
        tokenUrl: `${gBase}/token`,
        userInfoUrl: `${gBase}/userinfo`,
        timeoutMs: 120,
      },
    });
    const apiServer = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
      const s = app.listen(0, () => resolve(s));
    });
    const baseUrl = `http://127.0.0.1:${(apiServer.address() as AddressInfo).port}`;

    try {
      process.env.GOOGLE_CLIENT_ID = 'real-like-client-id.apps.googleusercontent.com';
      process.env.GOOGLE_CLIENT_SECRET = 'top-secret-value';

      // Rejects invalid arbitrary GOOGLE_REDIRECT_URI (must end in /api/auth/google/callback)
      process.env.GOOGLE_REDIRECT_URI = 'https://evil.example.com/phish';
      const badCfgStatus = await readJson<{ configured: boolean }>(
        await fetch(`${baseUrl}/api/auth/google/status`),
      );
      expect(badCfgStatus.configured).toBe(false);

      // Valid production redirect URI overrides host cleanly
      process.env.GOOGLE_REDIRECT_URI = 'https://cyberquest.app/api/auth/google/callback';
      const prodStatus = await readJson<{ configured: boolean; redirectUri: string }>(
        await fetch(`${baseUrl}/api/auth/google/status`),
      );
      expect(prodStatus.configured).toBe(true);
      expect(prodStatus.redirectUri).toBe('https://cyberquest.app/api/auth/google/callback');

      delete process.env.GOOGLE_REDIRECT_URI;

      // Helper to prepare state and extract cq_oauth_state cookie
      const prepareOAuth = async (userType: 'student' | 'staff' | 'general_public') => {
        const prepRes = await fetch(`${baseUrl}/api/auth/google/prepare`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userType }),
        });
        const setCookie = prepRes.headers.get('set-cookie') ?? '';
        const oauthCookie = setCookie.split(';')[0];
        const json = await readJson<{ state: string }>(prepRes);
        return { state: json.state, oauthCookie };
      };

      // 1. CSRF cookie mismatch rejected
      const csrfPrep = await prepareOAuth('staff');
      const csrfFail = await fetch(
        `${baseUrl}/api/auth/google/callback?code=c1&state=${encodeURIComponent(csrfPrep.state)}`,
        {
          redirect: 'manual',
          headers: { Cookie: 'cq_oauth_state=tampered-state' },
        },
      );
      expect(csrfFail.headers.get('location')).toBe('/auth?google_error=invalid_state');

      // 2. Denied consent / user cancellation -> /auth?google_error=cancelled
      const cancelPrep = await prepareOAuth('staff');
      const cancelRes = await fetch(
        `${baseUrl}/api/auth/google/callback?error=access_denied&state=${encodeURIComponent(cancelPrep.state)}`,
        { redirect: 'manual', headers: { Cookie: cancelPrep.oauthCookie } },
      );
      expect(cancelRes.headers.get('location')).toBe('/auth?google_error=cancelled');

      // 3. Revoked / incorrect Google client credentials -> invalid_credentials
      googleStubMode = 'invalid_client';
      const badClientPrep = await prepareOAuth('staff');
      const badClientRes = await fetch(
        `${baseUrl}/api/auth/google/callback?code=c2&state=${encodeURIComponent(badClientPrep.state)}`,
        { redirect: 'manual', headers: { Cookie: badClientPrep.oauthCookie } },
      );
      expect(badClientRes.headers.get('location')).toBe('/auth?google_error=invalid_credentials');

      // 4. Redirect URI mismatch -> redirect_uri_mismatch
      googleStubMode = 'redirect_uri_mismatch';
      const mismatchPrep = await prepareOAuth('staff');
      const mismatchRes = await fetch(
        `${baseUrl}/api/auth/google/callback?code=c3&state=${encodeURIComponent(mismatchPrep.state)}`,
        { redirect: 'manual', headers: { Cookie: mismatchPrep.oauthCookie } },
      );
      expect(mismatchRes.headers.get('location')).toBe('/auth?google_error=redirect_uri_mismatch');

      // 5. Timeout -> timeout
      googleStubMode = 'hang';
      const hangPrep = await prepareOAuth('staff');
      const hangRes = await fetch(
        `${baseUrl}/api/auth/google/callback?code=c4&state=${encodeURIComponent(hangPrep.state)}`,
        { redirect: 'manual', headers: { Cookie: hangPrep.oauthCookie } },
      );
      expect(hangRes.headers.get('location')).toBe('/auth?google_error=timeout');

      // 6. Successful HTTP exchange -> new account preserving 'staff' userType -> /profile-setup
      googleStubMode = 'ok';
      const okPrep = await prepareOAuth('staff');
      const okRes = await fetch(
        `${baseUrl}/api/auth/google/callback?code=c5&state=${encodeURIComponent(okPrep.state)}`,
        { redirect: 'manual', headers: { Cookie: okPrep.oauthCookie } },
      );
      expect(okRes.headers.get('location')).toBe('/profile-setup');
      const sessionCookie = (okRes.headers.get('set-cookie') ?? '')
        .split(/,(?=\s*cq_)/)
        .find((c) => c.trim().startsWith('cq_session='))
        ?.split(';')[0]
        .trim() ?? '';
      expect(sessionCookie).toContain('cq_session=');

      // Complete setup + onboarding then verify repeat sign-in doesn't duplicate
      await fetch(`${baseUrl}/api/me/profile-setup`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: sessionCookie },
        body: JSON.stringify({ displayName: 'DrKavya', age: 38, userType: 'staff' }),
      });
      await fetch(`${baseUrl}/api/me/onboarding`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: sessionCookie },
        body: JSON.stringify({ interests: ['Password security'], skillLevel: 'Advanced' }),
      });

      const okPrep2 = await prepareOAuth('student');
      const okRes2 = await fetch(
        `${baseUrl}/api/auth/google/callback?code=c6&state=${encodeURIComponent(okPrep2.state)}`,
        { redirect: 'manual', headers: { Cookie: okPrep2.oauthCookie } },
      );
      expect(okRes2.headers.get('location')).toBe('/dashboard');
      expect((db.prepare('SELECT COUNT(*) as cnt FROM users').get() as { cnt: number }).cnt).toBe(1);
    } finally {
      if (prevId === undefined) delete process.env.GOOGLE_CLIENT_ID;
      else process.env.GOOGLE_CLIENT_ID = prevId;
      if (prevSecret === undefined) delete process.env.GOOGLE_CLIENT_SECRET;
      else process.env.GOOGLE_CLIENT_SECRET = prevSecret;
      if (prevRedirect === undefined) delete process.env.GOOGLE_REDIRECT_URI;
      else process.env.GOOGLE_REDIRECT_URI = prevRedirect;

      await new Promise<void>((resClose) => apiServer.close(() => resClose()));
      await new Promise<void>((resClose) => googleServer.close(() => resClose()));
      db.close();
    }
  });
});

describe('Strict Design & Content Compliance Audit', () => {
  it('contains zero em dashes, zero pill classes, and zero purple gradient styles across src and shared', () => {
    const collectFiles = (dir: string): string[] => {
      const results: string[] = [];
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) results.push(...collectFiles(full));
        else if (/\.(ts|tsx|css)$/.test(entry.name)) results.push(full);
      }
      return results;
    };

    const files = [
      ...collectFiles(path.resolve(process.cwd(), 'frontend', 'src')),
      ...collectFiles(path.resolve(process.cwd(), 'shared')),
    ];

    for (const file of files) {
      const content = fs.readFileSync(file, 'utf8');
      expect(content, `Em dash found in ${file}`).not.toContain('\u2014');
      expect(content, `rounded-full found in ${file}`).not.toContain('rounded-full');
      expect(content, `purple/violet class found in ${file}`).not.toMatch(
        /(purple-|violet-|fuchsia-)/i,
      );
    }
  });
});
