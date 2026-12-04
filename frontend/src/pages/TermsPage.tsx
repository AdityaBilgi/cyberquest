import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { CyberQuestLogo } from '@/components/CyberIcons';
import { useApp } from '@/context/AppContext';

export function TermsPage() {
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
              <h1 className="font-display text-2xl font-bold text-slate-50">
                Terms and Conditions
              </h1>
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
              1. Educational Purpose
            </h2>
            <p>
              CyberQuest is an interactive educational gaming platform created to help users
              practice recognizing scams, phishing, password weaknesses, unsafe public Wi-Fi,
              social oversharing, and missing-device risks. Scores, levels, and badges represent
              in-app training milestones and do not constitute an official cybersecurity
              certification or professional accreditation.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="font-display font-semibold text-base text-slate-100">
              2. Acceptable Use
            </h2>
            <p>
              You agree to use CyberQuest solely for lawful personal or educational practice. You
              must not attempt to disrupt server availability, bypass authentication controls, or
              submit real personal credentials, sensitive financial data, or abusive usernames.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="font-display font-semibold text-base text-slate-100">
              3. Account Responsibilities
            </h2>
            <p>
              Registered users are responsible for choosing a unique password and safeguarding their
              login credentials. Guest users understand that local session progress clears when
              browser session data is wiped unless saved by registering an account.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="font-display font-semibold text-base text-slate-100">
              4. Application Limitations
            </h2>
            <p>
              All simulated emails, captive portals, social profiles, and device locators inside
              CyberQuest are fictional educational models. Real-world security threats constantly
              evolve, and CyberQuest cannot guarantee protection against every attack technique.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="font-display font-semibold text-base text-slate-100">
              5. User Privacy and Account Termination
            </h2>
            <p>
              Handling of account data is governed by the CyberQuest Privacy Policy. You may
              terminate your account and remove your stored data at any time through Profile
              Settings.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
