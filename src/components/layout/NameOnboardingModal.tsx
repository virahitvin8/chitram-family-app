import { useState } from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { registerFamilyUserPresence } from '../../services/chatService';

const ONBOARDING_KEY = 'fp_user_onboarded_v1';

export function isUserOnboarded(): boolean {
  return Boolean(localStorage.getItem(ONBOARDING_KEY) && localStorage.getItem('chitram_user')?.trim());
}

export function markUserOnboarded(name: string): void {
  localStorage.setItem(ONBOARDING_KEY, '1');
  localStorage.setItem('chitram_user', name.trim());
  localStorage.setItem('fp_profile_picker_seen', '1');
}

export default function NameOnboardingModal({ onDone }: { onDone: () => void }) {
  const { setUserName } = useAppStore();
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  const handleEnter = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = name.trim();
    if (cleaned.length < 2) {
      setError('Type your name (at least 2 letters)!');
      return;
    }
    markUserOnboarded(cleaned);
    setUserName(cleaned);
    registerFamilyUserPresence(cleaned).catch(() => {});
    onDone();
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-5 overflow-hidden"
      style={{
        background: 'linear-gradient(180deg, #38bdf8 0%, #60a5fa 40%, #86efac 78%, #22c55e 100%)',
      }}
    >
      {/* Floating Cartoon Clouds */}
      <div className="pointer-events-none absolute top-10 left-6 w-28 h-10 rounded-full bg-white/85 shadow-lg fp-welcome-cloud" />
      <div
        className="pointer-events-none absolute top-20 right-10 w-36 h-12 rounded-full bg-white/80 shadow-lg fp-welcome-cloud"
        style={{ animationDelay: '-3s' }}
      />
      <div
        className="pointer-events-none absolute top-40 left-1/4 w-24 h-8 rounded-full bg-white/70 fp-welcome-cloud"
        style={{ animationDelay: '-5s' }}
      />

      {/* Grassy Island Hill Base */}
      <svg
        viewBox="0 0 1440 220"
        className="pointer-events-none absolute bottom-0 -left-4 w-[calc(100%+2rem)] h-36 sm:h-48 fp-welcome-hill"
        preserveAspectRatio="none"
      >
        <path
          d="M0,120 C240,20 480,190 760,90 C1040,0 1240,150 1440,80 L1440,220 L0,220 Z"
          fill="#16a34a"
        />
      </svg>
      <svg
        viewBox="0 0 1440 220"
        className="pointer-events-none absolute bottom-0 -left-4 w-[calc(100%+2rem)] h-36 sm:h-48 fp-welcome-hill"
        style={{ animationDelay: '-3s' }}
        preserveAspectRatio="none"
      >
        <path
          d="M0,155 C300,90 580,210 900,130 C1150,70 1320,160 1440,125 L1440,220 L0,220 Z"
          fill="#15803d"
        />
      </svg>

      {/* Playful Floating Island Card */}
      <div
        className="relative z-10 w-full max-w-md rounded-[32px] p-7 sm:p-8 text-center space-y-6 fp-pop"
        style={{
          background: 'linear-gradient(180deg, #fffbeb 0%, #fef3c7 100%)',
          border: '4px solid #b45309',
          boxShadow: '0 10px 0 #78350f, 0 24px 48px rgba(0,0,0,0.35)',
        }}
      >
        <img
          src="./icons/icon-192.png"
          alt="FamilyPlayer"
          className="w-24 h-24 rounded-3xl mx-auto shadow-xl object-cover border-4 border-[#fbbf24] fp-welcome-float"
        />

        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#22c55e] text-[#052e16] text-xs font-extrabold shadow-sm">
            <Sparkles className="w-3.5 h-3.5" />
            FamilyPlayer Island
          </div>
          <h1 className="text-3xl font-bold text-[#78350f] tracking-tight">Welcome Home!</h1>
        </div>

        <form onSubmit={handleEnter} className="space-y-5">
          {/* Exact Requested Prompt: I'm [Your Name]. */}
          <div className="flex items-center justify-center gap-2 text-2xl sm:text-3xl font-bold text-[#451a03] flex-wrap">
            <span>I’m</span>
            <input
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError('');
              }}
              placeholder="Your Name"
              maxLength={28}
              autoFocus
              aria-label="Your Name"
              className="w-48 sm:w-56 min-h-[54px] px-4 rounded-2xl bg-white border-4 border-[#f59e0b] focus:border-[#16a34a] text-[#451a03] placeholder:text-[#d97706]/50 text-xl sm:text-2xl font-bold text-center focus:outline-none shadow-inner"
            />
            <span>.</span>
          </div>

          {error && <p className="text-sm font-extrabold text-[#be123c]">{error}</p>}

          <button
            type="submit"
            className="w-full min-h-[60px] rounded-2xl bg-[#22C55E] text-[#052e16] text-xl font-bold flex items-center justify-center gap-2 tracking-wide"
          >
            Let’s Play & Watch
            <ArrowRight className="w-6 h-6" />
          </button>
        </form>
      </div>
    </div>
  );
}
