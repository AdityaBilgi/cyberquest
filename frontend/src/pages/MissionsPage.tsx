import { useNavigate } from 'react-router-dom';
import { Calendar, CheckCircle2, Coins, Flame, Play, Target, Trophy, Zap } from 'lucide-react';
import { getLocalDateKey } from '@shared/progression';
import { ByteMascot, GaminoBattleBotSvg } from '@/components/CyberIcons';
import { CyberGuardianSvg } from '@/components/three/CyberGuardianFallback';
import { useApp } from '@/context/AppContext';
import { arcadeSound } from '@/lib/sound';

export function MissionsPage() {
  const { userState } = useApp();
  const navigate = useNavigate();

  if (!userState) return null;

  const { dailyMissions, weeklyChallenge, activityDates, user, character } = userState;
  const completedCount = dailyMissions.filter((m) => m.completed).length;

  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const dt = new Date();
    dt.setDate(dt.getDate() - (6 - i));
    const key = getLocalDateKey(dt);
    const label = dt.toLocaleDateString('en-US', { weekday: 'short' });
    const dayNum = dt.getDate();
    return {
      key,
      label,
      dayNum,
      active: activityDates.includes(key),
      isToday: i === 6,
    };
  });

  const weeklyPct = Math.min(
    100,
    Math.round((weeklyChallenge.currentCount / Math.max(1, weeklyChallenge.targetCount)) * 100),
  );

  const matrixCells = [
    ...dailyMissions.map((m) => ({
      id: m.mission.id,
      title: m.mission.title,
      reward: `+${m.mission.xpReward}`,
      done: m.completed,
      launchPath: m.mission.targetGameId === 'any' ? '/games' : `/play/${m.mission.targetGameId}`,
      kind: 'mission' as const,
    })),
    ...last7Days.slice(0, 6).map((d) => ({
      id: d.key,
      title: `${d.label} ${d.dayNum}`,
      reward: d.active ? 'OK' : d.isToday ? 'NOW' : '-',
      done: d.active,
      launchPath: '/games',
      kind: 'day' as const,
    })),
  ];

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start hud-enter">
      {/* Left 5 cols: 3 Mascots Peeking Above Radiant 3x3 Cyber Mission Matrix */}
      <div className="xl:col-span-5 pt-2">
        <div className="flex items-end justify-center gap-3 -mb-4 relative z-10 pointer-events-none">
          <div className="translate-y-1">
            <ByteMascot mood="happy" size={54} />
          </div>
          <div className="-translate-y-1">
            <CyberGuardianSvg character={character} size={80} />
          </div>
          <div className="translate-y-1">
            <GaminoBattleBotSvg className="w-14 h-14" />
          </div>
        </div>

        <div className="matrix-board-gamino rounded-2xl p-4 pt-7 space-y-4 relative">
          <div className="text-center space-y-1">
            <h1 className="font-display text-xl font-extrabold text-white">
              Cyber Mission Matrix
            </h1>
            <div className="flex items-center justify-center gap-3 text-xs text-slate-200">
              <span className="inline-flex items-center gap-1 font-display font-bold text-amber-300">
                <Flame className="w-3.5 h-3.5 text-orange-400 animate-flame" />
                {user.currentStreak}d Streak
              </span>
              <span>|</span>
              <span>{completedCount}/{dailyMissions.length} Completed</span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {matrixCells.map((cell, idx) => (
              <button
                key={cell.id}
                type="button"
                onClick={() => {
                  arcadeSound.portal();
                  navigate(cell.launchPath);
                }}
                className={`arcade-stagger stagger-${Math.min(6, (idx % 6) + 1)} p-2.5 rounded-xl bg-[#131420]/90 border flex flex-col items-center justify-center text-center gap-1 min-h-[78px] transition-all hover:-translate-y-0.5 cursor-pointer ${
                  cell.done
                    ? 'border-amber-300/60 shadow-[0_0_16px_rgba(250,204,21,0.28)]'
                    : 'border-white/10 hover:border-[#c4b5fd]/60'
                }`}
              >
                {cell.done ? (
                  <span className="w-7 h-7 pill-surface bg-gradient-to-br from-amber-300 to-amber-500 text-slate-950 flex items-center justify-center shadow">
                    <Coins className="w-3.5 h-3.5" />
                  </span>
                ) : cell.kind === 'mission' ? (
                  <span className="w-7 h-7 pill-surface bg-[#1f2033] border border-[#a78bfa]/40 text-[#c4b5fd] flex items-center justify-center">
                    <Target className="w-3.5 h-3.5 animate-beacon" />
                  </span>
                ) : (
                  <span className="w-7 h-7 pill-surface bg-[#181926] border border-white/10 text-slate-400 flex items-center justify-center text-[10px] font-mono-tech">
                    {cell.reward}
                  </span>
                )}
                <div className="text-[10px] font-display font-bold text-white line-clamp-1">
                  {cell.title}
                </div>
                {cell.kind === 'mission' && (
                  <div className="text-[9px] font-mono-tech text-amber-300">
                    {cell.done ? 'Claimed' : `${cell.reward} XP`}
                  </div>
                )}
              </button>
            ))}
          </div>

          <div className="text-center">
            <button
              type="button"
              onClick={() => {
                arcadeSound.portal();
                navigate('/games');
              }}
              className="btn-primary w-full py-2 text-xs cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Play Next Mission</span>
            </button>
          </div>
        </div>
      </div>

      {/* Right 7 cols: Weekly Challenge + 7-Day Strip + Daily Missions */}
      <div className="xl:col-span-7 space-y-3.5">
        <div
          className={`spatial-panel rounded-2xl p-4 border ${
            weeklyChallenge.completed ? 'border-emerald-400/45' : 'border-[#a78bfa]/30'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1.5 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 pill-surface bg-amber-400/15 border border-amber-300/40 text-[10px] font-display font-bold text-amber-300 inline-flex items-center gap-1">
                  <Trophy className="w-3 h-3" />
                  WEEKLY ({weeklyChallenge.weekKey})
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 pill-surface bg-emerald-500/15 border border-emerald-400/35 font-display text-[11px] font-bold text-emerald-300">
                  <Zap className="w-3 h-3 animate-zap" />+{weeklyChallenge.xpReward} XP
                </span>
              </div>
              <h2 className="font-display text-base font-bold text-white">{weeklyChallenge.title}</h2>
              <div className="max-w-md">
                <div className="flex items-center justify-between text-[11px] font-display font-semibold text-slate-300 mb-1">
                  <span>
                    {weeklyChallenge.currentCount} / {weeklyChallenge.targetCount} Worlds
                  </span>
                  <span>{weeklyPct}%</span>
                </div>
                <div className="h-2 pill-surface bg-[#0a0b10] border border-white/15 overflow-hidden relative">
                  <div
                    className={`h-full animate-bar-flow transition-all ${
                      weeklyChallenge.completed
                        ? 'bg-emerald-400'
                        : 'bg-gradient-to-r from-[#a855f7] to-[#6366f1]'
                    }`}
                    style={{ width: `${weeklyPct}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="shrink-0">
              {weeklyChallenge.completed ? (
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 pill-surface bg-emerald-500/20 border border-emerald-400/50 text-xs font-display font-bold text-emerald-300">
                  <CheckCircle2 className="w-4 h-4" />
                  CLEARED
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    arcadeSound.portal();
                    navigate('/games');
                  }}
                  className="btn-primary px-5 py-2 text-xs cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Play</span>
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="spatial-panel rounded-2xl p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-display font-bold uppercase tracking-wider text-[#c4b5fd]">
              <Calendar className="w-4 h-4 text-amber-300" />
              <span>7-Day Streak</span>
            </div>
            <span className="text-xs font-mono-tech text-slate-400">
              {completedCount}/{dailyMissions.length} Today
            </span>
          </div>

          <div className="grid grid-cols-7 gap-2">
            {last7Days.map((day, dIdx) => (
              <div
                key={day.key}
                className={`arcade-stagger stagger-${Math.min(6, dIdx + 1)} p-2 rounded-xl border text-center ${
                  day.active
                    ? 'bg-emerald-500/15 border-emerald-400/45 text-white'
                    : day.isToday
                      ? 'bg-[#7c3aed]/25 border-[#c4b5fd]/60 text-white'
                      : 'bg-[#0e0f17] border-white/10 text-slate-500'
                }`}
              >
                <div className="text-[10px] font-display font-bold uppercase">{day.label}</div>
                <div className="font-display text-sm font-bold mt-0.5">{day.dayNum}</div>
                <div className="mt-0.5 flex justify-center">
                  {day.active ? (
                    <CheckCircle2 className="w-3 h-3 text-emerald-300" />
                  ) : (
                    <span className="text-[9px] font-display font-bold">
                      {day.isToday ? 'NOW' : '-'}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-2.5">
          {dailyMissions.map((entry, idx) => {
            const pct = Math.min(
              100,
              Math.round((entry.currentCount / Math.max(1, entry.mission.targetCount)) * 100),
            );
            const launchPath =
              entry.mission.targetGameId === 'any'
                ? '/games'
                : `/play/${entry.mission.targetGameId}`;

            return (
              <div
                key={entry.mission.id}
                className={`arcade-stagger stagger-${Math.min(6, idx + 1)} spatial-panel rounded-2xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  entry.completed ? 'border-emerald-400/40' : ''
                }`}
              >
                <div className="space-y-1.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {entry.completed ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 animate-beacon" />
                    ) : (
                      <Target className="w-4 h-4 text-[#a78bfa] animate-wiggle" />
                    )}
                    <h2 className="font-display text-sm font-bold text-white">
                      {entry.mission.title}
                    </h2>
                    <span className="px-2 py-0.5 pill-surface bg-[#0e0f17] border border-white/10 text-[10px] font-display font-bold text-[#c4b5fd]">
                      {entry.mission.category}
                    </span>
                  </div>
                  <div className="max-w-md">
                    <div className="flex items-center justify-between text-[11px] font-display font-bold text-slate-300 mb-1">
                      <span>
                        {entry.currentCount} / {entry.mission.targetCount}
                      </span>
                      <span className="inline-flex items-center gap-0.5 text-amber-300">
                        <Zap className="w-3 h-3 animate-zap" />+{entry.mission.xpReward} XP
                      </span>
                    </div>
                    <div className="h-1.5 pill-surface bg-[#0a0b10] border border-white/10 overflow-hidden relative">
                      <div
                        className={`h-full animate-bar-flow transition-all ${
                          entry.completed
                            ? 'bg-emerald-400'
                            : 'bg-gradient-to-r from-[#a855f7] to-[#6366f1]'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="shrink-0">
                  {entry.completed ? (
                    <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 pill-surface bg-emerald-500/20 border border-emerald-400/50 text-xs font-display font-bold text-emerald-300">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      DONE
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        arcadeSound.portal();
                        navigate(launchPath);
                      }}
                      className="btn-primary px-4 py-1.5 text-xs cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>Go</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
