import { useEffect, useRef, useState } from 'react';
import {
  EyeOff,
  Lock,
  MapPin,
  MessageSquare,
  QrCode,
  UserPlus,
} from 'lucide-react';
import type { AnswerRecord } from '@shared/types';
import type { FeedbackBannerData, GameModuleProps } from './types';
import { GameFeedbackCard } from '@/components/GameFeedbackCard';
import { PrivacyArtifactVisual } from '@/components/GameArtwork';
import { AnswerOptionGrid, QuestionSpotlightPanel } from '@/components/QuestionAnswerUI';

interface FeedScenario {
  id: string;
  title: string;
  surface: 'POST' | 'DM' | 'REQUEST';
  author: string;
  handle: string;
  content: string;
  exposedMetadata: string[];
  options: Array<{ id: string; label: string; isCorrect: boolean }>;
  concept: string;
  explanationCorrect: string;
  explanationWrong: string;
  principle: string;
  saferAlternative: string;
}

const FEED_SCENARIOS: FeedScenario[] = [
  {
    id: 'priv-1',
    title: 'Airport Boarding Pass Photo',
    surface: 'POST',
    author: 'Jordan Chen (Demo)',
    handle: '@jordan_travels_sim',
    content:
      'Finally heading out for vacation! Posted a full photo of my paper boarding pass with the 2D barcode and booking reference clear on screen.',
    exposedMetadata: ['2D Boarding Barcode', '6-Char PNR Booking Code', 'Full Travel Dates'],
    options: [
      { id: 'a', label: 'Publish publicly to show trip excitement', isCorrect: false },
      { id: 'b', label: 'Do not post boarding pass barcodes or booking codes online', isCorrect: true },
      { id: 'c', label: 'Blur only the seat number and leave the barcode visible', isCorrect: false },
    ],
    concept: 'Protecting travel barcodes and booking references',
    explanationCorrect:
      'Boarding pass barcodes and PNR codes can be scanned from photos to view itinerary details, change seats, or extract loyalty account information.',
    explanationWrong:
      'A visible 2D barcode encodes passenger name, flight record locator, and loyalty details even when small text is cropped.',
    principle:
      'Never post travel tickets, barcodes, or booking confirmation codes on social media.',
    saferAlternative:
      'Share destination scenery photos after returning home instead of posting tickets.',
  },
  {
    id: 'priv-2',
    title: 'Live Home & Solo Routine Location Pin',
    surface: 'POST',
    author: 'Jordan Chen (Demo)',
    handle: '@jordan_travels_sim',
    content:
      'Sharing a live GPS check-in pin outside my apartment building every evening at 7:00 PM while starting a solo jog.',
    exposedMetadata: ['Exact Home Street Pin', 'Predictable Daily Time', 'Alone Status'],
    options: [
      { id: 'a', label: 'Keep public live GPS check-ins enabled for all followers', isCorrect: false },
      { id: 'b', label: 'Disable live location pins near home and delay sharing routes privately', isCorrect: true },
    ],
    concept: 'Preventing physical tracking from live location sharing',
    explanationCorrect:
      'Posting real-time pins from your home or predictable daily routes reveals when you are alone or away from home.',
    explanationWrong:
      'Live location metadata tied to home or repetitive schedules allows strangers to track physical routines.',
    principle:
      'Never broadcast real-time home coordinates or predictable solo schedules publicly.',
    saferAlternative:
      'Turn off automatic GPS tagging and share trip updates only after leaving the location.',
  },
  {
    id: 'priv-3',
    title: 'New ID Badge & Document Photo',
    surface: 'POST',
    author: 'Jordan Chen (Demo)',
    handle: '@jordan_travels_sim',
    content:
      'Excited to get my new student and transit ID card! Draft post shows the front of the card including student ID number, DOB, and campus building access code.',
    exposedMetadata: ['Student ID Number', 'Date of Birth', 'College & Building Name'],
    options: [
      { id: 'a', label: 'Keep personal IDs, badges, and documents off social media entirely', isCorrect: true },
      { id: 'b', label: 'Post it publicly because ID numbers are harmless', isCorrect: false },
    ],
    concept: 'Guarding identity documents and institutional badges',
    explanationCorrect:
      'ID numbers, birthdates, and workplace/college badge photos fuel identity impersonation and social engineering.',
    explanationWrong:
      'Even partial identity documents and badge numbers help attackers impersonate you to support desks or clone facility badges.',
    principle:
      'Never photograph and upload identification cards, licenses, or workplace/school badges.',
    saferAlternative:
      'Share a simple text announcement without photographing any physical ID.',
  },
  {
    id: 'priv-4',
    title: 'Unknown Recruiter Requesting Verification Code',
    surface: 'DM',
    author: 'Unknown Contact',
    handle: '@talent_scout_992',
    content:
      'Hi Jordan, we want to fast-track your scholarship award. Reply with your home address, date of birth, and the 6-digit verification code sent to your phone.',
    exposedMetadata: ['Stranger DM', 'Requests Home Address + DOB', 'Requests 6-Digit OTP'],
    options: [
      { id: 'a', label: 'Reply with DOB and code to avoid missing out', isCorrect: false },
      { id: 'b', label: 'Refuse to share codes or personal details, and block/report the account', isCorrect: true },
    ],
    concept: 'Rejecting social engineering and OTP harvesting DMs',
    explanationCorrect:
      'No legitimate organization asks for personal verification codes or sensitive identity details via unsolicited social DMs.',
    explanationWrong:
      'Handing over verification codes plus date of birth gives attackers what they need to hijack your account.',
    principle:
      'Never send verification codes, home addresses, or ID numbers to unverified contacts in chat.',
    saferAlternative:
      'Verify opportunities through official institutional channels and block unsolicited code requests.',
  },
  {
    id: 'priv-5',
    title: 'Duplicate Friend Request from Known Contact',
    surface: 'REQUEST',
    author: 'Samira Patel (Duplicate?)',
    handle: '@samira_p_backup88',
    content:
      'You are already connected with Samira Patel (@samira.patel). A brand-new profile with her same photo sends a friend request and asks for your phone number.',
    exposedMetadata: ['Cloned Profile Photo', 'Zero Mutual Activity', 'Immediate Phone Request'],
    options: [
      { id: 'a', label: 'Accept immediately since the photo looks familiar', isCorrect: false },
      { id: 'b', label: 'Verify directly with the real Samira via your existing chat before accepting', isCorrect: true },
    ],
    concept: 'Detecting cloned social media profiles',
    explanationCorrect:
      'Account cloning scams copy public photos to trick friends into trusting fake requests and sharing private phone numbers or money.',
    explanationWrong:
      'Attackers routinely duplicate public profiles. Always verify through your existing trusted conversation first.',
    principle:
      'Confirm unexpected duplicate friend requests through an established contact channel before accepting.',
    saferAlternative:
      'Message the real friend on your existing thread and report the cloned profile if unauthorized.',
  },
];

interface ProfileSettingItem {
  key: keyof ProfileConfig;
  label: string;
  riskNote: string;
  unsafeLabel: string;
  safeLabel: string;
}

interface ProfileConfig {
  phonePublic: boolean;
  liveLocationTags: boolean;
  publicFriendList: boolean;
  searchIndexing: boolean;
  tagApprovalRequired: boolean;
}

const PROFILE_CONTROLS: ProfileSettingItem[] = [
  {
    key: 'phonePublic',
    label: 'Phone Number & Email Visibility',
    riskNote: 'Exposed contact info enables SIM swap targeting and phishing',
    unsafeLabel: 'Public (Visible to Everyone)',
    safeLabel: 'Private (Only Me)',
  },
  {
    key: 'liveLocationTags',
    label: 'Automatic Post Location Tagging',
    riskNote: 'Reveals real-time movements and home patterns',
    unsafeLabel: 'Enabled on All Posts',
    safeLabel: 'Disabled',
  },
  {
    key: 'publicFriendList',
    label: 'Followers / Friends List Visibility',
    riskNote: 'Lets scammers map contacts for cloned friend requests',
    unsafeLabel: 'Public',
    safeLabel: 'Friends Only',
  },
  {
    key: 'searchIndexing',
    label: 'External Search Engine Indexing',
    riskNote: 'Allows anyone on the web to archive profile details',
    unsafeLabel: 'Allowed',
    safeLabel: 'Blocked',
  },
  {
    key: 'tagApprovalRequired',
    label: 'Photo & Post Tag Review',
    riskNote: 'Prevents unwanted public tags showing workplace or location',
    unsafeLabel: 'Auto-Publish Tags',
    safeLabel: 'Require My Approval',
  },
];

export function PrivacyProtectorGame({ onHudUpdate, onFinish }: GameModuleProps) {
  const [stepIndex, setStepIndex] = useState(0); // 0..4 = Feed scenarios, 5 = Profile Hardener
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [profileConfig, setProfileConfig] = useState<ProfileConfig>({
    phonePublic: true,
    liveLocationTags: true,
    publicFriendList: true,
    searchIndexing: true,
    tagApprovalRequired: false,
  });

  const [score, setScore] = useState(0);
  const [answers, setAnswers] = useState<AnswerRecord[]>([]);
  const [feedback, setFeedback] = useState<FeedbackBannerData | null>(null);

  const startedAtRef = useRef(Date.now());
  const totalSteps = 6;

  useEffect(() => {
    onHudUpdate({
      currentStep: stepIndex + 1,
      totalSteps,
      score,
      maxScore: totalSteps * 100,
      remainingSeconds: null,
    });
  }, [stepIndex, score, onHudUpdate]);

  const handleFeedSubmit = () => {
    if (feedback || !selectedOption) return;
    const scenario = FEED_SCENARIOS[stepIndex];
    const picked = scenario.options.find((o) => o.id === selectedOption)!;
    const pts = picked.isCorrect ? 100 : 0;
    setScore((s) => s + pts);

    const record: AnswerRecord = {
      challengeId: scenario.id,
      challengeTitle: scenario.title,
      correct: picked.isCorrect,
      pointsEarned: pts,
      xpEarned: picked.isCorrect ? 22 : 0,
      userChoiceSummary: picked.label,
      expectedSummary: scenario.options.find((o) => o.isCorrect)!.label,
      concept: scenario.concept,
    };
    setAnswers((prev) => [...prev, record]);

    setFeedback({
      correct: picked.isCorrect,
      title: picked.isCorrect ? 'Privacy Protected (+100 pts)' : 'Oversharing Risk Detected',
      explanation: picked.isCorrect ? scenario.explanationCorrect : scenario.explanationWrong,
      principle: scenario.principle,
      saferAlternative: scenario.saferAlternative,
      pointsDelta: pts,
    });
  };

  const countHardenedSettings = (cfg: ProfileConfig): number => {
    let fixed = 0;
    if (!cfg.phonePublic) fixed += 1;
    if (!cfg.liveLocationTags) fixed += 1;
    if (!cfg.publicFriendList) fixed += 1;
    if (!cfg.searchIndexing) fixed += 1;
    if (cfg.tagApprovalRequired) fixed += 1;
    return fixed;
  };

  const handleProfileSubmit = () => {
    if (feedback) return;
    const fixed = countHardenedSettings(profileConfig);
    const isAllHardened = fixed === 5;
    const pts = fixed * 20;
    setScore((s) => s + pts);

    const record: AnswerRecord = {
      challengeId: 'priv-6',
      challengeTitle: 'Harden PulseNet Social Profile Settings',
      correct: isAllHardened,
      pointsEarned: pts,
      xpEarned: isAllHardened ? 25 : fixed >= 3 ? 12 : 0,
      userChoiceSummary: `Locked down ${fixed} of 5 privacy settings`,
      expectedSummary: 'Lock down all 5 exposed profile privacy controls',
      concept: 'Auditing and hardening social media privacy settings',
    };
    setAnswers((prev) => [...prev, record]);

    setFeedback({
      correct: isAllHardened,
      title: isAllHardened
        ? 'Profile Fully Hardened (+100 pts)'
        : `Partial Hardening (${fixed}/5 Settings Secured)`,
      explanation: isAllHardened
        ? 'You locked down contact visibility, GPS tagging, friend list visibility, search indexing, and tag approval.'
        : `You secured ${fixed} of 5 settings. Leaving phone visibility, friend lists, or auto-tags public allows strangers to harvest profile intelligence.`,
      principle:
        'Review social privacy defaults regularly so phone numbers, contacts, and location history stay restricted to trusted people.',
      saferAlternative:
        'Set sensitive fields to Only Me or Friends Only and require manual approval before tags appear.',
      pointsDelta: pts,
    });
  };

  const handleNext = () => {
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
    setSelectedOption(null);
    setFeedback(null);
  };

  if (stepIndex < 5) {
    const scenario = FEED_SCENARIOS[stepIndex];
    const SurfaceIcon =
      scenario.surface === 'DM'
        ? MessageSquare
        : scenario.surface === 'REQUEST'
          ? UserPlus
          : QrCode;

    return (
      <div key={scenario.id} className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-6 spatial-stage rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2 text-xs font-mono-tech uppercase tracking-wider text-cyan-400">
              <SurfaceIcon className="w-4 h-4 animate-beacon" />
              <span>PulseNet Simulated {scenario.surface}</span>
            </div>
            <span className="text-xs font-mono-tech text-slate-400">
              Item {stepIndex + 1} of 6
            </span>
          </div>

          <div className="p-4 rounded-md bg-slate-900/90 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold text-slate-100">{scenario.author}</div>
                <div className="text-xs font-mono-tech text-slate-400">{scenario.handle}</div>
              </div>
              <span className="px-2 py-0.5 rounded bg-slate-800 text-[11px] font-mono-tech text-amber-300">
                Draft / Incoming
              </span>
            </div>
            <p className="text-sm text-slate-200 leading-relaxed">{scenario.content}</p>
            <PrivacyArtifactVisual scenarioId={scenario.id} />
          </div>

          <div>
            <div className="text-xs font-mono-tech uppercase tracking-wider text-amber-300 mb-2">
              Detected Exposure Metadata
            </div>
            <div className="flex flex-wrap gap-2">
              {scenario.exposedMetadata.map((tag) => (
                <span
                  key={tag}
                  className="px-2.5 py-1 rounded bg-amber-500/12 border border-amber-500/35 text-xs font-mono-tech text-amber-200"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 qa-stage-console rounded-2xl p-5 sm:p-6 flex flex-col justify-between space-y-5">
          <QuestionSpotlightPanel
            stepLabel={`Privacy Check ${stepIndex + 1} of 6`}
            categoryTag={`PulseNet ${scenario.surface}`}
            question={scenario.title}
            contextText="Inspect the draft social post and metadata tags, then select the safest sharing decision."
          />

          <div className="space-y-3">
            <div className="text-xs font-mono-tech uppercase tracking-wider text-cyan-300">
              Choose Safe Sharing Decision
            </div>
            <AnswerOptionGrid
              options={scenario.options}
              selectedId={selectedOption}
              revealed={Boolean(feedback)}
              onSelect={setSelectedOption}
              groupLabel={scenario.title}
            />
          </div>

          {!feedback ? (
            <button
              type="button"
              disabled={!selectedOption}
              onClick={handleFeedSubmit}
              className="btn-primary w-full py-3 text-sm cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            >
              Apply Privacy Decision
            </button>
          ) : (
            <GameFeedbackCard
              feedback={feedback}
              principleLabel="Privacy Principle"
              alternativeLabel="Safer Habit"
              nextLabel="Continue to Next Item"
              onNext={handleNext}
            />
          )}
        </div>
      </div>
    );
  }

  // Step 6: Interactive Social Profile Hardening Lab
  const fixedCount = countHardenedSettings(profileConfig);

  return (
    <div key="profile-audit-lab" className="qa-stage-console rounded-2xl p-5 sm:p-6 max-w-4xl mx-auto space-y-5">
      <QuestionSpotlightPanel
        stepLabel="Challenge 6: Interactive Social Profile Audit"
        categoryTag={`Secured: ${fixedCount} / 5`}
        question="Lock Down Jordan Chen Demo Profile Settings"
        contextText="Click each exposed privacy control below to switch it to a safe private setting."
      />

      {!feedback ? (
        <>
          <div className="p-4 rounded-md bg-slate-900/90 border border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-md bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center font-display font-bold text-cyan-200">
                JC
              </div>
              <div>
                <div className="text-sm font-semibold text-slate-100">Jordan Chen (Demo Profile)</div>
                <div className="text-xs text-slate-400 flex items-center gap-2 mt-0.5">
                  <MapPin className="w-3.5 h-3.5 text-amber-400" />
                  <span>
                    {profileConfig.liveLocationTags
                      ? 'Live GPS Tagging Exposed'
                      : 'Location Tagging Disabled'}
                  </span>
                </div>
              </div>
            </div>
            <div className="text-xs font-mono-tech text-slate-400">
              Exposure Level:{' '}
              <span className={fixedCount === 5 ? 'text-emerald-300' : 'text-amber-300'}>
                {fixedCount === 5 ? 'HARDENED' : `${5 - fixedCount} RISKS OPEN`}
              </span>
            </div>
          </div>

          <div className="space-y-2.5">
            {PROFILE_CONTROLS.map((ctrl) => {
              const isSafe =
                ctrl.key === 'tagApprovalRequired'
                  ? profileConfig.tagApprovalRequired
                  : !profileConfig[ctrl.key];

              return (
                <button
                  key={ctrl.key}
                  type="button"
                  onClick={() =>
                    setProfileConfig((prev) => ({
                      ...prev,
                      [ctrl.key]: !prev[ctrl.key],
                    }))
                  }
                  className={`w-full p-4 rounded-md border text-left flex flex-wrap items-center justify-between gap-3 transition-all hover:-translate-y-0.5 cursor-pointer ${
                    isSafe
                      ? 'bg-emerald-500/10 border-emerald-500/40'
                      : 'bg-amber-500/10 border-amber-500/35'
                  }`}
                >
                  <div>
                    <div className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                      {isSafe ? (
                        <Lock className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <EyeOff className="w-4 h-4 text-amber-400" />
                      )}
                      <span>{ctrl.label}</span>
                    </div>
                    <div className="text-xs text-slate-400 mt-1">{ctrl.riskNote}</div>
                  </div>
                  <span
                    className={`px-3 py-1 rounded text-xs font-mono-tech font-semibold border ${
                      isSafe
                        ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                        : 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                    }`}
                  >
                    {isSafe ? ctrl.safeLabel : ctrl.unsafeLabel}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleProfileSubmit}
              className="btn-primary px-6 py-2.5 text-sm cursor-pointer"
            >
              Apply Profile Privacy Hardening
            </button>
          </div>
        </>
      ) : (
        <GameFeedbackCard
          feedback={feedback}
          principleLabel="Profile Security Principle"
          alternativeLabel="Recommended Default"
          nextLabel="View Privacy Protector Results"
          onNext={handleNext}
          fullWidthButton={false}
        />
      )}
    </div>
  );
}
