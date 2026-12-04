import type { GameId } from '@shared/types';

export function SafetyGaugeRing({
  value,
  label,
  size = 92,
  accent = 'cyan',
}: {
  value: number;
  label: string;
  size?: number;
  accent?: 'cyan' | 'emerald' | 'amber';
}) {
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, value));
  const offset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    accent === 'emerald' ? '#34d399' : accent === 'amber' ? '#fbbf24' : '#22d3ee';

  return (
    <div className="inline-flex flex-col items-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg viewBox="0 0 88 88" className="w-full h-full -rotate-90" aria-hidden="true">
          <circle cx="44" cy="44" r={radius} fill="none" stroke="#1e293b" strokeWidth="7" />
          <circle
            cx="44"
            cy="44"
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth="7"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="butt"
            className="transition-all duration-500"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display font-bold text-lg text-slate-50 leading-none">
            {clamped}%
          </span>
          <span className="text-[9px] font-mono-tech uppercase tracking-wider text-slate-300 mt-1">
            {label}
          </span>
        </div>
      </div>
    </div>
  );
}

export function VictoryConfettiBurst() {
  return (
    <svg
      viewBox="0 0 600 90"
      className="w-full h-16 pointer-events-none select-none"
      aria-hidden="true"
    >
      <polygon points="48,18 52,27 62,28 54,34 56,44 48,39 40,44 42,34 34,28 44,27" fill="#FACC15" className="animate-beacon" />
      <rect x="115" y="24" width="12" height="12" rx="2" fill="#22D3EE" transform="rotate(20 121 30)" className="animate-float" />
      <polygon points="188,16 198,34 178,34" fill="#34D399" className="animate-beacon" />
      <circle cx="255" cy="28" r="6" fill="#FB923C" className="animate-float" />
      <polygon points="330,14 334,23 344,24 336,30 338,40 330,35 322,40 324,30 316,24 326,23" fill="#34D399" className="animate-beacon" />
      <rect x="405" y="20" width="13" height="13" rx="2" fill="#FACC15" transform="rotate(-18 411 26)" className="animate-float" />
      <polygon points="482,18 492,36 472,36" fill="#22D3EE" className="animate-beacon" />
      <circle cx="545" cy="30" r="7" fill="#FB7185" className="animate-float" />
    </svg>
  );
}

export function GameCoverArt({
  gameId,
  className = 'w-full h-36',
}: {
  gameId: GameId;
  className?: string;
}) {
  switch (gameId) {
    case 'scam-spotter':
      return (
        <svg
          viewBox="0 0 400 180"
          fill="none"
          className={className}
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="bgScam" x1="0" y1="0" x2="400" y2="180" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#091C34" />
              <stop offset="100%" stopColor="#0E2F44" />
            </linearGradient>
          </defs>
          <rect width="400" height="180" fill="url(#bgScam)" />
          <path d="M0 45H400M0 90H400M0 135H400M80 0V180M160 0V180M240 0V180M320 0V180" stroke="#38BDF8" strokeOpacity="0.1" />
          {/* Playful Radar Dish */}
          <g className="animate-hud-spin">
            <circle cx="108" cy="92" r="56" stroke="#22D3EE" strokeOpacity="0.45" strokeDasharray="8 6" strokeWidth="2" />
            <line x1="108" y1="92" x2="148" y2="50" stroke="#38BDF8" strokeWidth="3" strokeLinecap="round" />
          </g>
          <circle cx="108" cy="92" r="32" fill="#0B253E" stroke="#34D399" strokeWidth="2" />
          <circle cx="108" cy="92" r="9" fill="#22D3EE" />
          {/* Zapping Data Stream */}
          <path d="M158 92H232" stroke="#FACC15" strokeWidth="3" className="animate-packet" />
          {/* Cartoon Phish Mail Card */}
          <g className="animate-float">
            <rect x="234" y="42" width="134" height="94" rx="8" fill="#132A4A" stroke="#38BDF8" strokeWidth="2.4" />
            <path d="M236 48L301 94L366 48" stroke="#22D3EE" strokeWidth="2.4" />
            <rect x="248" y="106" width="68" height="9" rx="2" fill="#34D399" fillOpacity="0.65" />
            <rect x="248" y="120" width="44" height="7" rx="2" fill="#FACC15" fillOpacity="0.7" />
          </g>
          {/* Alert Pop */}
          <g className="animate-beacon">
            <circle cx="352" cy="52" r="16" fill="#F97316" stroke="#FED7AA" strokeWidth="2.2" />
            <path d="M352 45V53M352 58V59" stroke="#FFF7ED" strokeWidth="2.8" strokeLinecap="round" />
          </g>
          <text x="18" y="24" fill="#67E8F9" fontSize="10" fontWeight="bold" fontFamily="monospace">SCAM RADAR // TRAP CATCHER</text>
        </svg>
      );

    case 'password-forge':
      return (
        <svg
          viewBox="0 0 400 180"
          fill="none"
          className={className}
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="bgPw" x1="0" y1="0" x2="400" y2="180" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#072222" />
              <stop offset="100%" stopColor="#0E3028" />
            </linearGradient>
          </defs>
          <rect width="400" height="180" fill="url(#bgPw)" />
          <path d="M0 45H400M0 90H400M0 135H400M100 0V180M200 0V180M300 0V180" stroke="#34D399" strokeOpacity="0.1" />
          {/* Spinning Emerald & Gold Vault */}
          <g className="animate-hud-spin">
            <circle cx="132" cy="92" r="60" stroke="#34D399" strokeOpacity="0.6" strokeWidth="3" strokeDasharray="16 8" />
          </g>
          <g className="animate-hud-spin-reverse">
            <circle cx="132" cy="92" r="42" stroke="#FACC15" strokeOpacity="0.75" strokeWidth="2.5" strokeDasharray="8 6" />
          </g>
          <rect x="112" y="74" width="40" height="36" rx="6" fill="#10B981" stroke="#A7F3D0" strokeWidth="2.2" />
          <circle cx="132" cy="92" r="7" fill="#FACC15" />
          {/* Bright Strength Meter Bars */}
          <rect x="224" y="42" width="146" height="96" rx="8" fill="#0B2229" stroke="#34D399" strokeWidth="2" />
          <rect x="240" y="102" width="15" height="24" rx="2" fill="#FB7185" />
          <rect x="262" y="88" width="15" height="38" rx="2" fill="#FB923C" />
          <rect x="284" y="72" width="15" height="54" rx="2" fill="#FACC15" />
          <rect x="306" y="58" width="15" height="68" rx="2" fill="#22D3EE" />
          <rect x="328" y="48" width="15" height="78" rx="2" fill="#34D399" />
          <text x="18" y="24" fill="#6EE7B7" fontSize="10" fontWeight="bold" fontFamily="monospace">PASSWORD FORGE // VAULT LAB</text>
        </svg>
      );

    case 'wifi-detective':
      return (
        <svg
          viewBox="0 0 400 180"
          fill="none"
          className={className}
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="bgWifi" x1="0" y1="0" x2="400" y2="180" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#161D36" />
              <stop offset="100%" stopColor="#112A3E" />
            </linearGradient>
          </defs>
          <rect width="400" height="180" fill="url(#bgWifi)" />
          <path d="M0 60H400M0 120H400M80 0V180M200 0V180M320 0V180" stroke="#FBBF24" strokeOpacity="0.1" />
          {/* Trap Orange Node */}
          <g className="animate-beacon">
            <circle cx="108" cy="94" r="46" stroke="#FB923C" strokeOpacity="0.5" strokeWidth="2" />
            <circle cx="108" cy="94" r="28" stroke="#FBBF24" strokeOpacity="0.8" strokeWidth="2" />
          </g>
          <rect x="92" y="80" width="32" height="28" rx="5" fill="#7C2D12" stroke="#FB923C" strokeWidth="2.2" />
          <text x="72" y="156" fill="#FDBA74" fontSize="9" fontWeight="bold" fontFamily="monospace">TRAP HOTSPOT</text>
          {/* Safe Emerald Node */}
          <circle cx="292" cy="92" r="46" stroke="#34D399" strokeOpacity="0.4" strokeWidth="2" />
          <circle cx="292" cy="92" r="28" stroke="#22D3EE" strokeOpacity="0.7" strokeWidth="2" />
          <rect x="275" y="77" width="34" height="30" rx="5" fill="#064E3B" stroke="#34D399" strokeWidth="2.4" />
          <path d="M285 92L290 97L300 86" stroke="#A7F3D0" strokeWidth="2.8" strokeLinecap="round" />
          <text x="252" y="156" fill="#6EE7B7" fontSize="9" fontWeight="bold" fontFamily="monospace">TRUSTED WPA2</text>
          <path d="M138 92H260" stroke="#22D3EE" strokeWidth="2.5" className="animate-packet" />
          <text x="18" y="24" fill="#FDE047" fontSize="10" fontWeight="bold" fontFamily="monospace">WI-FI DETECTIVE // SIGNAL MAP</text>
        </svg>
      );

    case 'privacy-protector':
      return (
        <svg
          viewBox="0 0 400 180"
          fill="none"
          className={className}
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="bgPriv" x1="0" y1="0" x2="400" y2="180" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#0C1F38" />
              <stop offset="100%" stopColor="#122B3E" />
            </linearGradient>
          </defs>
          <rect width="400" height="180" fill="url(#bgPriv)" />
          {/* Boarding Pass Graphic */}
          <g className="animate-float">
            <rect x="34" y="42" width="158" height="96" rx="7" fill="#162D4D" stroke="#38BDF8" strokeWidth="2" />
            <rect x="48" y="54" width="70" height="10" rx="2" fill="#22D3EE" />
            <rect x="48" y="72" width="96" height="7" rx="2" fill="#94A3B8" />
            <path d="M52 94V122M58 94V122M64 94V122M71 94V122M77 94V122M84 94V122M90 94V122M97 94V122M104 94V122" stroke="#FACC15" strokeWidth="2.6" />
          </g>
          {/* Animated Privacy Shield Eye */}
          <g className="animate-hud-spin">
            <circle cx="292" cy="90" r="50" stroke="#34D399" strokeDasharray="10 6" strokeWidth="2.4" />
          </g>
          <path
            d="M244 90C256 70 272 62 292 62C312 62 328 70 340 90C328 110 312 118 292 118C272 118 256 110 244 90Z"
            fill="#0D2842"
            stroke="#22D3EE"
            strokeWidth="2.4"
          />
          <circle cx="292" cy="90" r="11" fill="#10B981" stroke="#A7F3D0" strokeWidth="2" />
          <line x1="258" y1="124" x2="326" y2="56" stroke="#FB923C" strokeWidth="3" strokeLinecap="round" />
          <text x="18" y="24" fill="#67E8F9" fontSize="10" fontWeight="bold" fontFamily="monospace">PRIVACY PROTECTOR // SOCIAL LOCK</text>
        </svg>
      );

    case 'lost-device-mission':
      return (
        <svg
          viewBox="0 0 400 180"
          fill="none"
          className={className}
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="bgLost" x1="0" y1="0" x2="400" y2="180" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#1B1931" />
              <stop offset="100%" stopColor="#0F263B" />
            </linearGradient>
          </defs>
          <rect width="400" height="180" fill="url(#bgLost)" />
          <rect x="28" y="40" width="74" height="44" rx="3" fill="#162A45" stroke="#38BDF8" strokeOpacity="0.35" />
          <rect x="116" y="40" width="90" height="44" rx="3" fill="#162A45" stroke="#38BDF8" strokeOpacity="0.35" />
          <rect x="28" y="98" width="110" height="52" rx="3" fill="#162A45" stroke="#38BDF8" strokeOpacity="0.35" />
          <rect x="152" y="98" width="60" height="52" rx="3" fill="#162A45" stroke="#38BDF8" strokeOpacity="0.35" />
          <g className="animate-beacon">
            <circle cx="158" cy="70" r="24" stroke="#FB923C" strokeWidth="2.4" />
          </g>
          <circle cx="158" cy="70" r="7" fill="#FACC15" />
          <path d="M166 70H264" stroke="#22D3EE" strokeWidth="2.6" className="animate-packet" />
          <g className="animate-float">
            <rect x="268" y="34" width="78" height="118" rx="9" fill="#112A46" stroke="#38BDF8" strokeWidth="2.4" />
            <rect x="278" y="48" width="58" height="82" rx="3" fill="#081628" stroke="#22D3EE" strokeOpacity="0.4" />
            <rect x="296" y="73" width="22" height="22" rx="3" fill="#10B981" stroke="#A7F3D0" strokeWidth="2" />
            <path d="M301 73V66C301 62.7 303.7 60 307 60C310.3 60 313 62.7 313 66V73" stroke="#A7F3D0" strokeWidth="2.4" />
          </g>
          <text x="18" y="24" fill="#FDBA74" fontSize="10" fontWeight="bold" fontFamily="monospace">LOST DEVICE // REMOTE RESCUE</text>
        </svg>
      );

    case 'cyber-detective':
      return (
        <svg
          viewBox="0 0 400 180"
          fill="none"
          className={className}
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="bgDet" x1="0" y1="0" x2="400" y2="180" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#081D2B" />
              <stop offset="100%" stopColor="#122B2E" />
            </linearGradient>
          </defs>
          <rect width="400" height="180" fill="url(#bgDet)" />
          <path d="M0 45H400M0 90H400M0 135H400M80 0V180M200 0V180M320 0V180" stroke="#34D399" strokeOpacity="0.1" />
          <path d="M72 118L152 62L236 112L326 68" stroke="#FACC15" strokeWidth="2.6" className="animate-packet" />
          <rect x="46" y="98" width="52" height="38" rx="5" fill="#102C46" stroke="#22D3EE" strokeWidth="2" />
          <rect x="126" y="44" width="52" height="38" rx="5" fill="#3B1F1B" stroke="#FB923C" strokeWidth="2" />
          <rect x="210" y="94" width="52" height="38" rx="5" fill="#102C46" stroke="#38BDF8" strokeWidth="2" />
          <rect x="300" y="48" width="52" height="38" rx="5" fill="#0B3328" stroke="#34D399" strokeWidth="2" />
          <g className="animate-hud-spin-reverse">
            <circle cx="200" cy="90" r="38" stroke="#FACC15" strokeDasharray="8 6" strokeWidth="2" />
          </g>
          <text x="18" y="24" fill="#6EE7B7" fontSize="10" fontWeight="bold" fontFamily="monospace">CYBER DETECTIVE // CASE #409</text>
        </svg>
      );
  }
}

export function PasswordVaultVisual({
  score,
  strengthLabel,
  crackTime,
}: {
  score: number;
  strengthLabel: string;
  crackTime: string;
}) {
  const ringColor = score >= 70 ? '#34d399' : score >= 45 ? '#fbbf24' : '#fb7185';

  return (
    <div className="p-4 rounded-md bg-slate-950/90 border border-cyan-500/30 flex items-center gap-5">
      <div className="w-24 h-24 shrink-0 relative">
        <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
          <circle cx="50" cy="50" r="44" fill="#091529" stroke="#1E293B" strokeWidth="3" />
          <g className={score >= 70 ? '' : 'animate-hud-spin'}>
            <circle
              cx="50"
              cy="50"
              r="36"
              fill="none"
              stroke={ringColor}
              strokeWidth="3.5"
              strokeDasharray="14 6"
            />
          </g>
          <g className="animate-hud-spin-reverse">
            <circle
              cx="50"
              cy="50"
              r="24"
              fill="none"
              stroke="#22D3EE"
              strokeOpacity="0.65"
              strokeWidth="2.5"
              strokeDasharray="6 4"
            />
          </g>
          <rect x="40" y="42" width="20" height="17" rx="3" fill="#0F2942" stroke={ringColor} strokeWidth="2.2" />
          <path d="M44 42V38C44 34.7 46.7 32 50 32C53.3 32 56 34.7 56 38V42" fill="none" stroke={ringColor} strokeWidth="2.2" />
        </svg>
      </div>
      <div className="space-y-1.5 flex-1 min-w-0">
        <div className="text-[11px] font-mono-tech uppercase tracking-wider text-cyan-300">
          Cryptographic Vault Reactor
        </div>
        <div className="font-display text-xl font-bold" style={{ color: ringColor }}>
          {strengthLabel} ({score}/100)
        </div>
        <div className="text-xs font-mono-tech text-slate-300">
          Crack Resistance: <span className="text-amber-300">{crackTime}</span>
        </div>
      </div>
    </div>
  );
}

export function WifiVenueRadarMap({
  venue,
  networks,
}: {
  venue: string;
  networks: Array<{ id: string; ssid: string; security: string; signal: number }>;
}) {
  return (
    <div className="rounded-md bg-slate-950/90 border border-cyan-500/30 overflow-hidden">
      <div className="px-3 py-2 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-[11px] font-mono-tech text-amber-300">
        <span>SIGNAL RADAR: {venue.toUpperCase()}</span>
        <span>{networks.length} BEACONS</span>
      </div>
      <svg viewBox="0 0 420 155" fill="none" className="w-full h-36" aria-hidden="true">
        <rect width="420" height="155" fill="#081426" />
        <path d="M0 39H420M0 78H420M0 117H420M70 0V155M140 0V155M210 0V155M280 0V155M350 0V155" stroke="#38BDF8" strokeOpacity="0.1" />
        <circle cx="210" cy="78" r="62" stroke="#22D3EE" strokeOpacity="0.25" strokeDasharray="4 4" />
        <circle cx="210" cy="78" r="32" stroke="#22D3EE" strokeOpacity="0.35" />
        <rect x="198" y="68" width="24" height="20" rx="3" fill="#0E2A47" stroke="#22D3EE" strokeWidth="2" />
        <text x="184" y="102" fill="#67E8F9" fontSize="8" fontFamily="monospace">YOU</text>

        {networks.slice(0, 4).map((net, idx) => {
          const coords = [
            { x: 64, y: 42 },
            { x: 344, y: 42 },
            { x: 64, y: 118 },
            { x: 344, y: 118 },
          ];
          const pos = coords[idx];
          const isRisk = net.security === 'OPEN' || net.security === 'WEP';
          const color = isRisk ? '#FB923C' : '#34D399';
          return (
            <g key={net.id}>
              <line x1={pos.x} y1={pos.y} x2="210" y2="78" stroke={color} strokeOpacity="0.45" className="animate-packet" />
              <circle cx={pos.x} cy={pos.y} r="18" stroke={color} strokeOpacity="0.45" className="animate-beacon" />
              <circle cx={pos.x} cy={pos.y} r="6.5" fill={color} />
              <text x={pos.x - 42} y={pos.y + 24} fill="#E2E8F0" fontSize="8" fontFamily="monospace">
                {net.ssid.slice(0, 18)}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function PrivacyArtifactVisual({ scenarioId }: { scenarioId: string }) {
  if (scenarioId === 'priv-1') {
    return (
      <svg viewBox="0 0 380 120" fill="none" className="w-full h-28 rounded border border-cyan-500/30 bg-slate-950" aria-hidden="true">
        <rect x="14" y="14" width="352" height="92" rx="6" fill="#102542" stroke="#FBBF24" strokeWidth="1.8" />
        <rect x="28" y="26" width="110" height="14" rx="2" fill="#22D3EE" fillOpacity="0.25" />
        <text x="34" y="36" fill="#67E8F9" fontSize="8" fontWeight="bold" fontFamily="monospace">AIRLINE BOARDING PASS</text>
        <text x="28" y="58" fill="#F8FAFC" fontSize="11" fontFamily="monospace">JORDAN CHEN  //  PNR: XK94TZ</text>
        <text x="28" y="76" fill="#BAE6FD" fontSize="9" fontFamily="monospace">SFO TO NRT   SEAT 14A   GATE G7</text>
        <path d="M270 30V92M276 30V92M280 30V92M287 30V92M292 30V92M299 30V92M305 30V92M310 30V92M318 30V92M325 30V92M331 30V92M338 30V92" stroke="#FACC15" strokeWidth="2.8" />
        <rect x="262" y="24" width="84" height="74" stroke="#FB923C" strokeDasharray="4 3" />
      </svg>
    );
  }
  if (scenarioId === 'priv-2') {
    return (
      <svg viewBox="0 0 380 120" fill="none" className="w-full h-28 rounded border border-cyan-500/30 bg-slate-950" aria-hidden="true">
        <path d="M0 30H380M0 60H380M0 90H380M60 0V120M140 0V120M220 0V120M300 0V120" stroke="#38BDF8" strokeOpacity="0.12" />
        <rect x="75" y="34" width="60" height="24" rx="3" fill="#102542" stroke="#38BDF8" strokeOpacity="0.35" />
        <rect x="195" y="64" width="90" height="24" rx="3" fill="#102542" stroke="#38BDF8" strokeOpacity="0.35" />
        <g className="animate-beacon">
          <circle cx="190" cy="56" r="24" stroke="#FB923C" strokeWidth="2" />
        </g>
        <circle cx="190" cy="56" r="6.5" fill="#FACC15" />
        <text x="206" y="54" fill="#FDE047" fontSize="9" fontWeight="bold" fontFamily="monospace">LIVE GPS: 412 ELM APT 4B (7:00 PM)</text>
      </svg>
    );
  }
  if (scenarioId === 'priv-3') {
    return (
      <svg viewBox="0 0 380 120" fill="none" className="w-full h-28 rounded border border-cyan-500/30 bg-slate-950" aria-hidden="true">
        <rect x="28" y="16" width="324" height="88" rx="6" fill="#102542" stroke="#FB923C" strokeWidth="1.8" />
        <rect x="44" y="32" width="48" height="56" rx="4" fill="#0A1B33" stroke="#22D3EE" strokeWidth="1.8" />
        <circle cx="68" cy="52" r="10" fill="#38BDF8" />
        <path d="M52 78C55 68 81 68 84 78" stroke="#34D399" strokeWidth="3" />
        <text x="108" y="42" fill="#67E8F9" fontSize="9" fontWeight="bold" fontFamily="monospace">CAMPUS ACCESS & STUDENT ID</text>
        <text x="108" y="60" fill="#F8FAFC" fontSize="10" fontFamily="monospace">ID: 994-201-884  DOB: 04/12/2003</text>
        <text x="108" y="78" fill="#FDBA74" fontSize="9" fontFamily="monospace">BLDG ACCESS CODE EXPOSED</text>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 380 100" fill="none" className="w-full h-24 rounded border border-cyan-500/30 bg-slate-950" aria-hidden="true">
      <circle cx="64" cy="50" r="22" fill="#7C2D12" stroke="#FB923C" strokeWidth="2" />
      <text x="48" y="54" fill="#FED7AA" fontSize="10" fontWeight="bold" fontFamily="monospace">ALERT</text>
      <path d="M98 50H235" stroke="#FACC15" strokeWidth="2.4" className="animate-packet" />
      <rect x="238" y="24" width="118" height="52" rx="5" fill="#102542" stroke="#22D3EE" strokeWidth="1.8" />
      <text x="248" y="46" fill="#F8FAFC" fontSize="9" fontFamily="monospace">PRIVATE DATA</text>
      <text x="248" y="62" fill="#FDBA74" fontSize="8" fontFamily="monospace">SOCIAL ENGINEERING</text>
    </svg>
  );
}

export function LostDeviceMapVisual({
  stageNumber,
  locked,
}: {
  stageNumber: number;
  locked: boolean;
}) {
  const pingX = stageNumber <= 2 ? 125 : 275;
  const pingY = stageNumber <= 2 ? 64 : 84;
  const statusColor = locked ? '#34D399' : '#FB923C';

  return (
    <div className="rounded-md bg-slate-950/90 border border-cyan-500/30 overflow-hidden">
      <div className="px-3 py-2 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-[11px] font-mono-tech">
        <span className="text-cyan-300">FIND-DEVICE SATELLITE TRACE</span>
        <span style={{ color: statusColor }}>{locked ? 'LOST MODE LOCKED' : 'DEVICE EXPOSED'}</span>
      </div>
      <svg viewBox="0 0 380 132" fill="none" className="w-full h-32" aria-hidden="true">
        <rect width="380" height="132" fill="#081426" />
        <path d="M0 33H380M0 66H380M0 99H380M76 0V132M152 0V132M228 0V132M304 0V132" stroke="#38BDF8" strokeOpacity="0.12" />
        <rect x="92" y="40" width="60" height="44" rx="3" fill="#102542" stroke="#38BDF8" strokeOpacity="0.35" />
        <rect x="242" y="56" width="66" height="48" rx="3" fill="#102542" stroke="#38BDF8" strokeOpacity="0.35" />
        <g className="animate-beacon">
          <circle cx={pingX} cy={pingY} r="26" stroke={statusColor} strokeWidth="2.2" />
        </g>
        <circle cx={pingX} cy={pingY} r="7" fill={statusColor} />
        <text x={pingX - 38} y={pingY + 28} fill="#F8FAFC" fontSize="8" fontWeight="bold" fontFamily="monospace">
          {stageNumber <= 2 ? 'TRANSIT CAFE' : '2 BLOCKS NORTH'}
        </text>
      </svg>
    </div>
  );
}

export function DetectiveBreachMap({ currentStage }: { currentStage: number }) {
  const nodes = [
    { num: 1, label: 'EMAIL' },
    { num: 2, label: 'ACCOUNT' },
    { num: 3, label: 'WI-FI' },
    { num: 4, label: 'OSINT' },
    { num: 5, label: 'TABLET' },
  ];

  return (
    <div className="p-3 rounded-md bg-slate-950/90 border border-emerald-500/30">
      <svg viewBox="0 0 600 68" fill="none" className="w-full h-16" aria-hidden="true">
        <line x1="60" y1="28" x2="540" y2="28" stroke="#1E293B" strokeWidth="3" />
        <line
          x1="60"
          y1="28"
          x2={60 + (currentStage - 1) * 120}
          y2="28"
          stroke="#FACC15"
          strokeWidth="3"
          className="animate-packet"
        />
        {nodes.map((n, idx) => {
          const cx = 60 + idx * 120;
          const done = n.num < currentStage;
          const active = n.num === currentStage;
          const color = done ? '#34D399' : active ? '#22D3EE' : '#64748B';
          return (
            <g key={n.num}>
              {active && <circle cx={cx} cy="28" r="19" stroke="#22D3EE" strokeOpacity="0.55" className="animate-beacon" />}
              <circle cx={cx} cy="28" r="13" fill="#0D223B" stroke={color} strokeWidth="2.4" />
              <text x={cx - 4} y="32" fill={color} fontSize="11" fontFamily="monospace" fontWeight="bold">
                {n.num}
              </text>
              <text x={cx - 20} y="56" fill={color} fontSize="9" fontWeight="bold" fontFamily="monospace">
                {n.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
