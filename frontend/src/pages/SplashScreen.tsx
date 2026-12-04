import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, Zap } from 'lucide-react';
import { CyberQuestLogo } from '@/components/CyberIcons';
import { CyberCityFallbackStage } from '@/components/three/CyberGuardianFallback';
import { useApp } from '@/context/AppContext';

export function SplashScreen() {
  const navigate = useNavigate();
  const { userState, loadingAuth, markSplashDone } = useApp();
  const [progress, setProgress] = useState(18);

  useEffect(() => {
    const stepTimer = window.setInterval(() => {
      setProgress((prev) => Math.min(100, prev + 22));
    }, 280);
    return () => window.clearInterval(stepTimer);
  }, []);

  useEffect(() => {
    if (progress < 100 || loadingAuth) return;
    const navTimer = window.setTimeout(() => {
      markSplashDone();
      if (userState) {
        if (!userState.user.onboardingCompleted && !userState.user.isGuest) {
          navigate('/onboarding', { replace: true });
        } else {
          navigate('/dashboard', { replace: true });
        }
      } else {
        navigate('/auth', { replace: true });
      }
    }, 240);
    return () => window.clearTimeout(navTimer);
  }, [progress, loadingAuth, userState, markSplashDone, navigate]);

  return (
    <div className="spatial-canvas min-h-screen flex items-center justify-center p-4 sm:p-6">
      <div className="spatial-stage rounded-2xl max-w-lg w-full overflow-hidden animate-pop-in">
        <div className="relative h-64 sm:h-72 border-b border-white/10 overflow-hidden">
          <CyberCityFallbackStage />
          <div className="absolute top-4 left-4 right-4 flex items-center justify-between pointer-events-none">
            <div className="px-3.5 py-1.5 pill-surface bg-[#12131d]/85 border border-white/15 flex items-center gap-2 backdrop-blur-md animate-float">
              <CyberQuestLogo size={28} />
              <span className="font-display font-bold text-base text-white tracking-tight">
                CyberQuest
              </span>
            </div>
            <span className="px-3 py-1 pill-surface bg-gradient-to-r from-[#ec4899] via-[#9333ea] to-[#6366f1] text-white border border-white/25 text-xs font-display font-bold inline-flex items-center gap-1 animate-pulse-glow">
              <Zap className="w-3.5 h-3.5 text-amber-300 animate-zap" />
              ARENA
            </span>
          </div>
        </div>

        <div className="p-6 text-center space-y-4">
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white arcade-stagger stagger-1">
            Play Smart. Stay Safe.
          </h1>

          <div className="flex items-center gap-3 arcade-stagger stagger-2">
            <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 animate-beacon" />
            <div className="flex-1 h-2.5 pill-surface bg-[#090a0f] border border-white/15 overflow-hidden relative">
              <div
                className="h-full bg-gradient-to-r from-[#f43f5e] via-[#a855f7] to-[#6366f1] animate-bar-flow transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
              <div className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/35 to-transparent scan-sweep" />
            </div>
            <span className="font-mono-tech text-xs font-bold text-[#c4b5fd] w-10 text-right">
              {progress}%
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
