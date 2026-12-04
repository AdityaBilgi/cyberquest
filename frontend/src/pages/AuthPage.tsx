import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Check,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Eye,
  EyeOff,
  Globe2,
  GraduationCap,
  KeyRound,
  Lock,
  Mail,
  Phone,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  UserCheck,
} from 'lucide-react';
import {
  COUNTRY_CODES,
  GAME_CATALOG,
  USER_TYPE_CATALOG,
} from '@shared/progression';
import type { UserType } from '@shared/types';
import { CyberQuestLogo, GameEmblem } from '@/components/CyberIcons';
import { CyberCityFallbackStage } from '@/components/three/CyberGuardianFallback';
import { useApp } from '@/context/AppContext';
import { ApiError, api } from '@/lib/api';
import { arcadeSound } from '@/lib/sound';

type AuthMode = 'login' | 'signup';
type ActiveStep = 'choose' | 'mobile-otp' | 'legacy-email' | 'forgot';

const TYPE_ICONS: Record<UserType, React.ComponentType<{ className?: string }>> = {
  student: GraduationCap,
  staff: Briefcase,
  general_public: Globe2,
};

const TILE_ACCENTS = [
  'bg-[#161722] border-white/10 text-slate-100',
  'bg-[#161722] border-emerald-400/20 text-emerald-200',
  'bg-[#161722] border-amber-400/20 text-amber-200',
  'bg-[#161722] border-sky-400/20 text-sky-200',
  'bg-[#161722] border-rose-400/20 text-rose-200',
  'bg-[#161722] border-[#a78bfa]/25 text-[#ddd6fe]',
];

export function AuthPage() {
  const [searchParams] = useSearchParams();
  const initialMode: AuthMode = searchParams.get('mode') === 'signup' ? 'signup' : 'login';
  const migrateGuest = searchParams.get('migrate') === '1';

  const {
    pendingUserType,
    setPendingUserType,
    startGuestMode,
    getGuestMigrationPayload,
    setAuthenticatedState,
    markSplashDone,
  } = useApp();
  const navigate = useNavigate();

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [step, setStep] = useState<ActiveStep>('choose');
  const [showGoogleSetup, setShowGoogleSetup] = useState(
    searchParams.get('google_setup') === '1',
  );

  // Provider configuration status
  const [googleConfigured, setGoogleConfigured] = useState<boolean | null>(null);
  const [googleRedirectUri, setGoogleRedirectUri] = useState('');
  const [mobileOtpConfigured, setMobileOtpConfigured] = useState<boolean | null>(null);

  // Mobile OTP state (defaults to India +91)
  const [countryCode, setCountryCode] = useState('+91');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [maskedPhone, setMaskedPhone] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);
  const [otpExpirySeconds, setOtpExpirySeconds] = useState(0);

  // Legacy email/password compatibility sign-in state
  const [showLegacyPanel, setShowLegacyPanel] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [simulatedInboxCode, setSimulatedInboxCode] = useState<string | null>(null);
  const [resetStage, setResetStage] = useState<'request' | 'confirm'>('request');

  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [mobileLoading, setMobileLoading] = useState<'idle' | 'sending' | 'resending' | 'verifying'>('idle');

  useEffect(() => {
    const gErr = searchParams.get('google_error');
    if (gErr === 'cancelled') {
      setError('Google sign-in was cancelled. You can select Continue with Google again anytime.');
    } else if (gErr === 'denied') {
      setError('Google consent was denied. Authorize access to sign in with Google.');
    } else if (gErr === 'redirect_uri_mismatch') {
      setError(
        'Google OAuth redirect URI mismatch. Verify Google Cloud Console Authorized Redirect URIs matches your backend callback URL.',
      );
    } else if (gErr === 'invalid_credentials') {
      setError(
        'Google OAuth client credentials were rejected or revoked. Check GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET on the server.',
      );
    } else if (gErr === 'timeout') {
      setError('Google authentication timed out. Please try again.');
    } else if (gErr === 'invalid_state') {
      setError('Your Google sign-in session expired or failed CSRF validation. Please try again.');
    } else if (gErr) {
      setError('Google authentication could not be verified. Please try again.');
    }

    api
      .getProvidersStatus()
      .then((res) => {
        setGoogleConfigured(res.googleConfigured);
        setGoogleRedirectUri(res.googleRedirectUri);
        setMobileOtpConfigured(res.mobileOtpConfigured);
      })
      .catch(() => {
        setGoogleConfigured(false);
        setMobileOtpConfigured(false);
      });
  }, [searchParams]);

  useEffect(() => {
    if (resendCooldown <= 0 && otpExpirySeconds <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => Math.max(0, prev - 1));
      setOtpExpirySeconds((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown, otpExpirySeconds]);

  const routeAfterAuth = (state: {
    user: { profileCompleted: boolean; onboardingCompleted: boolean };
  }) => {
    if (!state.user.profileCompleted) {
      navigate('/profile-setup', { replace: true });
      return;
    }
    if (!state.user.onboardingCompleted) {
      navigate('/onboarding', { replace: true });
      return;
    }
    navigate('/dashboard', { replace: true });
  };

  const handleSelectUserType = (nextType: UserType) => {
    arcadeSound.click();
    setPendingUserType(nextType);
    setError(null);
  };

  const handleContinueWithGoogle = async () => {
    setError(null);
    setNotice(null);
    arcadeSound.click();
    setSubmitting(true);
    try {
      const guestMigration = migrateGuest ? getGuestMigrationPayload() : undefined;
      const prep = await api.prepareGoogleOAuth(pendingUserType, guestMigration);
      setGoogleConfigured(prep.configured);
      setGoogleRedirectUri(prep.redirectUri);

      if (prep.configured) {
        window.location.href = `/api/auth/google/start?state=${encodeURIComponent(prep.state)}`;
        return;
      }

      setShowGoogleSetup(true);
    } catch (err) {
      arcadeSound.alert();
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to contact Google authentication endpoint.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestMobileOtp = async (e?: React.FormEvent) => {
    const isResend = !e;
    if (e) e.preventDefault();
    setError(null);
    setNotice(null);

    const cleanedDigits = phoneNumber.replace(/[\s\-().]/g, '');
    if (cleanedDigits.length < 6) {
      setError('Enter a valid mobile number for the selected country code.');
      return;
    }

    arcadeSound.click();
    setSubmitting(true);
    setMobileLoading(isResend ? 'resending' : 'sending');
    try {
      const res = await api.requestMobileOtp({
        countryCode,
        phoneNumber: phoneNumber.trim(),
      });
      setMaskedPhone(res.maskedPhone);
      setResendCooldown(res.resendCooldownSeconds);
      setOtpExpirySeconds(res.expiresInSeconds);
      setOtpCode('');
      setStep('mobile-otp');
      setNotice(`Verification OTP sent to ${res.maskedPhone}. Valid for 5 minutes.`);
    } catch (err) {
      arcadeSound.alert();
      if (err instanceof ApiError && err.retryAfterSeconds) {
        setResendCooldown(err.retryAfterSeconds);
      }
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to send verification OTP. Please check your number.',
      );
    } finally {
      setSubmitting(false);
      setMobileLoading('idle');
    }
  };

  const handleVerifyMobileOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (!/^\d{6}$/.test(otpCode.trim())) {
      setError('Enter the 6-digit verification OTP sent to your mobile.');
      return;
    }

    setSubmitting(true);
    setMobileLoading('verifying');
    try {
      const guestMigration = migrateGuest ? getGuestMigrationPayload() : undefined;
      const res = await api.verifyMobileOtp({
        countryCode,
        phoneNumber: phoneNumber.trim(),
        code: otpCode.trim(),
        userType: pendingUserType,
        guestMigration,
      });
      arcadeSound.portal();
      markSplashDone();
      setAuthenticatedState(res.userState);
      routeAfterAuth(res.userState);
    } catch (err) {
      arcadeSound.alert();
      setError(err instanceof Error ? err.message : 'OTP verification failed.');
    } finally {
      setSubmitting(false);
      setMobileLoading('idle');
    }
  };

  const validateEmailFormat = (value: string) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());

  const handleLegacyLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (!validateEmailFormat(email) || !password) {
      setError('Enter a valid email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.login({ email: email.trim(), password });
      arcadeSound.portal();
      markSplashDone();
      setAuthenticatedState(res.userState);
      routeAfterAuth(res.userState);
    } catch (err) {
      arcadeSound.alert();
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (!validateEmailFormat(resetEmail)) {
      setError('Enter a valid email.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.forgotPassword(resetEmail.trim());
      setSimulatedInboxCode(res.simulatedInboxCode);
      setResetStage('confirm');
      setNotice(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Reset request failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (resetCode.trim().length !== 6) {
      setError('Enter the 6-digit code.');
      return;
    }
    if (newPassword.length < 8) {
      setError('New password must be 8+ characters.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.resetPassword({
        email: resetEmail.trim(),
        code: resetCode.trim(),
        newPassword,
      });
      setNotice(res.message);
      setEmail(resetEmail.trim());
      setPassword('');
      setSimulatedInboxCode(null);
      setResetStage('request');
      setStep('legacy-email');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Password reset failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGuestContinue = () => {
    arcadeSound.portal();
    markSplashDone();
    startGuestMode(pendingUserType);
    navigate('/dashboard', { replace: true });
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="spatial-canvas min-h-screen flex items-center justify-center p-3 sm:p-5">
      <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left CyberQuest Showcase */}
        <div className="lg:col-span-5 spatial-panel rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-3.5 arcade-stagger stagger-1">
          <div className="space-y-3.5">
            <div className="flex items-center gap-3">
              <div className="animate-float">
                <CyberQuestLogo size={42} />
              </div>
              <div>
                <div className="font-display font-bold text-xl text-white">CyberQuest</div>
                <div className="text-[11px] font-mono-tech font-bold text-sky-300">
                  Play Smart. Stay Safe.
                </div>
              </div>
            </div>

            <div className="rounded-2xl overflow-hidden border border-sky-400/25 h-44 relative shadow-lg">
              <CyberCityFallbackStage />
            </div>

            <div className="grid grid-cols-3 gap-2">
              {GAME_CATALOG.map((g, idx) => (
                <div
                  key={g.id}
                  className={`arcade-stagger stagger-${idx + 1} p-2 rounded-xl border flex flex-col items-center gap-1.5 text-center transition-transform duration-200 hover:-translate-y-1 hover:scale-105 ${TILE_ACCENTS[idx]}`}
                >
                  <GameEmblem gameId={g.id} className="w-10 h-10" />
                  <span className="text-[10px] font-display font-bold truncate w-full">
                    {g.title}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-sky-400/15 flex items-center justify-between text-xs text-sky-200/80">
            <Link to="/privacy" className="hover:text-white transition-colors">
              Privacy Policy
            </Link>
            <Link to="/terms" className="hover:text-white transition-colors">
              Terms and Conditions
            </Link>
          </div>
        </div>

        {/* Right Auth & Path Selector Stage */}
        <div className="lg:col-span-7 spatial-stage rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-4 arcade-stagger stagger-2">
          <div className="space-y-4">
            {/* Heading + Subtitle + Mode Switcher */}
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
                  Welcome to CyberQuest
                </h1>
                <p className="text-xs sm:text-sm text-slate-300 mt-1">
                  Choose your learning path and continue your cybersecurity journey.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-1.5 p-1 pill-surface bg-[#10111a] border border-white/10 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    arcadeSound.click();
                    setMode('login');
                    setError(null);
                    setNotice(null);
                  }}
                  className={`px-3.5 py-1.5 text-xs font-display font-bold pill-surface transition-all cursor-pointer ${
                    mode === 'login'
                      ? 'bg-gradient-to-r from-[#a855f7] via-[#7c3aed] to-[#6366f1] text-white shadow'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Log In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    arcadeSound.click();
                    setMode('signup');
                    setError(null);
                    setNotice(null);
                  }}
                  className={`px-3.5 py-1.5 text-xs font-display font-bold pill-surface transition-all cursor-pointer ${
                    mode === 'signup'
                      ? 'bg-gradient-to-r from-[#a855f7] via-[#7c3aed] to-[#6366f1] text-white shadow'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Create Account
                </button>
              </div>
            </div>

            {migrateGuest && (
              <div className="p-2.5 rounded-xl bg-amber-400/15 border border-amber-300/45 text-xs font-semibold text-amber-200">
                Save your Guest XP & Badges permanently! Choose Google or Mobile Verification below.
              </div>
            )}

            {/* Section 1: Three Clearly Separated Selectable User Types */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-display font-bold uppercase tracking-wider text-sky-300">
                  1. Select Your User Type
                </span>
                <span className="text-[11px] text-slate-400">
                  Personalizes recommendations without locking any topics
                </span>
              </div>
              <div
                className="grid grid-cols-1 sm:grid-cols-3 gap-2.5"
                role="radiogroup"
                aria-label="Select your learning path"
              >
                {USER_TYPE_CATALOG.map((option) => {
                  const selected = pendingUserType === option.id;
                  const Icon = TYPE_ICONS[option.id];
                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => handleSelectUserType(option.id)}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer relative ${
                        selected
                          ? 'bg-gradient-to-br from-[#7c3aed]/35 via-[#6366f1]/25 to-[#0ea5e9]/20 border-[#a855f7] text-white shadow-[0_8px_24px_-6px_rgba(124,58,237,0.65)]'
                          : 'bg-[#10111a] border-white/10 text-slate-300 hover:border-white/25 hover:text-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 font-display text-sm font-bold text-white">
                          <Icon className={`w-4 h-4 ${selected ? 'text-amber-300' : 'text-sky-300'}`} />
                          <span>{option.label}</span>
                        </div>
                        {selected && (
                          <span className="w-5 h-5 pill-surface bg-emerald-400 text-slate-950 flex items-center justify-center shrink-0">
                            <Check className="w-3 h-3" />
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-300 mt-1.5 leading-snug">
                        {option.summary}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-rose-500/20 border border-rose-400 text-xs font-semibold text-rose-100"
              >
                {error}
              </div>
            )}
            {notice && (
              <div className="p-3 rounded-xl bg-emerald-500/18 border border-emerald-400/60 text-xs font-semibold text-emerald-100">
                {notice}
              </div>
            )}

            {/* Main Primary Two Options */}
            {step === 'choose' && (
              <div className="space-y-3.5 animate-pop-in">
                <div className="text-xs font-display font-bold uppercase tracking-wider text-sky-300">
                  2. {mode === 'signup' ? 'Create Account With' : 'Continue With'}
                </div>

                {/* Option A: Continue with Google */}
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleContinueWithGoogle}
                  className="w-full py-3 px-4 pill-surface bg-white hover:bg-slate-100 text-slate-900 font-display font-bold text-sm border border-sky-200 shadow-md active:translate-y-0.5 flex items-center justify-center gap-2.5 transition-all cursor-pointer"
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#EA4335"
                      d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.9-5.4 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.5 14.6 2.6 12 2.6 6.8 2.6 2.6 6.8 2.6 12s4.2 9.4 9.4 9.4c5.4 0 9-3.8 9-9.1 0-.6-.1-1.1-.2-1.6H12z"
                    />
                  </svg>
                  <span>{submitting && mobileLoading === 'idle' ? 'Connecting Google...' : 'Continue with Google'}</span>
                </button>

                {showGoogleSetup && !googleConfigured && (
                  <div className="p-3 rounded-xl bg-amber-500/12 border border-amber-300/45 space-y-1.5 text-xs animate-pop-in">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display font-bold text-amber-300 inline-flex items-center gap-1.5">
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Google OAuth Configuration Required</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowGoogleSetup(false)}
                        className="text-[11px] text-sky-300 hover:text-white cursor-pointer"
                      >
                        Dismiss
                      </button>
                    </div>
                    <p className="text-slate-200 leading-relaxed">
                      Google Sign-In requires <code className="text-cyan-300">GOOGLE_CLIENT_ID</code> and{' '}
                      <code className="text-cyan-300">GOOGLE_CLIENT_SECRET</code> configured in{' '}
                      <code className="text-cyan-300">.env</code> with redirect URI{' '}
                      <code className="text-amber-200 break-all">
                        {googleRedirectUri || `${window.location.origin}/api/auth/google/callback`}
                      </code>
                      . Continue with Mobile Number or Guest Mode below without waiting.
                    </p>
                  </div>
                )}

                <div className="flex items-center gap-3 text-[11px] text-slate-400">
                  <div className="flex-1 h-px bg-white/10" />
                  <span>OR VERIFY MOBILE NUMBER</span>
                  <div className="flex-1 h-px bg-white/10" />
                </div>

                {/* Option B: Continue with Mobile Number */}
                <form
                  onSubmit={handleRequestMobileOtp}
                  className="p-3.5 rounded-2xl bg-[#10121c] border border-white/12 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-xs font-display font-bold text-white">
                      <Smartphone className="w-4 h-4 text-sky-300" />
                      <span>Continue with Mobile Number</span>
                    </span>
                    {mobileOtpConfigured === false && (
                      <span className="text-[10px] font-mono-tech text-amber-300">
                        Provider config required
                      </span>
                    )}
                  </div>

                  {mobileOtpConfigured === false && (
                    <div className="p-2.5 rounded-xl bg-amber-500/12 border border-amber-400/35 text-[11px] text-amber-200 leading-relaxed">
                      SMS OTP provider is not configured on the server yet. Set{' '}
                      <code className="text-sky-200">TWILIO_ACCOUNT_SID</code>,{' '}
                      <code className="text-sky-200">TWILIO_AUTH_TOKEN</code>, and{' '}
                      <code className="text-sky-200">TWILIO_VERIFY_SERVICE_SID</code> (or{' '}
                      <code className="text-sky-200">TWILIO_FROM_NUMBER</code> /{' '}
                      <code className="text-sky-200">OTP_WEBHOOK_URL</code>) in your server environment.
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row gap-2">
                    <label htmlFor="auth-country-code" className="sr-only">
                      Country Code
                    </label>
                    <select
                      id="auth-country-code"
                      aria-label="Country code"
                      value={countryCode}
                      onChange={(e) => setCountryCode(e.target.value)}
                      className="sm:w-44 px-3 py-2.5 rounded-xl bg-[#171a2b] border border-white/15 text-xs sm:text-sm font-semibold text-white focus:outline-none focus:border-sky-400"
                    >
                      {COUNTRY_CODES.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.country}
                        </option>
                      ))}
                    </select>

                    <div className="relative flex-1">
                      <Phone className="w-4 h-4 text-sky-300 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="auth-mobile-number"
                        aria-label="Mobile number"
                        type="tel"
                        inputMode="numeric"
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                        placeholder={countryCode === '+91' ? '10-digit mobile number' : 'Enter mobile number'}
                        className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-[#171a2b] border border-white/15 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-sky-400"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="btn-primary px-4 py-2.5 text-xs sm:text-sm cursor-pointer shrink-0"
                    >
                      <span>{mobileLoading === 'sending' ? 'Sending OTP...' : 'Send OTP'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Step 2B: Verify Mobile OTP */}
            {step === 'mobile-otp' && (
              <form
                onSubmit={handleVerifyMobileOtp}
                className="p-4 rounded-2xl bg-[#10121c] border border-sky-400/35 space-y-3.5 animate-pop-in"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-display font-bold text-white">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    <span>Enter Verification OTP</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      arcadeSound.click();
                      setStep('choose');
                      setError(null);
                      setNotice(null);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-sky-300 hover:text-amber-300 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Change Number</span>
                  </button>
                </div>

                <div className="text-xs text-slate-300 flex flex-wrap items-center justify-between gap-2">
                  <span>
                    Code sent to <strong className="text-white">{maskedPhone}</strong>
                  </span>
                  {otpExpirySeconds > 0 && (
                    <span className="font-mono-tech text-amber-300">
                      Expires in {formatTimer(otpExpirySeconds)}
                    </span>
                  )}
                </div>

                <input
                  id="auth-mobile-otp"
                  aria-label="6-digit OTP verification code"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/[^\d]/g, ''))}
                  placeholder="Enter 6-digit OTP"
                  className="w-full px-4 py-3 rounded-xl bg-[#171a2b] border border-sky-400/45 text-center font-mono-tech tracking-[0.35em] text-lg font-bold text-white placeholder:tracking-normal placeholder:text-sm placeholder:font-normal placeholder:text-slate-400 focus:outline-none focus:border-amber-300"
                />

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={submitting || resendCooldown > 0}
                    onClick={() => handleRequestMobileOtp()}
                    className="btn-secondary px-3.5 py-2 text-xs cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${mobileLoading === 'resending' ? 'animate-hud-spin' : ''}`} />
                    <span>
                      {mobileLoading === 'resending'
                        ? 'Resending...'
                        : resendCooldown > 0
                          ? `Resend in ${resendCooldown}s`
                          : 'Resend Code'}
                    </span>
                  </button>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn-primary px-5 py-2.5 text-xs sm:text-sm cursor-pointer"
                  >
                    <span>{mobileLoading === 'verifying' ? 'Verifying OTP...' : 'Verify & Continue'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </form>
            )}

            {/* Existing Email/Password Compatibility Sign-In */}
            {step === 'legacy-email' && (
              <form
                onSubmit={handleLegacyLoginSubmit}
                className="p-4 rounded-2xl bg-[#10121c] border border-white/12 space-y-3 animate-pop-in"
              >
                <div className="flex items-center justify-between">
                  <div className="text-sm font-display font-bold text-white">
                    Existing Email Account Sign-In
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setStep('choose');
                      setError(null);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-sky-300 hover:text-amber-300 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back</span>
                  </button>
                </div>

                <div className="relative">
                  <Mail className="w-4 h-4 text-sky-300 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="login-email"
                    aria-label="Email address"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email address"
                    autoComplete="email"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#171a2b] border border-white/15 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-sky-400"
                  />
                </div>

                <div className="relative">
                  <Lock className="w-4 h-4 text-sky-300 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="login-password"
                    aria-label="Password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
                    autoComplete="current-password"
                    className="w-full pl-9 pr-10 py-2.5 rounded-xl bg-[#171a2b] border border-white/15 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-sky-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-sky-300 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setStep('forgot');
                      setResetEmail(email);
                      setError(null);
                    }}
                    className="text-xs font-semibold text-amber-300 hover:text-amber-200 cursor-pointer"
                  >
                    Forgot password?
                  </button>
                  <button type="submit" disabled={submitting} className="btn-primary px-5 py-2 text-xs cursor-pointer">
                    <span>{submitting ? 'Signing in...' : 'Log In'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </form>
            )}

            {step === 'forgot' && (
              <div className="p-4 rounded-2xl bg-[#10121c] border border-white/12 space-y-3 animate-pop-in">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-sm font-bold text-amber-300 flex items-center gap-1.5">
                    <KeyRound className="w-4 h-4" />
                    <span>Reset Legacy Email Password</span>
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setStep('legacy-email');
                      setError(null);
                    }}
                    className="text-xs font-semibold text-sky-300 cursor-pointer"
                  >
                    Back
                  </button>
                </div>

                {resetStage === 'request' ? (
                  <form onSubmit={handleForgotRequest} className="space-y-2.5">
                    <input
                      id="reset-email"
                      aria-label="Registered email"
                      type="email"
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      placeholder="Registered email"
                      className="w-full px-3 py-2 rounded-xl bg-[#171a2b] border border-white/15 text-sm text-white"
                    />
                    <button type="submit" disabled={submitting} className="btn-primary w-full py-2 text-xs cursor-pointer">
                      {submitting ? 'Sending...' : 'Get Reset Code'}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleResetConfirm} className="space-y-2.5">
                    {simulatedInboxCode && (
                      <div className="p-2.5 rounded-xl bg-[#171a2b] border border-amber-300/45 text-xs">
                        <span className="text-slate-300">Reset Code: </span>
                        <span className="font-mono-tech font-bold text-amber-300">
                          {simulatedInboxCode}
                        </span>
                      </div>
                    )}
                    <input
                      id="reset-code"
                      aria-label="Verification code"
                      type="text"
                      maxLength={6}
                      value={resetCode}
                      onChange={(e) => setResetCode(e.target.value)}
                      placeholder="6-Digit Code"
                      className="w-full px-3 py-2 rounded-xl bg-[#171a2b] border border-white/15 text-sm font-mono-tech text-white"
                    />
                    <input
                      id="reset-new-pw"
                      aria-label="New password"
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="New Password (8+ chars)"
                      className="w-full px-3 py-2 rounded-xl bg-[#171a2b] border border-white/15 text-sm text-white"
                    />
                    <button type="submit" disabled={submitting} className="btn-primary w-full py-2 text-xs cursor-pointer">
                      {submitting ? 'Saving...' : 'Confirm Password Reset'}
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>

          {/* Bottom Secondary Compatibility & Guest Actions */}
          <div className="pt-3 border-t border-sky-400/15 space-y-2">
            {mode === 'login' && step === 'choose' && (
              <button
                type="button"
                onClick={() => {
                  arcadeSound.click();
                  setShowLegacyPanel((v) => !v);
                  setStep('legacy-email');
                  setError(null);
                  setNotice(null);
                }}
                className="w-full text-xs text-slate-300 hover:text-sky-200 inline-flex items-center justify-center gap-1 py-1 cursor-pointer"
              >
                <span>Sign in with existing email & password</span>
                {showLegacyPanel ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
            )}

            {!migrateGuest && (
              <button
                type="button"
                onClick={handleGuestContinue}
                className="btn-secondary w-full py-2 text-xs sm:text-sm cursor-pointer"
              >
                <UserCheck className="w-4 h-4 text-sky-300" />
                <span>Continue as a Guest</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
