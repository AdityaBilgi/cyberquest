import type { BadgeId, GameId } from '@shared/types';

export function CyberQuestLogo({ size = 36 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M24 3L42 11V23.5C42 34.4 34.3 42.7 24 45.4C13.7 42.7 6 34.4 6 23.5V11L24 3Z"
        fill="#0E1D34"
        stroke="#22D3EE"
        strokeWidth="2.4"
      />
      <path
        d="M24 9.5L36 15V23.5C36 30.8 30.8 36.7 24 38.8C17.2 36.7 12 30.8 12 23.5V15L24 9.5Z"
        fill="#081424"
        stroke="#34D399"
        strokeWidth="1.8"
      />
      <rect x="18.5" y="18.5" width="11" height="11" rx="2.5" fill="#0F2942" stroke="#FBBF24" strokeWidth="2" className="animate-hud-spin" />
      <path d="M24 13.5V18.5M24 29.5V34.5M13.5 24H18.5M29.5 24H34.5" stroke="#22D3EE" strokeWidth="2" strokeLinecap="round" className="animate-beacon" />
      <circle cx="24" cy="24" r="2.8" fill="#34D399" className="animate-beacon" />
    </svg>
  );
}

export function ByteMascot({
  mood = 'happy',
  size = 56,
  className = '',
}: {
  mood?: 'happy' | 'alert' | 'cheer';
  size?: number;
  className?: string;
}) {
  const visorColor = mood === 'alert' ? '#F59E0B' : mood === 'cheer' ? '#34D399' : '#22D3EE';
  const bodyStroke = mood === 'alert' ? '#FB923C' : '#38BDF8';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={`animate-float ${className}`}
      aria-hidden="true"
    >
      {/* Antenna */}
      <line x1="32" y1="8" x2="32" y2="15" stroke="#FBBF24" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="32" cy="7" r="3.5" fill="#FBBF24" className="animate-beacon" />
      {/* Ears */}
      <rect x="7" y="25" width="5" height="14" rx="2" fill="#0EA5E9" />
      <rect x="52" y="25" width="5" height="14" rx="2" fill="#0EA5E9" />
      {/* Bot Head */}
      <rect x="12" y="15" width="40" height="34" rx="8" fill="#0F2442" stroke={bodyStroke} strokeWidth="2.4" />
      {/* Visor Screen */}
      <rect x="17" y="21" width="30" height="17" rx="4" fill="#071120" stroke={visorColor} strokeWidth="1.5" />
      {/* Eyes */}
      {mood === 'cheer' ? (
        <>
          <path d="M22 30L25 26L28 30" stroke="#34D399" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M36 30L39 26L42 30" stroke="#34D399" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : mood === 'alert' ? (
        <>
          <circle cx="25" cy="29" r="2.8" fill="#F59E0B" />
          <circle cx="39" cy="29" r="2.8" fill="#F59E0B" />
        </>
      ) : (
        <>
          <rect x="22" y="26" width="5" height="6" rx="1.5" fill="#22D3EE" />
          <rect x="37" y="26" width="5" height="6" rx="1.5" fill="#22D3EE" />
        </>
      )}
      {/* Smile / Mouth */}
      {mood === 'alert' ? (
        <line x1="27" y1="43" x2="37" y2="43" stroke="#F59E0B" strokeWidth="2.2" strokeLinecap="round" />
      ) : (
        <path d="M26 41C28.5 44.5 35.5 44.5 38 41" stroke="#34D399" strokeWidth="2.2" strokeLinecap="round" />
      )}
      {/* Chest Shield */}
      <path d="M26 51H38L36 58L32 60L28 58L26 51Z" fill="#10B981" stroke="#6EE7B7" strokeWidth="1.4" />
    </svg>
  );
}

export function StarRatingVisual({ accuracy }: { accuracy: number }) {
  const earnedStars = accuracy >= 90 ? 3 : accuracy >= 70 ? 2 : accuracy >= 40 ? 1 : 0;
  return (
    <div className="flex items-center gap-2" aria-label={`${earnedStars} of 3 stars`}>
      {[1, 2, 3].map((starNum) => {
        const lit = starNum <= earnedStars;
        return (
          <svg
            key={starNum}
            viewBox="0 0 36 36"
            className={`w-8 h-8 ${lit ? 'animate-star-drop' : 'opacity-35'}`}
            style={{ animationDelay: `${(starNum - 1) * 110}ms` }}
            aria-hidden="true"
          >
            <polygon
              points="18,3 22.4,12.2 32.5,13.6 25.2,20.7 27,30.8 18,26 9,30.8 10.8,20.7 3.5,13.6 13.6,12.2"
              fill={lit ? '#FACC15' : '#1E293B'}
              stroke={lit ? '#FEF08A' : '#475569'}
              strokeWidth="1.8"
            />
          </svg>
        );
      })}
    </div>
  );
}

export function GameEmblem({ gameId, className = 'w-12 h-12' }: { gameId: GameId; className?: string }) {
  switch (gameId) {
    case 'scam-spotter':
      return (
        <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="logoGradScam" x1="8" y1="6" x2="72" y2="74" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="50%" stopColor="#3B82F6" />
              <stop offset="100%" stopColor="#6366F1" />
            </linearGradient>
            <linearGradient id="logoScamEnv" x1="18" y1="26" x2="58" y2="58" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="100%" stopColor="#F59E0B" />
            </linearGradient>
          </defs>
          {/* Vibrant Candy Hex Badge + Glossy Sheen */}
          <polygon points="40,4 72,21 72,59 40,76 8,59 8,21" fill="url(#logoGradScam)" stroke="#BAE6FD" strokeWidth="2.8" />
          <path d="M16 23L40 10L64 23" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="3" strokeLinecap="round" />
          {/* Playful Golden Envelope Mascot with Cartoon Eyes */}
          <rect x="16" y="29" width="44" height="30" rx="8" fill="url(#logoScamEnv)" stroke="#FFFBEB" strokeWidth="2.4" />
          <path d="M18 32L38 45L58 32" stroke="#D97706" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="30" cy="48" r="4.3" fill="#FFFFFF" />
          <circle cx="46" cy="48" r="4.3" fill="#FFFFFF" />
          <circle cx="31" cy="48" r="2.2" fill="#0F172A" />
          <circle cx="47" cy="48" r="2.2" fill="#0F172A" />
          <circle cx="31.8" cy="47.2" r="0.8" fill="#FFFFFF" />
          <circle cx="47.8" cy="47.2" r="0.8" fill="#FFFFFF" />
          {/* Sunny Hook + Sparkling Stars */}
          <path d="M51 14V25C51 29.5 55.5 31.5 59 28" stroke="#67E8F9" strokeWidth="3" strokeLinecap="round" />
          <path d="M22 18L24 22L28 24L24 26L22 30L20 26L16 24L20 22Z" fill="#FEF08A" className="animate-beacon" />
          {/* Hot Pink Alert Pop */}
          <g className="animate-beacon">
            <circle cx="60" cy="56" r="12.5" fill="#F43F5E" stroke="#FFE4E6" strokeWidth="2.4" />
            <path d="M60 50V57M60 61V62" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
          </g>
        </svg>
      );
    case 'password-forge':
      return (
        <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="logoGradPw" x1="10" y1="5" x2="70" y2="75" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#BEF264" />
              <stop offset="50%" stopColor="#22C55E" />
              <stop offset="100%" stopColor="#0D9488" />
            </linearGradient>
            <linearGradient id="logoPwLock" x1="24" y1="32" x2="56" y2="62" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="100%" stopColor="#F59E0B" />
            </linearGradient>
          </defs>
          {/* Neon Lime-Emerald Gem Shield */}
          <path d="M40 5L68 17V42C68 58 55 70 40 75C25 70 12 58 12 42V17L40 5Z" fill="url(#logoGradPw)" stroke="#ECFCCB" strokeWidth="2.8" />
          <path d="M20 20L40 11L58 19" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="2.6" strokeLinecap="round" />
          {/* Crossed Colorful Arcade Key */}
          <path d="M16 58L63 23" stroke="#38BDF8" strokeWidth="4.2" strokeLinecap="round" />
          <circle cx="17" cy="58" r="6" fill="#EC4899" stroke="#FCE7F3" strokeWidth="2" />
          {/* Cheerful Golden Vault Padlock Buddy */}
          <path d="M30 35V26C30 20 34.5 16 40 16C45.5 16 50 20 50 26V35" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" />
          <rect x="23" y="33" width="34" height="27" rx="8" fill="url(#logoPwLock)" stroke="#FFFBEB" strokeWidth="2.4" />
          <circle cx="33" cy="44" r="3.4" fill="#0F172A" />
          <circle cx="47" cy="44" r="3.4" fill="#0F172A" />
          <circle cx="34" cy="43" r="1.2" fill="#38BDF8" />
          <circle cx="48" cy="43" r="1.2" fill="#38BDF8" />
          <path d="M35 51.5C37.5 54 42.5 54 45 51.5" stroke="#78350F" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M60 15L61.5 18.5L65 20L61.5 21.5L60 25L58.5 21.5L55 20L58.5 18.5Z" fill="#FEF08A" className="animate-beacon" />
        </svg>
      );
    case 'wifi-detective':
      return (
        <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="logoGradWifi" x1="8" y1="6" x2="72" y2="74" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FDE047" />
              <stop offset="52%" stopColor="#FB923C" />
              <stop offset="100%" stopColor="#F43F5E" />
            </linearGradient>
          </defs>
          {/* Sunny Tangerine-Coral Squircle Badge */}
          <rect x="7" y="7" width="66" height="66" rx="20" fill="url(#logoGradWifi)" stroke="#FEF9C3" strokeWidth="2.8" />
          <path d="M18 14H56" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="3" strokeLinecap="round" />
          {/* Rainbow Wi-Fi Waves */}
          <path d="M19 30C31 18 49 18 61 30" stroke="#22D3EE" strokeWidth="4" strokeLinecap="round" className="animate-beacon" />
          <path d="M26 38C34 30 46 30 54 38" stroke="#A3E635" strokeWidth="4" strokeLinecap="round" />
          <path d="M33 45.5C37 42 43 42 47 45.5" stroke="#FFFFFF" strokeWidth="3.8" strokeLinecap="round" />
          {/* Cute Mint Router Buddy Wearing Detective Shades */}
          <rect x="23" y="49" width="34" height="16" rx="7" fill="#10B981" stroke="#ECFDF5" strokeWidth="2.2" />
          <rect x="28" y="53" width="10" height="6.5" rx="2.5" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.6" />
          <rect x="42" y="53" width="10" height="6.5" rx="2.5" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.6" />
          <line x1="38" y1="56" x2="42" y2="56" stroke="#FEF08A" strokeWidth="2" />
          <circle cx="17" cy="21" r="3" fill="#FEF08A" className="animate-beacon" />
          <circle cx="64" cy="48" r="2.6" fill="#67E8F9" className="animate-beacon" />
        </svg>
      );
    case 'privacy-protector':
      return (
        <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="logoGradPriv" x1="8" y1="8" x2="72" y2="72" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#5EEAD4" />
              <stop offset="48%" stopColor="#0EA5E9" />
              <stop offset="100%" stopColor="#EC4899" />
            </linearGradient>
          </defs>
          {/* Crystal Aqua-to-Bubblegum Diamond Crest */}
          <polygon points="40,5 75,40 40,75 5,40" fill="url(#logoGradPriv)" stroke="#E0F2FE" strokeWidth="2.8" />
          {/* Cute Cyber Owl/Fox Visor Mask */}
          <path d="M18 39C22 27 30 23 40 23C50 23 58 27 62 39C58 51 49 55 40 55C31 55 22 51 18 39Z" fill="#FFFFFF" stroke="#BAE6FD" strokeWidth="2.4" />
          <circle cx="31" cy="39" r="7.5" fill="#38BDF8" stroke="#0284C7" strokeWidth="2" />
          <circle cx="49" cy="39" r="7.5" fill="#A855F7" stroke="#6366F1" strokeWidth="2" />
          <circle cx="31" cy="39" r="3.4" fill="#0F172A" />
          <circle cx="49" cy="39" r="3.4" fill="#0F172A" />
          <circle cx="32.3" cy="37.6" r="1.3" fill="#FEF08A" className="animate-beacon" />
          <circle cx="50.3" cy="37.6" r="1.3" fill="#FEF08A" className="animate-beacon" />
          {/* Gold Star Shield Ribbon */}
          <circle cx="40" cy="59" r="8" fill="#FACC15" stroke="#FEF9C3" strokeWidth="2" />
          <path d="M37 59L39.5 61.5L43.5 56.5" stroke="#065F46" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'lost-device-mission':
      return (
        <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="logoGradLost" x1="8" y1="8" x2="72" y2="72" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F472B6" />
              <stop offset="50%" stopColor="#FB7185" />
              <stop offset="100%" stopColor="#FB923C" />
            </linearGradient>
          </defs>
          {/* Juicy Berry-Coral-Orange Turbo Badge */}
          <circle cx="40" cy="40" r="34" fill="url(#logoGradLost)" stroke="#FFE4E6" strokeWidth="2.8" />
          <circle cx="40" cy="40" r="28" stroke="#FEF08A" strokeOpacity="0.85" strokeWidth="2.2" strokeDasharray="6 5" className="animate-hud-spin" />
          {/* Jetpack Cyber Phone Mascot */}
          <path d="M23 58L19 67L29 62" fill="#FACC15" className="animate-beacon" />
          <path d="M57 58L61 67L51 62" fill="#22D3EE" className="animate-beacon" />
          <rect x="26" y="15" width="28" height="49" rx="7" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="2.5" />
          <rect x="30" y="21" width="20" height="31" rx="4" fill="#0EA5E9" />
          {/* Cheerful Face on Screen + Shield */}
          <circle cx="36" cy="31" r="2.2" fill="#FFFFFF" />
          <circle cx="44" cy="31" r="2.2" fill="#FFFFFF" />
          <path d="M36 37C38 39.5 42 39.5 44 37" stroke="#FEF08A" strokeWidth="2.2" strokeLinecap="round" />
          <rect x="34" y="42" width="12" height="8" rx="2.5" fill="#4ADE80" stroke="#ECFDF5" strokeWidth="1.5" />
          <circle cx="62" cy="22" r="4.5" fill="#FACC15" stroke="#FFFFFF" strokeWidth="1.6" className="animate-beacon" />
        </svg>
      );
    case 'cyber-detective':
      return (
        <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="logoGradDet" x1="8" y1="6" x2="72" y2="74" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#E879F9" />
              <stop offset="52%" stopColor="#8B5CF6" />
              <stop offset="100%" stopColor="#06B6D4" />
            </linearGradient>
          </defs>
          {/* Neon Orchid-to-Cyan Playful App Tile */}
          <rect x="7" y="7" width="66" height="66" rx="18" fill="url(#logoGradDet)" stroke="#FAE8FF" strokeWidth="2.8" />
          <path d="M18 14H58" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="3" strokeLinecap="round" />
          {/* Colorful Clue Evidence Cards */}
          <rect x="17" y="25" width="26" height="33" rx="6" fill="#4ADE80" stroke="#FFFFFF" strokeWidth="2" transform="rotate(-8 17 25)" />
          <rect x="32" y="21" width="30" height="37" rx="6" fill="#FEF08A" stroke="#FFFFFF" strokeWidth="2.2" />
          <path d="M39 30H55M39 37H53" stroke="#F43F5E" strokeWidth="2.8" strokeLinecap="round" />
          {/* Glowing Rainbow Magnifier */}
          <g className="animate-beacon">
            <circle cx="37" cy="44" r="13" fill="#38BDF8" fillOpacity="0.85" stroke="#FFFFFF" strokeWidth="3" />
            <circle cx="33" cy="40" r="3.5" fill="#FFFFFF" fillOpacity="0.85" />
            <path d="M46.5 53.5L59 66" stroke="#FB923C" strokeWidth="5.2" strokeLinecap="round" />
            <path d="M46.5 53.5L59 66" stroke="#FEF08A" strokeWidth="2.4" strokeLinecap="round" />
          </g>
          {/* Sparkle */}
          <path d="M62 16L63.5 19.5L67 21L63.5 22.5L62 26L60.5 22.5L57 21L60.5 19.5Z" fill="#FFFFFF" className="animate-beacon" />
        </svg>
      );
  }
}

export function BadgeEmblem({
  badgeId,
  unlocked,
  className = 'w-11 h-11',
}: {
  badgeId: BadgeId;
  unlocked: boolean;
  className?: string;
}) {
  const stroke = unlocked ? '#FACC15' : '#475569';
  const accent = unlocked ? '#22D3EE' : '#334155';
  const fill = unlocked ? '#0F2544' : '#0B111D';

  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      className={`${className} ${unlocked ? 'drop-shadow-[0_0_8px_rgba(250,204,21,0.35)]' : ''}`}
      aria-hidden="true"
    >
      <polygon
        points="24,3 42,13.5 42,34.5 24,45 6,34.5 6,13.5"
        fill={fill}
        stroke={stroke}
        strokeWidth="2.2"
      />
      {badgeId === 'phishing-pro' && (
        <path d="M15 19H33V30H15V19ZM15 19L24 25L33 19" stroke={accent} strokeWidth="2.2" />
      )}
      {badgeId === 'password-master' && (
        <path
          d="M17 22H31V32H17V22ZM20 22V18C20 15.8 21.8 14 24 14C26.2 14 28 15.8 28 18V22"
          stroke="#34D399"
          strokeWidth="2.2"
        />
      )}
      {badgeId === 'wifi-watcher' && (
        <>
          <path d="M15 21C20 16 28 16 33 21" stroke={accent} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M19 26C21.8 23.2 26.2 23.2 29 26" stroke="#34D399" strokeWidth="2.2" strokeLinecap="round" />
          <rect x="22" y="29" width="4" height="4" fill={stroke} />
        </>
      )}
      {badgeId === 'privacy-protector' && (
        <>
          <path d="M12 24C16 17 20 15 24 15C28 15 32 17 36 24C32 31 28 33 24 33C20 33 16 31 12 24Z" stroke={accent} strokeWidth="2.2" />
          <circle cx="24" cy="24" r="3" fill={stroke} />
        </>
      )}
      {badgeId === 'device-defender' && (
        <>
          <rect x="18" y="13" width="12" height="22" rx="2" stroke={accent} strokeWidth="2.2" />
          <circle cx="24" cy="31" r="1.8" fill={stroke} />
        </>
      )}
      {badgeId === 'cyber-detective' && (
        <>
          <circle cx="22" cy="22" r="6" stroke={accent} strokeWidth="2.2" />
          <path d="M26.5 26.5L32 32" stroke="#34D399" strokeWidth="2.6" strokeLinecap="round" />
        </>
      )}
      {badgeId === 'perfect-score' && (
        <path d="M24 13L27 20H34L28.5 24.5L30.5 32L24 27.5L17.5 32L19.5 24.5L14 20H21L24 13Z" fill={unlocked ? '#FACC15' : 'none'} stroke={stroke} strokeWidth="2" />
      )}
      {badgeId === 'daily-streak' && (
        <path d="M25 13L17 25H24L22 35L31 22H24L25 13Z" fill={unlocked ? '#FB923C' : 'none'} stroke="#FB923C" strokeWidth="2" strokeLinejoin="round" />
      )}
    </svg>
  );
}

export function GaminoHeroRacerSvg({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 140 120" fill="none" className={className} aria-hidden="true">
      {/* Floating Gold Coins around Mascot */}
      <g className="animate-float">
        <circle cx="24" cy="76" r="10" fill="#FACC15" stroke="#FEF08A" strokeWidth="2" />
        <text x="20" y="80" fill="#78350F" fontSize="11" fontWeight="bold">$</text>
        <circle cx="118" cy="34" r="8" fill="#FACC15" stroke="#FEF08A" strokeWidth="2" />
        <text x="115" y="38" fill="#78350F" fontSize="9" fontWeight="bold">$</text>
      </g>
      {/* Stylish Cyber Fox/Bunny Hover Helmet */}
      <ellipse cx="74" cy="96" rx="34" ry="11" fill="#F59E0B" stroke="#FEF08A" strokeWidth="2.2" />
      <path d="M44 76C44 52 58 40 74 40C90 40 104 52 104 76L98 92H50L44 76Z" fill="#0F172A" stroke="#38BDF8" strokeWidth="2.4" />
      {/* Rabbit/Cyber Ears */}
      <path d="M52 44L40 14L62 32Z" fill="#FACC15" stroke="#FEF08A" strokeWidth="2" />
      <path d="M96 44L108 14L86 32Z" fill="#FACC15" stroke="#FEF08A" strokeWidth="2" />
      {/* Glowing Goggles */}
      <rect x="52" y="56" width="44" height="16" rx="7" fill="#1E293B" stroke="#FACC15" strokeWidth="2.4" />
      <circle cx="64" cy="64" r="4" fill="#38BDF8" className="animate-beacon" />
      <circle cx="84" cy="64" r="4" fill="#38BDF8" className="animate-beacon" />
      <path d="M62 80H86" stroke="#38BDF8" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function GaminoFeatureSneakerSvg({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 90" fill="none" className={className} aria-hidden="true">
      <g className="animate-float">
        <path
          d="M22 60C22 50 32 42 46 42L60 20L88 32L98 56C102 64 96 72 86 72H26C22 72 22 66 22 60Z"
          fill="#6366F1"
          stroke="#BAE6FD"
          strokeWidth="2.4"
        />
        <path d="M24 64H96C98 70 92 75 84 75H28C22 75 21 69 24 64Z" fill="#E0F2FE" />
        <path d="M52 38L64 44M46 46L58 52" stroke="#FACC15" strokeWidth="3" strokeLinecap="round" />
        <circle cx="82" cy="54" r="5" fill="#FACC15" className="animate-beacon" />
      </g>
    </svg>
  );
}

export function GaminoPotionVaultSvg({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 90" fill="none" className={className} aria-hidden="true">
      <g className="animate-float">
        <rect x="50" y="14" width="20" height="10" rx="2" fill="#FACC15" stroke="#FEF08A" strokeWidth="1.8" />
        <path d="M52 24H68L72 34L88 54C92 60 88 74 76 74H44C32 74 28 60 32 54L48 34L52 24Z" fill="#064E3B" stroke="#BBF7D0" strokeWidth="2.4" />
        <path d="M36 58C42 52 78 52 84 58C86 64 81 71 74 71H46C39 71 34 64 36 58Z" fill="#A3E635" fillOpacity="0.9" />
        <circle cx="52" cy="60" r="3" fill="#FEF08A" className="animate-beacon" />
        <circle cx="68" cy="56" r="2.5" fill="#FEF08A" className="animate-beacon" />
      </g>
    </svg>
  );
}

export function GaminoBattleBotSvg({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 180 150" fill="none" className={className} aria-hidden="true">
      {/* Orbiting Gold Coins matching Screen 2 */}
      <g className="animate-float">
        <circle cx="24" cy="54" r="10" fill="#F59E0B" stroke="#FDE047" strokeWidth="2" />
        <circle cx="156" cy="40" r="11" fill="#F59E0B" stroke="#FDE047" strokeWidth="2" />
        <circle cx="28" cy="116" r="9" fill="#F59E0B" stroke="#FDE047" strokeWidth="2" />
        <circle cx="152" cy="112" r="9" fill="#F59E0B" stroke="#FDE047" strokeWidth="2" />
      </g>
      {/* Floating Neon Battle Bot */}
      <g className="animate-float">
        <ellipse cx="90" cy="134" rx="26" ry="8" fill="#6366F1" fillOpacity="0.35" className="animate-beacon" />
        {/* Head Crown Crest */}
        <path d="M74 26L90 12L106 26Z" fill="#4ADE80" stroke="#BBF7D0" strokeWidth="2" />
        <rect x="64" y="26" width="52" height="36" rx="14" fill="#6D28D9" stroke="#C4B5FD" strokeWidth="2.2" />
        <rect x="72" y="34" width="36" height="20" rx="8" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.6" />
        <circle cx="82" cy="44" r="4" fill="#FACC15" className="animate-beacon" />
        <circle cx="98" cy="44" r="4" fill="#FACC15" className="animate-beacon" />
        {/* Mech Shoulders & Torso */}
        <path d="M58 68C58 62 66 58 90 58C114 58 122 62 122 68L114 106H66L58 68Z" fill="#7C3AED" stroke="#DDD6FE" strokeWidth="2.2" />
        <circle cx="90" cy="82" r="9" fill="#FACC15" stroke="#FEF08A" strokeWidth="2" className="animate-beacon" />
        {/* Floating Armor Arms */}
        <rect x="38" y="68" width="16" height="36" rx="8" transform="rotate(14 38 68)" fill="#6366F1" stroke="#BAE6FD" strokeWidth="2" />
        <rect x="126" y="64" width="16" height="36" rx="8" transform="rotate(-14 126 64)" fill="#6366F1" stroke="#BAE6FD" strokeWidth="2" />
      </g>
    </svg>
  );
}

export function LaurelProfileCrown({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 140 140" fill="none" className={className} aria-hidden="true">
      <circle cx="70" cy="70" r="48" stroke="#FACC15" strokeOpacity="0.45" strokeWidth="2" className="animate-hud-spin" strokeDasharray="6 4" />
      <path d="M36 96C20 80 18 52 34 32C28 52 32 76 46 92Z" fill="#FACC15" stroke="#FEF08A" strokeWidth="1.4" />
      <path d="M104 96C120 80 122 52 106 32C112 52 108 76 94 92Z" fill="#FACC15" stroke="#FEF08A" strokeWidth="1.4" />
      <path d="M52 24L60 14L70 22L80 14L88 24Z" fill="#F59E0B" stroke="#FEF08A" strokeWidth="1.5" />
    </svg>
  );
}

export function WingedVictoryHalo({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 220 96"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      {/* Left Multi-Color Esports Wings */}
      <g className="animate-beacon">
        <path d="M98 76C68 72 34 50 18 16C42 26 68 38 96 60Z" fill="#22C55E" fillOpacity="0.92" stroke="#BBF7D0" strokeWidth="1.4" />
        <path d="M96 78C64 78 30 62 12 34C38 40 66 50 96 68Z" fill="#0EA5E9" fillOpacity="0.92" stroke="#BAE6FD" strokeWidth="1.4" />
        <path d="M98 80C70 84 38 76 16 56C44 58 70 64 98 74Z" fill="#F59E0B" fillOpacity="0.92" stroke="#FEF08A" strokeWidth="1.4" />
        <path d="M100 82C78 88 52 86 30 76C54 74 78 76 100 79Z" fill="#FB7185" fillOpacity="0.92" stroke="#FECDD3" strokeWidth="1.4" />
      </g>
      {/* Right Multi-Color Esports Wings */}
      <g className="animate-beacon">
        <path d="M122 76C152 72 186 50 202 16C178 26 152 38 124 60Z" fill="#22C55E" fillOpacity="0.92" stroke="#BBF7D0" strokeWidth="1.4" />
        <path d="M124 78C156 78 190 62 208 34C182 40 154 50 124 68Z" fill="#0EA5E9" fillOpacity="0.92" stroke="#BAE6FD" strokeWidth="1.4" />
        <path d="M122 80C150 84 182 76 204 56C176 58 150 64 122 74Z" fill="#F59E0B" fillOpacity="0.92" stroke="#FEF08A" strokeWidth="1.4" />
        <path d="M120 82C142 88 168 86 190 76C166 74 142 76 120 79Z" fill="#FB7185" fillOpacity="0.92" stroke="#FECDD3" strokeWidth="1.4" />
      </g>
    </svg>
  );
}

export function HexCrestEmblem({
  variant = 'gold',
  size = 56,
  className = '',
}: {
  variant?: 'gold' | 'cyan' | 'emerald' | 'rose';
  size?: number;
  className?: string;
}) {
  const colors = {
    gold: { fill: '#451A03', mid: '#D97706', rim: '#FDE047', star: '#FEF08A' },
    cyan: { fill: '#082F49', mid: '#0284C7', rim: '#67E8F9', star: '#E0F2FE' },
    emerald: { fill: '#052E16', mid: '#16A34A', rim: '#86EFAC', star: '#DCFCE7' },
    rose: { fill: '#4C0519', mid: '#E11D48', rim: '#FDA4AF', star: '#FFE4E6' },
  }[variant];

  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <polygon
        points="32,3 57,17.5 57,46.5 32,61 7,46.5 7,17.5"
        fill={colors.fill}
        stroke={colors.rim}
        strokeWidth="3"
      />
      <polygon
        points="32,9 51,20 51,44 32,55 13,44 13,20"
        fill={colors.mid}
        fillOpacity="0.85"
        stroke={colors.rim}
        strokeOpacity="0.55"
        strokeWidth="1.5"
      />
      <polygon
        points="32,17 36.4,26 46.2,27.4 39.1,34.3 40.8,44 32,39.4 23.2,44 24.9,34.3 17.8,27.4 27.6,26"
        fill={colors.star}
      />
    </svg>
  );
}
