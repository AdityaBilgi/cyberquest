import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { hashOtpCode, verifyOtpHash } from './auth.ts';

export const OTP_EXPIRY_MS = 5 * 60 * 1000;
export const OTP_RESEND_COOLDOWN_MS = 30 * 1000;
export const OTP_RATE_WINDOW_MS = 15 * 60 * 1000;
export const OTP_MAX_SENDS_PER_WINDOW = 5;
export const OTP_MAX_VERIFY_ATTEMPTS = 5;
export const DEFAULT_OTP_PROVIDER_TIMEOUT_MS = 10_000;

export type OtpProviderMode = 'twilio_verify' | 'twilio_sms' | 'webhook' | 'unconfigured';

export interface OtpDeliveryPayload {
  phone: string;
  code: string;
  expiresMinutes: number;
}

export interface OtpSender {
  isConfigured(): boolean;
  sendOtp(payload: OtpDeliveryPayload): Promise<void>;
}

export interface OtpProvider {
  readonly mode: OtpProviderMode;
  readonly usesManagedVerification: boolean;
  isConfigured(): boolean;
  requestVerification(phone: string, code: string | null, expiresMinutes: number): Promise<void>;
  checkManagedVerification?(phone: string, code: string): Promise<boolean>;
}

export interface OtpProviderStatusInfo {
  configured: boolean;
  mode: OtpProviderMode;
  missingEnvVars: string[];
}

export class OtpServiceError extends Error {
  status: number;
  retryAfterSeconds?: number;

  constructor(status: number, message: string, retryAfterSeconds?: number) {
    super(message);
    this.status = status;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

export function maskPhoneNumber(e164: string): string {
  if (e164.length <= 6) return e164;
  return `${e164.slice(0, 3)}****${e164.slice(-4)}`;
}

export function getOtpProviderStatus(
  env: NodeJS.ProcessEnv = process.env,
): OtpProviderStatusInfo {
  const twilioSid = (env.TWILIO_ACCOUNT_SID ?? '').trim();
  const twilioToken = (env.TWILIO_AUTH_TOKEN ?? '').trim();
  const twilioVerifySid = (env.TWILIO_VERIFY_SERVICE_SID ?? '').trim();
  const twilioFrom = (env.TWILIO_FROM_NUMBER ?? '').trim();
  const webhookUrl = (env.OTP_WEBHOOK_URL ?? '').trim();

  if (twilioSid && twilioToken && twilioVerifySid) {
    return { configured: true, mode: 'twilio_verify', missingEnvVars: [] };
  }
  if (twilioSid && twilioToken && twilioFrom) {
    return { configured: true, mode: 'twilio_sms', missingEnvVars: [] };
  }
  if (webhookUrl) {
    return { configured: true, mode: 'webhook', missingEnvVars: [] };
  }

  return {
    configured: false,
    mode: 'unconfigured',
    missingEnvVars: [
      'TWILIO_ACCOUNT_SID',
      'TWILIO_AUTH_TOKEN',
      'TWILIO_VERIFY_SERVICE_SID (or TWILIO_FROM_NUMBER)',
      'OTP_WEBHOOK_URL',
    ],
  };
}

function mapProviderHttpError(status: number, contextLabel: string): OtpServiceError {
  if (status === 401 || status === 403) {
    return new OtpServiceError(
      502,
      `${contextLabel} authentication failed. Verify your server-side provider credentials.`,
    );
  }
  if (status === 429) {
    return new OtpServiceError(
      429,
      `${contextLabel} rate limit reached. Please wait briefly before requesting again.`,
      30,
    );
  }
  if (status === 400 || status === 404) {
    return new OtpServiceError(
      502,
      `${contextLabel} rejected the recipient or request parameters. Check your mobile number and sender configuration.`,
    );
  }
  return new OtpServiceError(
    502,
    `${contextLabel} is temporarily unavailable. Please try again shortly.`,
  );
}

function mapFetchException(err: unknown, contextLabel: string): OtpServiceError {
  if (err instanceof OtpServiceError) return err;
  if (
    err instanceof Error &&
    (err.name === 'TimeoutError' ||
      err.name === 'AbortError' ||
      /timed out/i.test(err.message))
  ) {
    return new OtpServiceError(
      504,
      `${contextLabel} timed out while delivering the verification OTP. Please try again.`,
    );
  }
  return new OtpServiceError(
    502,
    `Unable to reach ${contextLabel}. Check network connectivity and provider settings.`,
  );
}

export interface CreateEnvProviderOptions {
  env?: NodeJS.ProcessEnv;
  timeoutMs?: number;
  twilioApiBaseUrl?: string;
  twilioVerifyBaseUrl?: string;
}

export function createEnvOtpProvider(options?: CreateEnvProviderOptions): OtpProvider {
  const env = options?.env ?? process.env;
  const timeoutMs = options?.timeoutMs ?? DEFAULT_OTP_PROVIDER_TIMEOUT_MS;
  const twilioApiBase = (options?.twilioApiBaseUrl ?? 'https://api.twilio.com').replace(/\/+$/, '');
  const twilioVerifyBase = (options?.twilioVerifyBaseUrl ?? 'https://verify.twilio.com').replace(
    /\/+$/,
    '',
  );

  const twilioSid = (env.TWILIO_ACCOUNT_SID ?? '').trim();
  const twilioToken = (env.TWILIO_AUTH_TOKEN ?? '').trim();
  const twilioVerifySid = (env.TWILIO_VERIFY_SERVICE_SID ?? '').trim();
  const twilioFrom = (env.TWILIO_FROM_NUMBER ?? '').trim();
  const webhookUrl = (env.OTP_WEBHOOK_URL ?? '').trim();
  const webhookSecret = (env.OTP_WEBHOOK_SECRET ?? '').trim();

  if (twilioSid && twilioToken && twilioVerifySid) {
    const basicAuth = Buffer.from(`${twilioSid}:${twilioToken}`).toString('base64');
    return {
      mode: 'twilio_verify',
      usesManagedVerification: true,
      isConfigured: () => true,
      async requestVerification(phone: string): Promise<void> {
        const endpoint = `${twilioVerifyBase}/v2/Services/${encodeURIComponent(
          twilioVerifySid,
        )}/Verifications`;
        try {
          const res = await fetch(endpoint, {
            method: 'POST',
            headers: {
              Authorization: `Basic ${basicAuth}`,
              'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: new URLSearchParams({ To: phone, Channel: 'sms' }),
            signal: AbortSignal.timeout(timeoutMs),
          });
          if (!res.ok) {
            throw mapProviderHttpError(res.status, 'Twilio Verify');
          }
          const json = (await res.json().catch(() => ({}))) as { status?: string };
          if (json.status && json.status !== 'pending') {
            throw new OtpServiceError(502, 'Twilio Verify did not accept the verification request.');
          }
        } catch (err) {
          throw mapFetchException(err, 'Twilio Verify');
        }
      },
      async checkManagedVerification(phone: string, code: string): Promise<boolean> {
        const endpoint = `${twilioVerifyBase}/v2/Services/${encodeURIComponent(
          twilioVerifySid,
        )}/VerificationCheck`;
        try {
          const res = await fetch(endpoint, {
            method: 'POST',
            headers: {
              Authorization: `Basic ${basicAuth}`,
              'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: new URLSearchParams({ To: phone, Code: code }),
            signal: AbortSignal.timeout(timeoutMs),
          });
          if (res.status === 404 || res.status === 400) {
            return false;
          }
          if (!res.ok) {
            throw mapProviderHttpError(res.status, 'Twilio Verify');
          }
          const json = (await res.json().catch(() => ({}))) as { status?: string };
          return json.status === 'approved';
        } catch (err) {
          throw mapFetchException(err, 'Twilio Verify');
        }
      },
    };
  }

  if (twilioSid && twilioToken && twilioFrom) {
    const basicAuth = Buffer.from(`${twilioSid}:${twilioToken}`).toString('base64');
    return {
      mode: 'twilio_sms',
      usesManagedVerification: false,
      isConfigured: () => true,
      async requestVerification(phone: string, code: string | null, expiresMinutes: number): Promise<void> {
        if (!code) {
          throw new OtpServiceError(500, 'OTP code generation failed.');
        }
        const endpoint = `${twilioApiBase}/2010-04-01/Accounts/${encodeURIComponent(
          twilioSid,
        )}/Messages.json`;
        const message = `Your CyberQuest verification code is ${code}. It expires in ${expiresMinutes} minutes.`;
        try {
          const res = await fetch(endpoint, {
            method: 'POST',
            headers: {
              Authorization: `Basic ${basicAuth}`,
              'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: new URLSearchParams({ To: phone, From: twilioFrom, Body: message }),
            signal: AbortSignal.timeout(timeoutMs),
          });
          if (!res.ok) {
            throw mapProviderHttpError(res.status, 'Twilio SMS');
          }
        } catch (err) {
          throw mapFetchException(err, 'Twilio SMS');
        }
      },
    };
  }

  if (webhookUrl) {
    return {
      mode: 'webhook',
      usesManagedVerification: false,
      isConfigured: () => true,
      async requestVerification(phone: string, code: string | null, expiresMinutes: number): Promise<void> {
        if (!code) {
          throw new OtpServiceError(500, 'OTP code generation failed.');
        }
        const message = `Your CyberQuest verification code is ${code}. It expires in ${expiresMinutes} minutes.`;
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (webhookSecret) {
          headers.Authorization = `Bearer ${webhookSecret}`;
        }
        try {
          const res = await fetch(webhookUrl, {
            method: 'POST',
            headers,
            body: JSON.stringify({ phone, code, message, expiresMinutes }),
            signal: AbortSignal.timeout(timeoutMs),
          });
          if (!res.ok) {
            throw mapProviderHttpError(res.status, 'OTP delivery webhook');
          }
          const contentType = res.headers.get('content-type') ?? '';
          if (contentType.includes('application/json')) {
            const payload = (await res.json().catch(() => null)) as
              | { ok?: boolean; delivered?: boolean; error?: string }
              | null;
            if (payload && (payload.ok === false || payload.delivered === false)) {
              throw new OtpServiceError(
                502,
                payload.error || 'OTP delivery webhook could not confirm delivery.',
              );
            }
          }
        } catch (err) {
          throw mapFetchException(err, 'OTP delivery webhook');
        }
      },
    };
  }

  return {
    mode: 'unconfigured',
    usesManagedVerification: false,
    isConfigured: () => false,
    async requestVerification(): Promise<void> {
      throw new OtpServiceError(
        503,
        'Mobile OTP delivery service is not configured. Configure Twilio (TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_VERIFY_SERVICE_SID or TWILIO_FROM_NUMBER) or OTP_WEBHOOK_URL to verify mobile numbers.',
      );
    },
  };
}

export function adaptOtpSenderToProvider(sender: OtpSender): OtpProvider {
  return {
    mode: sender.isConfigured() ? 'webhook' : 'unconfigured',
    usesManagedVerification: false,
    isConfigured: () => sender.isConfigured(),
    async requestVerification(phone: string, code: string | null, expiresMinutes: number): Promise<void> {
      await sender.sendOtp({ phone, code: code ?? '', expiresMinutes });
    },
  };
}

interface MobileOtpRow {
  phone: string;
  code_hash: string;
  expires_at: string;
  attempts: number;
  resend_count: number;
  window_started_at: string;
  last_sent_at: string;
}

export async function requestMobileOtp(
  db: DatabaseSync,
  phone: string,
  providerOrSender: OtpProvider | OtpSender,
  nowMs: number = Date.now(),
): Promise<{ maskedPhone: string; expiresInSeconds: number; resendCooldownSeconds: number }> {
  const provider: OtpProvider =
    'requestVerification' in providerOrSender
      ? providerOrSender
      : adaptOtpSenderToProvider(providerOrSender);

  if (!provider.isConfigured()) {
    throw new OtpServiceError(
      503,
      'Mobile OTP delivery service is not configured. Configure Twilio (TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_VERIFY_SERVICE_SID or TWILIO_FROM_NUMBER) or OTP_WEBHOOK_URL to verify mobile numbers.',
    );
  }

  const existing = db
    .prepare('SELECT * FROM mobile_otps WHERE phone = ?')
    .get(phone) as MobileOtpRow | undefined;

  let nextResendCount = 1;
  let windowStartIso = new Date(nowMs).toISOString();

  if (existing) {
    const lastSentMs = Date.parse(existing.last_sent_at);
    const cooldownRemainingMs = OTP_RESEND_COOLDOWN_MS - (nowMs - lastSentMs);
    if (cooldownRemainingMs > 0) {
      const waitSec = Math.ceil(cooldownRemainingMs / 1000);
      throw new OtpServiceError(
        429,
        `Please wait ${waitSec}s before requesting another OTP.`,
        waitSec,
      );
    }

    const existingWindowMs = Date.parse(existing.window_started_at);
    if (nowMs - existingWindowMs < OTP_RATE_WINDOW_MS) {
      if (existing.resend_count >= OTP_MAX_SENDS_PER_WINDOW) {
        const waitSec = Math.ceil((OTP_RATE_WINDOW_MS - (nowMs - existingWindowMs)) / 1000);
        throw new OtpServiceError(
          429,
          `Too many OTP requests for this number. Try again in ${Math.max(1, Math.ceil(waitSec / 60))} minute(s).`,
          waitSec,
        );
      }
      nextResendCount = existing.resend_count + 1;
      windowStartIso = existing.window_started_at;
    }
  }

  const expiresMinutes = Math.round(OTP_EXPIRY_MS / 60000);
  const code = provider.usesManagedVerification ? null : String(crypto.randomInt(100000, 1000000));
  const storedHash = provider.usesManagedVerification
    ? `managed:${provider.mode}`
    : hashOtpCode(phone, code!);

  await provider.requestVerification(phone, code, expiresMinutes);

  const nowIso = new Date(nowMs).toISOString();
  const expiresAtIso = new Date(nowMs + OTP_EXPIRY_MS).toISOString();
  db.prepare(
    `INSERT OR REPLACE INTO mobile_otps (
      phone, code_hash, expires_at, attempts, resend_count, window_started_at, last_sent_at
    ) VALUES (?, ?, ?, 0, ?, ?, ?)`,
  ).run(phone, storedHash, expiresAtIso, nextResendCount, windowStartIso, nowIso);

  return {
    maskedPhone: maskPhoneNumber(phone),
    expiresInSeconds: Math.round(OTP_EXPIRY_MS / 1000),
    resendCooldownSeconds: Math.round(OTP_RESEND_COOLDOWN_MS / 1000),
  };
}

export async function verifyMobileOtp(
  db: DatabaseSync,
  phone: string,
  code: string,
  nowMs: number = Date.now(),
  provider?: OtpProvider,
): Promise<void> {
  const cleanCode = code.trim();
  if (!/^\d{6}$/.test(cleanCode)) {
    throw new OtpServiceError(400, 'Enter a valid 6-digit verification OTP.');
  }

  const row = db
    .prepare('SELECT * FROM mobile_otps WHERE phone = ?')
    .get(phone) as MobileOtpRow | undefined;

  if (!row) {
    throw new OtpServiceError(
      400,
      'No active verification OTP found for this number. Request a new code first.',
    );
  }

  const expiresMs = Date.parse(row.expires_at);
  if (Number.isNaN(expiresMs) || nowMs > expiresMs) {
    db.prepare('DELETE FROM mobile_otps WHERE phone = ?').run(phone);
    throw new OtpServiceError(400, 'Verification OTP has expired. Please request a new code.');
  }

  if (row.attempts >= OTP_MAX_VERIFY_ATTEMPTS) {
    db.prepare('DELETE FROM mobile_otps WHERE phone = ?').run(phone);
    throw new OtpServiceError(
      429,
      'Too many incorrect OTP attempts. Please request a new verification code.',
    );
  }

  let matches = false;
  if (row.code_hash.startsWith('managed:')) {
    if (!provider?.usesManagedVerification || !provider.checkManagedVerification) {
      throw new OtpServiceError(
        503,
        'Managed OTP verification provider is unavailable.',
      );
    }
    matches = await provider.checkManagedVerification(phone, cleanCode);
  } else {
    matches = verifyOtpHash(phone, cleanCode, row.code_hash);
  }

  if (!matches) {
    const nextAttempts = row.attempts + 1;
    if (nextAttempts >= OTP_MAX_VERIFY_ATTEMPTS) {
      db.prepare('DELETE FROM mobile_otps WHERE phone = ?').run(phone);
      throw new OtpServiceError(
        429,
        'Too many incorrect OTP attempts. Please request a new verification code.',
      );
    }
    db.prepare('UPDATE mobile_otps SET attempts = ? WHERE phone = ?').run(nextAttempts, phone);
    const remaining = OTP_MAX_VERIFY_ATTEMPTS - nextAttempts;
    throw new OtpServiceError(
      400,
      `Incorrect verification OTP. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`,
    );
  }

  db.prepare('DELETE FROM mobile_otps WHERE phone = ?').run(phone);
}
