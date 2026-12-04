import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  Calendar,
  Check,
  Globe2,
  GraduationCap,
  LogOut,
  ShieldCheck,
  User,
} from 'lucide-react';
import {
  calculateAgeFromDob,
  deriveAgeGroupFromAge,
  getAgeGuidanceNote,
  USER_TYPE_CATALOG,
  validateAgeValue,
} from '@shared/progression';
import type { UserType } from '@shared/types';
import { CyberQuestLogo } from '@/components/CyberIcons';
import { CyberGuardianSvg } from '@/components/three/CyberGuardianFallback';
import { useApp } from '@/context/AppContext';
import { arcadeSound } from '@/lib/sound';

const TYPE_ICONS: Record<UserType, React.ComponentType<{ className?: string }>> = {
  student: GraduationCap,
  staff: Briefcase,
  general_public: Globe2,
};

export function ProfileSetupPage() {
  const { userState, pendingUserType, saveProfileSetup, logout } = useApp();
  const navigate = useNavigate();

  const user = userState?.user;
  const isReturningMissingFields = Boolean(user?.onboardingCompleted);

  const initialName =
    user?.username && user.username !== 'CyberPlayer' && user.username !== 'GooglePlayer'
      ? user.username
      : '';

  const [displayName, setDisplayName] = useState(initialName);
  const [userType, setUserType] = useState<UserType>(
    user?.userType ?? pendingUserType ?? 'student',
  );
  const [ageInputMode, setAgeInputMode] = useState<'dob' | 'age'>(
    user?.age ? 'age' : 'dob',
  );
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [directAge, setDirectAge] = useState(user?.age ? String(user.age) : '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);

  if (!user) return null;

  const missingName = initialName.length < 2;
  const missingAge = user.age === null;
  const missingUserType = user.userType === null;

  const computedAgeCheck =
    ageInputMode === 'dob'
      ? dateOfBirth
        ? calculateAgeFromDob(dateOfBirth)
        : null
      : directAge.trim()
        ? validateAgeValue(Number(directAge))
        : null;

  const resolvedPreviewAge =
    computedAgeCheck?.valid && computedAgeCheck.age !== null
      ? computedAgeCheck.age
      : user.age;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedName = displayName.trim();
    if (trimmedName.length < 2) {
      setError('Please enter your name or display name (at least 2 characters).');
      return;
    }

    if (ageInputMode === 'dob') {
      if (!dateOfBirth && missingAge) {
        setError('Please select your date of birth or switch to direct age selection.');
        return;
      }
      if (dateOfBirth) {
        const dobResult = calculateAgeFromDob(dateOfBirth);
        if (!dobResult.valid) {
          setError(dobResult.error ?? 'Invalid date of birth.');
          return;
        }
      }
    } else {
      if (!directAge.trim() && missingAge) {
        setError('Please select or enter your age (5 to 120 years).');
        return;
      }
      if (directAge.trim()) {
        const ageResult = validateAgeValue(Number(directAge));
        if (!ageResult.valid) {
          setError(ageResult.error ?? 'Invalid age.');
          return;
        }
      }
    }

    setSaving(true);
    try {
      const updated = await saveProfileSetup({
        displayName: trimmedName,
        dateOfBirth: ageInputMode === 'dob' && dateOfBirth ? dateOfBirth : undefined,
        age: ageInputMode === 'age' && directAge.trim() ? Number(directAge) : undefined,
        userType,
      });
      arcadeSound.portal();
      navigate(updated.user.onboardingCompleted ? '/dashboard' : '/onboarding', {
        replace: true,
      });
    } catch (err) {
      arcadeSound.alert();
      setError(err instanceof Error ? err.message : 'Unable to save your profile details.');
    } finally {
      setSaving(false);
    }
  };

  const handleSwitchAccount = async () => {
    arcadeSound.click();
    await logout();
    navigate('/auth', { replace: true });
  };

  return (
    <div className="spatial-canvas min-h-screen flex items-center justify-center p-3 sm:p-5">
      <form
        onSubmit={handleSubmit}
        className="spatial-stage rounded-2xl max-w-4xl w-full p-5 sm:p-6 space-y-5 animate-pop-in"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-cyan-300/25">
          <div className="flex items-center gap-3">
            <CyberQuestLogo size={38} />
            <div>
              <div className="text-[11px] font-mono-tech uppercase tracking-wider text-amber-300">
                {isReturningMissingFields ? 'Missing Profile Check' : 'Required Profile Setup'}
              </div>
              <h1 className="font-display text-xl sm:text-2xl font-bold text-white">
                {isReturningMissingFields
                  ? 'Confirm Your Missing Profile Fields'
                  : 'Complete Your CyberQuest Profile'}
              </h1>
              <p className="text-xs text-slate-300 mt-0.5">
                {isReturningMissingFields
                  ? 'Only your missing fields need confirmation. Your completed onboarding and progress stay intact.'
                  : 'Set your player name, age, and learning path before customizing your CyberQuest missions.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <CyberGuardianSvg character={userState?.character} size={54} />
            <button
              type="button"
              onClick={handleSwitchAccount}
              className="btn-secondary px-3 py-1.5 text-xs cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Switch Account</span>
            </button>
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

        {/* 1. Display Name */}
        {(!isReturningMissingFields || missingName) && (
          <div className="space-y-1.5">
            <label htmlFor="setup-display-name" className="block text-sm font-semibold text-white">
              Name or Display Name
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-sky-300 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="setup-display-name"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Enter your name or player handle"
                autoComplete="name"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#10121e] border border-white/15 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-sky-400"
              />
            </div>
          </div>
        )}

        {/* 2. Select Your Age (DOB selector with auto age calculation OR validated direct age) */}
        {(!isReturningMissingFields || missingAge) && (
          <div className="p-4 rounded-xl bg-[#10121c] border border-white/12 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <label
                  htmlFor={ageInputMode === 'dob' ? 'setup-dob' : 'setup-age-number'}
                  className="block text-sm font-semibold text-white"
                >
                  Select Your Age
                </label>
                <p className="text-[11px] text-slate-400">
                  Only your age bracket is stored to tailor explanations. Date of birth and age are never shown publicly.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  arcadeSound.click();
                  setAgeInputMode((prev) => (prev === 'dob' ? 'age' : 'dob'));
                  setError(null);
                }}
                className="text-xs font-semibold text-sky-300 hover:text-amber-300 cursor-pointer underline"
              >
                {ageInputMode === 'dob' ? 'Enter age directly instead' : 'Select date of birth instead'}
              </button>
            </div>

            {ageInputMode === 'dob' ? (
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-[200px]">
                  <Calendar className="w-4 h-4 text-sky-300 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="setup-dob"
                    aria-label="Date of Birth"
                    type="date"
                    max={todayIso}
                    value={dateOfBirth}
                    onChange={(e) => setDateOfBirth(e.target.value)}
                    className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-[#16192a] border border-white/15 text-sm text-white focus:outline-none focus:border-sky-400"
                  />
                </div>

                {computedAgeCheck?.valid && computedAgeCheck.age !== null && (
                  <div className="px-3.5 py-2 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-xs font-display font-bold text-emerald-200">
                    Calculated Age: {computedAgeCheck.age} ({deriveAgeGroupFromAge(computedAgeCheck.age)})
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <input
                  id="setup-age-number"
                  aria-label="Your Age"
                  type="number"
                  min={5}
                  max={120}
                  value={directAge}
                  onChange={(e) => setDirectAge(e.target.value)}
                  placeholder="Enter age (5 to 120)"
                  className="w-48 px-3.5 py-2.5 rounded-xl bg-[#16192a] border border-white/15 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-sky-400"
                />
                {computedAgeCheck?.valid && computedAgeCheck.age !== null && (
                  <div className="px-3.5 py-2 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-xs font-display font-bold text-emerald-200">
                    Age Group: {deriveAgeGroupFromAge(computedAgeCheck.age)}
                  </div>
                )}
              </div>
            )}

            {computedAgeCheck && !computedAgeCheck.valid && (
              <div className="text-xs font-medium text-rose-300">{computedAgeCheck.error}</div>
            )}

            {resolvedPreviewAge !== null && (
              <div className="flex items-center gap-2 text-[11px] text-sky-200">
                <ShieldCheck className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                <span>{getAgeGuidanceNote(resolvedPreviewAge)}</span>
              </div>
            )}
          </div>
        )}

        {/* 3. Selected User Type */}
        {(!isReturningMissingFields || missingUserType) && (
          <div className="space-y-2">
            <div className="text-sm font-semibold text-white">Selected User Type</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3" role="radiogroup" aria-label="User Type">
              {USER_TYPE_CATALOG.map((option) => {
                const selected = userType === option.id;
                const Icon = TYPE_ICONS[option.id];
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => {
                      arcadeSound.click();
                      setUserType(option.id);
                    }}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                      selected
                        ? 'bg-[#7c3aed]/25 border-[#a855f7] text-white shadow-[0_8px_22px_-6px_rgba(124,58,237,0.55)]'
                        : 'bg-[#10121c] border-white/12 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 font-display text-sm font-bold text-white">
                        <Icon className={`w-4 h-4 ${selected ? 'text-amber-300' : 'text-sky-300'}`} />
                        {option.label}
                      </span>
                      {selected && <Check className="w-4 h-4 text-emerald-400 shrink-0" />}
                    </div>
                    <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">{option.summary}</p>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-400">
            Account: {user.email ?? user.phone ?? user.username}
          </div>
          <button
            type="submit"
            disabled={saving}
            className="btn-primary px-6 py-2.5 text-sm cursor-pointer"
          >
            <span>
              {saving
                ? 'Saving profile...'
                : isReturningMissingFields
                  ? 'Save & Open Dashboard'
                  : 'Continue to Learning Preferences'}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
