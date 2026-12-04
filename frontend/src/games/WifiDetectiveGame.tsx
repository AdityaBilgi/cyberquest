import { useEffect, useRef, useState } from 'react';
import {
  Lock,
  Radio,
  Smartphone,
  Unlock,
  Wifi,
} from 'lucide-react';
import type { AnswerRecord } from '@shared/types';
import type { FeedbackBannerData, GameModuleProps } from './types';
import { GameFeedbackCard } from '@/components/GameFeedbackCard';
import { WifiVenueRadarMap } from '@/components/GameArtwork';
import { AnswerOptionGrid, QuestionSpotlightPanel } from '@/components/QuestionAnswerUI';

interface WifiNetwork {
  id: string;
  ssid: string;
  security: 'OPEN' | 'WEP' | 'WPA2' | 'WPA3';
  signal: number;
  note: string;
}

interface WifiScenario {
  id: string;
  venue: string;
  mode: 'scanner' | 'portal' | 'os-settings';
  title: string;
  situation: string;
  networks?: WifiNetwork[];
  portalPreview?: {
    url: string;
    heading: string;
    requestedFields: string;
  };
  actions: Array<{
    id: string;
    label: string;
    detail: string;
    isCorrect: boolean;
    riskScoreLabel: string;
  }>;
  concept: string;
  explanationCorrect: string;
  explanationWrong: string;
  principle: string;
  saferAlternative: string;
}

const WIFI_SCENARIOS: WifiScenario[] = [
  {
    id: 'wifi-1',
    venue: 'Metro Airport Departure Terminal B',
    mode: 'scanner',
    title: 'Spot the Legitimate Airport Network',
    situation:
      'You are waiting at Gate B12 and see four nearby Wi-Fi networks. The airport information desk displays a sign reading: Official Wi-Fi: MetroAir_Guest_WPA2.',
    networks: [
      { id: 'n1', ssid: 'Free_Airport_WiFi_5G', security: 'OPEN', signal: 96, note: 'Unverified open hotspot broadcasting strong signal near gate' },
      { id: 'n2', ssid: 'MetroAir_Guest_WPA2', security: 'WPA2', signal: 82, note: 'Matches official airport terminal notice board' },
      { id: 'n3', ssid: 'Airport_VIP_Lounge_Free', security: 'WEP', signal: 88, note: 'Legacy broken encryption, unknown owner' },
      { id: 'n4', ssid: 'Free_GateB12_Direct', security: 'OPEN', signal: 92, note: 'Unencrypted ad-hoc hotspot' },
    ],
    actions: [
      {
        id: 'a1',
        label: 'Connect to Free_Airport_WiFi_5G (Strongest Signal)',
        detail: 'Unencrypted OPEN network with no venue verification',
        isCorrect: false,
        riskScoreLabel: 'High Risk',
      },
      {
        id: 'a2',
        label: 'Connect to MetroAir_Guest_WPA2 (Verified at Information Desk)',
        detail: 'Encrypted WPA2 network matching official venue signage',
        isCorrect: true,
        riskScoreLabel: 'Low Risk',
      },
      {
        id: 'a3',
        label: 'Connect to Airport_VIP_Lounge_Free (WEP)',
        detail: 'Outdated WEP protocol easily decrypted within seconds',
        isCorrect: false,
        riskScoreLabel: 'High Risk',
      },
    ],
    concept: 'Verifying legitimate SSIDs and avoiding Evil Twin hotspots',
    explanationCorrect:
      'Evil Twin attackers broadcast stronger open hotspots with tempting names like Free_Airport_WiFi_5G. Always confirm the official encrypted SSID from venue staff or signage.',
    explanationWrong:
      'Signal strength or having the venue name in the SSID does not mean a network is real. Open or WEP hotspots allow attackers to intercept unencrypted traffic.',
    principle:
      'Verify official public Wi-Fi names directly with the venue and prefer encrypted networks over OPEN hotspots.',
    saferAlternative:
      'Use the verified venue network or your own personal mobile hotspot.',
  },
  {
    id: 'wifi-2',
    venue: 'Roast & Code Neighborhood Cafe',
    mode: 'portal',
    title: 'Suspicious Captive Login Portal',
    situation:
      'After tapping a cafe network, a pop-up portal opens asking for your personal email password to activate free high-speed access.',
    portalPreview: {
      url: 'http://192.168.44.1/signin-email-verify.sim',
      heading: 'Roast & Code Free Wi-Fi: Sign in with Gmail or Outlook Password',
      requestedFields: 'Email Address + Email Account Password',
    },
    actions: [
      {
        id: 'a1',
        label: 'Enter your personal email and password to unlock Wi-Fi',
        detail: 'Transmits your real email login directly to an unverified portal server',
        isCorrect: false,
        riskScoreLabel: 'Critical Risk',
      },
      {
        id: 'a2',
        label: 'Disconnect immediately and switch to your personal Mobile Hotspot',
        detail: 'Refuses credential harvesting and isolates your connection',
        isCorrect: true,
        riskScoreLabel: 'Safe Choice',
      },
      {
        id: 'a3',
        label: 'Enter a secondary account password instead',
        detail: 'Still exposes active credentials to a rogue access point',
        isCorrect: false,
        riskScoreLabel: 'High Risk',
      },
    ],
    concept: 'Fake captive portal credential traps',
    explanationCorrect:
      'Legitimate cafe captive portals ask for a voucher code or terms agreement, never your external Gmail, Outlook, or social media passwords.',
    explanationWrong:
      'Any Wi-Fi portal asking for an external email or social account password over HTTP is harvesting credentials.',
    principle:
      'Never type real account passwords into an unknown Wi-Fi captive portal.',
    saferAlternative:
      'Disconnect, forget the network, and use cellular data or a personal hotspot.',
  },
  {
    id: 'wifi-3',
    venue: 'Harbor Shopping Mall Food Court',
    mode: 'scanner',
    title: 'Sensitive Banking Over Public Wi-Fi',
    situation:
      'You are browsing on Mall_Public_Guest Wi-Fi and need to transfer money from your banking app and check tax records.',
    networks: [
      { id: 'n1', ssid: 'Mall_Public_Guest', security: 'OPEN', signal: 78, note: 'Currently connected shared food-court Wi-Fi' },
      { id: 'n2', ssid: 'Personal Mobile Hotspot (Your Phone)', security: 'WPA3', signal: 100, note: 'Private cellular tether controlled by you' },
    ],
    actions: [
      {
        id: 'a1',
        label: 'Complete the bank transfer directly on Mall_Public_Guest',
        detail: 'Shared unencrypted public router exposes session metadata',
        isCorrect: false,
        riskScoreLabel: 'Risky',
      },
      {
        id: 'a2',
        label: 'Disconnect from public Wi-Fi and use your Personal Mobile Hotspot',
        detail: 'Routes sensitive financial traffic over your private encrypted cellular connection',
        isCorrect: true,
        riskScoreLabel: 'Safe Choice',
      },
    ],
    concept: 'Isolating sensitive transactions from shared networks',
    explanationCorrect:
      'Using your own cellular connection or personal hotspot eliminates shared-router risks when accessing banking, health, or payment accounts.',
    explanationWrong:
      'Public open Wi-Fi routers can be monitored by anyone sharing the network or spoofed via ARP poisoning.',
    principle:
      'Reserve public Wi-Fi for casual browsing; switch to mobile data or a trusted VPN for sensitive accounts.',
    saferAlternative:
      'Turn off Wi-Fi temporarily and perform banking over cellular data or a personal hotspot.',
  },
  {
    id: 'wifi-4',
    venue: 'Central Railway Concourse',
    mode: 'portal',
    title: 'Malicious Certificate Installation Prompt',
    situation:
      'The railway network interrupts your browser with a prompt claiming you must install a Root Security Certificate to continue browsing.',
    portalPreview: {
      url: 'http://rail-connect.local/install-profile',
      heading: 'Install RailNet_Root_CA.cert to Unlock Internet Access',
      requestedFields: 'System Root Trust Certificate Permission',
    },
    actions: [
      {
        id: 'a1',
        label: 'Download and install the Root CA certificate profile',
        detail: 'Allows the network operator to intercept and decrypt your HTTPS traffic',
        isCorrect: false,
        riskScoreLabel: 'Critical Risk',
      },
      {
        id: 'a2',
        label: 'Decline installation, disconnect, and forget the network',
        detail: 'Protects HTTPS encryption integrity across all apps',
        isCorrect: true,
        riskScoreLabel: 'Safe Choice',
      },
    ],
    concept: 'Protecting HTTPS trust from rogue root certificates',
    explanationCorrect:
      'Installing an unknown root certificate lets an attacker issue fake SSL certificates for any website and silently decrypt your HTTPS sessions.',
    explanationWrong:
      'Public Wi-Fi never needs to install root certificates or helper apps on your personal phone or laptop.',
    principle:
      'Never install unfamiliar certificates or configuration profiles requested by a public network.',
    saferAlternative:
      'Cancel the prompt immediately, forget the Wi-Fi network, and rely on mobile data.',
  },
  {
    id: 'wifi-5',
    venue: 'Device Wireless Guard Configuration',
    mode: 'os-settings',
    title: 'Harden Automatic Connection Settings',
    situation:
      'Your laptop and phone often travel through cafes and airports. Review the wireless configuration toggles below and choose the safest policy.',
    actions: [
      {
        id: 'a1',
        label: 'Enable Auto-Join for all Open Wi-Fi networks for convenience',
        detail: 'Device automatically connects silently to rogue Evil Twin networks nearby',
        isCorrect: false,
        riskScoreLabel: 'High Risk',
      },
      {
        id: 'a2',
        label: 'Disable Auto-Join Open Networks, enable Private MAC Address, and turn off Public File Sharing',
        detail: 'Prevents silent background connections and nearby device tracking',
        isCorrect: true,
        riskScoreLabel: 'Hardened',
      },
    ],
    concept: 'Disabling auto-join and public sharing exposure',
    explanationCorrect:
      'Disabling auto-join stops your device from automatically associating with malicious hotspots carrying common names like FreeWiFi.',
    explanationWrong:
      'When auto-join is enabled, an attacker nearby can imitate a network name your phone remembers and connect your device silently.',
    principle:
      'Disable automatic connection to open networks and keep AirDrop/Nearby Share restricted in public spaces.',
    saferAlternative:
      'Set Wi-Fi to Ask Before Joining and turn off public file discovery when traveling.',
  },
  {
    id: 'wifi-6',
    venue: 'City Public Transit Lounge',
    mode: 'portal',
    title: 'Unencrypted Login Warning',
    situation:
      'On public Wi-Fi, you load a local transit pass reload page and your browser shows a Not Secure HTTP warning on the payment form.',
    portalPreview: {
      url: 'http://transit-pass-reload.sim/checkout (No HTTPS)',
      heading: 'Browser Alert: Connection to this site is not private',
      requestedFields: 'Card Number & Account Password over plain HTTP',
    },
    actions: [
      {
        id: 'a1',
        label: 'Ignore the Not Secure warning and submit card details anyway',
        detail: 'Data travels in plaintext across the shared wireless environment',
        isCorrect: false,
        riskScoreLabel: 'Critical Risk',
      },
      {
        id: 'a2',
        label: 'Stop immediately, verify the official HTTPS site over mobile data',
        detail: 'Ensures end-to-end TLS encryption on a trusted network',
        isCorrect: true,
        riskScoreLabel: 'Safe Choice',
      },
    ],
    concept: 'Respecting HTTPS encryption warnings on public networks',
    explanationCorrect:
      'On public Wi-Fi, submitting passwords or payment details over unencrypted HTTP exposes them directly to network sniffers or tampered captive proxies.',
    explanationWrong:
      'Plain HTTP sends form entries unencrypted and can indicate an active traffic interception attack on public Wi-Fi.',
    principle:
      'Never submit credentials or payment details on a page without valid HTTPS encryption.',
    saferAlternative:
      'Close the HTTP tab and switch to the official HTTPS app or site using cellular data.',
  },
];

export function WifiDetectiveGame({ difficulty, onHudUpdate, onFinish }: GameModuleProps) {
  const [index, setIndex] = useState(0);
  const [selectedActionId, setSelectedActionId] = useState<string | null>(null);
  const [autoJoinOff, setAutoJoinOff] = useState(false);
  const [privateMacOn, setPrivateMacOn] = useState(false);
  const [sharingOff, setSharingOff] = useState(false);

  const [score, setScore] = useState(0);
  const [answers, setAnswers] = useState<AnswerRecord[]>([]);
  const [feedback, setFeedback] = useState<FeedbackBannerData | null>(null);

  const startedAtRef = useRef(Date.now());
  const scenario = WIFI_SCENARIOS[index];

  useEffect(() => {
    onHudUpdate({
      currentStep: index + 1,
      totalSteps: WIFI_SCENARIOS.length,
      score,
      maxScore: WIFI_SCENARIOS.length * 100,
      remainingSeconds: null,
    });
  }, [index, score, onHudUpdate]);

  const handleConfirm = () => {
    if (feedback) return;

    let isCorrect = false;
    let choiceLabel = '';

    if (scenario.mode === 'os-settings' && selectedActionId === 'a2') {
      const togglesHardened = autoJoinOff && privateMacOn && sharingOff;
      isCorrect = togglesHardened || difficulty === 'Beginner';
      choiceLabel = togglesHardened
        ? 'Hardened policy + all 3 OS switches configured'
        : 'Selected hardened policy (missing one or more OS switch toggles)';
    } else {
      const picked = scenario.actions.find((a) => a.id === selectedActionId);
      if (!picked) return;
      isCorrect = picked.isCorrect;
      choiceLabel = picked.label;
    }

    const pts = isCorrect ? 100 : 0;
    setScore((s) => s + pts);

    const expected = scenario.actions.find((a) => a.isCorrect)!.label;
    const record: AnswerRecord = {
      challengeId: scenario.id,
      challengeTitle: scenario.title,
      correct: isCorrect,
      pointsEarned: pts,
      xpEarned: isCorrect ? 22 : 0,
      userChoiceSummary: choiceLabel,
      expectedSummary: expected,
      concept: scenario.concept,
    };
    setAnswers((prev) => [...prev, record]);

    setFeedback({
      correct: isCorrect,
      title: isCorrect ? 'Safe Connectivity Decision (+100 pts)' : 'Network Exposure Detected',
      explanation: isCorrect ? scenario.explanationCorrect : scenario.explanationWrong,
      principle: scenario.principle,
      saferAlternative: scenario.saferAlternative,
      pointsDelta: pts,
    });
  };

  const handleNext = () => {
    if (index + 1 >= WIFI_SCENARIOS.length) {
      const correctCount = answers.filter((a) => a.correct).length;
      const incorrectCount = answers.length - correctCount;
      const accuracy = Math.round((correctCount / WIFI_SCENARIOS.length) * 100);
      const conceptsLearned = Array.from(new Set(answers.map((a) => a.concept)));
      const areasToImprove = Array.from(
        new Set(answers.filter((a) => !a.correct).map((a) => `Review: ${a.concept}`)),
      );

      onFinish({
        score,
        maxScore: WIFI_SCENARIOS.length * 100,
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

    setIndex((i) => i + 1);
    setSelectedActionId(null);
    setFeedback(null);
  };

  return (
    <div key={scenario.id} className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Interactive Environment & Network Radar */}
      <div className="lg:col-span-6 spatial-stage rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2 text-xs font-mono-tech uppercase tracking-wider text-amber-300">
            <Radio className="w-4 h-4 animate-beacon" />
            <span>{scenario.venue}</span>
          </div>
          <span className="text-xs font-mono-tech text-slate-400">
            Telemetry Feed {index + 1}/{WIFI_SCENARIOS.length}
          </span>
        </div>

        {scenario.networks && (
          <div className="space-y-3 pt-2">
            <WifiVenueRadarMap venue={scenario.venue} networks={scenario.networks} />
            <div className="text-xs font-mono-tech uppercase tracking-wider text-cyan-400">
              Nearby Wireless Beacon Scan
            </div>
            {scenario.networks.map((net) => {
              const isOpen = net.security === 'OPEN' || net.security === 'WEP';
              return (
                <div
                  key={net.id}
                  className="p-3 rounded-md bg-slate-900/85 border border-slate-800 flex items-start justify-between gap-3"
                >
                  <div className="flex items-start gap-2.5">
                    {net.ssid.includes('Hotspot') ? (
                      <Smartphone className="w-4 h-4 text-emerald-400 mt-0.5" />
                    ) : (
                      <Wifi className={`w-4 h-4 mt-0.5 ${isOpen ? 'text-amber-400 animate-beacon' : 'text-cyan-400'}`} />
                    )}
                    <div>
                      <div className="font-mono-tech text-xs font-semibold text-slate-100">
                        {net.ssid}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{net.note}</div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono-tech border ${
                        isOpen
                          ? 'bg-amber-500/15 border-amber-500/35 text-amber-300'
                          : 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                      }`}
                    >
                      {isOpen ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                      {net.security}
                    </span>
                    <div className="text-[10px] font-mono-tech text-slate-500 mt-1">
                      Signal {net.signal}%
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {scenario.portalPreview && (
          <div className="rounded-md border border-amber-500/35 bg-slate-950/90 overflow-hidden">
            <div className="px-3 py-2 bg-slate-900 border-b border-slate-800 text-[11px] font-mono-tech text-amber-300 truncate">
              Simulated Browser Prompt: {scenario.portalPreview.url}
            </div>
            <div className="p-4 space-y-2">
              <div className="text-sm font-semibold text-slate-100">
                {scenario.portalPreview.heading}
              </div>
              <div className="text-xs text-slate-400">
                Requested Input: <span className="text-amber-200">{scenario.portalPreview.requestedFields}</span>
              </div>
            </div>
          </div>
        )}

        {scenario.mode === 'os-settings' && (
          <div className="p-4 rounded-md bg-slate-900/90 border border-slate-800 space-y-3">
            <div className="text-xs font-mono-tech uppercase tracking-wider text-cyan-400">
              Interactive Device Wireless Guard
            </div>
            {[
              {
                label: 'Block Auto-Join on Open Public Networks',
                value: autoJoinOff,
                toggle: () => setAutoJoinOff((v) => !v),
              },
              {
                label: 'Enable Private Wi-Fi Address (MAC Randomization)',
                value: privateMacOn,
                toggle: () => setPrivateMacOn((v) => !v),
              },
              {
                label: 'Restrict Nearby File Sharing (Contacts Only / Off)',
                value: sharingOff,
                toggle: () => setSharingOff((v) => !v),
              },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                disabled={Boolean(feedback)}
                onClick={item.toggle}
                className="w-full px-3 py-2.5 rounded-md bg-slate-950/80 border border-slate-800 flex items-center justify-between text-xs cursor-pointer"
              >
                <span className="text-slate-200">{item.label}</span>
                <span
                  className={`px-2 py-0.5 rounded font-mono-tech font-semibold ${
                    item.value
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : 'bg-slate-800 text-slate-400 border border-slate-700'
                  }`}
                >
                  {item.value ? 'SECURE ON' : 'OFF'}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Decision & Feedback Console */}
      <div className="lg:col-span-6 qa-stage-console rounded-2xl p-5 sm:p-6 flex flex-col justify-between space-y-5">
        <QuestionSpotlightPanel
          stepLabel={`Location ${index + 1} of ${WIFI_SCENARIOS.length}`}
          categoryTag={scenario.venue}
          question={scenario.title}
          contextText={scenario.situation}
        />

        <div className="space-y-3">
          <div className="text-xs font-mono-tech uppercase tracking-wider text-cyan-300">
            Choose Your Network Action
          </div>
          <AnswerOptionGrid
            options={scenario.actions}
            selectedId={selectedActionId}
            revealed={Boolean(feedback)}
            onSelect={setSelectedActionId}
            groupLabel={scenario.title}
            overrideOutcomeCorrect={feedback ? feedback.correct : null}
          />
        </div>

        {!feedback ? (
          <button
            type="button"
            disabled={!selectedActionId}
            onClick={handleConfirm}
            className="btn-primary w-full py-3 text-sm cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          >
            Execute Network Decision
          </button>
        ) : (
          <GameFeedbackCard
            feedback={feedback}
            principleLabel="Network Principle"
            alternativeLabel="Safer Alternative"
            nextLabel={index + 1 >= WIFI_SCENARIOS.length ? 'View Final Results' : 'Next Location'}
            onNext={handleNext}
          />
        )}
      </div>
    </div>
  );
}
