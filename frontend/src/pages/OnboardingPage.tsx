import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Check, ShieldCheck } from 'lucide-react';
import {
  getAgeGuidanceNote,
  getUserTypeLabel,
  USER_TYPE_CATALOG,
} from '@shared/progression';
import type { AgeGroup, CyberInterest, SkillLevel } from '@shared/types';
import { CyberQuestLogo } from '@/components/CyberIcons';
import { CyberGuardianSvg } from '@/components/three/CyberGuardianFallback';
import { arcadeSound } from '@/lib/sound';
import { useApp } from '@/context/AppContext';

const AGE_GROUPS: AgeGroup[] = ['Under 13', '13-17', '18-24', '25-44', '45+'];

const INTERESTS: CyberInterest[] = [
  'Online scams',
  'Password security',
  'Phishing and suspicious messages',
  'Public Wi-Fi safety',
  'Social media privacy',
  'Device security',
];

const SKILL_LEVELS: Array<{ level: SkillLevel; desc: string }> = [
  { level: 'Beginner', desc: 'New to spotting threats and want step-by-step guidance.' },
  { level: 'Intermediate', desc: 'Know the basics and ready for realistic subtle traps.' },
  { level: 'Advanced', desc: 'Looking for time pressure and multi-stage investigations.' },
];

export function OnboardingPage() {
  const { userState, saveOnboarding } = useApp();
  const navigate = useNavigate();

  const user = userState?.user;
  const userTypeDef = USER_TYPE_CATALOG.find((item) => item.id === user?.userType);

  const [username, setUsername] = useState(user?.username ?? '');
  const [ageGroup, setAgeGroup] = useState<AgeGroup>(user?.ageGroup ?? '18-24');
  const [interests, setInterests] = useState<CyberInterest[]>(
    user?.interests && user.interests.length > 0
      ? user.interests
      : userTypeDef?.defaultInterests ?? [
          'Phishing and suspicious messages',
          'Online scams',
        ],
  );
  const [skillLevel, setSkillLevel] = useState<SkillLevel>(user?.skillLevel ?? 'Beginner');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [avatarJump, setAvatarJump] = useState(false);

  if (!userState || !user) return null;

  const triggerAvatarJump = () => {
    setAvatarJump(true);
    window.setTimeout(() => setAvatarJump(false), 380);
  };

  const toggleInterest = (item: CyberInterest) => {
    arcadeSound.click();
    triggerAvatarJump();
    setInterests((prev) =>
      prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item],
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (username.trim().length < 2) {
      setError('Please enter a name or username with at least 2 characters.');
      return;
    }
    if (interests.length === 0) {
      setError('Select at least one cybersecurity interest to tailor your games.');
      return;
    }

    setSaving(true);
    try {
      await saveOnboarding({
        username: username.trim(),
        ageGroup: user.ageGroup ?? ageGroup,
        age: user.age,
        userType: user.userType,
        interests,
        skillLevel,
      });
      arcadeSound.portal();
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save preferences.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="spatial-canvas min-h-screen flex items-center justify-center p-3 sm:p-5">
      <form
        onSubmit={handleSubmit}
        className="spatial-stage rounded-2xl max-w-4xl w-full p-5 sm:p-6 space-y-4 animate-pop-in"
      >
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-cyan-300/35">
          <div className="flex items-center gap-3">
            <div className="animate-float">
              <CyberQuestLogo size={36} />
            </div>
            <div>
              <div className="text-xs font-mono-tech uppercase tracking-wider text-yellow-300">
                Learning Preferences
              </div>
              <h1 className="font-display text-2xl font-bold text-slate-50">
                Ready Your Cyber Guardian
              </h1>
            </div>
          </div>
          <div className="hidden sm:block">
            <CyberGuardianSvg character={userState?.character} size={64} jumping={avatarJump} />
          </div>
        </div>

        {/* Personalized Profile Context Summary */}
        <div className="p-3 rounded-xl bg-[#10121c] border border-sky-400/25 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-sky-200">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              Path: <strong className="text-white">{getUserTypeLabel(user.userType)}</strong>
              {user.ageGroup ? ` | Age Group: ${user.ageGroup}` : ''}
            </span>
          </div>
          <span className="text-[11px] text-slate-300">{getAgeGuidanceNote(user.age)}</span>
        </div>

        {error && (
          <div className="p-3 rounded-md bg-red-500/12 border border-red-500/35 text-xs text-red-200">
            {error}
          </div>
        )}

        {/* Display Name */}
        <div>
          <label htmlFor="onboard-username" className="block text-sm font-medium text-slate-200 mb-1.5">
            1. Player Name
          </label>
          <input
            id="onboard-username"
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="e.g. Maya_Sec"
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/90 border border-slate-700 text-sm text-slate-100 focus:outline-none focus:border-cyan-400"
          />
        </div>

        {/* Show age group selector only if user arrived without a numeric age set during profile setup */}
        {user.age === null && (
          <div>
            <div className="text-sm font-medium text-slate-200 mb-2">Age Group</div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {AGE_GROUPS.map((group) => (
                <button
                  key={group}
                  type="button"
                  onClick={() => {
                    arcadeSound.click();
                    triggerAvatarJump();
                    setAgeGroup(group);
                  }}
                  className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer hover:-translate-y-0.5 ${
                    ageGroup === group
                      ? 'bg-gradient-to-r from-[#a855f7] via-[#7c3aed] to-[#6366f1] border-[#ddd6fe]/50 text-white shadow'
                      : 'bg-[#12131d] border-white/10 text-slate-300 hover:border-[#a78bfa]/40'
                  }`}
                >
                  {group}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Cybersecurity Interests */}
        <div>
          <div className="text-sm font-medium text-slate-200 mb-1">
            2. Cybersecurity Interests
          </div>
          <p className="text-xs text-slate-400 mb-2.5">
            Select topics you want CyberQuest to prioritize. All six mini-games stay open anytime.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {INTERESTS.map((interest) => {
              const selected = interests.includes(interest);
              return (
                <button
                  key={interest}
                  type="button"
                  onClick={() => toggleInterest(interest)}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium border text-left transition-colors cursor-pointer ${
                    selected
                      ? 'bg-emerald-500/15 border-emerald-400/60 text-emerald-200'
                      : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <span>{interest}</span>
                  {selected && <Check className="w-4 h-4 text-emerald-400 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Skill Level */}
        <div>
          <div className="text-sm font-medium text-slate-200 mb-2">
            3. Current Cybersecurity Experience Level
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {SKILL_LEVELS.map((item) => {
              const selected = skillLevel === item.level;
              return (
                <button
                  key={item.level}
                  type="button"
                  onClick={() => {
                    arcadeSound.click();
                    triggerAvatarJump();
                    setSkillLevel(item.level);
                  }}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer hover:-translate-y-0.5 ${
                    selected
                      ? 'bg-[#7c3aed]/20 border-[#a855f7] text-slate-50 shadow'
                      : 'bg-[#12131d] border-white/10 text-slate-300 hover:border-[#a78bfa]/40'
                  }`}
                >
                  <div className="text-sm font-bold text-[#c4b5fd]">{item.level}</div>
                  <div className="text-[11px] text-slate-300 mt-1 leading-relaxed">{item.desc}</div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <button type="submit" disabled={saving} className="btn-primary px-6 py-2.5 text-sm cursor-pointer">
            <span>{saving ? 'Saving profile...' : 'Enter Gaming Hub'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
