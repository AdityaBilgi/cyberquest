import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import express, { type Request, type Response } from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import type { DatabaseSync } from 'node:sqlite';
import {
  generateToken,
  hashPassword,
  hashShortCode,
  isValidEmail,
  normalizePhoneNumber,
  verifyPassword,
} from './auth.ts';
import {
  adaptOtpSenderToProvider,
  createEnvOtpProvider,
  type OtpProvider,
  type OtpProviderMode,
  type OtpSender,
  OtpServiceError,
  requestMobileOtp,
  verifyMobileOtp,
} from './otpService.ts';
import {
  buildLeaderboard,
  buildUserState,
  recordGameSession,
  updateCharacterCustomization,
} from './userState.ts';
import type {
  ActiveDraftGame,
  AgeGroup,
  CyberInterest,
  GameId,
  SkillLevel,
  UserType,
} from '../../shared/types.ts';
import {
  calculateAgeFromDob,
  deriveAgeGroupFromAge,
  GAME_CATALOG,
  VALID_USER_TYPES,
  validateAgeValue,
} from '../../shared/progression.ts';

const SESSION_COOKIE_NAME = 'cq_session';
const VALID_GAME_IDS = new Set<string>(GAME_CATALOG.map((g) => g.id));
const VALID_SKILL_LEVELS = new Set<SkillLevel>(['Beginner', 'Intermediate', 'Advanced']);
const VALID_USER_TYPE_SET = new Set<UserType>(VALID_USER_TYPES);

export interface GoogleUserInfo {
  sub: string;
  email: string;
  name?: string;
  emailVerified: boolean;
}

export interface CreateAppOptions {
  serveStatic?: boolean;
  otpSender?: OtpSender;
  otpProvider?: OtpProvider;
  googleOAuthVerifier?: (
    code: string,
    cfg: { clientId: string; clientSecret: string; redirectUri: string },
  ) => Promise<GoogleUserInfo>;
  googleOAuthEndpoints?: {
    tokenUrl?: string;
    userInfoUrl?: string;
    timeoutMs?: number;
  };
  now?: () => number;
}

function parseValidUserType(value: unknown): UserType | null {
  return typeof value === 'string' && VALID_USER_TYPE_SET.has(value as UserType)
    ? (value as UserType)
    : null;
}

interface GuestMigrationPayload {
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
    bonusPoints?: number;
    durationSeconds: number;
    completed: boolean;
    conceptsLearned: string[];
    areasToImprove: string[];
    answers: Array<{
      challengeId: string;
      challengeTitle: string;
      correct: boolean;
      pointsEarned: number;
      xpEarned: number;
      userChoiceSummary: string;
      expectedSummary: string;
      concept: string;
    }>;
    createdAt?: string;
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

export function createApp(db: DatabaseSync, options?: CreateAppOptions): express.Express {
  const app = express();
  const getNowMs = options?.now ?? (() => Date.now());
  const resolveOtpProvider = (): OtpProvider => {
    if (options?.otpProvider) return options.otpProvider;
    if (options?.otpSender) return adaptOtpSenderToProvider(options.otpSender);
    return createEnvOtpProvider();
  };

  app.use(
    cors({
      origin: true,
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  const createSessionForUser = (res: Response, userId: string): string => {
    const token = generateToken();
    const now = new Date();
    const expires = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
    db.prepare(
      'INSERT INTO auth_sessions (token, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)',
    ).run(token, userId, now.toISOString(), expires.toISOString());

    res.cookie(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 14 * 24 * 60 * 60 * 1000,
    });
    return token;
  };

  const getAuthenticatedUserId = (req: Request): string | null => {
    const cookieToken = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
    const authHeader = req.headers.authorization;
    const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;
    const token = cookieToken || bearerToken;
    if (!token) return null;

    const row = db
      .prepare('SELECT user_id, expires_at FROM auth_sessions WHERE token = ?')
      .get(token) as { user_id: string; expires_at: string } | undefined;
    if (!row) return null;
    if (row.expires_at < new Date().toISOString()) {
      db.prepare('DELETE FROM auth_sessions WHERE token = ?').run(token);
      return null;
    }
    return row.user_id;
  };

  const applyGuestMigration = (userId: string, migration?: GuestMigrationPayload) => {
    if (!migration) return;

    if (migration.onboardingCompleted) {
      const validAge =
        typeof migration.age === 'number' && validateAgeValue(migration.age).valid
          ? migration.age
          : null;
      const derivedGroup = validAge !== null ? deriveAgeGroupFromAge(validAge) : migration.ageGroup ?? null;
      db.prepare(
        `UPDATE users
         SET onboarding_completed = 1,
             user_type = COALESCE(user_type, ?),
             age = COALESCE(age, ?),
             age_group = COALESCE(?, age_group),
             interests_json = ?,
             skill_level = ?,
             updated_at = ?
         WHERE id = ?`,
      ).run(
        parseValidUserType(migration.userType),
        validAge,
        derivedGroup,
        JSON.stringify(Array.isArray(migration.interests) ? migration.interests : []),
        VALID_SKILL_LEVELS.has(migration.skillLevel ?? 'Beginner')
          ? migration.skillLevel ?? 'Beginner'
          : 'Beginner',
        new Date(getNowMs()).toISOString(),
        userId,
      );
    }

    if (Array.isArray(migration.sessions)) {
      for (const s of migration.sessions.slice(0, 30)) {
        if (!VALID_GAME_IDS.has(s.gameId)) continue;
        recordGameSession(db, userId, {
          gameId: s.gameId,
          difficulty: VALID_SKILL_LEVELS.has(s.difficulty) ? s.difficulty : 'Beginner',
          score: Math.max(0, Math.round(s.score)),
          maxScore: Math.max(1, Math.round(s.maxScore)),
          accuracy: Math.min(100, Math.max(0, Math.round(s.accuracy))),
          correctCount: Math.max(0, Math.round(s.correctCount)),
          incorrectCount: Math.max(0, Math.round(s.incorrectCount)),
          bonusPoints: Math.max(0, Math.round(s.bonusPoints ?? 0)),
          durationSeconds: Math.max(1, Math.round(s.durationSeconds)),
          completed: Boolean(s.completed),
          conceptsLearned: Array.isArray(s.conceptsLearned) ? s.conceptsLearned : [],
          areasToImprove: Array.isArray(s.areasToImprove) ? s.areasToImprove : [],
          answers: Array.isArray(s.answers) ? s.answers : [],
          createdAt: s.createdAt,
        });
      }
    }

    if (migration.activeDraft && VALID_GAME_IDS.has(migration.activeDraft.gameId)) {
      db.prepare(
        `INSERT OR REPLACE INTO active_drafts (
          user_id, game_id, difficulty, current_step, total_steps, current_score, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        userId,
        migration.activeDraft.gameId,
        migration.activeDraft.difficulty,
        migration.activeDraft.currentStep,
        migration.activeDraft.totalSteps,
        migration.activeDraft.currentScore,
        migration.activeDraft.updatedAt,
      );
    }

    if (migration.character) {
      updateCharacterCustomization(db, userId, migration.character);
    }
  };

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'cyberquest-api' });
  });

  app.post('/api/auth/signup', (req, res) => {
    const { email, password, username, userType, guestMigration } = req.body ?? {};
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const cleanPassword = typeof password === 'string' ? password : '';
    const cleanUsername =
      typeof username === 'string' && username.trim().length >= 2
        ? username.trim().slice(0, 32)
        : normalizedEmail.split('@')[0] || 'CyberPlayer';
    const cleanUserType = parseValidUserType(userType);

    if (!isValidEmail(normalizedEmail)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (cleanPassword.length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters long.' });
      return;
    }

    const existing = db
      .prepare('SELECT id FROM users WHERE email = ?')
      .get(normalizedEmail) as { id: string } | undefined;
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists. Please log in instead.' });
      return;
    }

    const userId = crypto.randomUUID();
    const passwordHash = hashPassword(cleanPassword);
    const nowIso = new Date(getNowMs()).toISOString();

    db.prepare(
      `INSERT INTO users (
        id, email, username, password_hash, auth_provider, user_type, onboarding_completed,
        interests_json, skill_level, total_xp, current_streak, leaderboard_opt_in, created_at, updated_at
      ) VALUES (?, ?, ?, ?, 'email', ?, 0, '[]', 'Beginner', 0, 0, 1, ?, ?)`,
    ).run(userId, normalizedEmail, cleanUsername, passwordHash, cleanUserType, nowIso, nowIso);

    applyGuestMigration(userId, guestMigration);
    const token = createSessionForUser(res, userId);
    const userState = buildUserState(db, userId);
    res.status(201).json({ token, userState });
  });

  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body ?? {};
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const cleanPassword = typeof password === 'string' ? password : '';

    if (!isValidEmail(normalizedEmail) || !cleanPassword) {
      res.status(400).json({ error: 'Enter both a valid email address and your password.' });
      return;
    }

    const user = db
      .prepare('SELECT id, password_hash, auth_provider FROM users WHERE email = ?')
      .get(normalizedEmail) as
      | { id: string; password_hash: string | null; auth_provider: string }
      | undefined;

    if (!user) {
      res.status(401).json({ error: 'No account matched that email and password.' });
      return;
    }

    if (user.auth_provider === 'google' && !user.password_hash) {
      res.status(400).json({
        error: 'This account uses Google Sign-In. Click Continue with Google to access it.',
      });
      return;
    }

    if (!verifyPassword(cleanPassword, user.password_hash)) {
      res.status(401).json({ error: 'Incorrect email or password. Please try again.' });
      return;
    }

    const token = createSessionForUser(res, user.id);
    const userState = buildUserState(db, user.id);
    res.json({ token, userState });
  });

  const pendingGoogleStates = new Map<
    string,
    { userType?: UserType | null; guestMigration?: GuestMigrationPayload; expiresAt: number }
  >();

  const getGoogleOAuthConfig = (req: Request) => {
    const clientId = (process.env.GOOGLE_CLIENT_ID ?? '').trim();
    const clientSecret = (process.env.GOOGLE_CLIENT_SECRET ?? '').trim();
    const configuredRedirect = (process.env.GOOGLE_REDIRECT_URI ?? '').trim();

    let redirectUri = '';
    let redirectConfigError: string | null = null;

    if (configuredRedirect) {
      try {
        const parsed = new URL(configuredRedirect);
        const validProtocol = parsed.protocol === 'https:' || parsed.protocol === 'http:';
        const validCallbackPath = parsed.pathname === '/api/auth/google/callback';
        if (!validProtocol || !validCallbackPath || parsed.search || parsed.hash) {
          redirectConfigError =
            'GOOGLE_REDIRECT_URI must be an exact http(s) URL ending in /api/auth/google/callback with no query string.';
        } else {
          redirectUri = parsed.toString();
        }
      } catch {
        redirectConfigError = 'GOOGLE_REDIRECT_URI is not a valid URL.';
      }
    } else {
      const forwardedHost =
        typeof req.headers['x-forwarded-host'] === 'string'
          ? req.headers['x-forwarded-host'].split(',')[0].trim()
          : '';
      const rawHost = (forwardedHost || req.get('host') || '').trim();
      const safeHost = /^[a-zA-Z0-9.-]+(:\d{1,5})?$/.test(rawHost) ? rawHost : 'localhost:3001';
      const forwardedProto =
        typeof req.headers['x-forwarded-proto'] === 'string'
          ? req.headers['x-forwarded-proto'].split(',')[0].trim()
          : '';
      const proto = forwardedProto === 'https' ? 'https' : req.protocol || 'http';
      redirectUri = `${proto}://${safeHost}/api/auth/google/callback`;
    }

    return {
      configured: Boolean(clientId && clientSecret && !redirectConfigError),
      clientId,
      clientSecret,
      redirectUri,
      redirectConfigError,
    };
  };

  app.get('/api/auth/providers/status', (req, res) => {
    const cfg = getGoogleOAuthConfig(req);
    const provider = resolveOtpProvider();
    const mobileOtpProviderMode: OtpProviderMode = provider.mode;
    res.json({
      googleConfigured: cfg.configured,
      googleRedirectUri: cfg.redirectUri,
      mobileOtpConfigured: provider.isConfigured(),
      mobileOtpProviderMode,
    });
  });

  app.get('/api/auth/google/status', (req, res) => {
    const cfg = getGoogleOAuthConfig(req);
    res.json({
      configured: cfg.configured,
      redirectUri: cfg.redirectUri,
    });
  });

  app.post('/api/auth/google/prepare', (req, res) => {
    const nowMs = getNowMs();
    for (const [key, value] of pendingGoogleStates.entries()) {
      if (value.expiresAt < nowMs) pendingGoogleStates.delete(key);
    }

    const cfg = getGoogleOAuthConfig(req);
    const state = crypto.randomBytes(24).toString('hex');
    const { userType, guestMigration } = req.body ?? {};
    pendingGoogleStates.set(state, {
      userType: parseValidUserType(userType),
      guestMigration,
      expiresAt: nowMs + 5 * 60 * 1000,
    });
    res.cookie('cq_oauth_state', state, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 5 * 60 * 1000,
    });
    res.json({
      state,
      configured: cfg.configured,
      redirectUri: cfg.redirectUri,
    });
  });

  app.get('/api/auth/google/start', (req, res) => {
    const cfg = getGoogleOAuthConfig(req);
    if (!cfg.configured) {
      res.redirect('/auth?google_setup=1');
      return;
    }

    const incomingState = typeof req.query.state === 'string' ? req.query.state : '';
    const queryUserType = parseValidUserType(req.query.userType);
    let state = incomingState;
    if (!state || !pendingGoogleStates.has(state)) {
      state = crypto.randomBytes(24).toString('hex');
      pendingGoogleStates.set(state, {
        userType: queryUserType,
        expiresAt: getNowMs() + 5 * 60 * 1000,
      });
    }

    res.cookie('cq_oauth_state', state, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 5 * 60 * 1000,
    });

    const params = new URLSearchParams({
      client_id: cfg.clientId,
      redirect_uri: cfg.redirectUri,
      response_type: 'code',
      scope: 'openid email profile',
      prompt: 'select_account',
      state,
    });

    res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
  });

  class GoogleOAuthFlowError extends Error {
    code: string;
    constructor(code: string) {
      super(code);
      this.code = code;
    }
  }

  const defaultVerifyGoogleCode = async (
    code: string,
    cfg: { clientId: string; clientSecret: string; redirectUri: string },
  ): Promise<GoogleUserInfo> => {
    const tokenUrl =
      options?.googleOAuthEndpoints?.tokenUrl ?? 'https://oauth2.googleapis.com/token';
    const userInfoUrl =
      options?.googleOAuthEndpoints?.userInfoUrl ?? 'https://openidconnect.googleapis.com/v1/userinfo';
    const timeoutMs = options?.googleOAuthEndpoints?.timeoutMs ?? 10_000;

    let tokenRes: globalThis.Response;
    try {
      tokenRes = await fetch(tokenUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          client_id: cfg.clientId,
          client_secret: cfg.clientSecret,
          redirect_uri: cfg.redirectUri,
          grant_type: 'authorization_code',
        }),
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (err) {
      if (err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError')) {
        throw new GoogleOAuthFlowError('timeout');
      }
      throw new GoogleOAuthFlowError('server');
    }

    const tokenJson = (await tokenRes.json().catch(() => ({}))) as {
      access_token?: string;
      error?: string;
    };
    if (!tokenRes.ok) {
      if (tokenJson.error === 'redirect_uri_mismatch') {
        throw new GoogleOAuthFlowError('redirect_uri_mismatch');
      }
      if (tokenJson.error === 'invalid_client' || tokenJson.error === 'unauthorized_client') {
        throw new GoogleOAuthFlowError('invalid_credentials');
      }
      throw new GoogleOAuthFlowError('token_exchange');
    }

    if (!tokenJson.access_token) {
      throw new GoogleOAuthFlowError('missing_token');
    }

    let userInfoRes: globalThis.Response;
    try {
      userInfoRes = await fetch(userInfoUrl, {
        headers: { Authorization: `Bearer ${tokenJson.access_token}` },
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (err) {
      if (err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError')) {
        throw new GoogleOAuthFlowError('timeout');
      }
      throw new GoogleOAuthFlowError('userinfo');
    }

    if (!userInfoRes.ok) {
      throw new GoogleOAuthFlowError('userinfo');
    }

    const profile = (await userInfoRes.json()) as {
      sub?: string;
      email?: string;
      name?: string;
      email_verified?: boolean;
    };
    const email = (profile.email ?? '').trim().toLowerCase();
    const sub = (profile.sub ?? email).trim();
    return {
      sub,
      email,
      name: profile.name,
      emailVerified: profile.email_verified !== false,
    };
  };

  app.get('/api/auth/google/callback', async (req, res) => {
    const cfg = getGoogleOAuthConfig(req);
    const verifier = options?.googleOAuthVerifier ?? defaultVerifyGoogleCode;
    if (!cfg.configured && !options?.googleOAuthVerifier) {
      res.redirect('/auth?google_setup=1');
      return;
    }

    const errorParam = typeof req.query.error === 'string' ? req.query.error : '';
    if (errorParam) {
      res.clearCookie('cq_oauth_state', { path: '/' });
      res.redirect(
        errorParam === 'access_denied'
          ? '/auth?google_error=cancelled'
          : '/auth?google_error=denied',
      );
      return;
    }

    const code = typeof req.query.code === 'string' ? req.query.code : '';
    const state = typeof req.query.state === 'string' ? req.query.state : '';
    const stateCookie =
      typeof req.cookies?.cq_oauth_state === 'string' ? req.cookies.cq_oauth_state : '';
    res.clearCookie('cq_oauth_state', { path: '/' });

    const pending = pendingGoogleStates.get(state);
    pendingGoogleStates.delete(state);

    const cookieMismatch = Boolean(
      stateCookie &&
        (stateCookie.length !== state.length ||
          !crypto.timingSafeEqual(Buffer.from(stateCookie), Buffer.from(state))),
    );

    if (!code || !pending || pending.expiresAt < getNowMs() || cookieMismatch) {
      res.redirect('/auth?google_error=invalid_state');
      return;
    }

    try {
      const profile = await verifier(code, cfg);
      const normalizedEmail = (profile.email ?? '').trim().toLowerCase();
      const googleSub = (profile.sub ?? '').trim();
      if (!isValidEmail(normalizedEmail) || !googleSub || !profile.emailVerified) {
        res.redirect('/auth?google_error=unverified_email');
        return;
      }

      const cleanName =
        profile.name && profile.name.trim().length >= 2
          ? profile.name.trim().slice(0, 32)
          : normalizedEmail.split('@')[0] || 'GooglePlayer';
      const nowIso = new Date(getNowMs()).toISOString();

      const existing = db
        .prepare('SELECT id, google_sub, user_type FROM users WHERE google_sub = ? OR email = ?')
        .get(googleSub, normalizedEmail) as
        | { id: string; google_sub: string | null; user_type: UserType | null }
        | undefined;

      let userId: string;
      if (existing) {
        userId = existing.id;
        db.prepare(
          `UPDATE users
           SET google_sub = COALESCE(google_sub, ?),
               user_type = COALESCE(user_type, ?),
               updated_at = ?
           WHERE id = ?`,
        ).run(googleSub, pending.userType ?? null, nowIso, userId);
      } else {
        userId = crypto.randomUUID();
        db.prepare(
          `INSERT INTO users (
            id, email, google_sub, username, password_hash, auth_provider, user_type,
            onboarding_completed, interests_json, skill_level, total_xp, current_streak,
            leaderboard_opt_in, created_at, updated_at
          ) VALUES (?, ?, ?, ?, NULL, 'google', ?, 0, '[]', 'Beginner', 0, 0, 1, ?, ?)`,
        ).run(
          userId,
          normalizedEmail,
          googleSub,
          cleanName,
          pending.userType ?? null,
          nowIso,
          nowIso,
        );
        applyGuestMigration(userId, pending.guestMigration);
      }

      createSessionForUser(res, userId);
      const userState = buildUserState(db, userId);
      if (!userState?.user.profileCompleted) {
        res.redirect('/profile-setup');
      } else if (!userState.user.onboardingCompleted) {
        res.redirect('/onboarding');
      } else {
        res.redirect('/dashboard');
      }
    } catch (err) {
      const errCode = err instanceof GoogleOAuthFlowError ? err.code : 'server';
      res.redirect(`/auth?google_error=${encodeURIComponent(errCode)}`);
    }
  });

  app.post('/api/auth/mobile/request-otp', async (req, res) => {
    const { countryCode, phoneNumber } = req.body ?? {};
    const norm = normalizePhoneNumber(
      typeof countryCode === 'string' ? countryCode : '+91',
      typeof phoneNumber === 'string' ? phoneNumber : '',
    );
    if (!norm.valid || !norm.e164) {
      res.status(400).json({ error: norm.error ?? 'Enter a valid mobile number.' });
      return;
    }

    try {
      const provider = resolveOtpProvider();
      const result = await requestMobileOtp(db, norm.e164, provider, getNowMs());
      res.json({ ok: true, ...result });
    } catch (err) {
      if (err instanceof OtpServiceError) {
        res.status(err.status).json({
          error: err.message,
          retryAfterSeconds: err.retryAfterSeconds,
        });
        return;
      }
      res.status(500).json({ error: 'Unable to send OTP right now. Please try again.' });
    }
  });

  app.post('/api/auth/mobile/verify-otp', async (req, res) => {
    const { countryCode, phoneNumber, code, userType, guestMigration } = req.body ?? {};
    const norm = normalizePhoneNumber(
      typeof countryCode === 'string' ? countryCode : '+91',
      typeof phoneNumber === 'string' ? phoneNumber : '',
    );
    if (!norm.valid || !norm.e164) {
      res.status(400).json({ error: norm.error ?? 'Enter a valid mobile number.' });
      return;
    }

    try {
      const provider = resolveOtpProvider();
      await verifyMobileOtp(
        db,
        norm.e164,
        typeof code === 'string' ? code : '',
        getNowMs(),
        provider,
      );
    } catch (err) {
      if (err instanceof OtpServiceError) {
        res.status(err.status).json({
          error: err.message,
          retryAfterSeconds: err.retryAfterSeconds,
        });
        return;
      }
      res.status(400).json({ error: 'OTP verification failed.' });
      return;
    }

    const cleanUserType = parseValidUserType(userType);
    const nowIso = new Date(getNowMs()).toISOString();
    const existing = db
      .prepare('SELECT id FROM users WHERE phone = ?')
      .get(norm.e164) as { id: string } | undefined;

    let userId: string;
    let isNewUser = false;
    if (existing) {
      userId = existing.id;
      db.prepare(
        `UPDATE users
         SET user_type = COALESCE(user_type, ?),
             updated_at = ?
         WHERE id = ?`,
      ).run(cleanUserType, nowIso, userId);
    } else {
      isNewUser = true;
      userId = crypto.randomUUID();
      db.prepare(
        `INSERT INTO users (
          id, email, phone, username, password_hash, auth_provider, user_type,
          onboarding_completed, interests_json, skill_level, total_xp, current_streak,
          leaderboard_opt_in, created_at, updated_at
        ) VALUES (?, NULL, ?, 'CyberPlayer', NULL, 'mobile', ?, 0, '[]', 'Beginner', 0, 0, 1, ?, ?)`,
      ).run(userId, norm.e164, cleanUserType, nowIso, nowIso);
      applyGuestMigration(userId, guestMigration);
    }

    const token = createSessionForUser(res, userId);
    const userState = buildUserState(db, userId);
    res.status(isNewUser ? 201 : 200).json({ token, userState, isNewUser });
  });

  app.post('/api/auth/forgot-password', (req, res) => {
    const { email } = req.body ?? {};
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

    if (!isValidEmail(normalizedEmail)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }

    const user = db
      .prepare('SELECT id, auth_provider FROM users WHERE email = ?')
      .get(normalizedEmail) as { id: string; auth_provider: string } | undefined;

    if (!user) {
      res.status(404).json({ error: 'No registered email account was found for that address.' });
      return;
    }

    const code = String(crypto.randomInt(100000, 999999));
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
    db.prepare(
      'INSERT OR REPLACE INTO password_resets (email, code_hash, expires_at) VALUES (?, ?, ?)',
    ).run(normalizedEmail, hashShortCode(code), expiresAt);

    res.json({
      message: 'A 6-digit reset verification code has been generated for local demo verification.',
      simulatedInboxCode: code,
    });
  });

  app.post('/api/auth/reset-password', (req, res) => {
    const { email, code, newPassword } = req.body ?? {};
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const cleanCode = typeof code === 'string' ? code.trim() : '';
    const cleanPassword = typeof newPassword === 'string' ? newPassword : '';

    if (!isValidEmail(normalizedEmail) || cleanCode.length !== 6) {
      res.status(400).json({ error: 'Provide a valid email address and 6-digit verification code.' });
      return;
    }
    if (cleanPassword.length < 8) {
      res.status(400).json({ error: 'New password must be at least 8 characters long.' });
      return;
    }

    const resetRow = db
      .prepare('SELECT code_hash, expires_at FROM password_resets WHERE email = ?')
      .get(normalizedEmail) as { code_hash: string; expires_at: string } | undefined;

    if (!resetRow || resetRow.code_hash !== hashShortCode(cleanCode)) {
      res.status(400).json({ error: 'Invalid reset verification code.' });
      return;
    }
    if (resetRow.expires_at < new Date().toISOString()) {
      res.status(400).json({ error: 'Reset code expired. Please request a new code.' });
      return;
    }

    const newHash = hashPassword(cleanPassword);
    db.prepare("UPDATE users SET password_hash = ?, auth_provider = 'email' WHERE email = ?").run(
      newHash,
      normalizedEmail,
    );
    db.prepare('DELETE FROM password_resets WHERE email = ?').run(normalizedEmail);

    res.json({ message: 'Password updated successfully. You can now sign in.' });
  });

  app.post('/api/auth/logout', (req, res) => {
    const token = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
    if (token) {
      db.prepare('DELETE FROM auth_sessions WHERE token = ?').run(token);
    }
    res.clearCookie(SESSION_COOKIE_NAME, { path: '/' });
    res.json({ ok: true });
  });

  app.get('/api/auth/session', (req, res) => {
    const userId = getAuthenticatedUserId(req);
    if (!userId) {
      res.json({ authenticated: false, userState: null });
      return;
    }
    const userState = buildUserState(db, userId);
    res.json({ authenticated: Boolean(userState), userState: userState ?? null });
  });

  app.get('/api/me', (req, res) => {
    const userId = getAuthenticatedUserId(req);
    if (!userId) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const userState = buildUserState(db, userId);
    if (!userState) {
      res.status(404).json({ error: 'User profile not found.' });
      return;
    }
    res.json({ userState });
  });

  app.patch('/api/me/profile-setup', (req, res) => {
    const userId = getAuthenticatedUserId(req);
    if (!userId) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const existing = buildUserState(db, userId);
    if (!existing) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }

    const { displayName, username, dateOfBirth, age, userType } = req.body ?? {};
    const rawName =
      typeof displayName === 'string'
        ? displayName
        : typeof username === 'string'
          ? username
          : existing.user.username;
    const cleanName = rawName.trim().slice(0, 32);
    if (cleanName.length < 2) {
      res.status(400).json({ error: 'Please enter a display name with at least 2 characters.' });
      return;
    }

    const resolvedUserType = parseValidUserType(userType) ?? existing.user.userType;
    if (!resolvedUserType) {
      res.status(400).json({ error: 'Please select a user type: Student, Staff, or General Public.' });
      return;
    }

    let resolvedAge: number | null = existing.user.age;
    if (typeof dateOfBirth === 'string' && dateOfBirth.trim()) {
      const parsed = calculateAgeFromDob(dateOfBirth, new Date(getNowMs()));
      if (!parsed.valid || parsed.age === null) {
        res.status(400).json({ error: parsed.error ?? 'Invalid date of birth.' });
        return;
      }
      resolvedAge = parsed.age;
    } else if (age !== undefined && age !== null && age !== '') {
      const parsed = validateAgeValue(Number(age));
      if (!parsed.valid || parsed.age === null) {
        res.status(400).json({ error: parsed.error ?? 'Invalid age value.' });
        return;
      }
      resolvedAge = parsed.age;
    }

    if (resolvedAge === null) {
      res.status(400).json({ error: 'Select your age or date of birth to continue.' });
      return;
    }

    const nextAgeGroup = deriveAgeGroupFromAge(resolvedAge);
    const nextLeaderboardOptIn =
      resolvedAge < 13 && existing.user.age === null ? 0 : existing.user.leaderboardOptIn ? 1 : 0;
    const nowIso = new Date(getNowMs()).toISOString();

    db.prepare(
      `UPDATE users
       SET username = ?, user_type = ?, age = ?, age_group = ?, leaderboard_opt_in = ?, updated_at = ?
       WHERE id = ?`,
    ).run(cleanName, resolvedUserType, resolvedAge, nextAgeGroup, nextLeaderboardOptIn, nowIso, userId);

    res.json({ userState: buildUserState(db, userId) });
  });

  app.patch('/api/me/onboarding', (req, res) => {
    const userId = getAuthenticatedUserId(req);
    if (!userId) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const existing = buildUserState(db, userId);
    if (!existing) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }

    const { username, ageGroup, age, dateOfBirth, userType, interests, skillLevel } = req.body ?? {};
    const cleanUsername =
      typeof username === 'string' && username.trim().length >= 2
        ? username.trim().slice(0, 32)
        : existing.user.username;
    if (cleanUsername.length < 2) {
      res.status(400).json({ error: 'Please enter a username with at least 2 characters.' });
      return;
    }

    let resolvedAge: number | null = existing.user.age;
    if (typeof dateOfBirth === 'string' && dateOfBirth.trim()) {
      const parsed = calculateAgeFromDob(dateOfBirth, new Date(getNowMs()));
      if (!parsed.valid || parsed.age === null) {
        res.status(400).json({ error: parsed.error ?? 'Invalid date of birth.' });
        return;
      }
      resolvedAge = parsed.age;
    } else if (age !== undefined && age !== null && age !== '') {
      const parsed = validateAgeValue(Number(age));
      if (!parsed.valid || parsed.age === null) {
        res.status(400).json({ error: parsed.error ?? 'Invalid age.' });
        return;
      }
      resolvedAge = parsed.age;
    }

    const resolvedAgeGroup =
      resolvedAge !== null
        ? deriveAgeGroupFromAge(resolvedAge)
        : ageGroup || existing.user.ageGroup;
    if (!resolvedAgeGroup) {
      res.status(400).json({ error: 'Please select an age or age group.' });
      return;
    }
    if (!Array.isArray(interests) || interests.length === 0) {
      res.status(400).json({ error: 'Select at least one cybersecurity interest.' });
      return;
    }
    const validLevel: SkillLevel = VALID_SKILL_LEVELS.has(skillLevel) ? skillLevel : 'Beginner';
    const nextUserType = parseValidUserType(userType) ?? existing.user.userType;
    const nowIso = new Date(getNowMs()).toISOString();

    db.prepare(
      `UPDATE users
       SET username = ?, user_type = ?, age = ?, age_group = ?, interests_json = ?, skill_level = ?, onboarding_completed = 1, updated_at = ?
       WHERE id = ?`,
    ).run(
      cleanUsername,
      nextUserType,
      resolvedAge,
      resolvedAgeGroup,
      JSON.stringify(interests),
      validLevel,
      nowIso,
      userId,
    );

    res.json({ userState: buildUserState(db, userId) });
  });

  app.patch('/api/me/profile', (req, res) => {
    const userId = getAuthenticatedUserId(req);
    if (!userId) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const existing = buildUserState(db, userId);
    if (!existing) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }

    const {
      username,
      userType,
      age,
      dateOfBirth,
      ageGroup,
      interests,
      skillLevel,
      leaderboardOptIn,
    } = req.body ?? {};
    const nextUsername =
      typeof username === 'string' && username.trim().length >= 2
        ? username.trim().slice(0, 32)
        : existing.user.username;

    let nextAge: number | null = existing.user.age;
    if (typeof dateOfBirth === 'string' && dateOfBirth.trim()) {
      const parsed = calculateAgeFromDob(dateOfBirth, new Date(getNowMs()));
      if (!parsed.valid || parsed.age === null) {
        res.status(400).json({ error: parsed.error ?? 'Invalid date of birth.' });
        return;
      }
      nextAge = parsed.age;
    } else if (age !== undefined && age !== null && age !== '') {
      const parsed = validateAgeValue(Number(age));
      if (!parsed.valid || parsed.age === null) {
        res.status(400).json({ error: parsed.error ?? 'Invalid age.' });
        return;
      }
      nextAge = parsed.age;
    }

    const nextAgeGroup =
      nextAge !== null && (dateOfBirth || age !== undefined)
        ? deriveAgeGroupFromAge(nextAge)
        : ageGroup !== undefined
          ? ageGroup
          : existing.user.ageGroup;
    const nextUserType =
      userType !== undefined ? parseValidUserType(userType) : existing.user.userType;
    if (userType !== undefined && !nextUserType) {
      res.status(400).json({ error: 'Invalid user type. Choose Student, Staff, or General Public.' });
      return;
    }

    const nextInterests = Array.isArray(interests) ? interests : existing.user.interests;
    const nextSkillLevel = VALID_SKILL_LEVELS.has(skillLevel)
      ? skillLevel
      : existing.user.skillLevel;
    const nextLeaderboardOptIn =
      typeof leaderboardOptIn === 'boolean'
        ? leaderboardOptIn
          ? 1
          : 0
        : existing.user.leaderboardOptIn
          ? 1
          : 0;
    const nowIso = new Date(getNowMs()).toISOString();

    db.prepare(
      `UPDATE users
       SET username = ?, user_type = ?, age = ?, age_group = ?, interests_json = ?, skill_level = ?, leaderboard_opt_in = ?, updated_at = ?
       WHERE id = ?`,
    ).run(
      nextUsername,
      nextUserType,
      nextAge,
      nextAgeGroup,
      JSON.stringify(nextInterests),
      nextSkillLevel,
      nextLeaderboardOptIn,
      nowIso,
      userId,
    );

    res.json({ userState: buildUserState(db, userId) });
  });

  app.post('/api/me/reset-progress', (req, res) => {
    const userId = getAuthenticatedUserId(req);
    if (!userId) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    db.prepare('DELETE FROM game_sessions WHERE user_id = ?').run(userId);
    db.prepare('DELETE FROM user_badges WHERE user_id = ?').run(userId);
    db.prepare('DELETE FROM daily_mission_claims WHERE user_id = ?').run(userId);
    db.prepare('DELETE FROM weekly_mission_claims WHERE user_id = ?').run(userId);
    db.prepare('DELETE FROM activity_days WHERE user_id = ?').run(userId);
    db.prepare('DELETE FROM active_drafts WHERE user_id = ?').run(userId);
    db.prepare('DELETE FROM character_customization WHERE user_id = ?').run(userId);
    db.prepare('UPDATE users SET total_xp = 0, current_streak = 0, last_active_date = NULL WHERE id = ?').run(
      userId,
    );

    res.json({ userState: buildUserState(db, userId) });
  });

  app.patch('/api/me/character', (req, res) => {
    const userId = getAuthenticatedUserId(req);
    if (!userId) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const body = req.body ?? {};
    const result = updateCharacterCustomization(db, userId, {
      characterId: typeof body.characterId === 'string' ? body.characterId : undefined,
      outfitId: typeof body.outfitId === 'string' ? body.outfitId : undefined,
      backpackId: typeof body.backpackId === 'string' ? body.backpackId : undefined,
      accessoryId: typeof body.accessoryId === 'string' ? body.accessoryId : undefined,
      shoesId: typeof body.shoesId === 'string' ? body.shoesId : undefined,
    });

    if (result.error) {
      res.status(result.status ?? 400).json({ error: result.error });
      return;
    }

    res.json({ userState: result.userState });
  });

  app.delete('/api/me', (req, res) => {
    const userId = getAuthenticatedUserId(req);
    if (!userId) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    db.prepare('DELETE FROM users WHERE id = ?').run(userId);
    res.clearCookie(SESSION_COOKIE_NAME, { path: '/' });
    res.json({ ok: true });
  });

  app.put('/api/games/draft', (req, res) => {
    const userId = getAuthenticatedUserId(req);
    if (!userId) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const { gameId, difficulty, currentStep, totalSteps, currentScore } = req.body ?? {};
    if (!VALID_GAME_IDS.has(gameId)) {
      res.status(400).json({ error: 'Invalid game identifier.' });
      return;
    }

    db.prepare(
      `INSERT OR REPLACE INTO active_drafts (
        user_id, game_id, difficulty, current_step, total_steps, current_score, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      userId,
      gameId,
      VALID_SKILL_LEVELS.has(difficulty) ? difficulty : 'Beginner',
      Math.max(1, Number(currentStep) || 1),
      Math.max(1, Number(totalSteps) || 5),
      Math.max(0, Number(currentScore) || 0),
      new Date().toISOString(),
    );

    res.json({ userState: buildUserState(db, userId) });
  });

  app.delete('/api/games/draft', (req, res) => {
    const userId = getAuthenticatedUserId(req);
    if (!userId) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    db.prepare('DELETE FROM active_drafts WHERE user_id = ?').run(userId);
    res.json({ userState: buildUserState(db, userId) });
  });

  app.post('/api/games/sessions', (req, res) => {
    const userId = getAuthenticatedUserId(req);
    if (!userId) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const body = req.body ?? {};
    if (!VALID_GAME_IDS.has(body.gameId)) {
      res.status(400).json({ error: 'Invalid gameId.' });
      return;
    }

    const result = recordGameSession(db, userId, {
      gameId: body.gameId,
      difficulty: VALID_SKILL_LEVELS.has(body.difficulty) ? body.difficulty : 'Beginner',
      score: Math.max(0, Math.round(Number(body.score) || 0)),
      maxScore: Math.max(1, Math.round(Number(body.maxScore) || 100)),
      accuracy: Math.min(100, Math.max(0, Math.round(Number(body.accuracy) || 0))),
      correctCount: Math.max(0, Math.round(Number(body.correctCount) || 0)),
      incorrectCount: Math.max(0, Math.round(Number(body.incorrectCount) || 0)),
      bonusPoints: Math.max(0, Math.round(Number(body.bonusPoints) || 0)),
      durationSeconds: Math.max(1, Math.round(Number(body.durationSeconds) || 30)),
      completed: body.completed !== false,
      conceptsLearned: Array.isArray(body.conceptsLearned) ? body.conceptsLearned : [],
      areasToImprove: Array.isArray(body.areasToImprove) ? body.areasToImprove : [],
      answers: Array.isArray(body.answers) ? body.answers : [],
    });

    res.status(201).json(result);
  });

  app.get('/api/leaderboard', (req, res) => {
    const currentUserId = getAuthenticatedUserId(req);
    const entries = buildLeaderboard(db, currentUserId);
    res.json({ entries });
  });

  if (options?.serveStatic) {
    const backendSrcDir = path.dirname(fileURLToPath(import.meta.url));
    const distDir =
      [
        path.resolve(backendSrcDir, '..', '..', 'frontend', 'dist'),
        path.resolve(process.cwd(), 'frontend', 'dist'),
        path.resolve(process.cwd(), 'dist'),
      ].find((dir) => fs.existsSync(dir)) ??
      path.resolve(backendSrcDir, '..', '..', 'frontend', 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('/{*splat}', (req, res, next) => {
        if (req.path.startsWith('/api')) {
          next();
          return;
        }
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  return app;
}
