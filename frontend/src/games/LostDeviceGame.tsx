import { useEffect, useRef, useState } from 'react';
import {
  CreditCard,
  Lock,
  MapPin,
  PhoneOff,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import type { AnswerRecord } from '@shared/types';
import type { FeedbackBannerData, GameModuleProps } from './types';
import { GameFeedbackCard } from '@/components/GameFeedbackCard';
import { LostDeviceMapVisual } from '@/components/GameArtwork';
import { AnswerOptionGrid, QuestionSpotlightPanel, type AnswerOptionItem } from '@/components/QuestionAnswerUI';

interface DeviceTelemetry {
  remoteLock: 'Unlocked / Risk' | 'Lost Mode Enabled';
  sessions: 'Active on Device' | 'Revoked & Passwords Rotated';
  carrierSim: 'Active Line' | 'Suspended / Protected';
  walletCards: 'Stored Tokens Active' | 'Cards Frozen';
  officialReport: 'Not Filed' | 'Filed with IMEI';
}

interface DecisionNode {
  id: string;
  stageNumber: number;
  title: string;
  situation: string;
  concept: string;
  choices: Array<{
    id: string;
    label: string;
    detail: string;
    isSafe: boolean;
    nextNodeId: string | null;
    consequenceFeedback: string;
    principle: string;
    saferAlternative: string;
    telemetryPatch?: Partial<DeviceTelemetry>;
  }>;
}

const DECISION_TREE: Record<string, DecisionNode> = {
  start: {
    id: 'start',
    stageNumber: 1,
    title: 'Immediate Discovery in a Crowded Transit Cafe',
    situation:
      'You realize your fictional smartphone (AstraPhone 14 Demo) is missing from your bag at a busy station cafe. It contains signed-in email, social apps, and mobile wallet cards.',
    concept: 'Using a trusted device immediately without exposing personal details',
    choices: [
      {
        id: 'c1-safe',
        label: 'Borrow a trusted friend device or laptop to open Find My Device and trigger Lost Mode',
        detail: 'Check whether it is still inside the cafe while locking the screen immediately',
        isSafe: true,
        nextNodeId: 'uncertainty',
        consequenceFeedback:
          'Smart first move. Using your own account on a trusted device protects privacy while locking the screen and showing last known coordinates.',
        principle:
          'Act quickly from a trusted device to locate and remotely lock a missing phone.',
        saferAlternative: 'Always keep Find My Device enabled before travel.',
        telemetryPatch: { remoteLock: 'Lost Mode Enabled' },
      },
      {
        id: 'c1-public',
        label: 'Post your phone number and home address publicly on social media asking who found it',
        detail: 'Broadcasts your contact details to strangers online',
        isSafe: false,
        nextNodeId: 'branch-phish-consequence',
        consequenceFeedback:
          'Within 10 minutes, an opportunistic scammer sends a fake FindMy login phishing SMS to your secondary email using the number you posted publicly.',
        principle:
          'Never post personal contact numbers or home addresses publicly when looking for lost property.',
        saferAlternative:
          'Use your official remote Lost Mode message with a temporary contact method instead.',
      },
      {
        id: 'c1-confront',
        label: 'Run outside alone and confront someone nearby holding a similar phone case',
        detail: 'Risks personal physical safety over an unverified match',
        isSafe: false,
        nextNodeId: 'uncertainty',
        consequenceFeedback:
          'Confronting strangers creates unnecessary personal safety danger and delays locking your digital accounts.',
        principle:
          'Personal safety always comes before property recovery. Never confront a suspected thief directly.',
        saferAlternative:
          'Lock the device remotely and let venue security or law enforcement handle physical recovery.',
      },
    ],
  },
  'branch-phish-consequence': {
    id: 'branch-phish-consequence',
    stageNumber: 2,
    title: 'Branch Consequence: Fake Recovery Link Arrives',
    situation:
      'Because your number was shared publicly, you receive an SMS claiming: "Your AstraPhone was found! Sign in at astra-find-device.sim to view location."',
    concept: 'Avoiding lost-device phishing traps',
    choices: [
      {
        id: 'b-ignore',
        label: 'Ignore the link, log into the official Find My portal manually, and activate Lost Mode',
        detail: 'Prevents handing your cloud password to a thief who wants to disable Activation Lock',
        isSafe: true,
        nextNodeId: 'account-exposure',
        consequenceFeedback:
          'Good recovery! Thieves often send fake FindMy links to trick owners into entering their cloud password so Activation Lock can be removed.',
        principle:
          'Never click recovery links sent via unsolicited texts after losing a device.',
        saferAlternative: 'Access your official Apple/Google Find portal directly by typing the URL.',
        telemetryPatch: { remoteLock: 'Lost Mode Enabled' },
      },
      {
        id: 'b-click',
        label: 'Enter your cloud account password on the SMS link to see the map fast',
        detail: 'Hands full device unlock and wipe control to the attacker',
        isSafe: false,
        nextNodeId: 'account-exposure',
        consequenceFeedback:
          'Submitting your password on the phishing link allowed the attacker to remove device lock protection. Let us urgently contain your accounts next.',
        principle:
          'Find-device phishing links are designed specifically to bypass cloud Activation Lock.',
        saferAlternative: 'Always verify the official domain manually before entering cloud credentials.',
      },
    ],
  },
  uncertainty: {
    id: 'uncertainty',
    stageNumber: 2,
    title: 'Nearby vs Potentially Stolen Uncertainty',
    situation:
      'The location ping stops updating and shows the phone moving two blocks away from the station. It is no longer left on a cafe table.',
    concept: 'Escalating from Locate to Remote Lock and Wipe Readiness',
    choices: [
      {
        id: 'u-lock',
        label: 'Confirm Remote Lost Mode lock, require passcode, and prepare remote erase if unrecovered',
        detail: 'Prevents unauthorized access while preserving anti-theft activation lock',
        isSafe: true,
        nextNodeId: 'account-exposure',
        consequenceFeedback:
          'Remote Lost Mode blocks lock-screen notifications, freezes mobile wallet tokens, and protects stored photos and messages.',
        principle:
          'Once a device leaves your trusted area, treat it as compromised and lock it immediately.',
        saferAlternative:
          'Keep Lost Mode active; only use Remote Erase after backing up or confirming unrecoverable theft.',
        telemetryPatch: { remoteLock: 'Lost Mode Enabled' },
      },
      {
        id: 'u-wait',
        label: 'Wait 24 hours without locking it so you do not inconvenience anyone who picked it up',
        detail: 'Leaves unlocked notifications, OTP previews, and apps exposed for a full day',
        isSafe: false,
        nextNodeId: 'account-exposure',
        consequenceFeedback:
          'Waiting 24 hours gives anyone holding the device time to view SMS verification codes or attempt lock bypass.',
        principle:
          'Delayed response dramatically expands account exposure window.',
        saferAlternative: 'Trigger Lost Mode immediately whenever a phone goes missing outside home.',
      },
    ],
  },
  'account-exposure': {
    id: 'account-exposure',
    stageNumber: 3,
    title: 'Securing Primary Email & Social Accounts',
    situation:
      'The missing phone was signed into your primary email, social media, and cloud backup. You are at a trusted computer now.',
    concept: 'Changing critical passwords and revoking active sessions from a trusted device',
    choices: [
      {
        id: 'acc-rotate',
        label: 'Change your primary email and social passwords from the trusted laptop and sign out all active device sessions',
        detail: 'Breaks cached authentication tokens on the missing phone immediately',
        isSafe: true,
        nextNodeId: 'carrier-sim',
        consequenceFeedback:
          'Excellent. Securing your primary email first stops password-reset emails for every other linked account, and revoking sessions blocks cached app tokens.',
        principle:
          'Protect your primary email and revoke active device sessions from a trusted device right away.',
        saferAlternative:
          'Review recent login activity logs inside your email and social security dashboards.',
        telemetryPatch: { sessions: 'Revoked & Passwords Rotated' },
      },
      {
        id: 'acc-keep',
        label: 'Leave existing sessions logged in so you do not have to re-login later',
        detail: 'Allows anyone accessing the device to read password reset emails',
        isSafe: false,
        nextNodeId: 'carrier-sim',
        consequenceFeedback:
          'Keeping sessions active lets an attacker intercept password-reset links if the screen lock is weak or bypassed.',
        principle:
          'Always revoke device sessions when a phone or laptop goes missing.',
        saferAlternative: 'Use Sign Out of All Devices inside account security settings.',
      },
    ],
  },
  'carrier-sim': {
    id: 'carrier-sim',
    stageNumber: 4,
    title: 'Carrier Line & SMS Verification Risk',
    situation:
      'Your physical SIM card inside the missing phone still receives SMS text messages and calls, including bank OTPs.',
    concept: 'Contacting the mobile carrier to suspend line and protect SIM',
    choices: [
      {
        id: 'sim-suspend',
        label: 'Contact your mobile carrier to suspend the SIM line and protect your phone number',
        detail: 'Prevents someone from moving your SIM into another unlocked phone to receive SMS OTPs',
        isSafe: true,
        nextNodeId: 'payment-wallets',
        consequenceFeedback:
          'Crucial step! Without suspending the SIM, a thief could insert the physical SIM into another phone and receive SMS verification codes.',
        principle:
          'Contact your mobile carrier promptly to suspend a lost SIM and prevent SIM-based OTP hijacking.',
        saferAlternative: 'Also set a SIM PIN and carrier account PIN on replacement devices.',
        telemetryPatch: { carrierSim: 'Suspended / Protected' },
      },
      {
        id: 'sim-skip',
        label: 'Skip calling the carrier because the phone screen has a passcode',
        detail: 'Physical SIM tray can still be ejected and placed into another handset',
        isSafe: false,
        nextNodeId: 'payment-wallets',
        consequenceFeedback:
          'A screen passcode does not lock an unprotected physical SIM card if moved to another phone.',
        principle: 'Device passcodes do not automatically lock physical SIM cards unless a SIM PIN is set.',
        saferAlternative: 'Call your carrier immediately to suspend the lost SIM.',
      },
    ],
  },
  'payment-wallets': {
    id: 'payment-wallets',
    stageNumber: 5,
    title: 'Stored Payment Cards & Mobile Wallets',
    situation:
      'Your missing phone had two debit/credit cards saved inside its mobile wallet and shopping apps.',
    concept: 'Contacting banks and freezing mobile payment tokens',
    choices: [
      {
        id: 'pay-freeze',
        label: 'Contact your banks / card providers to suspend wallet tokens and monitor recent transactions',
        detail: 'Blocks unauthorized purchases and alerts fraud teams early',
        isSafe: true,
        nextNodeId: 'official-report',
        consequenceFeedback:
          'Well done. Suspending mobile wallet tokens and reviewing statements protects stored payment credentials without cancelling unrelated accounts unnecessarily.',
        principle:
          'Notify payment providers promptly when a device holding wallet tokens or banking apps goes missing.',
        saferAlternative: 'Use bank app card-freeze toggles or call the official card hotline.',
        telemetryPatch: { walletCards: 'Cards Frozen' },
      },
      {
        id: 'pay-ignore',
        label: 'Wait until your monthly statement arrives next month to check for charges',
        detail: 'Delays fraud detection and recovery windows',
        isSafe: false,
        nextNodeId: 'official-report',
        consequenceFeedback:
          'Waiting weeks delays fraud reporting and increases financial risk.',
        principle: 'Monitor and freeze stored payment methods right after device loss.',
        saferAlternative: 'Freeze cards temporarily via your bank app or hotline immediately.',
      },
    ],
  },
  'official-report': {
    id: 'official-report',
    stageNumber: 6,
    title: 'Final Recovery & Official Documentation',
    situation:
      'The GPS trace indicates the phone is at an apartment complex across town. Your accounts, SIM, and cards are now secured.',
    concept: 'Filing an official police/transit report with IMEI without confronting suspects',
    choices: [
      {
        id: 'rep-file',
        label: 'File an official lost/stolen device report with police and transit security using your IMEI and serial number',
        detail: 'Creates an official record for carrier blocklisting and safe recovery',
        isSafe: true,
        nextNodeId: null,
        consequenceFeedback:
          'Mission accomplished safely. Sharing the IMEI with authorities and your carrier supports official recovery and hardware blocklisting without risking personal harm.',
        principle:
          'Never track down a device alone at an unknown address. Provide the location and IMEI to authorities.',
        saferAlternative:
          'Store your device IMEI in a secure password manager note before travel.',
        telemetryPatch: { officialReport: 'Filed with IMEI' },
      },
      {
        id: 'rep-visit',
        label: 'Drive alone to the GPS apartment address and knock on doors demanding the phone',
        detail: 'GPS accuracy varies by building and creates serious physical safety risks',
        isSafe: false,
        nextNodeId: null,
        consequenceFeedback:
          'Pinpoint GPS inside multi-unit buildings is often off by several apartments and confronting unknown residents can put you in danger.',
        principle:
          'Leave physical location follow-up strictly to law enforcement.',
        saferAlternative: 'Submit the last known coordinates and IMEI to local authorities.',
      },
    ],
  },
};

export function LostDeviceGame({ onHudUpdate, onFinish }: GameModuleProps) {
  const [currentNodeId, setCurrentNodeId] = useState<string>('start');
  const [selectedChoiceId, setSelectedChoiceId] = useState<string | null>(null);
  const [telemetry, setTelemetry] = useState<DeviceTelemetry>({
    remoteLock: 'Unlocked / Risk',
    sessions: 'Active on Device',
    carrierSim: 'Active Line',
    walletCards: 'Stored Tokens Active',
    officialReport: 'Not Filed',
  });
  const [pendingNextNodeId, setPendingNextNodeId] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [answers, setAnswers] = useState<AnswerRecord[]>([]);
  const [feedback, setFeedback] = useState<FeedbackBannerData | null>(null);

  const startedAtRef = useRef(Date.now());
  const node = DECISION_TREE[currentNodeId];
  const totalSteps = 6;

  useEffect(() => {
    onHudUpdate({
      currentStep: node.stageNumber,
      totalSteps,
      score,
      maxScore: totalSteps * 100,
      remainingSeconds: null,
    });
  }, [node.stageNumber, score, onHudUpdate]);

  const handleConfirm = () => {
    if (feedback || !selectedChoiceId) return;
    const choice = node.choices.find((c) => c.id === selectedChoiceId)!;
    const pts = choice.isSafe ? 100 : 0;
    setScore((s) => s + pts);
    if (choice.telemetryPatch) {
      setTelemetry((prev) => ({ ...prev, ...choice.telemetryPatch }));
    }
    setPendingNextNodeId(choice.nextNodeId);

    const record: AnswerRecord = {
      challengeId: node.id,
      challengeTitle: node.title,
      correct: choice.isSafe,
      pointsEarned: pts,
      xpEarned: choice.isSafe ? 22 : 0,
      userChoiceSummary: choice.label,
      expectedSummary: node.choices.find((c) => c.isSafe)!.label,
      concept: node.concept,
    };
    setAnswers((prev) => [...prev, record]);

    setFeedback({
      correct: choice.isSafe,
      title: choice.isSafe ? 'Methodical Recovery Step (+100 pts)' : 'Consequence Triggered',
      explanation: choice.consequenceFeedback,
      principle: choice.principle,
      saferAlternative: choice.saferAlternative,
      pointsDelta: pts,
    });
  };

  const handleNext = () => {
    if (!pendingNextNodeId) {
      const correctCount = answers.filter((a) => a.correct).length;
      const incorrectCount = answers.length - correctCount;
      const accuracy = Math.round((correctCount / Math.max(1, answers.length)) * 100);
      const conceptsLearned = Array.from(new Set(answers.map((a) => a.concept)));
      const areasToImprove = Array.from(
        new Set(answers.filter((a) => !a.correct).map((a) => `Review: ${a.concept}`)),
      );

      onFinish({
        score,
        maxScore: answers.length * 100,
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

    setCurrentNodeId(pendingNextNodeId);
    setSelectedChoiceId(null);
    setFeedback(null);
    setPendingNextNodeId(null);
  };

  const choiceOptions: AnswerOptionItem[] = node.choices.map((c) => ({
    id: c.id,
    label: c.label,
    detail: c.detail,
    isCorrect: c.isSafe,
  }));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Live Device Containment Telemetry Panel */}
      <div className="lg:col-span-5 spatial-panel rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2 text-xs font-mono-tech uppercase tracking-wider text-amber-300">
            <Smartphone className="w-4 h-4 animate-beacon" />
            <span>AstraPhone 14 Demo Telemetry</span>
          </div>
          <span className="text-xs font-mono-tech text-slate-400">
            Stage {node.stageNumber}/6
          </span>
        </div>

        <LostDeviceMapVisual
          stageNumber={node.stageNumber}
          locked={telemetry.remoteLock === 'Lost Mode Enabled'}
        />

        <div className="space-y-2.5 text-xs">
          {[
            { icon: Lock, label: 'Device Screen Lock', value: telemetry.remoteLock, safeVal: 'Lost Mode Enabled' },
            { icon: ShieldCheck, label: 'Email & Cloud Sessions', value: telemetry.sessions, safeVal: 'Revoked & Passwords Rotated' },
            { icon: PhoneOff, label: 'Mobile Carrier SIM', value: telemetry.carrierSim, safeVal: 'Suspended / Protected' },
            { icon: CreditCard, label: 'Payment Wallet Cards', value: telemetry.walletCards, safeVal: 'Cards Frozen' },
            { icon: MapPin, label: 'Official Recovery Report', value: telemetry.officialReport, safeVal: 'Filed with IMEI' },
          ].map((row) => {
            const Icon = row.icon;
            const secured = row.value === row.safeVal;
            return (
              <div
                key={row.label}
                className={`p-3 rounded-md border flex items-center justify-between gap-2 ${
                  secured
                    ? 'bg-emerald-500/10 border-emerald-500/35'
                    : 'bg-slate-900/80 border-slate-800'
                }`}
              >
                <div className="flex items-center gap-2 text-slate-300">
                  <Icon className={`w-4 h-4 ${secured ? 'text-emerald-400' : 'text-amber-400 animate-beacon'}`} />
                  <span>{row.label}</span>
                </div>
                <span
                  className={`font-mono-tech text-[11px] font-semibold ${
                    secured ? 'text-emerald-300' : 'text-amber-300'
                  }`}
                >
                  {row.value}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Decision Tree Stage */}
      <div key={node.id} className="lg:col-span-7 qa-stage-console rounded-2xl p-5 sm:p-6 flex flex-col justify-between space-y-5">
        <div className="space-y-4">
          <QuestionSpotlightPanel
            stepLabel={`Incident Node ${node.stageNumber} of ${totalSteps}`}
            categoryTag="Incident Response"
            question={node.title}
            contextText={node.situation}
          />

          <div className="space-y-3 pt-1">
            <div className="text-xs font-mono-tech uppercase tracking-wider text-cyan-300">
              Select Recovery Action
            </div>
            <AnswerOptionGrid
              options={choiceOptions}
              selectedId={selectedChoiceId}
              revealed={Boolean(feedback)}
              onSelect={setSelectedChoiceId}
              groupLabel={node.title}
            />
          </div>

          {!feedback ? (
            <div className="flex justify-end pt-2">
              <button
                type="button"
                disabled={!selectedChoiceId}
                onClick={handleConfirm}
                className="btn-primary px-6 py-3 text-sm cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              >
                Execute Recovery Action
              </button>
            </div>
          ) : (
            <GameFeedbackCard
              feedback={feedback}
              principleLabel="Recovery Principle"
              alternativeLabel="Safe Action"
              nextLabel={pendingNextNodeId ? 'Proceed to Next Incident Node' : 'Complete Recovery Mission'}
              onNext={handleNext}
              fullWidthButton={false}
            />
          )}
        </div>
      </div>
    </div>
  );
}
