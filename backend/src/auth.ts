import crypto from 'node:crypto';
import { COUNTRY_CODES } from '../../shared/progression.ts';

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string | null): boolean {
  if (!storedHash || !storedHash.includes(':')) {
    return false;
  }
  const [salt, originalHex] = storedHash.split(':');
  if (!salt || !originalHex) {
    return false;
  }
  const derived = crypto.scryptSync(password, salt, 64);
  const original = Buffer.from(originalHex, 'hex');
  if (derived.length !== original.length) {
    return false;
  }
  return crypto.timingSafeEqual(derived, original);
}

export function generateToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

export function hashShortCode(code: string): string {
  return crypto.createHash('sha256').update(code).digest('hex');
}

export function hashOtpCode(phone: string, code: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const digest = crypto.createHash('sha256').update(`${salt}:${phone}:${code}`).digest('hex');
  return `${salt}:${digest}`;
}

export function verifyOtpHash(phone: string, code: string, storedHash: string | null): boolean {
  if (!storedHash || !storedHash.includes(':')) {
    return false;
  }
  const [salt, expectedHex] = storedHash.split(':');
  if (!salt || !expectedHex) {
    return false;
  }
  const candidate = Buffer.from(
    crypto.createHash('sha256').update(`${salt}:${phone}:${code}`).digest('hex'),
    'hex',
  );
  const expected = Buffer.from(expectedHex, 'hex');
  if (candidate.length !== expected.length) {
    return false;
  }
  return crypto.timingSafeEqual(candidate, expected);
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

export function normalizePhoneNumber(
  rawCountryCode: string,
  rawPhoneNumber: string,
): { valid: boolean; e164: string | null; error?: string } {
  const cleanCodeDigits = rawCountryCode.replace(/[^\d]/g, '');
  if (!cleanCodeDigits || cleanCodeDigits.length > 4) {
    return { valid: false, e164: null, error: 'Select a valid country dial code.' };
  }
  const countryCode = `+${cleanCodeDigits}`;

  let digits = rawPhoneNumber.trim().replace(/[\s\-().]/g, '');
  if (digits.startsWith(`+${cleanCodeDigits}`)) {
    digits = digits.slice(cleanCodeDigits.length + 1);
  } else if (digits.startsWith('+')) {
    return {
      valid: false,
      e164: null,
      error: 'Mobile number prefix does not match the selected country code.',
    };
  }
  // Strip single leading zero for domestic formats (e.g. 09876543210 -> 9876543210)
  if (digits.startsWith('0') && digits.length > 6) {
    digits = digits.slice(1);
  }

  if (!/^\d+$/.test(digits)) {
    return { valid: false, e164: null, error: 'Mobile number can contain digits only.' };
  }

  if (countryCode === '+91') {
    if (!/^[6-9]\d{9}$/.test(digits)) {
      return {
        valid: false,
        e164: null,
        error: 'Enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.',
      };
    }
    return { valid: true, e164: `${countryCode}${digits}` };
  }

  const countryRule = COUNTRY_CODES.find((c) => c.code === countryCode);
  if (countryRule) {
    if (digits.length < countryRule.minDigits || digits.length > countryRule.maxDigits) {
      return {
        valid: false,
        e164: null,
        error: `Enter a valid ${countryRule.country} mobile number (${countryRule.minDigits}${
          countryRule.minDigits === countryRule.maxDigits ? '' : `-${countryRule.maxDigits}`
        } digits).`,
      };
    }
    return { valid: true, e164: `${countryCode}${digits}` };
  }

  const totalDigits = cleanCodeDigits.length + digits.length;
  if (digits.length < 6 || totalDigits > 15) {
    return {
      valid: false,
      e164: null,
      error: 'Enter a valid mobile number (7 to 15 digits total with country code).',
    };
  }
  return { valid: true, e164: `${countryCode}${digits}` };
}
