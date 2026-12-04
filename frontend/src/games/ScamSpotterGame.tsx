import { useEffect, useRef, useState } from 'react';
import {
  ExternalLink,
  FileWarning,
  Info,
  Mail,
  MessageSquare,
  Paperclip,
  Smartphone,
} from 'lucide-react';
import type { AnswerRecord } from '@shared/types';
import { GameFeedbackCard } from '@/components/GameFeedbackCard';
import { AnswerOptionGrid, QuestionSpotlightPanel, type AnswerOptionItem } from '@/components/QuestionAnswerUI';
import type { FeedbackBannerData, GameModuleProps } from './types';

type Classification = 'Safe' | 'Suspicious' | 'Fraudulent';

type WarningFlag =
  | 'Suspicious sender'
  | 'Unexpected request for money'
  | 'Unusual link'
  | 'Request for OTP or password'
  | 'Urgent or threatening language'
  | 'Unexpected attachment'
  | 'Move to unfamiliar platform'
  | 'No threat indicators (Legitimate)';

const ALL_FLAGS: WarningFlag[] = [
  'Suspicious sender',
  'Unexpected request for money',
  'Unusual link',
  'Request for OTP or password',
  'Urgent or threatening language',
  'Unexpected attachment',
  'Move to unfamiliar platform',
  'No threat indicators (Legitimate)',
];

interface ScamScenario {
  id: string;
  channel: 'EMAIL' | 'SMS' | 'CHAT';
  title: string;
  senderDisplay: string;
  senderAddress: string;
  replyTo: string;
  subject?: string;
  timestamp: string;
  body: string;
  simulatedLink?: { label: string; actualUrl: string };
  attachment?: { filename: string; riskNote: string };
  expectedClassification: Classification;
  expectedFlags: WarningFlag[];
  concept: string;
  explanation: string;
  principle: string;
  saferAlternative: string;
}

const SCAM_SCENARIOS: ScamScenario[] = [
  {
    id: 'scam-1',
    channel: 'EMAIL',
    title: 'Urgent Account Suspension Alert',
    senderDisplay: 'NorthStar Bank Security',
    senderAddress: 'alerts@n0rthstar-verify.sim',
    replyTo: 'support-desk@mail-check-login.sim',
    subject: 'FINAL NOTICE: Your debit card will be locked in 2 hours',
    timestamp: '09:14 AM',
    body: 'Dear Customer, unusual activity was detected on your NorthStar account. Verify your card PIN and 6-digit OTP immediately via the security portal below or your funds will be frozen permanently.',
    simulatedLink: {
      label: 'Verify NorthStar Account Now',
      actualUrl: 'http://northstar-login-secure.verify-portal.sim/otp',
    },
    expectedClassification: 'Fraudulent',
    expectedFlags: [
      'Suspicious sender',
      'Unusual link',
      'Request for OTP or password',
      'Urgent or threatening language',
    ],
    concept: 'Domain spoofing and urgent credential harvesting',
    explanation:
      'The sender uses a lookalike domain (n0rthstar-verify.sim with a zero), pressures you with a 2-hour threat, links to an unrelated portal, and asks for your PIN and OTP.',
    principle:
      'Banks never ask for PINs or one-time passcodes through email links or threaten permanent fund locks within hours.',
    saferAlternative:
      'Close the message and open your bank official mobile app or type the bank website manually to check alerts.',
  },
  {
    id: 'scam-2',
    channel: 'SMS',
    title: 'Parcel Delivery Customs Fee',
    senderDisplay: '+1-555-0194 (SwiftDrop)',
    senderAddress: 'SMS Gateway #88412',
    replyTo: '+1-555-0194',
    timestamp: '11:02 AM',
    body: 'SwiftDrop Courier: Package #SD-9041 is held at depot due to unpaid $2.95 customs fee. Pay within 12h to avoid return: swiftdrop-pay-fee.sim/track',
    simulatedLink: {
      label: 'swiftdrop-pay-fee.sim/track',
      actualUrl: 'http://swiftdrop-pay-fee.sim/card-entry',
    },
    expectedClassification: 'Fraudulent',
    expectedFlags: ['Suspicious sender', 'Unexpected request for money', 'Unusual link', 'Urgent or threatening language'],
    concept: 'Smishing micro-fee delivery scams',
    explanation:
      'Small delivery fee texts use urgency and unfamiliar short domains to trick users into entering payment card details.',
    principle:
      'Unexpected payment requests over SMS linking outside official carrier domains are a common smishing tactic.',
    saferAlternative:
      'Check tracking directly inside the merchant order page or official courier website without tapping SMS payment links.',
  },
  {
    id: 'scam-3',
    channel: 'EMAIL',
    title: 'Monthly Statement Notification (Legitimate)',
    senderDisplay: 'Crestline Credit Union',
    senderAddress: 'statements@crestlinecu.sim',
    replyTo: 'statements@crestlinecu.sim',
    subject: 'Your April statement is ready in your portal',
    timestamp: '01:20 PM',
    body: 'Hello Jordan, your monthly account statement for April is now available. For your security, this email contains no login links or attachments. Open the Crestline Credit Union app or visit our official website directly to review it.',
    expectedClassification: 'Safe',
    expectedFlags: ['No threat indicators (Legitimate)'],
    concept: 'Recognizing safe notification hygiene',
    explanation:
      'The sender address and reply-to match the official domain (crestlinecu.sim), there are no payment demands, no OTP requests, no attachments, and no risky links.',
    principle:
      'Legitimate security-conscious organizations direct you to visit their official app or typed domain rather than clicking embedded login links.',
    saferAlternative:
      'Open your bookmarked portal or app independently whenever reviewing statements.',
  },
  {
    id: 'scam-4',
    channel: 'CHAT',
    title: 'Remote Internship Recruiter Message',
    senderDisplay: 'Elena Vance (Talent Team)',
    senderAddress: '@elena_hr_quickhire',
    replyTo: '@elena_hr_quickhire',
    timestamp: '02:45 PM',
    body: 'Hi! We reviewed your student profile for a $45/hr remote data entry internship. Our onboarding portal is offline, so message our hiring manager on Telegram (@QuickHireDesk) and send a $40 refundable laptop setup deposit today.',
    expectedClassification: 'Fraudulent',
    expectedFlags: [
      'Unexpected request for money',
      'Move to unfamiliar platform',
      'Urgent or threatening language',
    ],
    concept: 'Advance-fee job scam and platform migration',
    explanation:
      'Legitimate employers never ask candidates to pay refundable equipment deposits or move interviews exclusively to encrypted third-party chat apps.',
    principle:
      'Requests to switch platforms combined with upfront fees for equipment or training are hallmark employment scam indicators.',
    saferAlternative:
      'Verify openings on the company official careers page and decline any role requiring upfront payments.',
  },
  {
    id: 'scam-5',
    channel: 'EMAIL',
    title: 'Subtle Vendor Invoice Update',
    senderDisplay: 'CloudSuite Billing',
    senderAddress: 'billing@cloudsuite-portal.sim',
    replyTo: 'finance@cloudsuite-updates.sim',
    subject: 'Updated May Subscription Receipt (#CS-4410)',
    timestamp: '04:08 PM',
    body: 'Hi Team, attached is your May workspace receipt. Our ACH bank routing changed this week, so please review the attached remittance document before Friday to prevent workspace interruption.',
    simulatedLink: {
      label: 'View Remittance Portal',
      actualUrl: 'http://cloudsuite-updates.sim/remit-login',
    },
    attachment: {
      filename: 'May_Remittance_Form.html',
      riskNote: 'HTML attachment contains embedded script redirect form',
    },
    expectedClassification: 'Suspicious',
    expectedFlags: [
      'Suspicious sender',
      'Unusual link',
      'Unexpected attachment',
      'Urgent or threatening language',
    ],
    concept: 'Subtle Business Email Compromise and HTML attachments',
    explanation:
      'At first glance this looks like a normal receipt, but the Reply-To differs from the sender domain, it includes an unexpected HTML file attachment, and tries to change payment details.',
    principle:
      'Always verify sender vs reply-to headers and confirm payment or banking changes through an established phone number or official portal.',
    saferAlternative:
      'Do not open unexpected HTML attachments; verify billing changes directly inside your existing CloudSuite admin dashboard.',
  },
  {
    id: 'scam-6',
    channel: 'CHAT',
    title: 'Impersonated Tech Support DM',
    senderDisplay: 'PulseNet Support Desk',
    senderAddress: '@pulsenet_help_team99',
    replyTo: '@pulsenet_help_team99',
    timestamp: '05:31 PM',
    body: 'We noticed someone reported your PulseNet profile. Confirm you are the real owner by replying with the 6-digit password reset code just texted to your phone, or your account will be disabled.',
    expectedClassification: 'Fraudulent',
    expectedFlags: [
      'Suspicious sender',
      'Request for OTP or password',
      'Urgent or threatening language',
    ],
    concept: 'Account takeover via OTP interception',
    explanation:
      'The attacker triggered a password reset on your account and is impersonating support to trick you into handing over the 6-digit code.',
    principle:
      'Verification and password-reset codes are strictly for your own login; sharing them hands full account control to an attacker.',
    saferAlternative:
      'Never share one-time codes with anyone claiming to be support. Report and block the impersonation account.',
  },
];

export function ScamSpotterGame({ difficulty, paused, onHudUpdate, onFinish }: GameModuleProps) {
  const secondsPerRound = difficulty === 'Advanced' ? 35 : difficulty === 'Intermediate' ? 50 : 65;

  const [index, setIndex] = useState(0);
  const [selectedClass, setSelectedClass] = useState<Classification | null>(null);
  const [selectedFlags, setSelectedFlags] = useState<WarningFlag[]>([]);
  const [inspectHeaders, setInspectHeaders] = useState(false);
  const [inspectedUrl, setInspectedUrl] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState(secondsPerRound);
  const [score, setScore] = useState(0);
  const [bonusTotal, setBonusTotal] = useState(0);
  const [answers, setAnswers] = useState<AnswerRecord[]>([]);
  const [feedback, setFeedback] = useState<FeedbackBannerData | null>(null);

  const startedAtRef = useRef(Date.now());
  const scenario = SCAM_SCENARIOS[index];

  useEffect(() => {
    onHudUpdate({
      currentStep: index + 1,
      totalSteps: SCAM_SCENARIOS.length,
      score,
      maxScore: SCAM_SCENARIOS.length * 140,
      remainingSeconds: feedback ? null : timeLeft,
    });
  }, [index, score, timeLeft, feedback, onHudUpdate]);

  useEffect(() => {
    if (paused || feedback) return;
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [paused, feedback, index]);

  useEffect(() => {
    if (timeLeft === 0 && !feedback) {
      finalizeDecision(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft]);

  const toggleFlag = (flag: WarningFlag) => {
    if (feedback) return;
    setSelectedFlags((prev) => {
      if (flag === 'No threat indicators (Legitimate)') {
        return prev.includes(flag) ? [] : [flag];
      }
      const withoutSafe = prev.filter((f) => f !== 'No threat indicators (Legitimate)');
      return withoutSafe.includes(flag)
        ? withoutSafe.filter((f) => f !== flag)
        : [...withoutSafe, flag];
    });
  };

  const finalizeDecision = (timedOut = false) => {
    if (feedback) return;

    const classCorrect = !timedOut && selectedClass === scenario.expectedClassification;
    const expectedSet = new Set(scenario.expectedFlags);
    const truePositives = selectedFlags.filter((f) => expectedSet.has(f)).length;
    const falsePositives = selectedFlags.filter((f) => !expectedSet.has(f)).length;

    // Anti-guessing: penalize selecting extra unrelated flags
    const flagRatio = Math.max(
      0,
      (truePositives - falsePositives * 0.75) / Math.max(1, scenario.expectedFlags.length),
    );
    const roundBonus = classCorrect ? Math.round(flagRatio * 40) : 0;
    const roundPoints = (classCorrect ? 100 : 0) + roundBonus;

    setScore((s) => s + roundPoints);
    setBonusTotal((b) => b + roundBonus);

    const record: AnswerRecord = {
      challengeId: scenario.id,
      challengeTitle: scenario.title,
      correct: classCorrect,
      pointsEarned: roundPoints,
      xpEarned: classCorrect ? 22 : 0,
      userChoiceSummary: timedOut
        ? 'Timed out before submitting'
        : `${selectedClass ?? 'None'} (${selectedFlags.length} flags)`,
      expectedSummary: `${scenario.expectedClassification} (${scenario.expectedFlags.join(', ')})`,
      concept: scenario.concept,
    };
    setAnswers((prev) => [...prev, record]);

    setFeedback({
      correct: classCorrect,
      title: timedOut
        ? 'Time Expired for This Message'
        : classCorrect
          ? `Accurate Classification (+${roundPoints} pts)`
          : `Risk Assessment Missed (${scenario.expectedClassification})`,
      explanation: scenario.explanation,
      principle: scenario.principle,
      saferAlternative: scenario.saferAlternative,
      pointsDelta: roundPoints,
    });
  };

  const handleNext = () => {
    if (index + 1 >= SCAM_SCENARIOS.length) {
      const correctCount = answers.filter((a) => a.correct).length;
      const incorrectCount = answers.length - correctCount;
      const accuracy = Math.round((correctCount / SCAM_SCENARIOS.length) * 100);
      const conceptsLearned = Array.from(new Set(answers.map((a) => a.concept)));
      const areasToImprove = Array.from(
        new Set(answers.filter((a) => !a.correct).map((a) => `Review: ${a.concept}`)),
      );

      onFinish({
        score,
        maxScore: SCAM_SCENARIOS.length * 140,
        accuracy,
        correctCount,
        incorrectCount,
        bonusPoints: bonusTotal,
        durationSeconds: Math.max(5, Math.round((Date.now() - startedAtRef.current) / 1000)),
        conceptsLearned,
        areasToImprove,
        answers,
      });
      return;
    }

    setIndex((i) => i + 1);
    setSelectedClass(null);
    setSelectedFlags([]);
    setInspectHeaders(false);
    setInspectedUrl(null);
    setFeedback(null);
    setTimeLeft(secondsPerRound);
  };

  const ChannelIcon =
    scenario.channel === 'EMAIL' ? Mail : scenario.channel === 'SMS' ? Smartphone : MessageSquare;

  const classificationOptions: AnswerOptionItem[] = [
    {
      id: 'Safe',
      label: 'Safe',
      detail: 'Verified message with zero threat signs',
      isCorrect: scenario.expectedClassification === 'Safe',
    },
    {
      id: 'Suspicious',
      label: 'Suspicious',
      detail: 'Needs caution or independent checking',
      isCorrect: scenario.expectedClassification === 'Suspicious',
    },
    {
      id: 'Fraudulent',
      label: 'Fraudulent',
      detail: 'Clear scam, phishing, or credential trap',
      isCorrect: scenario.expectedClassification === 'Fraudulent',
    },
  ];

  return (
    <div key={scenario.id} className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Floating Smartphone Screen Frame */}
      <div className="lg:col-span-6 flex justify-center">
        <div className="w-full max-w-xl rounded-2xl p-3 bg-gradient-to-b from-slate-800 via-slate-900 to-slate-950 border-2 border-cyan-400/50 shadow-[0_24px_60px_-16px_rgba(6,182,212,0.45)] hud-enter">
          {/* Phone Top Speaker Notch & Status Bar */}
          <div className="flex items-center justify-between px-4 pb-2 text-[10px] font-mono-tech text-slate-400">
            <span>5G CYBER-NET</span>
            <span className="w-16 h-1.5 rounded bg-slate-700 inline-block" />
            <span className="text-emerald-300">98% BAT</span>
          </div>

          <div className="spatial-stage rounded-xl overflow-hidden flex flex-col border border-cyan-500/35">
            <div className="relative px-4 py-3 bg-slate-900/95 border-b border-slate-800 flex items-center justify-between overflow-hidden">
              <div className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-cyan-400/15 to-transparent scan-sweep pointer-events-none" />
              <div className="flex items-center gap-2.5 relative">
                <span className="w-2 h-2 rounded-xs bg-amber-400 animate-beacon" />
                <ChannelIcon className="w-4 h-4 text-cyan-400" />
                <span className="text-xs font-mono-tech uppercase tracking-wider text-cyan-300">
                  Simulated {scenario.channel} Client
                </span>
              </div>
              <span className="text-xs font-mono-tech text-slate-400 relative">
                Message {index + 1} of {SCAM_SCENARIOS.length}
              </span>
            </div>

        <div className="p-5 space-y-4 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-800/80">
            <div>
              <div className="text-base font-semibold text-slate-100">{scenario.senderDisplay}</div>
              <div className="text-xs font-mono-tech text-slate-400 mt-0.5">
                {scenario.senderAddress}
              </div>
              {scenario.subject && (
                <div className="text-sm font-medium text-slate-200 mt-2">
                  Subject: {scenario.subject}
                </div>
              )}
            </div>

            <div className="flex flex-col items-end gap-2">
              <span className="text-xs font-mono-tech text-slate-400">{scenario.timestamp}</span>
              <button
                type="button"
                onClick={() => setInspectHeaders((v) => !v)}
                className="btn-secondary px-2.5 py-1 text-[11px] font-mono-tech cursor-pointer"
              >
                <Info className="w-3.5 h-3.5 text-cyan-400" />
                <span>{inspectHeaders ? 'Hide Headers' : 'Inspect Sender Headers'}</span>
              </button>
            </div>
          </div>

          {inspectHeaders && (
            <div className="p-3 rounded-md bg-slate-950/90 border border-cyan-500/30 text-xs font-mono-tech space-y-1 animate-pop-in">
              <div>
                <span className="text-slate-500">From:</span>{' '}
                <span className="text-cyan-300">{scenario.senderAddress}</span>
              </div>
              <div>
                <span className="text-slate-500">Reply-To:</span>{' '}
                <span
                  className={
                    scenario.replyTo !== scenario.senderAddress ? 'text-amber-300' : 'text-emerald-300'
                  }
                >
                  {scenario.replyTo}
                </span>
              </div>
              <div>
                <span className="text-slate-500">Environment:</span>{' '}
                <span className="text-slate-300">Sandboxed Training Preview</span>
              </div>
            </div>
          )}

          <div className="p-4 rounded-md bg-slate-900/65 border border-slate-800 text-sm text-slate-200 leading-relaxed">
            {scenario.body}
          </div>

          {scenario.simulatedLink && (
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => setInspectedUrl(scenario.simulatedLink!.actualUrl)}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md bg-cyan-500/12 border border-cyan-500/35 text-xs font-medium text-cyan-200 hover:bg-cyan-500/20 cursor-pointer"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Inspect Simulated Link: {scenario.simulatedLink.label}</span>
              </button>
              {inspectedUrl && (
                <div className="p-2.5 rounded bg-slate-950 border border-amber-500/35 text-xs font-mono-tech text-amber-200 break-all animate-pop-in">
                  Destination Preview (Blocked Safely): {inspectedUrl}
                </div>
              )}
            </div>
          )}

          {scenario.attachment && (
            <div className="p-3 rounded-md bg-slate-900/90 border border-amber-500/30 flex items-start gap-3">
              <Paperclip className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div className="text-xs">
                <div className="font-mono-tech font-semibold text-slate-100">
                  Attachment: {scenario.attachment.filename}
                </div>
                <div className="text-amber-300 mt-0.5 flex items-center gap-1.5">
                  <FileWarning className="w-3.5 h-3.5" />
                  <span>{scenario.attachment.riskNote}</span>
                </div>
              </div>
            </div>
          )}
        </div>
        </div>
        <div className="flex justify-center pt-2">
          <span className="w-24 h-1 rounded bg-cyan-400/40 inline-block" />
        </div>
        </div>
      </div>

      {/* Forensic Classification & Warning Sign Console */}
      <div className="lg:col-span-6 qa-stage-console rounded-2xl p-5 sm:p-6 flex flex-col justify-between space-y-5">
        <QuestionSpotlightPanel
          stepLabel={`Message ${index + 1} of ${SCAM_SCENARIOS.length}`}
          categoryTag={`${scenario.channel} Inspection`}
          question={`How would you classify "${scenario.title}"?`}
          contextText="Review the sender address, link preview, and request in the message screen, then pick a classification and mark the evidence flags below."
        />

        <div className="space-y-5">
          <div className="space-y-2.5">
            <div className="text-xs font-mono-tech uppercase tracking-wider text-cyan-300">
              Step 1: Choose Risk Classification
            </div>
            <AnswerOptionGrid
              options={classificationOptions}
              selectedId={selectedClass}
              revealed={Boolean(feedback)}
              onSelect={(id) => setSelectedClass(id as Classification)}
              groupLabel="Message Risk Classification"
            />
          </div>

          <div>
            <div className="text-xs font-mono-tech uppercase tracking-wider text-cyan-300 mb-1">
              Step 2: Select Evidence Flags
            </div>
            <p className="text-xs text-slate-400 mb-2.5">
              Select only the warning signs present to earn bonus accuracy points.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {ALL_FLAGS.map((flag, flagIdx) => {
                const checked = selectedFlags.includes(flag);
                const expected = scenario.expectedFlags.includes(flag);
                const revealedCorrectFlag = Boolean(feedback) && expected;
                const revealedWrongFlag = Boolean(feedback) && checked && !expected;

                let flagStyle =
                  'bg-gradient-to-r from-indigo-500/12 via-slate-900/85 to-cyan-500/10 border-indigo-400/35 text-slate-100 hover:border-cyan-400 hover:-translate-y-0.5 cursor-pointer';
                if (!feedback && checked) {
                  flagStyle =
                    'bg-gradient-to-r from-cyan-500/25 via-sky-500/20 to-indigo-500/25 border-cyan-300 text-white shadow-[0_0_16px_-4px_rgba(34,211,238,0.5)] cursor-pointer';
                } else if (revealedCorrectFlag) {
                  flagStyle =
                    'bg-gradient-to-r from-emerald-500/22 to-teal-500/18 border-emerald-400 text-emerald-100 cursor-default';
                } else if (revealedWrongFlag) {
                  flagStyle =
                    'bg-gradient-to-r from-rose-500/22 to-red-500/18 border-rose-400 text-rose-100 cursor-default';
                } else if (feedback) {
                  flagStyle = 'bg-slate-900/65 border-slate-800 text-slate-500 opacity-60 cursor-default';
                }

                return (
                  <button
                    key={flag}
                    type="button"
                    disabled={Boolean(feedback)}
                    aria-pressed={checked}
                    onClick={() => toggleFlag(flag)}
                    className={`arcade-stagger stagger-${Math.min(6, flagIdx + 1)} w-full px-3 py-2.5 rounded-xl border text-left text-xs flex items-center justify-between gap-2 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${flagStyle}`}
                  >
                    <span className="leading-snug">{flag}</span>
                    <span
                      className={`w-4 h-4 rounded border flex items-center justify-center text-[10px] shrink-0 ${
                        checked
                          ? 'bg-cyan-400 border-cyan-300 text-slate-950 font-bold'
                          : revealedCorrectFlag
                            ? 'bg-emerald-400/25 border-emerald-300 text-emerald-200 font-bold'
                            : 'border-slate-600'
                      }`}
                    >
                      {checked || revealedCorrectFlag ? 'x' : ''}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {!feedback ? (
          <button
            type="button"
            disabled={!selectedClass || selectedFlags.length === 0}
            onClick={() => finalizeDecision(false)}
            className="btn-primary w-full py-3 text-sm cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          >
            Submit Forensic Assessment
          </button>
        ) : (
          <GameFeedbackCard
            feedback={feedback}
            principleLabel="Cybersecurity Principle"
            alternativeLabel="Safer Action"
            nextLabel={index + 1 >= SCAM_SCENARIOS.length ? 'View Final Results' : 'Next Message'}
            onNext={handleNext}
          />
        )}
      </div>
    </div>
  );
}
