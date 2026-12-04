import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Coins,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Star,
  Zap,
} from 'lucide-react';
import {
  BADGE_CATALOG,
  GAME_CATALOG,
  getAgeGuidanceNote,
  getUserTypeScenarioTip,
} from '@shared/progression';
import type { BadgeId, GameId, GameSessionRecord, SkillLevel } from '@shared/types';
import { BadgeEmblem, GameEmblem, GaminoBattleBotSvg, StarRatingVisual, WingedVictoryHalo } from './CyberIcons';
import { VictoryConfettiBurst } from './GameArtwork';
import { CyberGuardianSvg } from './three/CyberGuardianFallback';
import { useApp } from '@/context/AppContext';
import { arcadeSound } from '@/lib/sound';
import {
  getNextGameId,
  type GameCompletionPayload,
  type GameHudState,
} from '@/games/types';

function AnimatedCounter({ value, prefix = '', suffix = '' }: { value: number; prefix?: string; suffix?: string }) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    let frame = 0;
    const start = performance.now();
    const duration = 520;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(value * eased));
      if (t < 1) {
        frame = window.requestAnimationFrame(step);
      }
    };
    frame = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(frame);
  }, [value]);

  return (
    <span>
      {prefix}
      {display}
      {suffix}
    </span>
  );
}

const WORLD_ENV_BANNERS: Record<GameId, { worldTitle: string; sceneNote: string }> = {
  'scam-spotter': {
    worldTitle: 'WORLD 01 // CYBER CITY MESSAGES',
    sceneNote: 'Intercepting floating smartphone scams across neon downtown',
  },
  'password-forge': {
    worldTitle: 'WORLD 02 // FUTURISTIC VAULT WORKSHOP',
    sceneNote: 'Forging cryptographic locks and multi-factor shields',
  },
  'wifi-detective': {
    worldTitle: 'WORLD 03 // SKYLINE WI-FI CAFE',
    sceneNote: 'Triangulating safe vs rogue wireless beacons in public spaces',
  },
  'privacy-protector': {
    worldTitle: 'WORLD 04 // NEON SOCIAL PLAZA',
    sceneNote: 'Locking exposed feeds and profile metadata',
  },
  'lost-device-mission': {
    worldTitle: 'WORLD 05 // CITY RECOVERY GRID',
    sceneNote: 'Executing remote smartphone containment across transit sectors',
  },
  'cyber-detective': {
    worldTitle: 'WORLD 06 // HOLOGRAPHIC CASE HQ',
    sceneNote: 'Correlating multi-vector evidence across the investigation board',
  },
};

interface GameShellProps {
  gameId: GameId;
  instructions: string[];
  children: (props: {
    difficulty: SkillLevel;
    paused: boolean;
    onHudUpdate: (hud: Omit<GameHudState, 'paused'>) => void;
    onFinish: (result: GameCompletionPayload) => void;
  }) => React.ReactNode;
}

type Phase = 'briefing' | 'playing' | 'results';

export function GameShell({ gameId, instructions, children }: GameShellProps) {
  const game = GAME_CATALOG.find((g) => g.id === gameId)!;
  const { userState, submitGameSession, saveActiveDraft, clearActiveDraft } = useApp();
  const navigate = useNavigate();

  const defaultDifficulty: SkillLevel =
    game.id === 'cyber-detective' && userState?.user.skillLevel === 'Beginner'
      ? 'Intermediate'
      : userState?.user.skillLevel ?? game.baseDifficulty;

  const [phase, setPhase] = useState<Phase>('briefing');
  const [difficulty, setDifficulty] = useState<SkillLevel>(defaultDifficulty);
  const [paused, setPaused] = useState(false);
  const [runKey, setRunKey] = useState(1);
  const [savingResult, setSavingResult] = useState(false);

  const [hud, setHud] = useState<Omit<GameHudState, 'paused'>>({
    currentStep: 1,
    totalSteps: game.challengeCount,
    score: 0,
    maxScore: game.challengeCount * 100,
    remainingSeconds: null,
  });

  const [resultRecord, setResultRecord] = useState<{
    session: GameSessionRecord;
    newlyUnlockedBadges: BadgeId[];
    missionXpAwarded: number;
  } | null>(null);

  const handleStart = async () => {
    setPaused(false);
    setResultRecord(null);
    setRunKey((k) => k + 1);
    setPhase('playing');
    await saveActiveDraft({
      gameId,
      difficulty,
      currentStep: 1,
      totalSteps: game.challengeCount,
      currentScore: 0,
    });
  };

  const handleHudUpdate = (next: Omit<GameHudState, 'paused'>) => {
    setHud(next);
  };

  const handleFinish = async (payload: GameCompletionPayload) => {
    setSavingResult(true);
    try {
      const saved = await submitGameSession({
        gameId,
        difficulty,
        score: payload.score,
        maxScore: payload.maxScore,
        accuracy: payload.accuracy,
        correctCount: payload.correctCount,
        incorrectCount: payload.incorrectCount,
        bonusPoints: payload.bonusPoints,
        durationSeconds: payload.durationSeconds,
        completed: true,
        conceptsLearned: payload.conceptsLearned,
        areasToImprove: payload.areasToImprove,
        answers: payload.answers,
      });
      setResultRecord(saved);
      setPhase('results');
      if (saved.newlyUnlockedBadges.length > 0) {
        arcadeSound.unlock();
      } else {
        arcadeSound.victory();
      }
    } finally {
      setSavingResult(false);
    }
  };

  const handleSaveAndExit = async () => {
    await saveActiveDraft({
      gameId,
      difficulty,
      currentStep: hud.currentStep,
      totalSteps: hud.totalSteps,
      currentScore: hud.score,
    });
    navigate('/dashboard');
  };

  const handleAbandonExit = async () => {
    await clearActiveDraft();
    navigate('/dashboard');
  };

  const progressPercent = Math.min(
    100,
    Math.round((hud.currentStep / Math.max(1, hud.totalSteps)) * 100),
  );

  const nextGameId = getNextGameId(gameId);
  const nextGame = GAME_CATALOG.find((g) => g.id === nextGameId)!;

  return (
    <div className="spatial-canvas min-h-screen flex flex-col">
      {/* Unified Top Game HUD */}
      <header className={`${phase === 'playing' ? 'relative' : 'sticky top-0'} z-30 px-3 pt-2 lg:px-5`}>
        <div className="spatial-dock rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5 w-full relative overflow-hidden">
          <div className="absolute inset-y-0 w-1/4 bg-gradient-to-r from-transparent via-cyan-300/15 to-transparent scan-sweep pointer-events-none" />
          <div className="flex items-center gap-2.5 relative">
            <button
              type="button"
              onClick={() => (phase === 'playing' ? setPaused(true) : navigate('/dashboard'))}
              className="btn-secondary px-2.5 py-1.5 text-xs cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Hub</span>
            </button>
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500/20 to-indigo-500/25 border border-cyan-400/35 flex items-center justify-center shrink-0">
              <GameEmblem gameId={gameId} className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display font-bold text-sm sm:text-base text-white">
                  {game.title}
                </h1>
                <span className="px-2 py-0.5 text-[11px] font-mono-tech rounded bg-gradient-to-r from-cyan-500/25 to-indigo-500/25 text-cyan-200 border border-cyan-400/45">
                  {difficulty}
                </span>
              </div>
              <div className="text-[11px] text-sky-200/80">
                {userState?.level.title ?? 'Cyber Rookie'} | {game.category}
              </div>
            </div>
          </div>

          {phase === 'playing' && (
            <div className="flex items-center gap-4 sm:gap-6 flex-wrap relative">
              <div className="flex items-center gap-2.5 min-w-[140px]">
                <div className="text-xs font-mono-tech text-cyan-100 font-semibold">
                  Challenge {hud.currentStep}/{hud.totalSteps}
                </div>
                <div className="w-24 h-2.5 rounded bg-slate-800 overflow-hidden relative border border-white/10">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-400 via-pink-400 to-amber-300 animate-bar-flow transition-all duration-300"
                    style={{ width: `${progressPercent}%` }}
                  />
                  <div className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/35 to-transparent scan-sweep" />
                </div>
              </div>

              <div className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-400/40 text-xs font-mono-tech flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-amber-300 animate-zap" />
                <span className="text-slate-300">SCORE</span>
                <span className="text-emerald-300 font-bold text-sm">{hud.score}</span>
              </div>

              {typeof hud.remainingSeconds === 'number' && (
                <div
                  className={`flex items-center gap-1.5 text-xs font-mono-tech px-2.5 py-1 rounded-lg border ${
                    hud.remainingSeconds <= 10
                      ? 'bg-rose-500/25 border-rose-400 text-rose-100 animate-beacon'
                      : 'bg-amber-500/15 border-amber-400/50 text-amber-200'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>{hud.remainingSeconds}s</span>
                </div>
              )}

              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                className="btn-secondary px-3 py-1.5 text-xs cursor-pointer"
              >
                {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                <span>{paused ? 'Resume' : 'Pause'}</span>
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="flex-1 px-3 py-3 lg:px-5 lg:py-4 w-full">
        {phase === 'briefing' && (
          <div className="spatial-stage rounded-2xl overflow-hidden w-full hud-enter grid grid-cols-1 xl:grid-cols-12">
            {/* Left: Screen 2 Spotlight Header with Dedicated Game Logo + Mascot */}
            <div className="xl:col-span-5 relative p-5 border-b xl:border-b-0 xl:border-r border-white/10 text-center flex flex-col justify-between gap-3 overflow-hidden bg-gradient-to-b from-[#1d1734] via-[#131420] to-[#0f1018]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-56 h-36 bg-[#7c3aed]/25 blur-2xl"
              />
              <div className="flex items-center justify-center gap-4 relative pt-1">
                <div className="p-2 rounded-2xl bg-[#181b2e]/90 border border-white/15 shadow-lg">
                  <GameEmblem gameId={gameId} className="w-20 h-20" />
                </div>
                <GaminoBattleBotSvg className="w-28 h-24 shrink-0" />
              </div>

              <div className="space-y-1.5 relative">
                <div className="inline-flex items-center gap-2 px-3 py-0.5 pill-surface bg-[#191b2a] border border-white/10 text-[11px] font-mono-tech uppercase tracking-wider text-[#c4b5fd]">
                  <GameEmblem gameId={gameId} className="w-4 h-4" />
                  <span>{game.interactionStyle}</span>
                </div>
                <h2 className="font-display text-2xl font-bold text-white">
                  {game.title}
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  {game.shortDescription}
                </p>
              </div>

              <div className="flex items-center justify-center gap-1.5">
                {[0, 1, 2, 3].map((dot) => (
                  <span
                    key={dot}
                    className={`h-1.5 pill-surface ${
                      dot === 1 ? 'w-5 bg-[#a855f7]' : 'w-1.5 bg-white/25'
                    }`}
                  />
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => navigate('/games')}
                  className="btn-secondary px-4 py-2 text-xs sm:text-sm cursor-pointer"
                >
                  Back to Game Library
                </button>
                <button
                  type="button"
                  onClick={handleStart}
                  className="btn-primary px-6 py-2 text-xs sm:text-sm cursor-pointer"
                >
                  <span>Start Challenge</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="xl:col-span-7 p-4 sm:p-5 bg-[#12131d] flex flex-col justify-between gap-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h3 className="text-xs font-mono-tech uppercase tracking-wider text-[#c4b5fd] mb-2.5">
                    How to Play
                  </h3>
                  <ul className="space-y-2 text-xs sm:text-sm text-slate-200">
                    {instructions.map((step, idx) => (
                      <li
                        key={step}
                        className={`arcade-stagger stagger-${Math.min(6, idx + 1)} flex items-start gap-2.5`}
                      >
                        <span className="font-mono-tech text-xs px-1.5 py-0.5 rounded bg-[#7c3aed]/25 border border-[#a78bfa]/40 text-[#ddd6fe] mt-0.5 shrink-0">
                          0{idx + 1}
                        </span>
                        <span className="leading-relaxed">{step}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex flex-col justify-between gap-3">
                  <div>
                    <h3 className="text-xs font-mono-tech uppercase tracking-wider text-[#c4b5fd] mb-2.5">
                      Select Difficulty Level
                    </h3>
                    <div className="space-y-2">
                      {(['Beginner', 'Intermediate', 'Advanced'] as SkillLevel[]).map((levelOption) => {
                        const selected = difficulty === levelOption;
                        return (
                          <button
                            key={levelOption}
                            type="button"
                            onClick={() => setDifficulty(levelOption)}
                            className={`w-full px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer flex items-center justify-between ${
                              selected
                                ? 'bg-[#7c3aed]/20 border-[#a855f7] text-white'
                                : 'bg-[#171824] border-white/10 text-slate-300 hover:border-white/25'
                            }`}
                          >
                            <span className="text-xs sm:text-sm font-semibold">{levelOption}</span>
                            <span className="text-[11px] font-mono-tech text-slate-400">
                              {levelOption === 'Beginner'
                                ? 'Standard timer & pacing'
                                : levelOption === 'Intermediate'
                                  ? '1.15x XP multiplier'
                                  : '1.35x XP & tighter timer'}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="p-2.5 rounded-xl bg-[#171824] border border-white/10 text-xs text-slate-300 space-y-1">
                    <div>
                      Estimated duration: ~{game.estimatedMinutes} minutes | {game.challengeCount}{' '}
                      interactive challenges
                    </div>
                    <div className="text-[11px] text-sky-300">
                      {getUserTypeScenarioTip(
                        gameId,
                        userState?.user.userType ?? null,
                        userState?.user.age ?? null,
                      )}
                    </div>
                    <div className="text-[10px] text-slate-400">
                      {getAgeGuidanceNote(userState?.user.age ?? null)}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {phase === 'playing' && (
          <div className="relative space-y-3 hud-enter w-full">
            {/* Colorful Animated World Banner */}
            <div className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-cyan-950/90 via-[#221445]/95 to-rose-950/85 border border-cyan-400/50 flex flex-wrap items-center justify-between gap-2 relative overflow-hidden shadow-[0_8px_24px_-12px_rgba(34,211,238,0.45)]">
              <div className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-cyan-300/18 to-transparent scan-sweep pointer-events-none" />
              <div className="flex items-center gap-2.5 text-xs font-mono-tech relative">
                <GameEmblem gameId={gameId} className="w-6 h-6 shrink-0 animate-float" />
                <span className="w-2.5 h-2.5 rounded-xs bg-emerald-400 animate-beacon shrink-0" />
                <span className="text-amber-300 font-bold">{WORLD_ENV_BANNERS[gameId].worldTitle}</span>
                <span className="hidden sm:inline text-sky-100">
                  {WORLD_ENV_BANNERS[gameId].sceneNote}
                </span>
              </div>
              <div className="flex items-center gap-2 relative">
                <CyberGuardianSvg character={userState?.character} size={28} />
                <span className="text-[11px] font-mono-tech text-cyan-200 font-semibold">
                  {userState?.user.username ?? 'Player'}
                </span>
              </div>
            </div>

            {savingResult ? (
              <div className="spatial-stage rounded-md p-10 text-center">
                <div className="text-sm font-mono-tech text-cyan-300">
                  Calculating XP, badges, and mission progress...
                </div>
              </div>
            ) : (
              <React.Fragment key={runKey}>
                {children({
                  difficulty,
                  paused,
                  onHudUpdate: handleHudUpdate,
                  onFinish: handleFinish,
                })}
              </React.Fragment>
            )}

            {paused && (
              <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
                <div className="spatial-stage rounded-md max-w-md w-full p-6 space-y-4 animate-pop-in">
                  <h2 className="font-display text-xl font-bold text-slate-50">
                    Simulation Paused
                  </h2>
                  <p className="text-sm text-slate-300">
                    Your timer is paused. Resume when ready, restart this run, or return to the
                    dashboard.
                  </p>
                  <div className="space-y-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => setPaused(false)}
                      className="btn-primary w-full py-2.5 text-sm cursor-pointer"
                    >
                      <Play className="w-4 h-4" />
                      <span>Resume Game</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleStart}
                      className="btn-secondary w-full py-2.5 text-sm cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Restart Simulation</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveAndExit}
                      className="btn-secondary w-full py-2.5 text-sm cursor-pointer"
                    >
                      <span>Save Progress & Return to Dashboard</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleAbandonExit}
                      className="w-full py-2 text-xs text-slate-400 hover:text-red-300 cursor-pointer"
                    >
                      Exit without saving draft
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {phase === 'results' && resultRecord && (
          <div className="w-full space-y-4 animate-pop-in">
            {resultRecord.session.accuracy >= 70 && <VictoryConfettiBurst />}

            <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
              {/* Left: Screen-A Winged Victory Header Card */}
              <div className="xl:col-span-5 relative pt-9 flex flex-col">
                <div className="relative z-10 flex flex-col items-center -mb-10 pointer-events-none">
                  <WingedVictoryHalo className="w-52 h-22" />
                  <div className="w-15 h-15 pill-avatar flex items-center justify-center overflow-hidden -mt-13 bg-slate-900 border-2 border-sky-300 shadow-[0_0_24px_rgba(56,189,248,0.55)]">
                    <CyberGuardianSvg character={userState?.character} size={50} />
                  </div>
                </div>

                <div className="spatial-stage rounded-2xl pt-12 pb-5 px-4 sm:px-6 text-center space-y-3.5 flex-1 flex flex-col justify-between">
                  <div className="flex flex-col items-center gap-1.5">
                    <StarRatingVisual accuracy={resultRecord.session.accuracy} />
                    <div className="flex items-center justify-center gap-2">
                      <GameEmblem gameId={gameId} className="w-7 h-7 shrink-0" />
                      <h2 className="font-display text-lg sm:text-xl font-bold text-white">
                        {game.title} Results
                      </h2>
                    </div>
                  </div>

                  {/* Big Gold Experience Point Counter */}
                  <div className="flex items-center justify-center gap-2">
                    <span className="font-display text-4xl font-extrabold text-amber-300 drop-shadow-[0_0_16px_rgba(251,191,36,0.45)]">
                      <AnimatedCounter
                        value={resultRecord.session.xpEarned + resultRecord.missionXpAwarded}
                      />
                    </span>
                    <div className="text-left leading-tight text-xs font-display font-bold text-amber-200">
                      <div>experience</div>
                      <div>points</div>
                    </div>
                  </div>

                  {/* Left Level Chip + Center Bonus Coin + Right Accuracy Rate Chip */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="px-3 py-1 pill-surface bg-slate-900/75 border border-sky-400/30 text-xs font-display font-bold text-sky-100 inline-flex items-center gap-1.5">
                      <span>{userState?.level.levelNumber ?? 1} level</span>
                      <span className="text-emerald-400 text-[10px]">▲</span>
                    </div>

                    <div className="inline-flex items-center gap-1.5 text-sm font-display font-extrabold text-amber-300">
                      <span>+ {resultRecord.session.score} pts</span>
                      <span className="w-5 h-5 pill-surface bg-gradient-to-br from-amber-300 to-amber-500 text-slate-950 flex items-center justify-center">
                        <Coins className="w-3 h-3" />
                      </span>
                    </div>

                    <div className="px-3 py-1 pill-surface bg-slate-900/75 border border-sky-400/30 text-xs font-display font-bold text-sky-100 inline-flex items-center gap-1.5">
                      <span>{resultRecord.session.accuracy}% rate</span>
                      <span
                        className={`w-2 h-2 pill-surface ${
                          resultRecord.session.accuracy >= 70 ? 'bg-emerald-400' : 'bg-rose-400'
                        }`}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Right: Loot Cards + Newly Unlocked Badges + Defense Analytics */}
              <div className="xl:col-span-7 flex flex-col gap-3 justify-between">
                <div className="space-y-2">
                  <h3 className="font-display text-sm font-bold text-white px-1">
                    Collected from Mission
                  </h3>
                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="arcade-stagger stagger-1 spatial-panel rounded-xl p-3 flex flex-col items-center text-center gap-1.5">
                      <div className="w-9 h-9 rounded-xl bg-sky-500/20 border border-sky-300/40 flex items-center justify-center">
                        <Zap className="w-5 h-5 text-sky-300 animate-zap" />
                      </div>
                      <div className="text-xs font-display font-semibold text-white">
                        XP Bonus{' '}
                        <span className="text-emerald-400 font-bold">
                          x{resultRecord.session.xpEarned + resultRecord.missionXpAwarded}
                        </span>
                      </div>
                    </div>

                    <div className="arcade-stagger stagger-2 spatial-panel rounded-xl p-3 flex flex-col items-center text-center gap-1.5">
                      <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-300/40 flex items-center justify-center">
                        <ShieldCheck className="w-5 h-5 text-emerald-300 animate-beacon" />
                      </div>
                      <div className="text-xs font-display font-semibold text-white">
                        Safeguards{' '}
                        <span className="text-emerald-400 font-bold">
                          x{resultRecord.session.correctCount}
                        </span>
                      </div>
                    </div>

                    <div className="arcade-stagger stagger-3 spatial-panel rounded-xl p-3 flex flex-col items-center text-center gap-1.5">
                      <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-300/40 flex items-center justify-center">
                        <Award className="w-5 h-5 text-amber-300 animate-wiggle" />
                      </div>
                      <div className="text-xs font-display font-semibold text-white">
                        Badges{' '}
                        <span className="text-amber-300 font-bold">
                          x{resultRecord.newlyUnlockedBadges.length}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Newly Unlocked Badges Showcase */}
                {resultRecord.newlyUnlockedBadges.length > 0 && (
                  <div className="spatial-panel rounded-xl p-3.5 border-amber-300/40 animate-pop-in">
                    <div className="flex items-center gap-2 text-[11px] font-mono-tech uppercase tracking-wider text-amber-300 mb-2">
                      <Award className="w-3.5 h-3.5" />
                      <span>New Badges Unlocked</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {resultRecord.newlyUnlockedBadges.map((bId) => {
                        const badge = BADGE_CATALOG.find((b) => b.id === bId);
                        if (!badge) return null;
                        return (
                          <div
                            key={bId}
                            className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-950/75 border border-amber-300/40"
                          >
                            <BadgeEmblem badgeId={bId} unlocked className="w-9 h-9 animate-wiggle" />
                            <div>
                              <div className="text-xs font-bold text-amber-200">{badge.name}</div>
                              <div className="text-[11px] text-slate-300">{badge.description}</div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Two-Column Star Breakdown */}
                <div className="spatial-panel rounded-xl p-4 space-y-3 flex-1">
                  <div className="font-display text-sm font-bold text-white">Defense Analytics</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 pb-1.5 border-b border-sky-400/20">
                        <div className="w-7 h-7 pill-avatar overflow-hidden flex items-center justify-center shrink-0">
                          <CyberGuardianSvg character={userState?.character} size={24} />
                        </div>
                        <div>
                          <div className="text-xs font-display font-bold text-white">
                            {userState?.user.username ?? 'Player'}
                          </div>
                          <div className="text-[10px] font-mono-tech text-sky-300">
                            {resultRecord.session.accuracy}% accuracy
                          </div>
                        </div>
                      </div>
                      <div className="space-y-1.5 text-xs">
                        {resultRecord.session.conceptsLearned.map((concept, idx) => (
                          <div key={concept} className="flex items-center justify-between gap-2">
                            <span className="flex items-center gap-1.5 text-slate-200 truncate">
                              <Star
                                className={`w-3 h-3 shrink-0 ${
                                  idx % 2 === 0 ? 'text-sky-400 fill-sky-400' : 'text-amber-300 fill-amber-300'
                                }`}
                              />
                              <span className="truncate">{concept}</span>
                            </span>
                            <span className="text-emerald-300 font-mono-tech text-[10px] shrink-0">SAFE</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center gap-2 pb-1.5 border-b border-sky-400/20">
                        <div className="w-7 h-7 pill-surface bg-amber-400/20 border border-amber-300/45 flex items-center justify-center shrink-0">
                          <ShieldAlert className="w-3.5 h-3.5 text-amber-300" />
                        </div>
                        <div>
                          <div className="text-xs font-display font-bold text-white">Threat Review</div>
                          <div className="text-[10px] font-mono-tech text-amber-300">
                            {resultRecord.session.incorrectCount} flagged | {resultRecord.session.durationSeconds}s
                          </div>
                        </div>
                      </div>
                      {resultRecord.session.areasToImprove.length === 0 ? (
                        <div className="text-xs text-emerald-300 flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          <span>All scenarios handled cleanly!</span>
                        </div>
                      ) : (
                        <div className="space-y-1.5 text-xs">
                          {resultRecord.session.areasToImprove.map((area) => (
                            <div key={area} className="flex items-center justify-between gap-2">
                              <span className="flex items-center gap-1.5 text-slate-200 truncate">
                                <Star className="w-3 h-3 shrink-0 text-amber-400 fill-amber-400" />
                                <span className="truncate">{area}</span>
                              </span>
                              <span className="text-amber-300 font-mono-tech text-[10px] shrink-0">REVIEW</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {userState?.user.isGuest && (
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-400/35 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-amber-200">
                  Playing as Guest: Create an account to permanently keep your XP and badges.
                </span>
                <button
                  type="button"
                  onClick={() => navigate('/auth?mode=signup&migrate=1')}
                  className="btn-primary px-4 py-1.5 text-xs cursor-pointer"
                >
                  Save Guest Progress
                </button>
              </div>
            )}

            {/* Navigation Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={handleStart}
                className="btn-secondary px-4 py-2 text-xs sm:text-sm cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Play Again</span>
              </button>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    arcadeSound.click();
                    navigate('/dashboard');
                  }}
                  className="btn-secondary px-4 py-2 text-xs sm:text-sm cursor-pointer"
                >
                  Return Home
                </button>
                <button
                  type="button"
                  onClick={() => {
                    arcadeSound.portal();
                    navigate(`/play/${nextGame.id}`);
                  }}
                  className="btn-primary px-5 py-2 text-xs sm:text-sm cursor-pointer"
                >
                  <span>Next Mission: {nextGame.title}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
