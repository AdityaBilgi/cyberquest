import { useEffect } from 'react';
import { AlertTriangle, ArrowRight, CheckCircle2, ShieldAlert, ShieldCheck } from 'lucide-react';
import type { FeedbackBannerData } from '@/games/types';
import { arcadeSound } from '@/lib/sound';
import { ByteMascot } from './CyberIcons';

export function GameFeedbackCard({
  feedback,
  principleLabel = 'Cybersecurity Principle',
  alternativeLabel = 'Safer Action',
  nextLabel,
  onNext,
  fullWidthButton = true,
}: {
  feedback: FeedbackBannerData;
  principleLabel?: string;
  alternativeLabel?: string;
  nextLabel: string;
  onNext: () => void;
  fullWidthButton?: boolean;
}) {
  useEffect(() => {
    if (feedback.correct) arcadeSound.correct();
    else arcadeSound.alert();
  }, [feedback]);

  return (
    <div className="space-y-4 flex-1 flex flex-col justify-between animate-pop-in">
      <div className="space-y-3.5">
        <div
          className={`p-4 rounded-xl border-2 flex items-start gap-3.5 relative overflow-hidden ${
            feedback.correct
              ? 'bg-gradient-to-r from-emerald-500/25 via-teal-500/18 to-cyan-500/18 border-emerald-400/70 shadow-[0_12px_30px_-10px_rgba(16,185,129,0.45)]'
              : 'bg-gradient-to-r from-amber-500/25 via-orange-500/18 to-rose-500/18 border-amber-400/70 shadow-[0_12px_30px_-10px_rgba(245,158,11,0.42)]'
          }`}
        >
          <div className="absolute inset-y-0 w-1/4 bg-gradient-to-r from-transparent via-white/15 to-transparent scan-sweep pointer-events-none" />
          <ByteMascot
            mood={feedback.correct ? 'cheer' : 'alert'}
            size={46}
            className="shrink-0 animate-float"
          />
          <div className="flex-1 min-w-0 relative">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-sm font-bold text-white">
                {feedback.correct ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0" />
                )}
                <span>{feedback.title}</span>
              </div>
              {feedback.pointsDelta > 0 && (
                <span className="px-2.5 py-0.5 rounded-md bg-gradient-to-r from-amber-300 to-orange-400 border border-amber-100 font-mono-tech text-[11px] font-extrabold text-slate-950 shadow-sm animate-zap">
                  +{feedback.pointsDelta} PTS
                </span>
              )}
            </div>
            <div className="text-xs text-slate-100 mt-1.5 leading-relaxed">
              {feedback.explanation}
            </div>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-gradient-to-r from-sky-500/18 via-cyan-500/12 to-indigo-500/18 border border-cyan-400/45 space-y-1.5 text-xs arcade-stagger stagger-1">
          <div className="flex items-center gap-1.5 text-cyan-300 font-semibold">
            <ShieldCheck className="w-4 h-4" />
            <span>{principleLabel}</span>
          </div>
          <p className="text-slate-100 leading-relaxed">{feedback.principle}</p>
        </div>

        <div className="p-3.5 rounded-xl bg-gradient-to-r from-emerald-500/18 via-teal-500/12 to-lime-500/15 border border-emerald-400/45 space-y-1.5 text-xs arcade-stagger stagger-2">
          <div className="flex items-center gap-1.5 text-emerald-300 font-semibold">
            <ShieldAlert className="w-4 h-4" />
            <span>{alternativeLabel}</span>
          </div>
          <p className="text-slate-100 leading-relaxed">{feedback.saferAlternative}</p>
        </div>
      </div>

      <div className={fullWidthButton ? '' : 'flex justify-end'}>
        <button
          type="button"
          onClick={onNext}
          className={`${feedback.correct ? 'btn-arcade-gold' : 'btn-primary'} ${
            fullWidthButton ? 'w-full' : 'px-6'
          } py-2.5 text-sm cursor-pointer`}
        >
          <span>{nextLabel}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
