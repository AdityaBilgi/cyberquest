import { CHARACTER_GEAR_CATALOG, DEFAULT_CHARACTER_CUSTOMIZATION } from '@shared/progression';
import type { CharacterCustomizationState } from '@shared/types';

export function resolveCharacterPalette(character?: Partial<CharacterCustomizationState>) {
  const byId = new Map(CHARACTER_GEAR_CATALOG.map((item) => [item.id, item]));
  const charItem = byId.get(character?.characterId ?? DEFAULT_CHARACTER_CUSTOMIZATION.characterId);
  const outfit = byId.get(character?.outfitId ?? DEFAULT_CHARACTER_CUSTOMIZATION.outfitId);
  const backpack = byId.get(character?.backpackId ?? DEFAULT_CHARACTER_CUSTOMIZATION.backpackId);
  const accessory = byId.get(character?.accessoryId ?? DEFAULT_CHARACTER_CUSTOMIZATION.accessoryId);
  const shoes = byId.get(character?.shoesId ?? DEFAULT_CHARACTER_CUSTOMIZATION.shoesId);

  return {
    characterName: charItem?.name ?? 'Cyber Guardian',
    charAura: charItem?.colorHex ?? '#22D3EE',
    jacketColor: outfit?.colorHex ?? '#0284C7',
    jacketAccent: outfit?.accentHex ?? '#22D3EE',
    packColor: backpack?.colorHex ?? '#0EA5E9',
    packAccent: backpack?.accentHex ?? '#67E8F9',
    accColor: accessory?.colorHex ?? '#22D3EE',
    accAccent: accessory?.accentHex ?? '#0EA5E9',
    hasVisor: accessory?.id === 'acc-visor' || accessory?.id === 'acc-halo',
    hasCrown: accessory?.id === 'acc-halo',
    hasThrusters: backpack?.id === 'pack-thruster',
    hasHoloShield: backpack?.id === 'pack-shield',
    shoeColor: shoes?.colorHex ?? '#0284C7',
    shoeSole: shoes?.accentHex ?? '#67E8F9',
  };
}

export function CyberGuardianSvg({
  character,
  size = 180,
  jumping = false,
  className = '',
}: {
  character?: Partial<CharacterCustomizationState>;
  size?: number;
  jumping?: boolean;
  className?: string;
}) {
  const p = resolveCharacterPalette(character);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 200 220"
      fill="none"
      className={`${jumping ? '-translate-y-4 scale-105' : 'animate-float'} transition-transform duration-300 ${className}`}
      aria-label={p.characterName}
    >
      {/* Holo Pedestal */}
      <ellipse cx="100" cy="202" rx="58" ry="12" fill="#0B2444" stroke={p.charAura} strokeWidth="2.4" />
      <ellipse cx="100" cy="202" rx="38" ry="6" fill={p.charAura} fillOpacity="0.22" />

      {/* Backpack Behind Torso */}
      <rect x="64" y="88" width="72" height="48" rx="10" fill={p.packColor} stroke={p.packAccent} strokeWidth="2.4" />
      {p.hasThrusters && (
        <>
          <polygon points="62,132 74,132 68,150" fill="#FACC15" className="animate-beacon" />
          <polygon points="126,132 138,132 132,150" fill="#FACC15" className="animate-beacon" />
        </>
      )}
      {p.hasHoloShield && (
        <polygon points="100,82 114,90 114,106 100,114 86,106 86,90" fill="#34D399" fillOpacity="0.45" stroke="#6EE7B7" strokeWidth="2" />
      )}

      {/* Sneakers */}
      <rect x="70" y="176" width="24" height="18" rx="5" fill={p.shoeColor} stroke="#F8FAFC" strokeWidth="1.6" />
      <rect x="68" y="190" width="28" height="6" rx="2" fill={p.shoeSole} />
      <rect x="106" y="176" width="24" height="18" rx="5" fill={p.shoeColor} stroke="#F8FAFC" strokeWidth="1.6" />
      <rect x="104" y="190" width="28" height="6" rx="2" fill={p.shoeSole} />

      {/* Streetwear Joggers */}
      <rect x="76" y="138" width="18" height="40" rx="5" fill="#1E293B" stroke="#334155" strokeWidth="1.5" />
      <rect x="106" y="138" width="18" height="40" rx="5" fill="#1E293B" stroke="#334155" strokeWidth="1.5" />

      {/* Futuristic Streetwear Jacket */}
      <path
        d="M66 86C66 78 74 74 100 74C126 74 134 78 134 86L138 138C138 142 133 145 128 145H72C67 145 62 142 62 138L66 86Z"
        fill={p.jacketColor}
        stroke={p.jacketAccent}
        strokeWidth="2.6"
      />
      {/* Jacket Stripes & Core Emblem */}
      <line x1="100" y1="78" x2="100" y2="144" stroke={p.jacketAccent} strokeWidth="2.5" />
      <polygon points="100,94 112,101 112,113 100,120 88,113 88,101" fill="#081628" stroke="#FACC15" strokeWidth="2" />

      {/* Arms */}
      <rect x="48" y="88" width="16" height="44" rx="7" transform="rotate(10 48 88)" fill={p.jacketColor} stroke={p.jacketAccent} strokeWidth="2" />
      <rect x="136" y="90" width="16" height="44" rx="7" transform="rotate(-12 136 90)" fill={p.jacketColor} stroke={p.jacketAccent} strokeWidth="2" />
      <circle cx="50" cy="134" r="7" fill="#FDBA74" />
      <circle cx="150" cy="132" r="7" fill="#FDBA74" />

      {/* Headphones Arc */}
      <path d="M65 54C65 30 135 30 135 54" stroke={p.accColor} strokeWidth="6" strokeLinecap="round" />

      {/* Head */}
      <rect x="72" y="34" width="56" height="42" rx="14" fill="#FDBA74" stroke="#0F172A" strokeWidth="2" />
      {/* Stylized Cyber Hair / Cap */}
      <path d="M72 44C74 28 126 28 128 44L120 39L100 42L80 39L72 44Z" fill="#0F172A" stroke={p.charAura} strokeWidth="1.8" />

      {/* Crown Halo if unlocked & equipped */}
      {p.hasCrown && (
        <polygon points="84,26 92,16 100,24 108,16 116,26" fill="#FACC15" stroke="#FEF08A" strokeWidth="1.6" />
      )}

      {/* Eyes / Visor */}
      {p.hasVisor ? (
        <rect x="78" y="47" width="44" height="14" rx="4" fill="#081628" stroke={p.accAccent} strokeWidth="2.2" />
      ) : (
        <>
          <circle cx="88" cy="54" r="4" fill="#0F172A" />
          <circle cx="112" cy="54" r="4" fill="#0F172A" />
          <circle cx="89.5" cy="52.5" r="1.4" fill="#F8FAFC" />
          <circle cx="113.5" cy="52.5" r="1.4" fill="#F8FAFC" />
        </>
      )}
      <path d="M92 65C96 69 104 69 108 65" stroke="#0F172A" strokeWidth="2.4" strokeLinecap="round" />

      {/* Headphone Earcups */}
      <rect x="61" y="45" width="12" height="22" rx="4" fill={p.accColor} stroke="#F8FAFC" strokeWidth="1.6" />
      <rect x="127" y="45" width="12" height="22" rx="4" fill={p.accColor} stroke="#F8FAFC" strokeWidth="1.6" />
    </svg>
  );
}

export function CyberCityFallbackStage({
  character,
  onInteract,
  jumping = false,
}: {
  character?: Partial<CharacterCustomizationState>;
  onInteract?: () => void;
  jumping?: boolean;
}) {
  return (
    <div
      onClick={onInteract}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') onInteract?.();
      }}
      aria-label="Interactive Cyber Guardian Lobby Stage"
      className="relative w-full h-full min-h-[250px] overflow-hidden select-none cursor-pointer bg-gradient-to-b from-[#1a1632] via-[#100e1b] to-[#090a0f]"
    >
      {/* Colorful Subway Surfers Skyline Buildings */}
      <svg
        viewBox="0 0 800 340"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 w-full h-full pointer-events-none"
        aria-hidden="true"
      >
        {/* Bright Sky Horizon Glow */}
        <circle cx="400" cy="180" r="180" fill="#FACC15" fillOpacity="0.16" />
        {/* Multi-colored Arcade Towers */}
        <rect x="20" y="70" width="76" height="190" fill="#0284C7" stroke="#67E8F9" strokeWidth="2" />
        <rect x="34" y="88" width="48" height="14" rx="2" fill="#FACC15" className="animate-beacon" />
        <rect x="110" y="42" width="88" height="218" fill="#16A34A" stroke="#BBF7D0" strokeWidth="2" />
        <rect x="126" y="64" width="56" height="14" rx="2" fill="#FB923C" className="animate-beacon" />
        <rect x="595" y="48" width="90" height="212" fill="#EA580C" stroke="#FED7AA" strokeWidth="2" />
        <rect x="610" y="72" width="60" height="14" rx="2" fill="#FACC15" className="animate-beacon" />
        <rect x="700" y="78" width="80" height="182" fill="#0D9488" stroke="#99F6E4" strokeWidth="2" />
        <rect x="714" y="96" width="52" height="14" rx="2" fill="#38BDF8" className="animate-beacon" />
        {/* Floating Arcade Speed Crystals */}
        <polygon points="246,72 254,82 246,92 238,82" fill="#FACC15" className="animate-float" />
        <polygon points="552,64 560,74 552,84 544,74" fill="#4ADE80" className="animate-float" />

        {/* Perspective 3-Lane Cyber Subway Track */}
        <polygon points="290,190 510,190 770,340 30,340" fill="#1E3A8A" stroke="#FACC15" strokeWidth="3" />
        <line x1="360" y1="190" x2="260" y2="340" stroke="#38BDF8" strokeWidth="3" className="animate-packet" />
        <line x1="440" y1="190" x2="540" y2="340" stroke="#4ADE80" strokeWidth="3" className="animate-packet" />
        <line x1="400" y1="190" x2="400" y2="340" stroke="#FACC15" strokeWidth="2.5" strokeDasharray="10 8" />

        {/* Floating Holographic Shields */}
        <g className="animate-beacon">
          <polygon points="215,120 232,128 232,146 215,154 198,146 198,128" fill="#22D3EE" fillOpacity="0.2" stroke="#22D3EE" strokeWidth="2" />
          <polygon points="585,118 602,126 602,144 585,152 568,144 568,126" fill="#FACC15" fillOpacity="0.2" stroke="#FACC15" strokeWidth="2" />
        </g>
      </svg>

      {/* Center Cyber Guardian */}
      <div className="relative z-10 h-full flex flex-col items-center justify-end pb-3">
        <CyberGuardianSvg character={character} size={188} jumping={jumping} />
      </div>
    </div>
  );
}
