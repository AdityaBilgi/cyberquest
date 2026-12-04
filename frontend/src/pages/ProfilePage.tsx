import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Check,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Save,
  Share2,
  Trash2,
  Trophy,
  UserPlus,
} from 'lucide-react';
import {
  BADGE_CATALOG,
  deriveAgeGroupFromAge,
  GAME_CATALOG,
  getUserTypeLabel,
  USER_TYPE_CATALOG,
  validateAgeValue,
} from '@shared/progression';
import type {
  AgeGroup,
  CyberInterest,
  LeaderboardEntry,
  SkillLevel,
  UserType,
} from '@shared/types';
import { BadgeEmblem, GameEmblem, LaurelProfileCrown } from '@/components/CyberIcons';
import { CyberGuardianSvg } from '@/components/three/CyberGuardianFallback';
import { useApp } from '@/context/AppContext';
import { api } from '@/lib/api';
import { useArcadePreferences } from '@/lib/preferences';
import { arcadeSound } from '@/lib/sound';

const ALL_INTERESTS: CyberInterest[] = [
  'Online scams',
  'Password security',
  'Phishing and suspicious messages',
  'Public Wi-Fi safety',
  'Social media privacy',
  'Device security',
];

export function ProfilePage() {
  const { userState, updateProfile, resetProgress, deleteAccount } = useApp();
  const { prefs, toggleSound, setAnimationMode } = useArcadePreferences();
  const navigate = useNavigate();

  const [username, setUsername] = useState(userState?.user.username ?? '');
  const [userType, setUserType] = useState<UserType>(
    userState?.user.userType ?? 'general_public',
  );
  const [ageValue, setAgeValue] = useState(
    userState?.user.age !== null && userState?.user.age !== undefined
      ? String(userState.user.age)
      : '',
  );
  const [ageGroup, setAgeGroup] = useState<AgeGroup>(userState?.user.ageGroup ?? '18-24');
  const [skillLevel, setSkillLevel] = useState<SkillLevel>(
    userState?.user.skillLevel ?? 'Beginner',
  );
  const [interests, setInterests] = useState<CyberInterest[]>(userState?.user.interests ?? []);
  const [leaderboardOptIn, setLeaderboardOptIn] = useState(
    userState?.user.leaderboardOptIn ?? true,
  );

  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [expandedSessionId, setExpandedSessionId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [friends, setFriends] = useState<LeaderboardEntry[]>([]);

  useEffect(() => {
    let active = true;
    api
      .getLeaderboard()
      .then((res) => {
        if (active) setFriends(res.entries.slice(0, 4));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [userState?.user.totalXp]);

  if (!userState) return null;

  const { user, level, cyberSafety, badges, sessions, categoryPerformance, character } = userState;
  const completedCount = sessions.filter((s) => s.completed).length;

  const toggleInterest = (item: CyberInterest) => {
    setInterests((prev) =>
      prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item],
    );
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);
    setFormError(null);
    try {
      let parsedAge: number | undefined;
      let nextGroup = ageGroup;
      if (ageValue.trim()) {
        const ageCheck = validateAgeValue(Number(ageValue));
        if (!ageCheck.valid || ageCheck.age === null) {
          setFormError(ageCheck.error ?? 'Invalid age value.');
          setSaving(false);
          return;
        }
        parsedAge = ageCheck.age;
        nextGroup = deriveAgeGroupFromAge(parsedAge);
        setAgeGroup(nextGroup);
      }

      await updateProfile({
        username: username.trim() || user.username,
        userType,
        age: parsedAge,
        ageGroup: nextGroup,
        skillLevel,
        interests,
        leaderboardOptIn,
      });
      setStatusMsg('Profile, user type, and privacy settings saved.');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleResetProgress = async () => {
    await resetProgress();
    setConfirmReset(false);
    setStatusMsg('All game progress, XP, and badges have been reset.');
  };

  const handleDeleteAccount = async () => {
    await deleteAccount();
    navigate('/auth', { replace: true });
  };

  return (
    <div className="space-y-4 hud-enter w-full">
      {/* Row 1: Left Laurel Profile + Stats/Squad | Right Performance, Badges & Edit Settings */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        {/* Left Column: Laurel Avatar Crown + Stats + Actions + Top Defenders */}
        <div className="xl:col-span-4 spatial-stage rounded-2xl p-4 space-y-4 relative overflow-hidden flex flex-col justify-between">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-56 h-36 bg-[#9333ea]/20 blur-2xl"
          />

          <div className="flex flex-col items-center text-center relative">
            <div className="relative w-24 h-24 flex items-center justify-center">
              <LaurelProfileCrown className="w-24 h-24 absolute inset-0" />
              <div className="w-14 h-14 pill-avatar overflow-hidden flex items-center justify-center bg-[#12131d]">
                <CyberGuardianSvg character={character} size={46} />
              </div>
            </div>

            <h1 className="font-display text-xl font-bold text-white mt-1.5">
              Good Day {user.username}!
            </h1>
            <div className="text-[11px] text-slate-400 mt-0.5">
              {level.title} | {getUserTypeLabel(user.userType)} |{' '}
              {user.email ? user.email : user.phone ? user.phone : 'Local guest session'} | Skill:{' '}
              {user.skillLevel}
            </div>

            {/* 3 Stat Tiles */}
            <div className="grid grid-cols-3 gap-2 w-full mt-3.5">
              <div className="arcade-stagger stagger-1 p-2.5 rounded-xl bg-[#11121b] border border-white/10">
                <div className="font-display font-bold text-base text-white">{cyberSafety.overallScore}%</div>
                <div className="text-[10px] text-slate-400">Safety Score</div>
              </div>
              <div className="arcade-stagger stagger-2 p-2.5 rounded-xl bg-[#11121b] border border-white/10">
                <div className="font-display font-bold text-base text-white">{completedCount}</div>
                <div className="text-[10px] text-slate-400">Games Played</div>
              </div>
              <div className="arcade-stagger stagger-3 p-2.5 rounded-xl bg-[#11121b] border border-white/10">
                <div className="font-display font-bold text-base text-amber-300">{user.totalXp}</div>
                <div className="text-[10px] text-slate-400">Total XP</div>
              </div>
            </div>

            {/* Dual Pill Actions */}
            <div className="flex flex-wrap items-center justify-center gap-2 w-full mt-3">
              <button
                type="button"
                onClick={() => {
                  arcadeSound.click();
                  navigate('/leaderboard');
                }}
                className="btn-secondary flex-1 min-w-[120px] py-2 text-xs cursor-pointer"
              >
                <Trophy className="w-3.5 h-3.5 text-amber-300" />
                <span>Leaderboard</span>
              </button>

              {user.isGuest ? (
                <button
                  type="button"
                  onClick={() => navigate('/auth?mode=signup&migrate=1')}
                  className="btn-primary flex-1 min-w-[140px] py-2 text-xs cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Create Account to Save Progress</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    arcadeSound.click();
                    navigate('/rewards');
                  }}
                  className="btn-primary flex-1 min-w-[120px] py-2 text-xs cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Rewards Locker</span>
                </button>
              )}
            </div>
          </div>

          {friends.length > 0 && (
            <div className="pt-3 border-t border-white/10 relative">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-display font-bold text-white">Top Defenders</span>
                <Link to="/leaderboard" className="text-[11px] text-[#c4b5fd] hover:text-white">
                  View All
                </Link>
              </div>
              <div className="grid grid-cols-4 gap-2 text-center">
                {friends.map((f) => (
                  <Link
                    key={`${f.rank}-${f.username}`}
                    to="/leaderboard"
                    className="flex flex-col items-center gap-1 group"
                  >
                    <div className="w-10 h-10 pill-avatar flex items-center justify-center font-display text-xs font-bold text-white group-hover:scale-105 transition-transform">
                      {f.username.slice(0, 2).toUpperCase()}
                    </div>
                    <span className="text-[10px] text-slate-300 truncate max-w-full">
                      {f.username}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Category Performance + Badges + Settings Form */}
        <div className="xl:col-span-8 flex flex-col gap-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-7 spatial-panel rounded-2xl p-4 space-y-2.5">
              <h2 className="font-display text-sm font-bold text-slate-100">
                Category-Wise Performance
              </h2>
              <div className="space-y-2">
                {categoryPerformance.map((cat) => (
                  <div key={cat.gameId} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-slate-200 flex items-center gap-1.5 truncate">
                        <GameEmblem gameId={cat.gameId} className="w-4 h-4 shrink-0" />
                        <span className="truncate">{cat.title}</span>
                      </span>
                      <span className="font-mono-tech text-[11px] text-slate-400 shrink-0">
                        {cat.sessionsPlayed > 0
                          ? `Best ${cat.bestAccuracy}% | Avg ${cat.averageAccuracy}% (${cat.sessionsPlayed})`
                          : 'Not attempted'}
                      </span>
                    </div>
                    <div className="h-1.5 pill-surface bg-[#0a0b10] border border-white/10 overflow-hidden relative">
                      <div
                        className="h-full bg-gradient-to-r from-[#a855f7] to-[#6366f1] animate-bar-flow transition-all"
                        style={{ width: `${cat.bestAccuracy}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 spatial-panel rounded-2xl p-4 space-y-2.5">
              <h2 className="font-display text-sm font-bold text-slate-100">Earned Badges</h2>
              {badges.length === 0 ? (
                <p className="text-xs text-slate-400 leading-relaxed">
                  Complete mini-games with at least 80% accuracy to unlock domain mastery badges.
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {badges.map((ub) => {
                    const def = BADGE_CATALOG.find((b) => b.id === ub.badgeId);
                    if (!def) return null;
                    return (
                      <div
                        key={ub.badgeId}
                        className="p-2 rounded-xl bg-blue-950/75 border border-yellow-300/60 flex items-center gap-2 hover:scale-[1.02] transition-transform"
                      >
                        <BadgeEmblem badgeId={ub.badgeId} unlocked className="w-8 h-8 shrink-0 animate-wiggle" />
                        <div className="text-[11px] font-bold text-white leading-tight">{def.name}</div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Edit Profile & Privacy Settings */}
          <form onSubmit={handleSaveProfile} className="spatial-panel rounded-2xl p-4 space-y-3.5 flex-1">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-sm font-bold text-slate-100">
                Edit Profile, Learning Path & Privacy Settings
              </h2>
              {statusMsg && (
                <span className="text-xs font-medium text-emerald-300">{statusMsg}</span>
              )}
              {formError && (
                <span className="text-xs font-medium text-rose-300">{formError}</span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label htmlFor="prof-username" className="block text-[11px] font-medium text-slate-300 mb-1">
                  Display Name
                </label>
                <input
                  id="prof-username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs sm:text-sm text-slate-100 focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div>
                <label htmlFor="prof-user-type" className="block text-[11px] font-medium text-slate-300 mb-1">
                  User Type
                </label>
                <select
                  id="prof-user-type"
                  value={userType}
                  onChange={(e) => setUserType(e.target.value as UserType)}
                  className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs sm:text-sm text-slate-100 focus:outline-none focus:border-cyan-400"
                >
                  {USER_TYPE_CATALOG.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="prof-age-num" className="block text-[11px] font-medium text-slate-300 mb-1">
                  Private Age (5-120)
                </label>
                <input
                  id="prof-age-num"
                  type="number"
                  min={5}
                  max={120}
                  value={ageValue}
                  onChange={(e) => setAgeValue(e.target.value)}
                  placeholder={ageGroup}
                  className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs sm:text-sm text-slate-100 focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div>
                <label htmlFor="prof-skill" className="block text-[11px] font-medium text-slate-300 mb-1">
                  Skill Level
                </label>
                <select
                  id="prof-skill"
                  value={skillLevel}
                  onChange={(e) => setSkillLevel(e.target.value as SkillLevel)}
                  className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs sm:text-sm text-slate-100 focus:outline-none focus:border-cyan-400"
                >
                  {(['Beginner', 'Intermediate', 'Advanced'] as SkillLevel[]).map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="text-[11px] text-slate-400">
              Switching your User Type updates personalized recommendations and scenario examples without deleting any XP, badges, or history. Age is never exposed publicly.
            </div>

            <div>
              <div className="text-[11px] font-medium text-slate-300 mb-1.5">Cybersecurity Interests</div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {ALL_INTERESTS.map((interest) => {
                  const selected = interests.includes(interest);
                  return (
                    <button
                      key={interest}
                      type="button"
                      onClick={() => toggleInterest(interest)}
                      className={`px-2.5 py-1.5 rounded-lg border text-xs flex items-center justify-between cursor-pointer ${
                        selected
                          ? 'bg-emerald-500/15 border-emerald-400/60 text-emerald-200'
                          : 'bg-slate-900/75 border-slate-800 text-slate-300'
                      }`}
                    >
                      <span className="truncate">{interest}</span>
                      {selected && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              {!user.isGuest && (
                <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-100">
                      Public Leaderboard Visibility
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">
                      Username, level, XP, and score only.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setLeaderboardOptIn((v) => !v)}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-mono-tech cursor-pointer shrink-0 ${
                      leaderboardOptIn
                        ? 'bg-emerald-500/15 border-emerald-400 text-emerald-200'
                        : 'bg-slate-800 border-slate-700 text-slate-300'
                    }`}
                  >
                    {leaderboardOptIn ? 'OPTED IN' : 'OPTED OUT'}
                  </button>
                </div>
              )}

              <div className={`p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 flex flex-wrap items-center justify-between gap-2 ${user.isGuest ? 'lg:col-span-2' : ''}`}>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-100">
                    Sound & 3D Graphics
                  </div>
                  <div className="text-[10px] text-slate-400 truncate">
                    Web Audio & WebGL quality mode.
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => toggleSound()}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-mono-tech cursor-pointer ${
                      prefs.soundEnabled
                        ? 'bg-cyan-500/18 border-cyan-400 text-cyan-200'
                        : 'bg-slate-800 border-slate-700 text-slate-300'
                    }`}
                  >
                    SOUND: {prefs.soundEnabled ? 'ON' : 'OFF'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      arcadeSound.click();
                      setAnimationMode(prefs.animationMode === 'full' ? 'lightweight' : 'full');
                    }}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-mono-tech cursor-pointer ${
                      prefs.animationMode === 'full'
                        ? 'bg-emerald-500/18 border-emerald-400 text-emerald-200'
                        : 'bg-amber-500/18 border-amber-400 text-amber-200'
                    }`}
                  >
                    MODE: {prefs.animationMode === 'full' ? '3D WEBGL' : 'LITE 2D'}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1.5 border-t border-slate-800">
              <div className="flex items-center gap-4 text-xs text-slate-400">
                <Link to="/privacy" className="hover:text-cyan-300">
                  Privacy Policy
                </Link>
                <Link to="/terms" className="hover:text-cyan-300">
                  Terms and Conditions
                </Link>
              </div>
              <button type="submit" disabled={saving} className="btn-primary px-5 py-1.5 text-xs cursor-pointer">
                <Save className="w-3.5 h-3.5" />
                <span>{saving ? 'Saving...' : 'Save Changes'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Row 2: Game History + Data Control Zone */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        <div className="xl:col-span-8 spatial-panel rounded-2xl p-4 space-y-3">
          <h2 className="font-display text-sm font-bold text-slate-100">
            Game History & Review Previous Results
          </h2>
          {sessions.length === 0 ? (
            <p className="text-xs text-slate-400">
              No completed simulations yet. Play any mini-game to record your first session review.
            </p>
          ) : (
            <div className="space-y-2">
              {sessions.slice(0, 15).map((sess) => {
                const game = GAME_CATALOG.find((g) => g.id === sess.gameId);
                const expanded = expandedSessionId === sess.id;
                return (
                  <div
                    key={sess.id}
                    className="rounded-xl bg-slate-900/80 border border-slate-800 overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedSessionId(expanded ? null : sess.id)}
                      className="w-full p-3 flex flex-wrap items-center justify-between gap-2 text-left text-xs cursor-pointer hover:bg-slate-900"
                    >
                      <div className="flex items-center gap-2">
                        <GameEmblem gameId={sess.gameId} className="w-5 h-5 shrink-0" />
                        <span className="font-semibold text-slate-100">
                          {game?.title ?? sess.gameId}
                        </span>
                        <span className="text-slate-400">
                          ({sess.difficulty}) | {new Date(sess.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 font-mono-tech">
                        <span className="text-cyan-300">{sess.accuracy}% accuracy</span>
                        <span className="text-emerald-300">+{sess.xpEarned} XP</span>
                        {expanded ? (
                          <ChevronUp className="w-4 h-4 text-slate-400" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-slate-400" />
                        )}
                      </div>
                    </button>

                    {expanded && (
                      <div className="px-3.5 pb-3.5 pt-2 border-t border-cyan-400/25 space-y-2 text-xs animate-pop-in">
                        <div className="text-slate-300">
                          Score: {sess.score}/{sess.maxScore} | Correct: {sess.correctCount} |
                          Incorrect: {sess.incorrectCount}
                        </div>
                        {sess.answers.map((ans) => (
                          <div
                            key={ans.challengeId}
                            className="p-2 rounded bg-slate-950/70 border border-slate-800 flex flex-wrap items-center justify-between gap-2"
                          >
                            <div>
                              <div className="font-medium text-slate-200">{ans.challengeTitle}</div>
                              <div className="text-[11px] text-slate-400">
                                Your choice: {ans.userChoiceSummary}
                              </div>
                            </div>
                            <span
                              className={`px-2 py-0.5 rounded font-mono-tech text-[10px] ${
                                ans.correct
                                  ? 'bg-emerald-500/15 text-emerald-300'
                                  : 'bg-amber-500/15 text-amber-300'
                              }`}
                            >
                              {ans.correct ? 'SAFE' : 'MISSED'}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Danger / Data Control Zone */}
        <div className="xl:col-span-4 spatial-panel rounded-2xl p-4 border-red-500/25 space-y-3">
          <h2 className="font-display text-sm font-bold text-slate-100">
            Progress Reset & Account Deletion
          </h2>
          <div className="flex flex-col gap-2.5">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="btn-secondary w-full px-4 py-2 text-xs cursor-pointer"
              >
                <RotateCcw className="w-4 h-4 text-amber-400" />
                <span>Reset Game Progress</span>
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2 p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/35 text-xs">
                <span className="text-amber-200">Confirm resetting all XP, badges, and history?</span>
                <button
                  type="button"
                  onClick={handleResetProgress}
                  className="px-2.5 py-1 rounded bg-amber-500 text-slate-950 font-semibold cursor-pointer"
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-2 py-1 text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}

            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="btn-secondary w-full px-4 py-2 text-xs border-red-500/35 text-red-200 cursor-pointer"
              >
                <Trash2 className="w-4 h-4 text-red-400" />
                <span>{user.isGuest ? 'Clear Guest Session' : 'Delete Account'}</span>
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2 p-2.5 rounded-xl bg-red-500/12 border border-red-500/40 text-xs">
                <span className="text-red-200">
                  Permanently erase all account data? This cannot be undone.
                </span>
                <button
                  type="button"
                  onClick={handleDeleteAccount}
                  className="px-2.5 py-1 rounded bg-red-500 text-white font-semibold cursor-pointer"
                >
                  Delete Permanently
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="px-2 py-1 text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
