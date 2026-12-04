import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { CyberQuestLogo } from '@/components/CyberIcons';
import { useApp } from '@/context/AppContext';

export function PrivacyPage() {
  const { userState } = useApp();

  return (
    <div className="spatial-canvas min-h-screen p-4 sm:p-8">
      <div className="max-w-3xl mx-auto spatial-stage rounded-md p-6 sm:p-8 space-y-6 hud-enter">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-cyan-300/35">
          <div className="flex items-center gap-3">
            <div className="animate-float">
              <CyberQuestLogo size={34} />
            </div>
            <div>
              <div className="text-xs font-mono-tech uppercase tracking-wider text-cyan-400">
                CyberQuest Documentation
              </div>
              <h1 className="font-display text-2xl font-bold text-slate-50">Privacy Policy</h1>
            </div>
          </div>
          <Link
            to={userState ? '/dashboard' : '/auth'}
            className="btn-secondary px-3.5 py-2 text-xs"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to {userState ? 'Dashboard' : 'Sign In'}</span>
          </Link>
        </div>

        <div className="space-y-5 text-sm text-slate-300 leading-relaxed">
          <section className="space-y-1.5">
            <h2 className="font-display font-semibold text-base text-slate-100">
              1. Information CyberQuest Collects
            </h2>
            <p>
              When you register an account, CyberQuest stores your email address, chosen username,
              salted cryptographic password hash, selected age group, cybersecurity interests, skill
              level preference, and leaderboard visibility choice.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="font-display font-semibold text-base text-slate-100">
              2. How User Progress Is Stored
            </h2>
            <p>
              Authenticated accounts persist profile settings, completed game session summaries,
              challenge accuracy, XP totals, daily mission claims, activity dates, and unlocked
              badges in the application SQLite database. Passwords entered inside the Password Forge
              mini-game are evaluated purely in browser memory and are never transmitted or saved.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="font-display font-semibold text-base text-slate-100">
              3. How Authentication Works
            </h2>
            <p>
              Email and password accounts use random per-user salts with Node scrypt password
              hashing. Authenticated sessions issue an HTTP-only session cookie stored in the local
              sessions table. The Continue with Google option operates as a local demonstration flow
              for selecting a Google-linked profile without external third-party tracking.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="font-display font-semibold text-base text-slate-100">
              4. How Game Data Is Used
            </h2>
            <p>
              Game performance data is used exclusively to calculate your XP, rank levels,
              achievement badges, daily mission progress, category recommendations, Cyber-Safety
              Practice Score, and (only if opted in) your username ranking on the leaderboard.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="font-display font-semibold text-base text-slate-100">
              5. Guest Mode Handling
            </h2>
            <p>
              Guest mode stores gameplay progress exclusively in your browser sessionStorage for the
              active session. Guest progress is not sent to the server unless you explicitly choose
              to create an account and transfer that progress.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="font-display font-semibold text-base text-slate-100">
              6. Deleting Your Information
            </h2>
            <p>
              You can reset all game progress or permanently delete your account at any time from
              the Profile page. Deleting an account removes your user record, sessions, badges,
              activity logs, and auth tokens from the database.
            </p>
          </section>

          <div className="p-3.5 rounded-md bg-slate-900/80 border border-slate-800 flex items-start gap-2.5 text-xs text-slate-400">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>
              CyberQuest scenarios use fictional companies, simulated domains, and sample data only.
              Never submit real passwords, government IDs, or financial card numbers inside any
              training scenario.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
