import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createDatabase } from './db.ts';
import { createApp } from './app.ts';
import { getOtpProviderStatus } from './otpService.ts';

const BACKEND_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const envPath = [
  path.resolve(BACKEND_ROOT, '.env'),
  path.resolve(BACKEND_ROOT, '..', '.env'),
].find((p) => fs.existsSync(p));
if (envPath && typeof process.loadEnvFile === 'function') {
  process.loadEnvFile(envPath);
}

const PORT = Number(process.env.PORT || 3001);
const isProd = process.env.NODE_ENV === 'production';

const db = createDatabase();
const app = createApp(db, { serveStatic: isProd });

app.listen(PORT, () => {
  const otpStatus = getOtpProviderStatus();
  const googleConfigured = Boolean(
    (process.env.GOOGLE_CLIENT_ID ?? '').trim() &&
      (process.env.GOOGLE_CLIENT_SECRET ?? '').trim(),
  );
  console.log(`CyberQuest API server listening on http://localhost:${PORT}`);
  console.log(`Google OAuth provider: ${googleConfigured ? 'configured' : 'unconfigured'}`);
  if (otpStatus.configured) {
    console.log(`Mobile OTP provider active: ${otpStatus.mode}`);
  } else {
    console.warn(
      'Mobile OTP provider is unconfigured. Configure Twilio (TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_VERIFY_SERVICE_SID or TWILIO_FROM_NUMBER) or OTP_WEBHOOK_URL.',
    );
  }
});
