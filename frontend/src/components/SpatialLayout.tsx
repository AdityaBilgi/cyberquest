import React from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Award,
  Coins,
  Gamepad2,
  Home,
  LogOut,
  Menu,
  Sparkles,
  Target,
  Trophy,
  User,
  UserPlus,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CyberQuestLogo } from './CyberIcons';
import { CyberGuardianSvg } from './three/CyberGuardianFallback';
import { useApp } from '@/context/AppContext';
import { useArcadePreferences } from '@/lib/preferences';
import { arcadeSound } from '@/lib/sound';

const NAV_ITEMS = [
  { to: '/games', label: 'GAMES', icon: Gamepad2 },
  { to: '/missions', label: 'MISSIONS', icon: Target },
  { to: '/dashboard', label: 'HOME', icon: Home, isCenter: true },
  { to: '/rewards', label: 'REWARDS', icon: Award },
  { to: '/profile', label: 'PROFILE', icon: User },
];

export function SpatialLayout({ children }: { children: React.ReactNode }) {
  const { userState, logout } = useApp();
  const { prefs, toggleSound, setAnimationMode } = useArcadePreferences();
  const navigate = useNavigate();
  const location = useLocation();

  if (!userState) return null;

  const { user, cyberSafety, character } = userState;

  const handleLogout = async () => {
    arcadeSound.click();
    await logout();
    navigate('/auth');
  };

  return (
    <div className="spatial-canvas min-h-screen text-slate-100 flex flex-col lg:flex-row">
      {/* Desktop Obsidian Navigation Rail */}
      <aside className="hidden lg:flex lg:w-56 lg:shrink-0 lg:flex-col lg:sticky lg:top-0 lg:h-screen lg:py-2.5 lg:pl-2.5 lg:pr-0 z-30">
        <div className="spatial-dock rounded-2xl h-full flex flex-col justify-between p-3 relative overflow-hidden">
          <div className="relative">
            <Link
              to="/dashboard"
              onClick={() => arcadeSound.click()}
              className="group flex items-center gap-3 pb-4 mb-4 border-b border-white/10"
            >
              <div className="transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-6">
                <CyberQuestLogo size={36} />
              </div>
              <div>
                <div className="font-display font-bold text-base tracking-tight text-white">
                  CyberQuest
                </div>
                <div className="text-[10px] font-mono-tech uppercase tracking-wider text-[#a78bfa]">
                  Play Smart. Stay Safe.
                </div>
              </div>
            </Link>

            <nav className="space-y-1.5" aria-label="Main navigation">
              {NAV_ITEMS.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => arcadeSound.click()}
                    className={({ isActive }) =>
                      `group arcade-stagger stagger-${Math.min(6, idx + 1)} flex items-center gap-3 px-3.5 py-2.5 pill-surface text-xs font-display font-bold tracking-wider transition-all border ${
                        isActive
                          ? 'bg-gradient-to-r from-[#a855f7] via-[#7c3aed] to-[#6366f1] text-white border-[#ddd6fe]/45 shadow-[0_8px_20px_-6px_rgba(124,58,237,0.72)] animate-pulse-glow'
                          : 'text-slate-300 bg-[#151621] border-white/8 hover:bg-[#1d1e2d] hover:text-white hover:border-[#a78bfa]/35'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white animate-wiggle' : 'text-[#a78bfa]'}`} />
                        <span>{item.label}</span>
                      </>
                    )}
                  </NavLink>
                );
              })}
            </nav>

            <div className="mt-4 pt-3 border-t border-white/10">
              <Link
                to="/leaderboard"
                onClick={() => arcadeSound.click()}
                className="group btn-secondary w-full px-3 py-2 text-xs font-display tracking-wider"
              >
                <Trophy className="w-4 h-4 shrink-0 text-amber-300 group-hover:animate-wiggle" />
                <span>LEADERBOARD</span>
              </Link>
            </div>
          </div>

          <div className="space-y-3 pt-4 border-t border-white/10">
            {user.isGuest && (
              <div className="p-3 rounded-xl bg-[#161724] border border-amber-300/25">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-display font-bold text-amber-300">
                    <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                    GUEST MODE
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    arcadeSound.click();
                    navigate('/auth?mode=signup&migrate=1');
                  }}
                  className="btn-primary w-full px-2.5 py-2 text-xs cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Save Progress</span>
                </button>
              </div>
            )}

            <div className="flex items-center justify-between text-xs text-slate-400 px-1 font-medium">
              <Link to="/privacy" className="hover:text-[#c4b5fd] transition-colors">
                Privacy
              </Link>
              <Link to="/terms" className="hover:text-[#c4b5fd] transition-colors">
                Terms
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1 text-slate-400 hover:text-amber-300 transition-colors cursor-pointer"
                title={user.isGuest ? 'Exit guest mode' : 'Sign out'}
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{user.isGuest ? 'Exit' : 'Log out'}</span>
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Viewport */}
      <div className="flex-1 min-w-0 flex flex-col min-h-screen pb-20 lg:pb-3">
        {/* Top Mobile-Game Header Matching Reference Screens */}
        <header className="sticky top-0 z-20 px-3 pt-2 lg:px-3 lg:pt-2.5">
          <div className="spatial-dock rounded-2xl px-3.5 sm:px-5 py-2.5 flex items-center justify-between gap-2.5 relative overflow-hidden">
            <div className="absolute inset-y-0 w-1/4 bg-gradient-to-r from-transparent via-[#a78bfa]/10 to-transparent scan-sweep pointer-events-none" />

            {/* Left: Menu/Profile Shortcut + Welcome Greeting */}
            <div className="flex items-center gap-2.5 min-w-0 relative">
              <button
                type="button"
                onClick={() => {
                  arcadeSound.click();
                  navigate('/profile');
                }}
                aria-label="Open Profile"
                className="p-2 pill-surface bg-[#161723] border border-white/10 text-slate-200 hover:border-[#a78bfa]/50 hover:text-white cursor-pointer transition-colors shrink-0"
              >
                <Menu className="w-4 h-4" />
              </button>

              <div className="min-w-0">
                <div className="text-[11px] text-slate-400 leading-tight truncate">
                  Welcome Back
                </div>
                <div className="text-sm font-display font-bold text-white truncate flex items-center gap-1.5">
                  <span>{user.username}</span>
                  {user.isGuest && (
                    <span className="px-1.5 py-0.5 text-[9px] font-mono-tech pill-surface bg-amber-400/20 text-amber-300 border border-amber-300/40">
                      GUEST
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Right: Gold XP Pill + Emerald Score Pill + Circular Avatar */}
            <div className="flex items-center gap-2 relative shrink-0">
              <div
                title="Total XP"
                className="px-2.5 py-1 pill-surface bg-[#161723] border border-white/10 text-xs font-display font-bold text-white flex items-center gap-1.5"
              >
                <span className="w-4 h-4 pill-surface bg-gradient-to-br from-amber-300 to-amber-500 text-slate-950 flex items-center justify-center">
                  <Coins className="w-2.5 h-2.5" />
                </span>
                <span>{user.totalXp}</span>
              </div>

              <div
                title="Cyber-Safety Score"
                className="px-2.5 py-1 pill-surface bg-gradient-to-r from-[#22c55e] to-[#16a34a] text-xs font-display font-bold text-white shadow-[0_4px_14px_-4px_rgba(34,197,94,0.65)] flex items-center gap-1"
              >
                <span>+{cyberSafety.overallScore}%</span>
              </div>

              <Link
                to="/profile"
                onClick={() => arcadeSound.click()}
                aria-label="My Profile"
                className="w-8 h-8 pill-avatar overflow-hidden flex items-center justify-center shrink-0 hover:scale-105 transition-transform"
              >
                <CyberGuardianSvg character={character} size={28} />
              </Link>

              <button
                type="button"
                onClick={() => toggleSound()}
                aria-label={prefs.soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
                title={prefs.soundEnabled ? 'Sound Effects: On' : 'Sound Effects: Off'}
                className="hidden md:inline-flex p-1.5 pill-surface bg-[#161723] border border-white/10 text-slate-300 hover:border-[#a78bfa]/50 cursor-pointer"
              >
                {prefs.soundEnabled ? (
                  <Volume2 className="w-3.5 h-3.5 text-[#a78bfa]" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5 text-slate-500" />
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  arcadeSound.click();
                  setAnimationMode(prefs.animationMode === 'full' ? 'lightweight' : 'full');
                }}
                title={`Visual Mode: ${prefs.animationMode === 'full' ? '3D WebGL' : 'Lightweight 2D'}`}
                className="hidden sm:inline-flex items-center gap-1 px-2 py-1 pill-surface bg-[#161723] border border-white/10 text-[10px] font-display font-bold text-slate-200 hover:border-[#a78bfa]/50 cursor-pointer"
              >
                <Sparkles className="w-3 h-3 text-amber-300 animate-wiggle" />
                <span>{prefs.animationMode === 'full' ? '3D' : 'LITE'}</span>
              </button>
            </div>
          </div>
        </header>

        <main key={location.pathname} className="flex-1 px-3 py-3 lg:px-3 lg:py-3 w-full hud-enter">
          {children}
        </main>

        <footer className="hidden lg:flex items-center justify-end gap-4 px-3 py-1.5 text-xs text-slate-400 w-full">
          <Link to="/privacy" className="hover:text-[#c4b5fd] transition-colors">
            Privacy
          </Link>
          <Link to="/terms" className="hover:text-[#c4b5fd] transition-colors">
            Terms
          </Link>
        </footer>
      </div>

      {/* Mobile Bottom Luminous Dock Matching Reference UI */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 px-2 pb-2"
      >
        <div className="spatial-dock rounded-2xl px-2 py-1.5 grid grid-cols-5 items-center relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 -translate-x-1/2 -bottom-6 w-36 h-14 bg-[#8b5cf6]/35 blur-xl"
          />
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            if (item.isCenter) {
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => arcadeSound.click()}
                  aria-label={item.label}
                  className="flex flex-col items-center justify-center relative py-1"
                >
                  {({ isActive }) => (
                    <div
                      className={`w-11 h-11 pill-surface flex items-center justify-center transition-all ${
                        isActive
                          ? 'bg-gradient-to-b from-[#a855f7] to-[#6366f1] text-white shadow-[0_0_20px_rgba(168,85,247,0.75)] scale-105'
                          : 'bg-[#1a1b28] text-slate-300 border border-white/15 hover:text-white'
                      }`}
                    >
                      <Icon className={`w-5 h-5 ${isActive ? 'animate-wiggle' : ''}`} />
                    </div>
                  )}
                </NavLink>
              );
            }

            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => arcadeSound.click()}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center py-1 rounded-xl text-[10px] font-display font-semibold transition-all relative ${
                    isActive ? 'text-[#ddd6fe]' : 'text-slate-400 hover:text-white'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon className={`w-4 h-4 mb-0.5 ${isActive ? 'text-[#c084fc] animate-wiggle' : ''}`} />
                    <span className="truncate">{item.label}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
