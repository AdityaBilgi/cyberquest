import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, TrendingUp, Trophy } from 'lucide-react';
import type { LeaderboardEntry } from '@shared/types';
import { HexCrestEmblem, LaurelProfileCrown } from '@/components/CyberIcons';
import { api } from '@/lib/api';
import { useApp } from '@/context/AppContext';
import { arcadeSound } from '@/lib/sound';

function PodiumCrown({ place }: { place: 1 | 2 | 3 }) {
  const fill = place === 1 ? '#FACC15' : place === 2 ? '#E2E8F0' : '#F59E0B';
  const stroke = place === 1 ? '#FEF08A' : place === 2 ? '#F8FAFC' : '#FDE68A';
  return (
    <svg width="34" height="24" viewBox="0 0 34 24" fill="none" className="animate-beacon" aria-hidden="true">
      <path
        d="M3 20L6 6L13 13L17 3L21 13L28 6L31 20H3Z"
        fill={fill}
        stroke={stroke}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <rect x="4" y="20" width="26" height="3" rx="1" fill={stroke} />
    </svg>
  );
}

const RANK_PILL_COLORS = [
  'bg-amber-400 text-slate-950',
  'bg-sky-500 text-white',
  'bg-orange-500 text-white',
  'bg-emerald-500 text-slate-950',
];

const CREST_VARIANTS: Array<'gold' | 'cyan' | 'rose' | 'emerald'> = [
  'gold',
  'cyan',
  'rose',
  'emerald',
];

export function LeaderboardPage() {
  const { userState, updateProfile } = useApp();
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadLeaderboard = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getLeaderboard();
      setEntries(res.entries);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load leaderboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadLeaderboard();
  }, [userState?.user.leaderboardOptIn, userState?.user.totalXp]);

  if (!userState) return null;

  const handleToggleOptIn = async () => {
    arcadeSound.click();
    await updateProfile({ leaderboardOptIn: !userState.user.leaderboardOptIn });
    await loadLeaderboard();
  };

  const first = entries[0];
  const second = entries[1];
  const third = entries[2];
  const rest = entries.slice(3);

  return (
    <div className="space-y-4 hud-enter w-full">
      {/* Top Bar Header Matching Reference Podium Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-1">
        <div className="flex items-center gap-3">
          <Link
            to="/dashboard"
            onClick={() => arcadeSound.click()}
            aria-label="Back to Home"
            className="p-2 pill-surface bg-slate-900/70 border border-sky-400/25 text-sky-200 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <h1 className="font-display text-2xl font-bold text-white flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-300 animate-wiggle" />
            <span>Leaderboard</span>
          </h1>
        </div>

        <div className="flex items-center gap-2">
          {!userState.user.isGuest && (
            <button
              type="button"
              onClick={handleToggleOptIn}
              className="btn-secondary px-3.5 py-1.5 text-xs cursor-pointer"
            >
              {userState.user.leaderboardOptIn ? (
                <>
                  <Eye className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Visible (Click to Hide)</span>
                </>
              ) : (
                <>
                  <EyeOff className="w-3.5 h-3.5 text-amber-300" />
                  <span>Hidden (Click to Show)</span>
                </>
              )}
            </button>
          )}
          <Link to="/privacy" className="text-xs font-semibold text-sky-400 hover:text-sky-200 px-2">
            Rules
          </Link>
        </div>
      </div>

      {userState.user.isGuest && (
        <div className="p-3 rounded-xl bg-amber-500/12 border border-amber-400/35 text-xs text-amber-200">
          Guest sessions stay private locally. Create an account to enter public rankings.
        </div>
      )}

      {error && (
        <div className="p-3 rounded-xl bg-red-500/15 border border-red-400/35 text-xs text-red-200">
          {error}
        </div>
      )}

      {loading ? (
        <div className="spatial-panel rounded-2xl p-10 text-center text-xs font-mono-tech text-sky-200 animate-pulse">
          Loading leaderboard podium...
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
          {/* Glowing 1st / 2nd / 3rd Place Podium Bracket Matching Reference UI */}
          {first && (
            <div className="xl:col-span-5 spatial-stage rounded-2xl p-4 sm:p-5 relative overflow-hidden">
              {/* Soft Top Spotlight */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-56 h-40 bg-[#8b5cf6]/22 blur-2xl"
              />

              <div className="relative flex flex-col items-center">
                {/* 1st Place Champion with Laurel Crown */}
                <div className="flex flex-col items-center text-center arcade-stagger stagger-1">
                  <PodiumCrown place={1} />
                  <div className="relative w-20 h-20 flex items-center justify-center">
                    <LaurelProfileCrown className="w-20 h-20 absolute inset-0" />
                    <div
                      className={`w-14 h-14 pill-avatar flex items-center justify-center font-display text-base font-extrabold text-white border-2 ${
                        first.isCurrentUser ? 'border-amber-300 animate-pulse-glow' : 'border-[#c4b5fd]'
                      }`}
                    >
                      {first.username.slice(0, 2).toUpperCase()}
                    </div>
                  </div>
                  <div className="mt-1 font-display font-bold text-sm text-white flex items-center gap-1.5">
                    <span>{first.username}</span>
                    {first.isSample && (
                      <span className="px-1.5 py-0.5 rounded bg-[#141520] border border-white/15 text-[9px] font-mono-tech text-slate-300">
                        Sample Profile
                      </span>
                    )}
                    {first.isCurrentUser && (
                      <span className="px-1.5 py-0.5 pill-surface bg-[#7c3aed] text-[9px] font-bold text-white">
                        You
                      </span>
                    )}
                  </div>
                  <div className="text-xs font-display font-bold text-emerald-400 flex items-center gap-1 mt-0.5">
                    <TrendingUp className="w-3 h-3" />
                    <span>{first.totalXp} XP</span>
                  </div>
                </div>

                {/* Connecting Bracket T-Line */}
                {(second || third) && (
                  <div className="w-48 sm:w-64 h-4 border-t border-x border-sky-400/35 mt-2.5 rounded-t-md" />
                )}

                {/* 2nd & 3rd Place Podium Side-by-Side */}
                {(second || third) && (
                  <div className="grid grid-cols-2 gap-3 w-full mt-1">
                    {second && (
                      <div className="arcade-stagger stagger-2 spatial-panel rounded-2xl p-3 flex flex-col items-center text-center relative">
                        <PodiumCrown place={2} />
                        <div className="mt-1 w-11 h-11 pill-avatar flex items-center justify-center font-display text-xs font-bold text-white">
                          {second.username.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="mt-1.5 font-display font-bold text-xs text-white truncate max-w-full">
                          {second.username}
                        </div>
                        <div className="text-[11px] font-display font-bold text-emerald-400 mt-0.5">
                          +{second.totalXp} XP
                        </div>
                        <div className="mt-1 flex items-center gap-1 flex-wrap justify-center">
                          <span className="text-[9px] font-mono-tech text-slate-300">2ND</span>
                          {second.isSample && (
                            <span className="px-1 py-0.5 rounded bg-slate-900 border border-sky-400/30 text-[9px] font-mono-tech text-sky-200">
                              Sample Profile
                            </span>
                          )}
                          {second.isCurrentUser && (
                            <span className="px-1.5 py-0.5 pill-surface bg-sky-500 text-[9px] font-bold text-white">
                              You
                            </span>
                          )}
                        </div>
                      </div>
                    )}

                    {third && (
                      <div className="arcade-stagger stagger-3 spatial-panel rounded-2xl p-3 flex flex-col items-center text-center relative">
                        <PodiumCrown place={3} />
                        <div className="mt-1 w-11 h-11 pill-avatar flex items-center justify-center font-display text-xs font-bold text-white">
                          {third.username.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="mt-1.5 font-display font-bold text-xs text-white truncate max-w-full">
                          {third.username}
                        </div>
                        <div className="text-[11px] font-display font-bold text-emerald-400 mt-0.5">
                          +{third.totalXp} XP
                        </div>
                        <div className="mt-1 flex items-center gap-1 flex-wrap justify-center">
                          <span className="text-[9px] font-mono-tech text-slate-300">3RD</span>
                          {third.isSample && (
                            <span className="px-1 py-0.5 rounded bg-slate-900 border border-sky-400/30 text-[9px] font-mono-tech text-sky-200">
                              Sample Profile
                            </span>
                          )}
                          {third.isCurrentUser && (
                            <span className="px-1.5 py-0.5 pill-surface bg-sky-500 text-[9px] font-bold text-white">
                              You
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Ranked Player Cards (#4 and below) in dense 2-col Grid */}
          <div className={`${first ? 'xl:col-span-7' : 'xl:col-span-12'} grid grid-cols-1 md:grid-cols-2 gap-3`}>
            {rest.map((entry, idx) => {
              const badgeColor = RANK_PILL_COLORS[idx % RANK_PILL_COLORS.length];
              const crestVariant = CREST_VARIANTS[idx % CREST_VARIANTS.length];
              const barWidth = Math.max(18, Math.min(100, entry.cyberSafetyScore || 45));

              return (
                <div
                  key={`${entry.rank}-${entry.username}`}
                  className={`arcade-stagger stagger-${Math.min(6, (idx % 6) + 1)} spatial-panel rounded-2xl p-3.5 flex items-center gap-3 transition-transform hover:-translate-y-0.5 ${
                    entry.isCurrentUser ? 'border-sky-300 animate-pulse-glow' : ''
                  }`}
                >
                  <div className="shrink-0">
                    <HexCrestEmblem variant={crestVariant} size={42} />
                  </div>

                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-display font-bold text-xs text-white truncate">
                        {entry.username}
                      </span>
                      <span className="text-[10px] text-slate-300 truncate">
                        ({entry.levelTitle})
                      </span>
                      {entry.isSample && (
                        <span className="px-1.5 py-0.5 rounded bg-slate-900 border border-sky-400/30 text-[9px] font-mono-tech text-sky-200">
                          Sample Profile
                        </span>
                      )}
                      {entry.isCurrentUser && (
                        <span className="px-1.5 py-0.5 pill-surface bg-sky-500 text-[9px] font-bold text-white">
                          You
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-emerald-400 font-display font-bold inline-flex items-center gap-1">
                        +{entry.cyberSafetyScore}% Safety
                      </span>
                      <span className="font-mono-tech text-[10px] text-sky-200">
                        {entry.totalXp} XP
                      </span>
                    </div>

                    <div className="h-1.5 pill-surface bg-[#0a0b10] overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-[#a855f7] to-[#6366f1] animate-bar-flow"
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>
                  </div>

                  <div
                    className={`w-7 h-7 pill-surface shrink-0 flex items-center justify-center font-display text-xs font-extrabold shadow ${badgeColor}`}
                  >
                    {entry.rank}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
