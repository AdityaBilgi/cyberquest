import { Navigate, useParams } from 'react-router-dom';
import { GAME_CATALOG } from '@shared/progression';
import type { GameId } from '@shared/types';
import { GameShell } from '@/components/GameShell';
import { ScamSpotterGame } from '@/games/ScamSpotterGame';
import { PasswordForgeGame } from '@/games/PasswordForgeGame';
import { WifiDetectiveGame } from '@/games/WifiDetectiveGame';
import { PrivacyProtectorGame } from '@/games/PrivacyProtectorGame';
import { LostDeviceGame } from '@/games/LostDeviceGame';
import { CyberDetectiveGame } from '@/games/CyberDetectiveGame';

const GAME_INSTRUCTIONS: Record<GameId, string[]> = {
  'scam-spotter': [
    'Inspect incoming emails, SMS texts, and workplace chats inside the simulated client.',
    'Expand sender headers and preview simulated links safely to catch lookalike domains.',
    'Classify each message as Safe, Suspicious, or Fraudulent and flag only the true warning signs before time runs out.',
  ],
  'password-forge': [
    'Use the simulated laboratory with fictional sample credentials only (never enter real passwords).',
    'Build a resilient passphrase, compare credential entropy, select safe storage, and respond to a breach.',
    'Choose the strongest multi-factor authentication option against account takeover.',
  ],
  'wifi-detective': [
    'Survey nearby networks inside busy airports, cafes, malls, and transit stations.',
    'Spot Evil Twin hotspots, fake captive portals, and rogue certificate installation prompts.',
    'Configure wireless auto-join guards and switch to private mobile hotspots when needed.',
  ],
  'privacy-protector': [
    'Review draft social media posts, photo metadata, and incoming stranger messages.',
    'Identify hidden leaks such as boarding pass barcodes, home GPS pins, and cloned accounts.',
    'Audit a full fictional social profile and switch five exposed privacy settings to secure states.',
  ],
  'lost-device-mission': [
    'Respond to a branching simulation where a fictional smartphone goes missing in public.',
    'Use trusted devices for Remote Lost Mode, revoke sessions, protect SIM lines, and freeze wallet cards.',
    'Follow a safe recovery workflow without confronting suspects or posting personal data online.',
  ],
  'cyber-detective': [
    'Investigate CASE #409 across five linked security stages involving an intern incident.',
    'Inspect SMTP headers, access logs, cafe Wi-Fi traces, public social posts, and a missing tablet.',
    'Pin forensic clues into the Evidence Locker and deliver your final containment report.',
  ],
};

export function PlayGamePage() {
  const { gameId } = useParams<{ gameId: string }>();
  const validGame = GAME_CATALOG.find((g) => g.id === gameId);

  if (!validGame) {
    return <Navigate to="/games" replace />;
  }

  return (
    <GameShell key={validGame.id} gameId={validGame.id} instructions={GAME_INSTRUCTIONS[validGame.id]}>
      {(props) => {
        switch (validGame.id) {
          case 'scam-spotter':
            return <ScamSpotterGame {...props} />;
          case 'password-forge':
            return <PasswordForgeGame {...props} />;
          case 'wifi-detective':
            return <WifiDetectiveGame {...props} />;
          case 'privacy-protector':
            return <PrivacyProtectorGame {...props} />;
          case 'lost-device-mission':
            return <LostDeviceGame {...props} />;
          case 'cyber-detective':
            return <CyberDetectiveGame {...props} />;
        }
      }}
    </GameShell>
  );
}
