import { useEffect, useRef, useState } from 'react';
import {
  ClipboardCheck,
  FileSearch,
  FolderOpen,
} from 'lucide-react';
import type { AnswerRecord } from '@shared/types';
import type { FeedbackBannerData, GameModuleProps } from './types';
import { GameFeedbackCard } from '@/components/GameFeedbackCard';
import { DetectiveBreachMap } from '@/components/GameArtwork';
import { AnswerOptionGrid, QuestionSpotlightPanel } from '@/components/QuestionAnswerUI';

interface ClueArtifact {
  id: string;
  label: string;
  evidenceSummary: string;
}

interface DetectiveStage {
  id: string;
  stageNum: number;
  domain: string;
  title: string;
  narrative: string;
  artifactHeader: string;
  artifactLines: string[];
  clues: ClueArtifact[];
  decisionPrompt: string;
  options: Array<{ id: string; label: string; isCorrect: boolean }>;
  concept: string;
  explanationCorrect: string;
  explanationWrong: string;
  principle: string;
  saferAlternative: string;
}

const CASE_STAGES: DetectiveStage[] = [
  {
    id: 'det-1',
    stageNum: 1,
    domain: 'Email Forensics',
    title: 'Stage 1: Suspicious HR Security Alert',
    narrative:
      'NovaTech intern Maya Lin received an email right before her account began acting strangely. Inspect the intercepted headers and pin the critical clues before choosing your containment step.',
    artifactHeader: 'SMTP Header Inspection (maya.lin@novatech.sim)',
    artifactLines: [
      'From: NovaTech IT Helpdesk <it-notice@n0vatech-auth.sim>',
      'Reply-To: harvest-desk@external-mail.sim',
      'Authentication-Results: spf=fail; dkim=none',
      'Link: http://n0vatech-auth.sim/sso-reverify',
    ],
    clues: [
      { id: 'c1', label: 'Lookalike Sender Domain (n0vatech-auth.sim)', evidenceSummary: 'Zero substituted for letter o in domain' },
      { id: 'c2', label: 'SPF Authentication Failed', evidenceSummary: 'Unauthorized sending mail server' },
    ],
    decisionPrompt: 'What is the root finding and immediate action for Stage 1?',
    options: [
      {
        id: 'o1',
        label: 'Confirmed credential phishing via spoofed domain; quarantine email and block external link',
        isCorrect: true,
      },
      {
        id: 'o2',
        label: 'Email is legitimate internal IT traffic; advise Maya to re-enter her password',
        isCorrect: false,
      },
    ],
    concept: 'Email header forensics and SPF verification',
    explanationCorrect:
      'Spoofed homoglyph domain, mismatched Reply-To, and spf=fail confirm this was a targeted phishing lure.',
    explanationWrong:
      'An spf=fail header combined with n0vatech-auth.sim (using a zero) proves the message did not come from NovaTech.',
    principle: 'Correlate domain spelling with SPF/DKIM authentication results during triage.',
    saferAlternative: 'Quarantine the message and report the indicator domain to security ops.',
  },
  {
    id: 'det-2',
    stageNum: 2,
    domain: 'Account & Password Breach',
    title: 'Stage 2: Compromised Account Access Log',
    narrative:
      'Reviewing NovaTech access logs reveals an unauthorized login 12 minutes after the phishing email arrived. Worse, Maya used the same password for both NovaTech SSO and her personal cloud storage.',
    artifactHeader: 'Identity Audit Log (maya.lin@novatech.sim)',
    artifactLines: [
      '02:14 UTC | Login SUCCESS | IP 198.51.100.44 (Unrecognized ASN)',
      '02:16 UTC | MFA Status: Password-only fallback active',
      'Note: Same credential pattern found on PersonalCloud.sim',
    ],
    clues: [
      { id: 'c3', label: 'Password Reuse Across Work & Personal Accounts', evidenceSummary: 'Single leak compromises multiple services' },
      { id: 'c4', label: 'Missing Phishing-Resistant MFA', evidenceSummary: 'Password-only fallback enabled takeover' },
    ],
    decisionPrompt: 'Select the complete remediation sequence for Maya accounts:',
    options: [
      {
        id: 'o1',
        label: 'Revoke active sessions, set unique passwords on EVERY reused account, and enforce Authenticator/Passkey MFA',
        isCorrect: true,
      },
      {
        id: 'o2',
        label: 'Append 2026 to the end of her existing password and leave PersonalCloud unchanged',
        isCorrect: false,
      },
    ],
    concept: 'Session revocation, unique password rotation, and MFA hardening',
    explanationCorrect:
      'Revoking active tokens stops the intruder immediately, while unique passwords plus strong MFA stop cross-service reuse.',
    explanationWrong:
      'Tweaking a compromised password by adding a year leaves reused services open to credential stuffing.',
    principle: 'Containment requires revoking sessions AND changing every account sharing that credential.',
    saferAlternative: 'Deploy an encrypted password manager and phishing-resistant MFA.',
  },
  {
    id: 'det-3',
    stageNum: 3,
    domain: 'Public Wi-Fi Forensics',
    title: 'Stage 3: Rogue Cafe Connection Log',
    narrative:
      'Further timeline analysis shows Maya connected earlier that afternoon to an open cafe network that pushed a configuration profile.',
    artifactHeader: 'Device Wireless & Profile Telemetry',
    artifactLines: [
      'SSID Connected: NovaCafe_Free_5G (Security: OPEN)',
      'Captive Prompt: Installed NetCert_Helper.mobileconfig',
      'Trusted Venue SSID on Cafe Counter: NovaCafe_Official_WPA2',
    ],
    clues: [
      { id: 'c5', label: 'Evil Twin Open Hotspot (NovaCafe_Free_5G)', evidenceSummary: 'Unencrypted spoofed network matching cafe name' },
      { id: 'c6', label: 'Malicious Root Profile (NetCert_Helper)', evidenceSummary: 'Allows attacker HTTPS interception' },
    ],
    decisionPrompt: 'How should the detective remediate the network compromise?',
    options: [
      {
        id: 'o1',
        label: 'Delete NetCert_Helper profile, forget NovaCafe_Free_5G, disable Auto-Join, and use Hotspot/WPA2',
        isCorrect: true,
      },
      {
        id: 'o2',
        label: 'Keep NetCert_Helper installed so future cafe portals load automatically',
        isCorrect: false,
      },
    ],
    concept: 'Detecting Evil Twin Wi-Fi and removing rogue root certificates',
    explanationCorrect:
      'Removing the unauthorized certificate profile restores TLS trust, and forgetting the Evil Twin blocks silent reconnection.',
    explanationWrong:
      'Leaving an unknown certificate profile installed allows ongoing HTTPS interception on that device.',
    principle: 'Remove untrusted configuration profiles immediately and disable Auto-Join on open networks.',
    saferAlternative: 'Verify official venue WPA2 SSIDs or use personal cellular hotspots.',
  },
  {
    id: 'det-4',
    stageNum: 4,
    domain: 'Social Media OSINT Leak',
    title: 'Stage 4: Overshared Desk Photo Investigation',
    narrative:
      'Investigators check Maya public PulseNet feed and find a post made yesterday morning: "First week at NovaTech!" with an unfiltered photo of her workspace.',
    artifactHeader: 'Public Post Metadata & Photo Inspection',
    artifactLines: [
      'Visible in Photo: Employee ID Badge #4419 + Desk sticky note with guest Wi-Fi key',
      'Caption: "Celebrating with my golden retriever Milo! #NovaTechHQ"',
      'Location Tag: Exact HQ Building Floor 4',
    ],
    clues: [
      { id: 'c7', label: 'Exposed Employee Badge & Sticky Note Key', evidenceSummary: 'Physical credentials visible in public photo' },
      { id: 'c8', label: 'Security Question Hint & Exact Geo-Tag', evidenceSummary: 'Pet name Milo + building location published' },
    ],
    decisionPrompt: 'What should Maya do regarding the public social post and profile settings?',
    options: [
      {
        id: 'o1',
        label: 'Delete the photo immediately, rotate the exposed guest Wi-Fi key, disable geo-tags, and lock profile visibility',
        isCorrect: true,
      },
      {
        id: 'o2',
        label: 'Leave the post online since it only shows a harmless badge and pet name',
        isCorrect: false,
      },
    ],
    concept: 'Preventing OSINT leaks via workplace photos and profile privacy',
    explanationCorrect:
      'Attackers mine social posts for badge designs, sticky-note passwords, pet names for password recovery, and exact locations.',
    explanationWrong:
      'Badges, handwritten notes, and personal trivia in public photos directly help attackers conduct social engineering.',
    principle: 'Keep workplace badges, internal notes, and personal recovery clues off social media.',
    saferAlternative: 'Enable tag review, disable location pins, and keep personal accounts restricted.',
  },
  {
    id: 'det-5',
    stageNum: 5,
    domain: 'Lost Device Containment',
    title: 'Stage 5: Missing Companion Tablet Containment',
    narrative:
      'Final twist: Maya realizes her company test tablet is also missing from the cafe table where the breach started. Close out the incident cleanly.',
    artifactHeader: 'Endpoint Management Status (NovaTab-09)',
    artifactLines: [
      'Last Sync: 18 minutes ago | Battery: 64%',
      'Status: Signed into corporate chat and cloud mail',
      'Asset Tag / Serial: NT-882910-SIM',
    ],
    clues: [
      { id: 'c9', label: 'Active Corporate Sessions on Missing Hardware', evidenceSummary: 'Needs immediate Lost Mode and IT wipe/revocation' },
    ],
    decisionPrompt: 'Select the proper final incident closure actions:',
    options: [
      {
        id: 'o1',
        label: 'Trigger remote Lost Mode/Wipe via IT portal, revoke device tokens, file official asset loss report, and compile final report',
        isCorrect: true,
      },
      {
        id: 'o2',
        label: 'Post the tablet serial number on social media and walk around the neighborhood looking for Wi-Fi signals',
        isCorrect: false,
      },
    ],
    concept: 'Coordinated device lock, token revocation, and formal incident reporting',
    explanationCorrect:
      'Remote lock/wipe, token revocation, and formal reporting close the final attack vector safely without risking personal safety.',
    explanationWrong:
      'Posting asset details publicly or searching alone delays remote containment.',
    principle: 'Coordinate remote device containment with IT/authorities and avoid solo confrontation.',
    saferAlternative: 'Execute remote wipe/lock and document all forensic findings.',
  },
];

export function CyberDetectiveGame({ onHudUpdate, onFinish }: GameModuleProps) {
  const [stageIdx, setStageIdx] = useState(0);
  const [collectedClues, setCollectedClues] = useState<string[]>([]);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [bonusTotal, setBonusTotal] = useState(0);
  const [answers, setAnswers] = useState<AnswerRecord[]>([]);
  const [feedback, setFeedback] = useState<FeedbackBannerData | null>(null);
  const [showCaseReport, setShowCaseReport] = useState(false);

  const startedAtRef = useRef(Date.now());
  const stage = CASE_STAGES[stageIdx];

  useEffect(() => {
    onHudUpdate({
      currentStep: stageIdx + 1,
      totalSteps: CASE_STAGES.length,
      score,
      maxScore: CASE_STAGES.length * 130,
      remainingSeconds: null,
    });
  }, [stageIdx, score, onHudUpdate]);

  const pinClue = (clueId: string) => {
    if (feedback) return;
    setCollectedClues((prev) => (prev.includes(clueId) ? prev : [...prev, clueId]));
  };

  const stageCluesCollected = stage.clues.filter((c) => collectedClues.includes(c.id)).length;

  const handleStageSubmit = () => {
    if (feedback || !selectedOption) return;
    const picked = stage.options.find((o) => o.id === selectedOption)!;
    const clueBonus = stageCluesCollected === stage.clues.length ? 30 : stageCluesCollected * 10;
    const pts = (picked.isCorrect ? 100 : 0) + clueBonus;

    setScore((s) => s + pts);
    setBonusTotal((b) => b + clueBonus);

    const record: AnswerRecord = {
      challengeId: stage.id,
      challengeTitle: stage.title,
      correct: picked.isCorrect,
      pointsEarned: pts,
      xpEarned: picked.isCorrect ? 25 : 0,
      userChoiceSummary: `${picked.label} (Pinned ${stageCluesCollected}/${stage.clues.length} clues)`,
      expectedSummary: stage.options.find((o) => o.isCorrect)!.label,
      concept: stage.concept,
    };
    setAnswers((prev) => [...prev, record]);

    setFeedback({
      correct: picked.isCorrect,
      title: picked.isCorrect
        ? `Stage ${stage.stageNum} Resolved (+${pts} pts)`
        : `Stage ${stage.stageNum} Analysis Corrected`,
      explanation: picked.isCorrect ? stage.explanationCorrect : stage.explanationWrong,
      principle: stage.principle,
      saferAlternative: stage.saferAlternative,
      pointsDelta: pts,
    });
  };

  const handleContinue = () => {
    if (stageIdx + 1 >= CASE_STAGES.length) {
      setShowCaseReport(true);
      return;
    }
    setStageIdx((i) => i + 1);
    setSelectedOption(null);
    setFeedback(null);
  };

  const handleCompleteCase = () => {
    const correctCount = answers.filter((a) => a.correct).length;
    const incorrectCount = answers.length - correctCount;
    const accuracy = Math.round((correctCount / CASE_STAGES.length) * 100);
    const conceptsLearned = Array.from(new Set(answers.map((a) => a.concept)));
    const areasToImprove = Array.from(
      new Set(answers.filter((a) => !a.correct).map((a) => `Review: ${a.concept}`)),
    );

    onFinish({
      score,
      maxScore: CASE_STAGES.length * 130,
      accuracy,
      correctCount,
      incorrectCount,
      bonusPoints: bonusTotal,
      durationSeconds: Math.max(10, Math.round((Date.now() - startedAtRef.current) / 1000)),
      conceptsLearned,
      areasToImprove,
      answers,
    });
  };

  if (showCaseReport) {
    const threatsIdentified = answers.length;
    const mistakesAvoided = answers.filter((a) => a.correct).length;
    return (
      <div key="case-report" className="spatial-stage rounded-md p-6 sm:p-8 max-w-4xl mx-auto space-y-6 animate-pop-in">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <ClipboardCheck className="w-7 h-7 text-emerald-400" />
            <div>
              <div className="text-xs font-mono-tech uppercase tracking-wider text-emerald-400">
                CASE #409: Operation Signal Breach
              </div>
              <h2 className="font-display text-2xl font-bold text-slate-50">
                Final Investigation Report
              </h2>
            </div>
          </div>
          <span className="px-3 py-1 rounded bg-cyan-500/15 border border-cyan-500/35 font-mono-tech text-xs text-cyan-200">
            Clues Logged: {collectedClues.length}/9
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-4 rounded-md bg-slate-900/85 border border-slate-800">
            <div className="text-[11px] font-mono-tech text-slate-400">THREATS IDENTIFIED</div>
            <div className="font-display text-2xl font-bold text-cyan-300 mt-1">
              {threatsIdentified} Vectors
            </div>
          </div>
          <div className="p-4 rounded-md bg-slate-900/85 border border-slate-800">
            <div className="text-[11px] font-mono-tech text-slate-400">CORRECT CONTAINMENTS</div>
            <div className="font-display text-2xl font-bold text-emerald-300 mt-1">
              {mistakesAvoided} / {CASE_STAGES.length}
            </div>
          </div>
          <div className="p-4 rounded-md bg-slate-900/85 border border-slate-800">
            <div className="text-[11px] font-mono-tech text-slate-400">CASE SCORE</div>
            <div className="font-display text-2xl font-bold text-slate-100 mt-1">{score} pts</div>
          </div>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-mono-tech uppercase tracking-wider text-slate-400">
            Stage-by-Stage Decisions & Concepts Learned
          </div>
          {answers.map((ans) => (
            <div
              key={ans.challengeId}
              className="p-3.5 rounded-md bg-slate-900/75 border border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs"
            >
              <div>
                <div className="font-semibold text-slate-100">{ans.challengeTitle}</div>
                <div className="text-slate-400 mt-0.5">Concept: {ans.concept}</div>
              </div>
              <span
                className={`px-2 py-0.5 rounded font-mono-tech ${
                  ans.correct
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/35'
                    : 'bg-amber-500/15 text-amber-300 border border-amber-500/35'
                }`}
              >
                {ans.correct ? 'CONTAINED' : 'REVIEWED'}
              </span>
            </div>
          ))}
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleCompleteCase}
            className="btn-primary px-6 py-2.5 text-sm cursor-pointer"
          >
            Submit Final Report & Claim Rewards
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Main Forensic Case Viewport */}
      <div key={stage.stageNum} className="lg:col-span-8 qa-stage-console rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2 text-xs font-mono-tech uppercase tracking-wider text-emerald-300">
            <FileSearch className="w-4 h-4 animate-beacon" />
            <span>
              CASE #409 | {stage.domain}
            </span>
          </div>
          <span className="text-xs font-mono-tech text-slate-400">
            Stage {stage.stageNum} of {CASE_STAGES.length}
          </span>
        </div>

        <div>
          <DetectiveBreachMap currentStage={stage.stageNum} />
          <div className="font-display text-base font-bold text-slate-200 mt-4">{stage.title}</div>
          <p className="text-sm text-slate-300 mt-1 leading-relaxed">{stage.narrative}</p>
        </div>

        {/* Evidence Artifact */}
        <div className="rounded-xl bg-slate-950/90 border border-slate-800 overflow-hidden">
          <div className="px-3.5 py-2 bg-slate-900 border-b border-slate-800 text-xs font-mono-tech text-cyan-300">
            {stage.artifactHeader}
          </div>
          <div className="p-4 space-y-1.5 font-mono-tech text-xs text-slate-200">
            {stage.artifactLines.map((line) => (
              <div key={line}>{line}</div>
            ))}
          </div>
        </div>

        {/* Interactive Clue Pinning */}
        <div className="space-y-2">
          <div className="text-xs font-mono-tech uppercase tracking-wider text-amber-300">
            Step 1: Pin Forensic Clues to Evidence Locker (+bonus pts)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {stage.clues.map((clue, clueIdx) => {
              const pinned = collectedClues.includes(clue.id);
              return (
                <button
                  key={clue.id}
                  type="button"
                  disabled={Boolean(feedback)}
                  aria-pressed={pinned}
                  onClick={() => pinClue(clue.id)}
                  className={`arcade-stagger stagger-${Math.min(6, clueIdx + 1)} p-3 rounded-xl border text-left text-xs transition-all duration-150 ${
                    pinned
                      ? 'bg-gradient-to-r from-emerald-500/22 via-teal-500/15 to-cyan-500/18 border-emerald-400 text-emerald-100 shadow-[0_0_16px_-4px_rgba(52,211,153,0.45)]'
                      : 'bg-gradient-to-r from-amber-500/14 via-slate-900/90 to-pink-500/12 border-amber-400/45 text-slate-100 hover:border-cyan-400 hover:-translate-y-0.5'
                  } ${feedback ? 'cursor-default opacity-85' : 'cursor-pointer'}`}
                >
                  <div className="font-semibold">{clue.label}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    {pinned ? 'Pinned to Evidence Locker' : 'Click to inspect & pin'}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 2: Question & Decision */}
        <div className="space-y-4 pt-2 border-t border-slate-800">
          <QuestionSpotlightPanel
            stepLabel={`Step 2: Investigation Decision (Stage ${stage.stageNum} of ${CASE_STAGES.length})`}
            categoryTag={stage.domain}
            question={stage.decisionPrompt}
          />

          <AnswerOptionGrid
            options={stage.options}
            selectedId={selectedOption}
            revealed={Boolean(feedback)}
            onSelect={setSelectedOption}
            groupLabel={stage.decisionPrompt}
          />

          {!feedback ? (
            <div className="flex justify-end pt-1">
              <button
                type="button"
                disabled={!selectedOption}
                onClick={handleStageSubmit}
                className="btn-primary px-6 py-3 text-sm cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              >
                Log Stage Resolution
              </button>
            </div>
          ) : (
            <div className="pt-2 border-t border-slate-800">
              <GameFeedbackCard
                feedback={feedback}
                principleLabel="Investigation Takeaway"
                alternativeLabel="Containment Practice"
                nextLabel={
                  stageIdx + 1 >= CASE_STAGES.length
                    ? 'Generate Final Investigation Report'
                    : 'Reveal Next Investigation Stage'
                }
                onNext={handleContinue}
                fullWidthButton={false}
              />
            </div>
          )}
        </div>
      </div>

      {/* Persistent Evidence Locker Sidebar */}
      <div className="lg:col-span-4 spatial-panel rounded-md p-5 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2 text-xs font-mono-tech uppercase tracking-wider text-cyan-400">
            <FolderOpen className="w-4 h-4" />
            <span>Evidence Locker</span>
          </div>
          <span className="text-xs font-mono-tech text-slate-400">
            {collectedClues.length} Pinned
          </span>
        </div>

        {collectedClues.length === 0 ? (
          <p className="text-xs text-slate-400 leading-relaxed">
            Inspect the forensic artifacts in each stage and click clues to pin them here for
            cross-referencing and bonus score.
          </p>
        ) : (
          <div className="space-y-2">
            {CASE_STAGES.flatMap((s) => s.clues)
              .filter((c) => collectedClues.includes(c.id))
              .map((clue) => (
                <div
                  key={clue.id}
                  className="p-3 rounded-md bg-slate-900/85 border border-emerald-500/30 text-xs animate-pop-in"
                >
                  <div className="font-semibold text-emerald-300">{clue.label}</div>
                  <div className="text-slate-400 mt-0.5">{clue.evidenceSummary}</div>
                </div>
              ))}
          </div>
        )}
      </div>
    </div>
  );
}
