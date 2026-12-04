import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Flame,
  Gamepad2,
  Play,
  ShieldCheck,
  Sparkles,
  Target,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  GAME_CATALOG,
  getAgeGuidanceNote,
  getEstimatedPortalXp,
  getUserTypeLabel,
  recommendGamesForUser,
} from '@shared/progression';
import type { CyberInterest } from '@shared/types';
import { GameEmblem, GaminoHeroRacerSvg } from '@/components/CyberIcons';
import { GameCoverArt } from '@/components/GameArtwork';
import { useApp } from '@/context/AppContext';
import { arcadeSound } from '@/lib/sound';

const CATEGORY_TABS: Array<{ id: 'All' | CyberInterest; label: string }> = [
  { id: 'All', label: 'All Games' },
  { id: 'Phishing and suspicious messages', label: 'Scams' },
  { id: 'Password security', label: 'Passwords' },
  { id: 'Public Wi-Fi safety', label: 'Wi-Fi' },
  { id: 'Social media privacy', label: 'Privacy' },
  { id: 'Device security', label: 'Device' },
];

export function DashboardPage() {
  const { userState } = useApp();
  const navigate = useNavigate();
  const [selectedCategory, setSelectedCategory] = useState<'All' | CyberInterest>('All');

  if (!userState) return null;

  const {
    user,
    level,
    cyberSafety,
    badges,
    sessions,
    categoryPerformance,
    dailyMissions,
    weeklyChallenge,
    activeDraft,
  } = userState;

  const completedSessions = sessions.filter((s) => s.completed);
  const recommendations = recommendGamesForUser(
    user.interests,
    user.skillLevel,
    user.userType,
    user.age,
  );
  const topRecommendation = recommendations[0];

  const continueGameId =
    activeDraft?.gameId ??
    (completedSessions.length > 0 ? completedSessions[0].gameId : topRecommendation.game.id);
  const continueGame = GAME_CATALOG.find((g) => g.id === continueGameId) ?? GAME_CATALOG[0];

  const scamGame = GAME_CATALOG.find((g) => g.id === 'scam-spotter') ?? GAME_CATALOG[0];
  const passwordGame = GAME_CATALOG.find((g) => g.id === 'password-forge') ?? GAME_CATALOG[1];

  const scamPerf = categoryPerformance.find((p) => p.gameId === scamGame.id);
  const pwPerf = categoryPerformance.find((p) => p.gameId === passwordGame.id);

  const filteredGames =
    selectedCategory === 'All'
      ? GAME_CATALOG
      : GAME_CATALOG.filter((g) => g.interestTag === selectedCategory);

  const completedMissionsCount = dailyMissions.filter((m) => m.completed).length;

  const launchPortal = (gameId: string) => {
    arcadeSound.portal();
    navigate(`/play/${gameId}`);
  };

  return (
    <div className="space-y-4 hud-enter">
      {/* Full-Width Dense Bento Top: Hero + Original Play on Left (7 cols) | Live Missions + Readiness on Right (5 cols) */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        <div className="xl:col-span-7 flex flex-col gap-3.5 justify-between">
          {/* Hero Banner */}
          <div className="hero-banner-gamino rounded-2xl p-4 sm:p-5 relative overflow-hidden">
            <div className="grid grid-cols-12 items-center gap-2 relative z-10">
              <div className="col-span-8 space-y-2.5">
                <div className="inline-flex flex-wrap items-center gap-1.5 px-2.5 py-0.5 pill-surface bg-white/20 text-[11px] font-display font-bold text-white backdrop-blur-sm">
                  <Flame className="w-3.5 h-3.5 text-amber-200 animate-flame" />
                  <span>
                    LVL {level.levelNumber} | {getUserTypeLabel(user.userType)} Path | {user.currentStreak}d Streak
                  </span>
                </div>

                <h1 className="font-display text-xl sm:text-2xl font-extrabold text-white leading-tight">
                  Play Smart & Win Cyber XP!
                </h1>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => launchPortal(continueGame.id)}
                    className="px-4 py-1.5 pill-surface bg-[#0e0f17] hover:bg-[#191b29] text-white font-display font-bold text-xs shadow-lg transition-transform hover:-translate-y-0.5 cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <Play className="w-3.5 h-3.5 text-[#a855f7]" />
                    <span>{activeDraft ? 'Resume' : 'Play Now'}</span>
                  </button>
                  <span className="text-[11px] font-display font-semibold text-white/95 truncate">
                    Next: {continueGame.title}
                  </span>
                </div>
                <div className="text-[11px] text-white/85 truncate" title={getAgeGuidanceNote(user.age)}>
                  {topRecommendation.scenarioTip}
                </div>
              </div>

              <div className="col-span-4 flex justify-end">
                <GaminoHeroRacerSvg className="w-28 h-24 sm:w-32 sm:h-28 drop-shadow-[0_12px_20px_rgba(0,0,0,0.45)]" />
              </div>
            </div>
          </div>

          {/* Original Play Dual Gradient Feature Cards showcasing Bespoke Game Logos */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 portal-perspective flex-1">
            <button
              type="button"
              onClick={() => launchPortal(scamGame.id)}
              className="group portal-3d arcade-stagger stagger-1 gamino-card-blue rounded-2xl p-4 text-left flex flex-col justify-between cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="px-2 py-0.5 pill-surface bg-black/30 border border-white/25 text-[10px] font-display font-bold text-sky-100">
                  +{getEstimatedPortalXp(scamGame)} XP
                </span>
                <span className="px-2 py-0.5 pill-surface bg-black/25 text-[10px] font-mono-tech text-white">
                  {scamPerf?.sessionsPlayed ? `${scamPerf.bestAccuracy}%` : scamGame.baseDifficulty}
                </span>
              </div>

              <div className="flex items-center gap-3.5 my-2.5">
                <GameEmblem
                  gameId={scamGame.id}
                  className="w-16 h-16 shrink-0 drop-shadow-[0_10px_18px_rgba(0,0,0,0.45)] transition-transform duration-300 group-hover:scale-110"
                />
                <div className="min-w-0">
                  <div className="font-display text-base font-extrabold text-white truncate">
                    {scamGame.title}
                  </div>
                  <div className="text-[11px] text-sky-100/85 truncate mt-0.5">
                    {scamGame.interactionStyle}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-white/20 text-[11px] font-display font-bold text-white">
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {scamGame.challengeCount} Rounds
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 pill-surface bg-white/20 group-hover:bg-white group-hover:text-slate-950 transition-colors">
                  PLAY
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => launchPortal(passwordGame.id)}
              className="group portal-3d arcade-stagger stagger-2 gamino-card-lime rounded-2xl p-4 text-left flex flex-col justify-between cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="px-2 py-0.5 pill-surface bg-black/30 border border-white/25 text-[10px] font-display font-bold text-lime-100">
                  +{getEstimatedPortalXp(passwordGame)} XP
                </span>
                <span className="px-2 py-0.5 pill-surface bg-black/25 text-[10px] font-mono-tech text-white">
                  {pwPerf?.sessionsPlayed ? `${pwPerf.bestAccuracy}%` : passwordGame.baseDifficulty}
                </span>
              </div>

              <div className="flex items-center gap-3.5 my-2.5">
                <GameEmblem
                  gameId={passwordGame.id}
                  className="w-16 h-16 shrink-0 drop-shadow-[0_10px_18px_rgba(0,0,0,0.45)] transition-transform duration-300 group-hover:scale-110"
                />
                <div className="min-w-0">
                  <div className="font-display text-base font-extrabold text-white truncate">
                    {passwordGame.title}
                  </div>
                  <div className="text-[11px] text-emerald-50/90 truncate mt-0.5">
                    {passwordGame.interactionStyle}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-white/20 text-[11px] font-display font-bold text-white">
                <span className="inline-flex items-center gap-1">
                  <Zap className="w-3.5 h-3.5 text-amber-200" />
                  {passwordGame.challengeCount} Stages
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 pill-surface bg-white/20 group-hover:bg-white group-hover:text-slate-950 transition-colors">
                  PLAY
                </span>
              </div>
            </button>
          </div>
        </div>

        {/* Right Column (5 cols): Telemetry Stats + Daily Missions + Weekly Challenge */}
        <div className="xl:col-span-5 spatial-panel rounded-2xl p-4 flex flex-col justify-between space-y-3">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="p-2.5 rounded-xl bg-[#10111a] border border-white/10">
              <div className="text-[10px] font-mono-tech text-slate-400">SAFETY</div>
              <div className="font-display text-base font-bold text-emerald-300">
                {cyberSafety.overallScore}%
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-[#10111a] border border-white/10">
              <div className="text-[10px] font-mono-tech text-slate-400">XP TOTAL</div>
              <div className="font-display text-base font-bold text-amber-300">
                {user.totalXp}
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-[#10111a] border border-white/10">
              <div className="text-[10px] font-mono-tech text-slate-400">BADGES</div>
              <div className="font-display text-base font-bold text-[#c4b5fd]">
                {badges.length}/8
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-1.5 text-xs font-display font-bold text-white">
              <Target className="w-4 h-4 text-[#a855f7] animate-beacon" />
              <span>Daily Missions ({completedMissionsCount}/3)</span>
            </div>
            <Link
              to="/missions"
              onClick={() => arcadeSound.click()}
              className="text-[11px] font-display font-semibold text-[#c4b5fd] hover:text-white inline-flex items-center gap-0.5"
            >
              <span>Matrix</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-2 flex-1">
            {dailyMissions.map((item, idx) => {
              const pct = Math.min(
                100,
                Math.round((item.currentCount / Math.max(1, item.mission.targetCount)) * 100),
              );
              return (
                <div
                  key={item.mission.id}
                  className={`arcade-stagger stagger-${idx + 1} p-2.5 rounded-xl bg-[#10111a] border border-white/10 text-xs`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-white truncate flex items-center gap-1.5">
                      {item.completed ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5 text-[#a78bfa] shrink-0" />
                      )}
                      {item.mission.title}
                    </span>
                    <span className="text-[11px] font-display font-bold text-amber-300 shrink-0">
                      +{item.mission.xpReward} XP
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="flex-1 h-1.5 pill-surface bg-[#08090e] overflow-hidden">
                      <div
                        className={`h-full animate-bar-flow ${item.completed ? 'bg-emerald-400' : 'bg-[#a855f7]'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="font-mono-tech text-[10px] text-slate-300">
                      {item.currentCount}/{item.mission.targetCount}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="p-2.5 rounded-xl bg-[#1e1733] border border-[#a78bfa]/35 flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <Trophy className="w-4 h-4 text-amber-300 shrink-0 animate-wiggle" />
              <span className="font-semibold text-white truncate">{weeklyChallenge.title}</span>
            </div>
            <span className="font-mono-tech text-[11px] font-bold text-[#c4b5fd] shrink-0">
              {weeklyChallenge.currentCount}/{weeklyChallenge.targetCount}
            </span>
          </div>
        </div>
      </section>

      {/* Filter Bar + Full-Width 3-Column CyberQuest Simulation Library */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <Gamepad2 className="w-4 h-4 text-[#a78bfa]" />
            <h2 className="font-display text-base font-bold text-white">
              CyberQuest Simulation Library
            </h2>
            <span className="px-2 py-0.5 pill-surface bg-[#161722] border border-white/10 text-[10px] font-mono-tech text-[#c4b5fd]">
              {filteredGames.length} Worlds
            </span>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto">
            {CATEGORY_TABS.map((tab) => {
              const active = selectedCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    arcadeSound.click();
                    setSelectedCategory(tab.id);
                  }}
                  className={`px-3 py-1 pill-surface text-[11px] font-display font-bold whitespace-nowrap transition-all border cursor-pointer shrink-0 ${
                    active
                      ? 'bg-white text-[#0b0c12] border-white shadow'
                      : 'bg-[#161722] text-slate-300 border-white/10 hover:border-[#a78bfa]/40 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {filteredGames.map((game, idx) => {
            const perf = categoryPerformance.find((p) => p.gameId === game.id);
            const played = perf && perf.sessionsPlayed > 0;
            const estXp = getEstimatedPortalXp(game);

            return (
              <div
                key={game.id}
                className={`group arcade-stagger stagger-${Math.min(6, idx + 1)} spatial-panel rounded-2xl p-3 flex items-center gap-3 hover:border-[#a78bfa]/55 transition-colors`}
              >
                <div className="w-16 h-16 rounded-2xl overflow-hidden border border-white/20 shrink-0 relative bg-gradient-to-br from-[#232742] to-[#121420] flex items-center justify-center shadow-lg">
                  <GameCoverArt gameId={game.id} className="w-full h-full opacity-35" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <GameEmblem
                      gameId={game.id}
                      className="w-14 h-14 drop-shadow-[0_6px_12px_rgba(0,0,0,0.45)] transition-transform duration-200 group-hover:scale-110 group-hover:rotate-3"
                    />
                  </div>
                </div>

                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display font-bold text-sm text-white truncate">
                      {game.title}
                    </h3>
                    <span className="text-[10px] font-display font-bold text-emerald-400 shrink-0">
                      +{estXp} XP
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-[11px] text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3 text-[#a78bfa]" />
                      {game.estimatedMinutes}m
                    </span>
                    <span>|</span>
                    <span>{game.baseDifficulty}</span>
                    {played && (
                      <>
                        <span>|</span>
                        <span className="text-emerald-300 font-semibold inline-flex items-center gap-0.5">
                          <CheckCircle2 className="w-3 h-3" />
                          {perf.bestAccuracy}%
                        </span>
                      </>
                    )}
                  </div>

                  <div className="h-1.5 pill-surface bg-[#0a0b10] overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#a855f7] to-[#6366f1] animate-bar-flow"
                      style={{ width: `${played ? perf.bestAccuracy : 0}%` }}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => launchPortal(game.id)}
                  className="btn-primary px-3.5 py-2 text-xs cursor-pointer shrink-0"
                >
                  <span>PLAY</span>
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
