import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Award, CheckCircle2, Info, Lock, Play, RotateCw, ShieldCheck, Shirt, Sparkles, Trophy, Zap } from 'lucide-react';
import {
  BADGE_CATALOG,
  CHARACTER_GEAR_CATALOG,
  GAME_CATALOG,
  LEVEL_THRESHOLDS,
} from '@shared/progression';
import type { CharacterSlot, LeaderboardEntry } from '@shared/types';
import { BadgeEmblem, GameEmblem } from '@/components/CyberIcons';
import { SafetyGaugeRing } from '@/components/GameArtwork';
import { CyberCityStage } from '@/components/three/CyberCityStage';
import { useApp } from '@/context/AppContext';
import { api } from '@/lib/api';
import { arcadeSound } from '@/lib/sound';

const GEAR_SLOTS: Array<{ slot: CharacterSlot; label: string }> = [
  { slot: 'character', label: 'Characters' },
  { slot: 'outfit', label: 'Outfits' },
  { slot: 'backpack', label: 'Backpacks' },
  { slot: 'accessory', label: 'Accessories' },
  { slot: 'shoes', label: 'Sneakers' },
];

export function RewardsPage() {
  const { userState, updateCharacter } = useApp();
  const navigate = useNavigate();
  const [activeSlot, setActiveSlot] = useState<CharacterSlot>('character');
  const [equippingId, setEquippingId] = useState<string | null>(null);
  const [gearMessage, setGearMessage] = useState<string | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [wheelAngle, setWheelAngle] = useState(0);
  const [spunGameIndex, setSpunGameIndex] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    api
      .getLeaderboard()
      .then((res) => {
        if (active) setLeaderboard(res.entries);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [userState?.user.totalXp, userState?.user.leaderboardOptIn]);

  if (!userState) return null;

  const { user, level, badges, cyberSafety, character } = userState;
  const unlockedMap = new Map(badges.map((b) => [b.badgeId, b.unlockedAt]));
  const unlockedGearSet = new Set(character.unlockedItemIds);

  const equippedForSlot = (slot: CharacterSlot): string => {
    switch (slot) {
      case 'character':
        return character.characterId;
      case 'outfit':
        return character.outfitId;
      case 'backpack':
        return character.backpackId;
      case 'accessory':
        return character.accessoryId;
      case 'shoes':
        return character.shoesId;
    }
  };

  const handleEquip = async (slot: CharacterSlot, itemId: string, itemName: string) => {
    setGearMessage(null);
    setEquippingId(itemId);
    try {
      const payload: Record<string, string> = {};
      if (slot === 'character') payload.characterId = itemId;
      if (slot === 'outfit') payload.outfitId = itemId;
      if (slot === 'backpack') payload.backpackId = itemId;
      if (slot === 'accessory') payload.accessoryId = itemId;
      if (slot === 'shoes') payload.shoesId = itemId;
      await updateCharacter(payload);
      arcadeSound.unlock();
      setGearMessage(`Equipped ${itemName}!`);
    } catch (err) {
      arcadeSound.alert();
      setGearMessage(err instanceof Error ? err.message : 'Unable to equip gear.');
    } finally {
      setEquippingId(null);
    }
  };

  const slotItems = CHARACTER_GEAR_CATALOG.filter((item) => item.slot === activeSlot);

  const handleSpinWheel = () => {
    arcadeSound.portal();
    const targetSlice = Math.floor(Math.random() * 8);
    const sliceDeg = 360 / 8;
    const nextAngle = wheelAngle + 1080 + targetSlice * sliceDeg;
    setWheelAngle(nextAngle);
    setSpunGameIndex(targetSlice % GAME_CATALOG.length);
  };

  const WHEEL_SLICES = [
    { label: 'Phish', fill: '#1b1d2e', accent: '#38bdf8' },
    { label: 'Vault', fill: '#2a1f47', accent: '#a855f7' },
    { label: 'Wi-Fi', fill: '#192231', accent: '#34d399' },
    { label: 'Privacy', fill: '#2f1f3a', accent: '#ec4899' },
    { label: 'Device', fill: '#1e1f2d', accent: '#f59e0b' },
    { label: 'Case', fill: '#281d42', accent: '#c084fc' },
    { label: 'Bonus', fill: '#17212b', accent: '#4ade80' },
    { label: 'Star', fill: '#2a1d35', accent: '#facc15' },
  ];

  const recommendedSpinGame =
    spunGameIndex !== null ? GAME_CATALOG[spunGameIndex] : GAME_CATALOG[0];

  return (
    <div className="space-y-4 hud-enter w-full">
      {/* Row 1: Cyber Mastery Roulette + Live 3D Gear Locker Side-by-Side */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        {/* Left: Interactive Cyber Bonus Spin Wheel */}
        <div className="xl:col-span-5 spatial-stage rounded-2xl p-4 flex flex-col justify-between gap-3 relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-56 h-56 bg-[#ec4899]/14 blur-3xl"
          />

          <div className="flex flex-col items-center relative">
            <div className="relative w-48 h-48 flex items-center justify-center">
              <div
                className="w-44 h-44 transition-transform duration-[1600ms] ease-out"
                style={{ transform: `rotate(${wheelAngle}deg)` }}
              >
                <svg viewBox="0 0 200 200" className="w-full h-full drop-shadow-[0_0_24px_rgba(124,58,237,0.4)]">
                  <circle cx="100" cy="100" r="96" fill="#0f1018" stroke="#6366f1" strokeWidth="3" />
                  {WHEEL_SLICES.map((slice, i) => {
                    const startDeg = i * 45 - 90;
                    const endDeg = startDeg + 45;
                    const rad = Math.PI / 180;
                    const x1 = 100 + 92 * Math.cos(startDeg * rad);
                    const y1 = 100 + 92 * Math.sin(startDeg * rad);
                    const x2 = 100 + 92 * Math.cos(endDeg * rad);
                    const y2 = 100 + 92 * Math.sin(endDeg * rad);
                    const midDeg = startDeg + 22.5;
                    const tx = 100 + 62 * Math.cos(midDeg * rad);
                    const ty = 100 + 62 * Math.sin(midDeg * rad);
                    return (
                      <g key={slice.label}>
                        <path
                          d={`M100,100 L${x1},${y1} A92,92 0 0,1 ${x2},${y2} Z`}
                          fill={slice.fill}
                          stroke="rgba(255,255,255,0.12)"
                          strokeWidth="1.5"
                        />
                        <circle cx={tx} cy={ty} r="10" fill={slice.accent} fillOpacity="0.24" stroke={slice.accent} strokeWidth="1.6" />
                        <text
                          x={tx}
                          y={ty + 3}
                          textAnchor="middle"
                          fill="#F8FAFC"
                          fontSize="7"
                          fontWeight="bold"
                          fontFamily="sans-serif"
                        >
                          {slice.label}
                        </text>
                      </g>
                    );
                  })}
                  <circle cx="100" cy="100" r="24" fill="#1b122b" stroke="#facc15" strokeWidth="3" />
                  <polygon points="100,83 105,94 117,95 108,103 110,115 100,109 90,115 92,103 83,95 95,94" fill="#facc15" />
                </svg>
              </div>
            </div>

            <svg width="20" height="14" viewBox="0 0 24 18" className="-mt-1" aria-hidden="true">
              <polygon points="12,0 24,18 0,18" fill="#a855f7" stroke="#ddd6fe" strokeWidth="1.5" />
            </svg>
          </div>

          <div className="space-y-2.5 relative">
            <div className="flex items-center gap-3 p-2.5 rounded-xl bg-[#0e1019]/85 border border-white/10">
              <div className="w-12 h-12 rounded-xl bg-[#16192b] border border-white/15 flex items-center justify-center shrink-0">
                <GameEmblem gameId={recommendedSpinGame.id} className="w-10 h-10" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="inline-flex items-center gap-1 text-[10px] font-display font-bold uppercase tracking-wider text-[#c4b5fd]">
                  <Sparkles className="w-3 h-3 text-amber-300 animate-beacon" />
                  <span>Cyber Mastery Roulette</span>
                </div>
                <h2 className="font-display text-base font-extrabold text-white truncate">
                  {spunGameIndex !== null ? `Spotlight: ${recommendedSpinGame.title}` : 'Spin to Pick Your Next Mission'}
                </h2>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleSpinWheel}
                className="btn-primary px-4 py-2 text-xs cursor-pointer"
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>Spin Wheel</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  arcadeSound.portal();
                  navigate(`/play/${recommendedSpinGame.id}`);
                }}
                className="btn-secondary px-3 py-2 text-xs cursor-pointer truncate"
              >
                <Play className="w-3.5 h-3.5 text-[#a78bfa] shrink-0" />
                <span className="truncate">Play {recommendedSpinGame.title}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right: 3D Character Wardrobe & Gear Locker */}
        <div className="xl:col-span-7 spatial-stage rounded-2xl p-4 flex flex-col justify-between gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-2.5 border-b border-sky-400/20">
            <div className="flex items-center gap-2.5">
              <div className="p-2 pill-avatar text-sky-200 animate-pulse-glow">
                <Shirt className="w-5 h-5 animate-wiggle" />
              </div>
              <div>
                <div className="text-[10px] font-display font-bold uppercase tracking-wider text-sky-300 flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-amber-300 animate-beacon" />
                  <span>Gear Locker</span>
                </div>
                <h1 className="font-display text-xl font-bold text-white leading-tight">
                  Rewards & Gear
                </h1>
              </div>
            </div>
            <SafetyGaugeRing
              value={cyberSafety.overallScore}
              label="SAFETY"
              size={66}
              accent="cyan"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-stretch flex-1">
            {/* Live 3D Character Preview */}
            <div className="md:col-span-5 flex flex-col gap-2">
              <CyberCityStage
                character={character}
                levelNumber={level.levelNumber}
                className="w-full h-[240px] rounded-xl overflow-hidden border border-sky-400/25"
              />
              {gearMessage && (
                <div className="p-2 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-[11px] text-emerald-200 font-semibold animate-pop-in">
                  {gearMessage}
                </div>
              )}
            </div>

            {/* Gear Selection Panel */}
            <div className="md:col-span-7 flex flex-col justify-between gap-2.5">
              <div className="flex flex-wrap gap-1 bg-[#10111a] p-1 pill-surface border border-white/10">
                {GEAR_SLOTS.map((tab) => (
                  <button
                    key={tab.slot}
                    type="button"
                    onClick={() => {
                      arcadeSound.click();
                      setActiveSlot(tab.slot);
                    }}
                    className={`px-2.5 py-1 pill-surface text-[11px] font-display font-bold transition-all cursor-pointer ${
                      activeSlot === tab.slot
                        ? 'bg-gradient-to-r from-[#a855f7] via-[#7c3aed] to-[#6366f1] text-white shadow'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div key={activeSlot} className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 flex-1 animate-pop-in">
                {slotItems.map((item, idx) => {
                  const unlocked = unlockedGearSet.has(item.id);
                  const equipped = equippedForSlot(item.slot) === item.id;
                  return (
                    <div
                      key={item.id}
                      className={`arcade-stagger stagger-${Math.min(6, idx + 1)} p-3 rounded-xl border flex flex-col justify-between gap-2 transition-transform hover:-translate-y-0.5 ${
                        equipped
                          ? 'bg-[#2a1d47]/55 border-[#c4b5fd]/60 shadow-lg animate-pulse-glow'
                          : unlocked
                            ? 'bg-[#12131d] border-white/12'
                            : 'bg-[#0e0f17] border-white/6 opacity-75'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-3.5 h-3.5 pill-surface border border-white/60 inline-block shadow shrink-0"
                            style={{ backgroundColor: item.colorHex }}
                          />
                          <h2 className="font-display font-bold text-xs text-white truncate">
                            {item.name}
                          </h2>
                        </div>
                        {unlocked ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        ) : (
                          <Lock className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-sky-400/15">
                        <span className="text-[10px] font-display font-semibold text-amber-300 inline-flex items-center gap-1 truncate">
                          <Zap className="w-3 h-3 shrink-0" />
                          <span className="truncate">{item.unlockCriteriaLabel}</span>
                        </span>
                        {equipped ? (
                          <span className="px-2.5 py-0.5 pill-surface bg-emerald-500/20 border border-emerald-400/45 text-[10px] font-display font-bold text-emerald-300 shrink-0">
                            EQUIPPED
                          </span>
                        ) : unlocked ? (
                          <button
                            type="button"
                            disabled={equippingId === item.id}
                            onClick={() => handleEquip(item.slot, item.id, item.name)}
                            className="btn-primary px-3 py-1 text-[11px] cursor-pointer shrink-0"
                          >
                            {equippingId === item.id ? 'Saving...' : 'Equip'}
                          </button>
                        ) : (
                          <span className="px-2 py-0.5 pill-surface bg-slate-900 border border-sky-400/25 text-[10px] font-display font-bold text-slate-300 inline-flex items-center gap-1 shrink-0">
                            <Lock className="w-2.5 h-2.5" />
                            LOCKED
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Cyber-Safety Score Breakdown + Rank Ladder */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        <div className="xl:col-span-5 spatial-panel rounded-2xl p-4 flex flex-col justify-between gap-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-2 gap-2.5">
            <div className="arcade-stagger stagger-1 p-3 rounded-xl bg-slate-950/55 border border-sky-400/25">
              <div className="text-[10px] font-display font-bold text-sky-300">ACCURACY</div>
              <div className="font-display text-base font-bold text-white mt-0.5">
                {cyberSafety.accuracyComponent} / 40
              </div>
            </div>
            <div className="arcade-stagger stagger-2 p-3 rounded-xl bg-slate-950/55 border border-emerald-400/25">
              <div className="text-[10px] font-display font-bold text-emerald-300">COVERAGE</div>
              <div className="font-display text-base font-bold text-white mt-0.5">
                {cyberSafety.coverageComponent} / 30
              </div>
            </div>
            <div className="arcade-stagger stagger-3 p-3 rounded-xl bg-slate-950/55 border border-amber-400/25">
              <div className="text-[10px] font-display font-bold text-amber-300">COMPLETION</div>
              <div className="font-display text-base font-bold text-white mt-0.5">
                {cyberSafety.completionComponent} / 20
              </div>
            </div>
            <div className="arcade-stagger stagger-4 p-3 rounded-xl bg-slate-950/55 border border-sky-300/25">
              <div className="text-[10px] font-display font-bold text-sky-200">BOOST</div>
              <div className="font-display text-base font-bold text-white mt-0.5">
                {cyberSafety.improvementComponent} / 10
              </div>
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-950/60 border border-sky-400/20 flex items-center gap-2 text-[11px] text-sky-100">
            <Info className="w-3.5 h-3.5 text-sky-300 shrink-0" />
            <span>{cyberSafety.explanation}</span>
          </div>
        </div>

        {/* Rank Ladder */}
        <div className="xl:col-span-7 spatial-panel rounded-2xl p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-display font-bold uppercase tracking-wider text-sky-300">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Ranks</span>
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 pill-surface bg-emerald-500/15 border border-emerald-400/35 text-xs font-display font-bold text-emerald-300">
              <Zap className="w-3.5 h-3.5 text-amber-300" />
              {user.totalXp} XP
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {LEVEL_THRESHOLDS.map((tier, tIdx) => {
              const reached = user.totalXp >= tier.minXp;
              const current = level.levelNumber === tier.levelNumber;
              return (
                <div
                  key={tier.title}
                  className={`arcade-stagger stagger-${Math.min(6, tIdx + 1)} p-3 rounded-xl border transition-transform hover:-translate-y-0.5 ${
                    current
                      ? 'bg-sky-500/20 border-sky-300/70 animate-pulse-glow'
                      : reached
                        ? 'bg-emerald-500/12 border-emerald-400/40'
                        : 'bg-slate-950/60 border-sky-400/15 opacity-75'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] font-display font-bold">
                    <span className="text-sky-200">LVL {tier.levelNumber}</span>
                    {reached ? (
                      <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                    ) : (
                      <Lock className="w-3 h-3 text-slate-400" />
                    )}
                  </div>
                  <div className="font-display font-bold text-xs text-white mt-1 leading-tight">
                    {tier.title}
                  </div>
                  <div className="text-[10px] font-display font-bold text-amber-300 mt-1 flex items-center gap-0.5">
                    <Zap className="w-3 h-3" />
                    {tier.minXp} XP
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Row 3: Achievement Badges + Live Trophy Room Leaderboard */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        <div className="xl:col-span-6 spatial-panel rounded-2xl p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-display font-bold uppercase tracking-wider text-sky-300">
            <Award className="w-4 h-4 text-amber-300" />
            <span>Badges ({badges.length} / {BADGE_CATALOG.length})</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {BADGE_CATALOG.map((badge, bIdx) => {
              const unlockedAt = unlockedMap.get(badge.id);
              const unlocked = Boolean(unlockedAt);
              return (
                <div
                  key={badge.id}
                  className={`arcade-stagger stagger-${Math.min(6, (bIdx % 6) + 1)} p-3 rounded-xl bg-[#10121c] border flex items-center gap-3 transition-transform hover:-translate-y-0.5 ${
                    unlocked ? 'border-amber-300/55 animate-pulse-glow' : 'border-white/10 opacity-80'
                  }`}
                >
                  <BadgeEmblem
                    badgeId={badge.id}
                    unlocked={unlocked}
                    className={`w-10 h-10 shrink-0 ${unlocked ? 'animate-wiggle' : ''}`}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1.5">
                      <h2 className="font-display font-bold text-xs text-white truncate">
                        {badge.name}
                      </h2>
                      <span
                        className={`px-2 py-0.5 pill-surface text-[9px] font-display font-bold border shrink-0 ${
                          unlocked
                            ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                            : 'bg-slate-950/75 border-sky-400/25 text-slate-300'
                        }`}
                      >
                        {unlocked ? 'UNLOCKED' : 'LOCKED'}
                      </span>
                    </div>
                    <div className="text-[10px] font-medium text-sky-100/80 mt-0.5 truncate">
                      {badge.criteria}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Live Trophy Room Leaderboard */}
        <div className="xl:col-span-6 spatial-panel rounded-2xl overflow-hidden flex flex-col">
          <div className="px-4 py-3 bg-slate-950/55 border-b border-sky-400/20 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-display font-bold uppercase tracking-wider text-amber-300">
              <Trophy className="w-4 h-4 text-amber-300" />
              <span>Leaderboard</span>
            </div>
          </div>

          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-sky-400/15 text-[10px] font-display font-bold uppercase text-sky-200/80 bg-slate-950/40">
                  <th className="py-2.5 px-3.5">#</th>
                  <th className="py-2.5 px-3.5">Player</th>
                  <th className="py-2.5 px-3.5">Rank</th>
                  <th className="py-2.5 px-3.5 text-right">XP</th>
                  <th className="py-2.5 px-3.5 text-right">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-400/10">
                {leaderboard.slice(0, 10).map((entry) => (
                  <tr
                    key={`${entry.rank}-${entry.username}`}
                    className={
                      entry.isCurrentUser ? 'bg-sky-500/15' : 'hover:bg-slate-900/40'
                    }
                  >
                    <td className="py-2.5 px-3.5 font-display font-bold text-amber-300">
                      #{entry.rank}
                    </td>
                    <td className="py-2.5 px-3.5">
                      <span className="font-semibold text-white">{entry.username}</span>
                      {entry.isSample && (
                        <span className="ml-1.5 px-1.5 py-0.5 rounded bg-slate-900 border border-sky-400/30 text-[9px] font-mono-tech text-sky-200">
                          Sample Profile
                        </span>
                      )}
                      {entry.isCurrentUser && (
                        <span className="ml-1.5 px-1.5 py-0.5 pill-surface bg-sky-500 text-[9px] font-display font-bold text-white">
                          YOU
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3.5 text-[11px] text-sky-100/85">{entry.levelTitle}</td>
                    <td className="py-2.5 px-3.5 text-right font-display font-bold text-emerald-300">
                      {entry.totalXp}
                    </td>
                    <td className="py-2.5 px-3.5 text-right font-display font-bold text-sky-300">
                      {entry.cyberSafetyScore}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
