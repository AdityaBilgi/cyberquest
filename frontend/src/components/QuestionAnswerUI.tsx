import { CheckCircle2, HelpCircle, Sparkles, XCircle } from 'lucide-react';

export interface AnswerOptionItem {
  id: string;
  label: string;
  detail?: string;
  isCorrect: boolean;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

const OPTION_THEMES = [
  {
    card: 'bg-gradient-to-br from-cyan-500/22 via-sky-500/14 to-[#0d1629] border-cyan-400/60 text-white shadow-[0_10px_28px_-12px_rgba(34,211,238,0.45)]',
    badge:
      'bg-gradient-to-br from-cyan-300 to-sky-500 border-cyan-200 text-slate-950 font-extrabold shadow-[0_0_16px_rgba(34,211,238,0.55)]',
  },
  {
    card: 'bg-gradient-to-br from-amber-500/22 via-orange-500/14 to-[#1e1416] border-amber-400/60 text-white shadow-[0_10px_28px_-12px_rgba(245,158,11,0.45)]',
    badge:
      'bg-gradient-to-br from-amber-300 to-orange-500 border-amber-200 text-slate-950 font-extrabold shadow-[0_0_16px_rgba(251,191,36,0.55)]',
  },
  {
    card: 'bg-gradient-to-br from-pink-500/22 via-rose-500/14 to-[#211124] border-pink-400/60 text-white shadow-[0_10px_28px_-12px_rgba(236,72,153,0.45)]',
    badge:
      'bg-gradient-to-br from-pink-400 to-rose-500 border-pink-200 text-white font-extrabold shadow-[0_0_16px_rgba(236,72,153,0.55)]',
  },
  {
    card: 'bg-gradient-to-br from-indigo-500/24 via-teal-500/14 to-[#13142e] border-indigo-400/65 text-white shadow-[0_10px_28px_-12px_rgba(99,102,241,0.45)]',
    badge:
      'bg-gradient-to-br from-indigo-400 to-teal-400 border-indigo-200 text-slate-950 font-extrabold shadow-[0_0_16px_rgba(99,102,241,0.55)]',
  },
] as const;

interface QuestionSpotlightPanelProps {
  stepLabel: string;
  categoryTag?: string;
  question: string;
  contextText?: string;
  children?: React.ReactNode;
}

/**
 * Vibrant, animated neon arcade question container with clear reading zone contrast
 * and natural expansion for longer prompts.
 */
export function QuestionSpotlightPanel({
  stepLabel,
  categoryTag,
  question,
  contextText,
  children,
}: QuestionSpotlightPanelProps) {
  return (
    <section
      aria-label={stepLabel}
      className="qa-question-panel rounded-2xl p-5 sm:p-6 space-y-3"
    >
      <div className="qa-spectrum-bar h-1.5 w-full rounded-md" aria-hidden="true" />

      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
        <div className="inline-flex items-center gap-2 text-xs font-mono-tech uppercase tracking-wider text-cyan-200 font-bold">
          <span className="p-1.5 rounded-lg bg-gradient-to-br from-cyan-400 to-indigo-500 text-slate-950 shadow-[0_0_12px_rgba(34,211,238,0.55)] animate-float">
            <HelpCircle className="w-3.5 h-3.5 shrink-0" />
          </span>
          <span>{stepLabel}</span>
        </div>
        {categoryTag && (
          <span className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-pink-500/25 via-amber-500/20 to-cyan-500/25 border border-pink-400/50 text-[11px] font-mono-tech font-semibold text-amber-200 shadow-sm">
            {categoryTag}
          </span>
        )}
      </div>

      <h2 className="font-display text-lg sm:text-xl font-bold text-white leading-snug break-words">
        {question}
      </h2>

      {contextText && (
        <p className="text-sm text-sky-100/95 leading-relaxed break-words">
          {contextText}
        </p>
      )}

      {children}
    </section>
  );
}

interface AnswerOptionGridProps {
  options: AnswerOptionItem[];
  selectedId: string | null;
  revealed: boolean;
  onSelect: (id: string) => void;
  groupLabel: string;
  /**
   * Optional override when submission failed for a secondary requirement even if
   * the chosen option itself is marked correct (for example, incomplete OS toggles).
   */
  overrideOutcomeCorrect?: boolean | null;
  columns?: 1 | 2;
}

/**
 * Colorful, staggered-animated A/B/C/D answer option cards with distinct
 * unselected, selected, post-submit correct, and post-submit incorrect states.
 */
export function AnswerOptionGrid({
  options,
  selectedId,
  revealed,
  onSelect,
  groupLabel,
  overrideOutcomeCorrect = null,
  columns = 2,
}: AnswerOptionGridProps) {
  const gridClass =
    columns === 1
      ? 'grid grid-cols-1 gap-3'
      : 'grid grid-cols-1 md:grid-cols-2 gap-3.5';

  return (
    <div
      role="radiogroup"
      aria-label={groupLabel}
      className={gridClass}
    >
      {options.map((opt, idx) => {
        const letter = OPTION_LETTERS[idx] ?? String(idx + 1);
        const theme = OPTION_THEMES[idx % OPTION_THEMES.length];
        const staggerClass = `arcade-stagger stagger-${Math.min(6, idx + 1)}`;

        const isSelected = selectedId === opt.id;
        const selectedEvaluatesCorrect =
          overrideOutcomeCorrect !== null && isSelected
            ? overrideOutcomeCorrect
            : opt.isCorrect;

        const isCorrectReveal =
          revealed &&
          opt.isCorrect &&
          (overrideOutcomeCorrect === null || !isSelected || overrideOutcomeCorrect);
        const isIncorrectReveal = revealed && isSelected && !selectedEvaluatesCorrect;

        let cardClasses = `${theme.card} ${staggerClass} cursor-pointer`;
        let letterClasses: string = theme.badge;

        if (!revealed && isSelected) {
          cardClasses =
            'qa-option-selected bg-gradient-to-br from-cyan-500/35 via-indigo-500/25 to-pink-500/25 border-white text-white -translate-y-0.5 scale-[1.015] cursor-pointer';
          letterClasses =
            'bg-gradient-to-br from-cyan-300 via-sky-300 to-indigo-400 border-white text-slate-950 font-extrabold shadow-[0_0_20px_rgba(34,211,238,0.85)] animate-wiggle';
        } else if (isIncorrectReveal) {
          cardClasses =
            'qa-option-incorrect bg-gradient-to-br from-rose-600/35 via-red-500/22 to-[#2a0c14] border-rose-400 text-rose-50 ring-2 ring-rose-400/80 shadow-[0_0_28px_-4px_rgba(244,63,94,0.75)] cursor-default';
          letterClasses =
            'bg-rose-500 border-rose-200 text-white font-extrabold shadow-[0_0_16px_rgba(244,63,94,0.7)]';
        } else if (isCorrectReveal) {
          cardClasses =
            'qa-option-correct bg-gradient-to-br from-emerald-500/35 via-teal-500/22 to-[#06241a] border-emerald-300 text-emerald-50 ring-2 ring-emerald-300/80 shadow-[0_0_32px_-4px_rgba(52,211,153,0.8)] cursor-default';
          letterClasses =
            'bg-emerald-400 border-emerald-100 text-slate-950 font-extrabold shadow-[0_0_18px_rgba(52,211,153,0.8)]';
        } else if (revealed) {
          cardClasses =
            'bg-slate-900/65 border-slate-800/80 text-slate-400 opacity-50 saturate-50 cursor-default';
          letterClasses =
            'bg-slate-900 border-slate-700 text-slate-500';
        }

        return (
          <button
            key={opt.id}
            type="button"
            role="radio"
            aria-checked={isSelected}
            disabled={revealed}
            onClick={() => onSelect(opt.id)}
            className={`qa-option-card group w-full min-h-[76px] p-4 rounded-xl border-2 text-left flex items-start gap-3.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#090a0f] ${cardClasses}`}
          >
            <span
              className={`w-9 h-9 rounded-lg border text-sm font-mono-tech flex items-center justify-center shrink-0 mt-0.5 ${letterClasses}`}
              aria-hidden="true"
            >
              {letter}
            </span>

            <div className="flex-1 min-w-0 space-y-1">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <span className="text-sm font-bold leading-snug break-words">
                  {opt.label}
                </span>

                {!revealed && isSelected && (
                  <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-gradient-to-r from-cyan-400 to-indigo-400 border border-white/60 font-mono-tech text-[10px] font-extrabold uppercase tracking-wider text-slate-950 shadow-sm animate-pop-in">
                    <Sparkles className="w-3 h-3 shrink-0" />
                    <span>SELECTED</span>
                  </span>
                )}

                {isCorrectReveal && (
                  <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-gradient-to-r from-emerald-400 to-lime-300 border border-emerald-100 font-mono-tech text-[10px] font-extrabold uppercase tracking-wider text-slate-950 shadow-sm animate-pop-in">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>{isSelected ? 'CORRECT' : 'CORRECT ANSWER'}</span>
                  </span>
                )}

                {isIncorrectReveal && (
                  <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-gradient-to-r from-rose-500 to-red-500 border border-rose-200 font-mono-tech text-[10px] font-extrabold uppercase tracking-wider text-white shadow-sm animate-pop-in">
                    <XCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>INCORRECT</span>
                  </span>
                )}
              </div>

              {opt.detail && (
                <p className="text-xs text-slate-200/85 leading-relaxed break-words">
                  {opt.detail}
                </p>
              )}
            </div>
          </button>
        );
      })}
    </div>
  );
}
