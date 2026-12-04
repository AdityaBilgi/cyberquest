import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
} from 'lucide-react';
import type { AnswerRecord } from '@shared/types';
import type { FeedbackBannerData, GameModuleProps } from './types';
import { GameFeedbackCard } from '@/components/GameFeedbackCard';
import { PasswordVaultVisual } from '@/components/GameArtwork';
import { AnswerOptionGrid, QuestionSpotlightPanel } from '@/components/QuestionAnswerUI';

interface PasswordAnalysis {
  length: number;
  hasLower: boolean;
  hasUpper: boolean;
  hasNumber: boolean;
  hasSymbol: boolean;
  weakPatterns: string[];
  score: number;
  strengthLabel: 'Very Weak' | 'Weak' | 'Moderate' | 'Strong' | 'Resilient';
  estimatedCrackTime: string;
}

const COMMON_WEAK_TOKENS = [
  'password',
  '123456',
  '12345',
  'qwerty',
  'letmein',
  'admin',
  'welcome',
  'vortex',
  'gamer',
  'cyberquest',
  '2024',
  '2025',
  '2026',
];

function analyzeSimulatedPassword(pw: string): PasswordAnalysis {
  const lower = pw.toLowerCase();
  const hasLower = /[a-z]/.test(pw);
  const hasUpper = /[A-Z]/.test(pw);
  const hasNumber = /\d/.test(pw);
  const hasSymbol = /[^A-Za-z0-9]/.test(pw);

  const weakPatterns: string[] = [];
  for (const token of COMMON_WEAK_TOKENS) {
    if (lower.includes(token)) {
      weakPatterns.push(`Contains predictable word or pattern ("${token}")`);
    }
  }
  if (/(.)\1{2,}/.test(pw)) {
    weakPatterns.push('Contains 3 or more repeated characters in a row');
  }
  if (/(012|123|234|345|456|567|678|789|abc|bcd|cde|qwe|asd)/i.test(pw)) {
    weakPatterns.push('Contains sequential keyboard or number walk');
  }

  let score = 0;
  if (pw.length >= 8) score += 20;
  if (pw.length >= 12) score += 20;
  if (pw.length >= 16) score += 15;
  if (hasLower) score += 10;
  if (hasUpper) score += 10;
  if (hasNumber) score += 10;
  if (hasSymbol) score += 15;
  score = Math.max(0, Math.min(100, score - weakPatterns.length * 22));

  let strengthLabel: PasswordAnalysis['strengthLabel'] = 'Very Weak';
  let estimatedCrackTime = 'Instant (< 1 second)';

  if (score >= 85 && pw.length >= 14 && weakPatterns.length === 0) {
    strengthLabel = 'Resilient';
    estimatedCrackTime = 'Centuries against offline cracking';
  } else if (score >= 68 && pw.length >= 12) {
    strengthLabel = 'Strong';
    estimatedCrackTime = 'Several years';
  } else if (score >= 48) {
    strengthLabel = 'Moderate';
    estimatedCrackTime = 'Hours to days';
  } else if (score >= 25) {
    strengthLabel = 'Weak';
    estimatedCrackTime = 'Minutes';
  }

  return {
    length: pw.length,
    hasLower,
    hasUpper,
    hasNumber,
    hasSymbol,
    weakPatterns,
    score,
    strengthLabel,
    estimatedCrackTime,
  };
}

interface ChoiceChallenge {
  id: string;
  stepTitle: string;
  prompt: string;
  contextBox: string;
  options: Array<{ id: string; label: string; detail: string; isCorrect: boolean }>;
  concept: string;
  explanationCorrect: string;
  explanationWrong: string;
  principle: string;
  saferAlternative: string;
}

const CHOICE_CHALLENGES: ChoiceChallenge[] = [
  {
    id: 'pw-2',
    stepTitle: 'Challenge 2: Password Strength Comparison',
    prompt: 'Select which fictional sample credential resists automated cracking longest.',
    contextBox: 'Fictional Account: Sample_Cloud_Drive (Do not use any of these samples in real life)',
    options: [
      {
        id: 'opt-a',
        label: 'P@ssw0rd!2026',
        detail: '13 characters with symbol substitutions for common word',
        isCorrect: false,
      },
      {
        id: 'opt-b',
        label: 'cedar-lantern-orbit-74!',
        detail: '23 characters combining unrelated words, number, and symbol',
        isCorrect: true,
      },
      {
        id: 'opt-c',
        label: 'Vortex#99',
        detail: '9 characters referencing the account name plus digits',
        isCorrect: false,
      },
    ],
    concept: 'Length and unpredictability beat predictable character substitutions',
    explanationCorrect:
      'Long multi-word passphrases drastically expand search space, while common substitutions like @ for a are immediately tested by cracking tools.',
    explanationWrong:
      'Attackers run dictionary rules that test @ for a, 0 for o, and trailing years automatically. Length with unrelated words is far stronger.',
    principle:
      'Length plus randomness is the primary driver of password resistance against brute-force attacks.',
    saferAlternative:
      'Use a randomly generated 16+ character password or 4+ unrelated random words.',
  },
  {
    id: 'pw-3',
    stepTitle: 'Challenge 3: Secure Credential Storage',
    prompt: 'You manage 25 fictional online accounts. Choose the safest way to store them.',
    contextBox: 'Goal: Keep every account unique without forgetting credentials.',
    options: [
      {
        id: 'opt-a',
        label: 'Plaintext file named passwords.txt on desktop',
        detail: 'Quick to open but readable by anyone or malware accessing your drive',
        isCorrect: false,
      },
      {
        id: 'opt-b',
        label: 'Same favorite strong password on every website',
        detail: 'Easy to remember, zero uniqueness between services',
        isCorrect: false,
      },
      {
        id: 'opt-c',
        label: 'Reputable encrypted Password Manager protected by one strong master passphrase',
        detail: 'Generates and encrypts unique credentials per website',
        isCorrect: true,
      },
    ],
    concept: 'Encrypted password managers prevent reuse',
    explanationCorrect:
      'An encrypted password manager lets every account have a unique random password while you only remember one strong master passphrase.',
    explanationWrong:
      'Plaintext files expose credentials immediately if stolen, and reusing one password turns a single website leak into a multi-account breach.',
    principle:
      'Never reuse passwords across websites. Use an encrypted vault to manage unique credentials safely.',
    saferAlternative:
      'Enable a reputable password manager with a strong master passphrase and encrypted sync.',
  },
  {
    id: 'pw-4',
    stepTitle: 'Challenge 4: Exposed Password Response',
    prompt:
      'A fictional store (PixelMarket) announces a data breach. You reused that same password on your email account.',
    contextBox: 'Alert: Password exposure detected for alex.demo@cyberquest.sim',
    options: [
      {
        id: 'opt-a',
        label: 'Wait until someone tries to log in, then change PixelMarket only',
        detail: 'Leaves email and other accounts open to automated credential stuffing',
        isCorrect: false,
      },
      {
        id: 'opt-b',
        label: 'Change the password on PixelMarket AND on email/all accounts that reused it, then enable MFA',
        detail: 'Stops credential stuffing across every exposed service',
        isCorrect: true,
      },
      {
        id: 'opt-c',
        label: 'Add one exclamation mark to the end of the leaked password',
        detail: 'Minor suffix tweaks are easily guessed by attackers',
        isCorrect: false,
      },
    ],
    concept: 'Breach containment across reused accounts',
    explanationCorrect:
      'Automated bots immediately test leaked passwords against email, banking, and social accounts. Replacing every reused password and enabling MFA stops credential stuffing.',
    explanationWrong:
      'Changing only one site or adding a single character leaves your primary email exposed to automated credential stuffing bots.',
    principle:
      'When a password is exposed anywhere, every account sharing that credential must receive a completely new unique password.',
    saferAlternative:
      'Rotate every impacted account immediately with unique generated passwords and turn on MFA.',
  },
  {
    id: 'pw-5',
    stepTitle: 'Challenge 5: Multi-Factor Authentication Selection',
    prompt:
      'You are securing a high-value fictional email account that offers multiple MFA options. Pick the strongest protection.',
    contextBox: 'Account Security Settings: Choose primary second verification factor.',
    options: [
      {
        id: 'opt-a',
        label: 'Security Question (What street did you grow up on?)',
        detail: 'Answers are often discoverable through social media or data brokers',
        isCorrect: false,
      },
      {
        id: 'opt-b',
        label: 'Authenticator App (TOTP) or Hardware Passkey',
        detail: 'Cryptographic or time-based code tied to your physical device, immune to SIM swaps',
        isCorrect: true,
      },
      {
        id: 'opt-c',
        label: 'Password only with no second factor',
        detail: 'Single point of failure if password leaks or is phished',
        isCorrect: false,
      },
    ],
    concept: 'Phishing-resistant and app-based MFA superiority',
    explanationCorrect:
      'Authenticator apps and hardware passkeys do not rely on vulnerable SMS routing or easily researched personal trivia.',
    explanationWrong:
      'Passwords alone and personal trivia questions are easily compromised. App-based TOTP or hardware passkeys provide strong second-factor defense.',
    principle:
      'Prefer authenticator apps or hardware security keys over SMS codes or static security questions.',
    saferAlternative:
      'Enable an authenticator app or passkey on your email, financial, and cloud accounts.',
  },
];

export function PasswordForgeGame({ difficulty, onHudUpdate, onFinish }: GameModuleProps) {
  const minRequiredLength = difficulty === 'Advanced' ? 16 : difficulty === 'Intermediate' ? 14 : 12;

  const [stepIndex, setStepIndex] = useState(0); // 0 = Forge Lab, 1..4 = Choice Challenges
  const [simPassword, setSimPassword] = useState('');
  const [showSimPassword, setShowSimPassword] = useState(false);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [answers, setAnswers] = useState<AnswerRecord[]>([]);
  const [feedback, setFeedback] = useState<FeedbackBannerData | null>(null);

  const startedAtRef = useRef(Date.now());
  const analysis = useMemo(() => analyzeSimulatedPassword(simPassword), [simPassword]);

  const totalSteps = 5;

  useEffect(() => {
    onHudUpdate({
      currentStep: stepIndex + 1,
      totalSteps,
      score,
      maxScore: totalSteps * 100,
      remainingSeconds: null,
    });
  }, [stepIndex, score, onHudUpdate]);

  const forgeRequirementsMet =
    analysis.length >= minRequiredLength &&
    analysis.weakPatterns.length === 0 &&
    [analysis.hasLower, analysis.hasUpper, analysis.hasNumber, analysis.hasSymbol].filter(Boolean)
      .length >= 3;

  const handleForgeSubmit = () => {
    if (feedback) return;
    const isStrong = forgeRequirementsMet && analysis.score >= 70;
    const pts = isStrong ? 100 : 35;
    setScore((s) => s + pts);

    const record: AnswerRecord = {
      challengeId: 'pw-1',
      challengeTitle: 'Forge a Strong Gaming Passphrase',
      correct: isStrong,
      pointsEarned: pts,
      xpEarned: isStrong ? 22 : 0,
      userChoiceSummary: `Simulated passphrase (${analysis.length} chars, ${analysis.strengthLabel})`,
      expectedSummary: `${minRequiredLength}+ chars, 3+ character classes, zero predictable patterns`,
      concept: 'Building unpredictable, high-length passphrases',
    };
    setAnswers((prev) => [...prev, record]);

    setFeedback({
      correct: isStrong,
      title: isStrong ? 'Resilient Passphrase Forged (+100 pts)' : 'Simulated Credential Still Vulnerable',
      explanation: isStrong
        ? `Your simulated passphrase reached ${analysis.length} characters with no dictionary or keyboard patterns (${analysis.estimatedCrackTime}).`
        : 'Your simulated input either fell short of the target length or contained a predictable pattern.',
      principle:
        'Combining length (12-16+ characters) with unrelated words or symbols prevents both brute-force and dictionary cracking.',
      saferAlternative:
        'Use a random password generator inside a password manager for every real account.',
      pointsDelta: pts,
    });
  };

  const handleChoiceSubmit = () => {
    if (feedback || !selectedOption) return;
    const challenge = CHOICE_CHALLENGES[stepIndex - 1];
    const picked = challenge.options.find((o) => o.id === selectedOption)!;
    const pts = picked.isCorrect ? 100 : 0;
    setScore((s) => s + pts);

    const record: AnswerRecord = {
      challengeId: challenge.id,
      challengeTitle: challenge.stepTitle,
      correct: picked.isCorrect,
      pointsEarned: pts,
      xpEarned: picked.isCorrect ? 22 : 0,
      userChoiceSummary: picked.label,
      expectedSummary: challenge.options.find((o) => o.isCorrect)!.label,
      concept: challenge.concept,
    };
    setAnswers((prev) => [...prev, record]);

    setFeedback({
      correct: picked.isCorrect,
      title: picked.isCorrect ? 'Secure Security Decision (+100 pts)' : 'Risky Security Choice',
      explanation: picked.isCorrect ? challenge.explanationCorrect : challenge.explanationWrong,
      principle: challenge.principle,
      saferAlternative: challenge.saferAlternative,
      pointsDelta: pts,
    });
  };

  const handleAdvance = () => {
    // Clear simulated password from state immediately when leaving forge step
    setSimPassword('');
    setSelectedOption(null);
    setFeedback(null);

    if (stepIndex + 1 >= totalSteps) {
      const correctCount = answers.filter((a) => a.correct).length;
      const incorrectCount = answers.length - correctCount;
      const accuracy = Math.round((correctCount / totalSteps) * 100);
      const conceptsLearned = Array.from(new Set(answers.map((a) => a.concept)));
      const areasToImprove = Array.from(
        new Set(answers.filter((a) => !a.correct).map((a) => `Review: ${a.concept}`)),
      );

      onFinish({
        score,
        maxScore: totalSteps * 100,
        accuracy,
        correctCount,
        incorrectCount,
        bonusPoints: correctCount * 10,
        durationSeconds: Math.max(5, Math.round((Date.now() - startedAtRef.current) / 1000)),
        conceptsLearned,
        areasToImprove,
        answers,
      });
      return;
    }

    setStepIndex((i) => i + 1);
  };

  const strengthColor =
    analysis.strengthLabel === 'Resilient' || analysis.strengthLabel === 'Strong'
      ? 'bg-emerald-400'
      : analysis.strengthLabel === 'Moderate'
        ? 'bg-amber-400'
        : 'bg-red-400';

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      {/* Safety Sandbox Notice */}
      <div className="p-3 rounded-md bg-slate-900/90 border border-cyan-500/30 flex items-center gap-3 text-xs text-slate-300">
        <Lock className="w-4 h-4 text-cyan-400 shrink-0" />
        <span>
          Simulated Vault Sandbox: Fictional account <strong className="text-slate-100">VortexRunner92</strong>.
          Do not enter real personal passwords. Simulated inputs are evaluated only in browser memory and never stored or transmitted.
        </span>
      </div>

      {stepIndex === 0 ? (
        <div key="forge-lab" className="qa-stage-console rounded-2xl p-5 sm:p-6 space-y-5">
          <QuestionSpotlightPanel
            stepLabel="Challenge 1: Interactive Password Forge"
            categoryTag={`Target: ${minRequiredLength}+ chars`}
            question="Create a Secure Credential for VortexRunner92"
            contextText="Build a simulated passphrase that resists dictionary guessing, keyboard patterns, and automated brute-force attacks."
          />

          {!feedback ? (
            <>
              <div>
                <label
                  htmlFor="sim-pw-input"
                  className="block text-xs font-medium text-slate-300 mb-2"
                >
                  Test a fictional sample password or passphrase
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="sim-pw-input"
                    type={showSimPassword ? 'text' : 'password'}
                    value={simPassword}
                    onChange={(e) => setSimPassword(e.target.value)}
                    placeholder="Try typing e.g. harbor-maple-lantern-82!"
                    autoComplete="off"
                    className="w-full pl-9 pr-10 py-3 rounded-md bg-slate-950 border border-slate-700 font-mono-tech text-sm text-slate-100 focus:outline-none focus:border-cyan-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSimPassword((v) => !v)}
                    aria-label={showSimPassword ? 'Hide simulated password' : 'Show simulated password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 cursor-pointer"
                  >
                    {showSimPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Live Vault Reactor + Strength Telemetry */}
              <PasswordVaultVisual
                score={analysis.score}
                strengthLabel={analysis.strengthLabel}
                crackTime={analysis.estimatedCrackTime}
              />

              <div className="p-4 rounded-md bg-slate-900/80 border border-slate-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="font-mono-tech">
                    Strength:{' '}
                    <span className="font-bold text-slate-100">{analysis.strengthLabel}</span> (
                    {analysis.score}/100)
                  </div>
                  <div className="font-mono-tech text-slate-400">
                    Length: <span className="text-cyan-300">{analysis.length}</span> | Est. Crack
                    Resistance: <span className="text-emerald-300">{analysis.estimatedCrackTime}</span>
                  </div>
                </div>

                <div className="h-2.5 w-full rounded bg-slate-800 overflow-hidden relative">
                  <div
                    className={`h-full animate-bar-flow transition-all duration-200 ${strengthColor}`}
                    style={{ width: `${analysis.score}%` }}
                  />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-xs">
                  {[
                    { ok: analysis.length >= minRequiredLength, label: `${minRequiredLength}+ Characters` },
                    { ok: analysis.hasUpper, label: 'Uppercase Letter' },
                    { ok: analysis.hasNumber, label: 'Number (0-9)' },
                    { ok: analysis.hasSymbol, label: 'Symbol (!@#$)' },
                  ].map((req) => (
                    <div
                      key={req.label}
                      className={`px-2.5 py-1.5 rounded border flex items-center gap-1.5 ${
                        req.ok
                          ? 'bg-emerald-500/12 border-emerald-500/35 text-emerald-200'
                          : 'bg-slate-950/70 border-slate-800 text-slate-400'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5 shrink-0" />
                      <span>{req.label}</span>
                    </div>
                  ))}
                </div>

                {analysis.weakPatterns.length > 0 && (
                  <div className="p-3 rounded bg-amber-500/10 border border-amber-500/35 text-xs text-amber-200 space-y-1 animate-pop-in">
                    {analysis.weakPatterns.map((pattern) => (
                      <div key={pattern} className="flex items-center gap-2">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-400" />
                        <span>{pattern}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={simPassword.length === 0}
                  onClick={handleForgeSubmit}
                  className="btn-primary px-6 py-2.5 text-sm cursor-pointer"
                >
                  Test & Forge Credential
                </button>
              </div>
            </>
          ) : (
            <FeedbackPanel feedback={feedback} onNext={handleAdvance} isLast={false} />
          )}
        </div>
      ) : (
        <div key={`choice-${stepIndex}`} className="qa-stage-console rounded-2xl p-5 sm:p-6 space-y-5">
          {(() => {
            const challenge = CHOICE_CHALLENGES[stepIndex - 1];
            return (
              <>
                <QuestionSpotlightPanel
                  stepLabel={challenge.stepTitle}
                  categoryTag={`Challenge ${stepIndex + 1} of ${totalSteps}`}
                  question={challenge.prompt}
                  contextText={challenge.contextBox}
                />

                <AnswerOptionGrid
                  options={challenge.options}
                  selectedId={selectedOption}
                  revealed={Boolean(feedback)}
                  onSelect={setSelectedOption}
                  groupLabel={challenge.prompt}
                />

                {!feedback ? (
                  <div className="flex justify-end pt-1">
                    <button
                      type="button"
                      disabled={!selectedOption}
                      onClick={handleChoiceSubmit}
                      className="btn-primary px-6 py-3 text-sm cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                    >
                      Lock In Security Choice
                    </button>
                  </div>
                ) : (
                  <FeedbackPanel
                    feedback={feedback}
                    onNext={handleAdvance}
                    isLast={stepIndex + 1 >= totalSteps}
                  />
                )}
              </>
            );
          })()}
        </div>
      )}
    </div>
  );
}

function FeedbackPanel({
  feedback,
  onNext,
  isLast,
}: {
  feedback: FeedbackBannerData;
  onNext: () => void;
  isLast: boolean;
}) {
  return (
    <GameFeedbackCard
      feedback={feedback}
      principleLabel="Principle"
      alternativeLabel="Best Practice"
      nextLabel={isLast ? 'Finish Password Forge' : 'Continue to Next Challenge'}
      onNext={onNext}
      fullWidthButton={false}
    />
  );
}
