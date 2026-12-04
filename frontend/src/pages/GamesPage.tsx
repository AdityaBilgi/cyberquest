import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, Gamepad2, Percent, Play, Sparkles, Star, Target, Zap } from 'lucide-react';
import {
  GAME_CATALOG,
  getEstimatedPortalXp,
  getUserTypeLabel,
  getUserTypeScenarioTip,
  recommendGamesForUser,
} from '@shared/progression';
import type { GameId, SkillLevel } from '@shared/types';
import { GameEmblem, GaminoBattleBotSvg } from '@/components/CyberIcons';
import { GameCoverArt } from '@/components/GameArtwork';
import { useApp } from '@/context/AppContext';
import { arcadeSound } from '@/lib/sound';

const PORTAL_THEMES: Record<GameId, { banner: string; border: string; bar: string; chip: string }> = {
  'scam-spotter': {
    banner: 'from-[#0284c7]/70 via-[#2563eb]/45 to-[#10111a]',
    border: 'border-sky-400/35 hover:border-sky-300/75',
    bar: 'from-[#38bdf8] to-[#3b82f6]',
    chip: 'text-sky-200 border-sky-400/45 bg-sky-500/20',
  },
  'password-forge': {
    banner: 'from-[#65a30d]/70 via-[#16a34a]/45 to-[#10111a]',
    border: 'border-lime-400/35 hover:border-lime-300/75',
    bar: 'from-[#a3e635] to-[#22c55e]',
    chip: 'text-lime-200 border-lime-400/45 bg-lime-500/20',
  },
  'wifi-detective': {
    banner: 'from-[#eab308]/65 via-[#ea580c]/45 to-[#10111a]',
    border: 'border-amber-400/35 hover:border-amber-300/75',
    bar: 'from-[#fde047] to-[#f97316]',
    chip: 'text-amber-200 border-amber-400/45 bg-amber-500/20',
  },
  'privacy-protector': {
    banner: 'from-[#06b6d4]/65 via-[#ec4899]/40 to-[#10111a]',
    border: 'border-cyan-400/35 hover:border-cyan-300/75',
    bar: 'from-[#22d3ee] to-[#ec4899]',
    chip: 'text-cyan-200 border-cyan-400/45 bg-cyan-500/20',
  },
  'lost-device-mission': {
    banner: 'from-[#e11d48]/65 via-[#f97316]/45 to-[#10111a]',
    border: 'border-rose-400/35 hover:border-rose-300/75',
    bar: 'from-[#fb7185] to-[#fb923c]',
    chip: 'text-rose-200 border-rose-400/45 bg-rose-500/20',
  },
  'cyber-detective': {
    banner: 'from-[#a855f7]/70 via-[#06b6d4]/45 to-[#10111a]',
    border: 'border-[#c084fc]/40 hover:border-[#e879f9]/80',
    bar: 'from-[#e879f9] to-[#38bdf8]',
    chip: 'text-[#e9d5ff] border-[#c084fc]/45 bg-[#a855f7]/20',
  },
};

const PORTAL_TAGS: Record<GameId, string> = {
  'scam-spotter': 'WORLD 01',
  'password-forge': 'WORLD 02',
  'wifi-detective': 'WORLD 03',
  'privacy-protector': 'WORLD 04',
  'lost-device-mission': 'WORLD 05',
  'cyber-detective': 'WORLD 06',
};

export function GamesPage() {
  const { userState } = useApp();
  const navigate = useNavigate();
  const [filterDifficulty, setFilterDifficulty] = useState<'All' | SkillLevel>('All');

  if (!userState) return null;

  const filtered =
    filterDifficulty === 'All'
      ? GAME_CATALOG
      : GAME_CATALOG.filter((g) => g.baseDifficulty === filterDifficulty);

  const recommendations = recommendGamesForUser(
    userState.user.interests,
    userState.user.skillLevel,
    userState.user.userType,
    userState.user.age,
  );
  const topRecommendedId = recommendations[0]?.game.id;
  const featuredGame =
    filtered.find((g) => g.id === topRecommendedId) ?? filtered[0] ?? GAME_CATALOG[0];

  const handleEnterPortal = (gameId: GameId) => {
    arcadeSound.portal();
    navigate(`/play/${gameId}`);
  };

  return (
    <div className="space-y-4 hud-enter">
      {/* Compact Edge-to-Edge Featured Bot Spotlight Banner (Zero Wasted Space) */}
      <div className="spatial-stage rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row items-center justify-between gap-4 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-1/3 w-72 h-36 bg-[#7c3aed]/22 blur-2xl"
        />

        <div className="flex items-center gap-4 relative">
          <GaminoBattleBotSvg className="w-24 h-20 shrink-0 hidden sm:block" />
          <GameEmblem gameId={featuredGame.id} className="w-16 h-16 shrink-0" />
          <div>
            <div className="text-[11px] font-display font-bold uppercase tracking-wider text-[#c4b5fd] inline-flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-amber-300 animate-beacon" />
              <span>{getUserTypeLabel(userState.user.userType)} Path | All 6 Cyber Portals Open</span>
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-bold text-white">
              CyberQuest Simulation Library
            </h1>
            <p className="text-xs text-slate-300 mt-0.5">
              Featured: <strong className="text-white">{featuredGame.title}</strong> ({featuredGame.challengeCount} stages)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 relative">
          <div className="flex items-center gap-1 bg-[#12131d] p-1 pill-surface border border-white/10">
            {(['All', 'Beginner', 'Intermediate', 'Advanced'] as const).map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => {
                  arcadeSound.click();
                  setFilterDifficulty(level);
                }}
                className={`px-3 py-1 pill-surface text-xs font-display font-bold transition-all cursor-pointer ${
                  filterDifficulty === level
                    ? 'bg-gradient-to-r from-[#a855f7] via-[#7c3aed] to-[#6366f1] text-white shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {level}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              arcadeSound.click();
              navigate('/missions');
            }}
            className="btn-secondary px-4 py-2 text-xs cursor-pointer"
          >
            <Target className="w-3.5 h-3.5 text-[#a78bfa]" />
            <span>Missions</span>
          </button>

          <button
            type="button"
            onClick={() => handleEnterPortal(featuredGame.id)}
            className="btn-primary px-5 py-2 text-xs cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" />
            <span>Play Now</span>
          </button>
        </div>
      </div>

      {/* Dense 3-Column Grid of All 6 Simulation Worlds with Custom Logos */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 portal-perspective">
        {filtered.map((game, idx) => {
          const perf = userState.categoryPerformance.find((p) => p.gameId === game.id);
          const played = perf && perf.sessionsPlayed > 0;
          const isInterestMatch = userState.user.interests.includes(game.interestTag);
          const rewardXp = getEstimatedPortalXp(game);

          const theme = PORTAL_THEMES[game.id];

          return (
            <div
              key={game.id}
              className={`group portal-3d arcade-stagger stagger-${Math.min(6, idx + 1)} spatial-panel rounded-2xl overflow-hidden flex flex-col justify-between transition-colors ${theme.border}`}
            >
              <div>
                <div className="relative h-32 overflow-hidden border-b border-white/15 flex items-center justify-center">
                  <GameCoverArt
                    gameId={game.id}
                    className="absolute inset-0 w-full h-full opacity-40 transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className={`absolute inset-0 bg-gradient-to-br ${theme.banner}`} />
                  <div className="relative z-10 flex items-center justify-center">
                    <GameEmblem
                      gameId={game.id}
                      className="w-20 h-20 drop-shadow-[0_12px_22px_rgba(0,0,0,0.6)] transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3"
                    />
                  </div>
                  <div className="absolute top-2.5 left-2.5 z-10">
                    <span className={`px-2 py-0.5 pill-surface border text-[10px] font-display font-bold backdrop-blur-md ${theme.chip}`}>
                      {PORTAL_TAGS[game.id]}
                    </span>
                  </div>
                  <div className="absolute top-2.5 right-2.5 z-10 flex items-center gap-1.5">
                    {isInterestMatch && (
                      <span
                        title="Recommended for your interests"
                        className="px-2 py-0.5 pill-surface bg-emerald-400 border border-white/60 text-[10px] font-display font-extrabold text-slate-950 inline-flex items-center gap-1 shadow"
                      >
                        <Star className="w-3 h-3 animate-wiggle" />
                        PICK
                      </span>
                    )}
                    <span className="px-2 py-0.5 pill-surface bg-[#0e0f17]/80 border border-white/20 text-[10px] font-display font-bold text-white">
                      {game.baseDifficulty}
                    </span>
                  </div>
                </div>

                <div className="p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2.5">
                    <div className="min-w-0">
                      <h2 className="font-display text-base font-extrabold text-white truncate">
                        {game.title}
                      </h2>
                      <div className="text-[11px] text-slate-300 truncate">
                        <Gamepad2 className="w-3 h-3 inline mr-1 text-amber-300" />
                        {game.interactionStyle}
                      </div>
                      <div className="text-[10px] text-sky-200/85 truncate mt-0.5">
                        {getUserTypeScenarioTip(game.id, userState.user.userType, userState.user.age)}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center font-display font-bold">
                    <div
                      title="Best Score"
                      className="p-1.5 rounded-xl bg-[#0e0f17] border border-white/10 flex items-center justify-center gap-1 text-xs text-sky-200"
                    >
                      <Percent className="w-3 h-3 text-sky-400" />
                      <span>{played ? `${perf.bestAccuracy}%` : '0%'}</span>
                    </div>
                    <div
                      title="XP Reward"
                      className="p-1.5 rounded-xl bg-[#0e0f17] border border-amber-400/25 flex items-center justify-center gap-1 text-xs text-amber-300"
                    >
                      <Zap className="w-3 h-3 text-amber-300 animate-zap" />
                      <span>+{rewardXp}</span>
                    </div>
                    <div
                      title="Estimated Time"
                      className="p-1.5 rounded-xl bg-[#0e0f17] border border-emerald-400/25 flex items-center justify-center gap-1 text-xs text-emerald-300"
                    >
                      <Clock className="w-3 h-3 text-emerald-300" />
                      <span>{game.estimatedMinutes}m</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="px-3.5 pb-3.5 flex items-center justify-between gap-3">
                <div className="flex-1 h-2 pill-surface bg-[#0a0b10] border border-white/10 overflow-hidden relative">
                  <div
                    className={`h-full bg-gradient-to-r ${theme.bar} animate-bar-flow transition-all`}
                    style={{ width: `${played ? perf.bestAccuracy : 0}%` }}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => handleEnterPortal(game.id)}
                  className="btn-primary px-4 py-1.5 text-xs cursor-pointer shrink-0"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>{played ? 'Replay' : 'Play Now'}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
