import { useState } from 'react';
import { Sparkles, ArrowRight } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { registerFamilyUserPresence } from '../../services/chatService';

const ONBOARDING_KEY = 'fp_user_onboarded_v1';

export function isUserOnboarded(): boolean {
  return Boolean(localStorage.getItem(ONBOARDING_KEY) && localStorage.getItem('chitram_user')?.trim());
}

export function markUserOnboarded(name: string): void {
  localStorage.setItem(ONBOARDING_KEY, '1');
  localStorage.setItem('chitram_user', name.trim());
  localStorage.setItem('fp_profile_picker_seen', '1'); // Go straight to Home!
}

export default function NameOnboardingModal({ onDone }: { onDone: () => void }) {
  const { setUserName } = useAppStore();
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  const handleEnter = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = name.trim();
    if (cleaned.length < 2) {
      setError('Please enter your name (at least 2 letters).');
      return;
    }
    markUserOnboarded(cleaned);
    setUserName(cleaned);
    registerFamilyUserPresence(cleaned).catch(() => {});
    onDone();
  };

  return (
    <div className="fixed inset-0 z-[60] bg-[#0B0B0F] flex items-center justify-center p-6">
      <div className="w-full max-w-md rounded-3xl bg-[#16161D] border border-[#272733] p-7 sm:p-8 shadow-2xl space-y-6 text-center">
        <img
          src="./icons/icon-192.png"
          alt="FamilyPlayer"
          className="w-20 h-20 rounded-2xl mx-auto shadow-xl object-cover"
        />

        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E50914]/15 text-[#E50914] text-xs font-bold">
            <Sparkles className="w-3.5 h-3.5" />
            Zero Ads • Whole Family
          </div>
          <h1 className="text-3xl font-extrabold text-[#F4F4F6]">Welcome to FamilyPlayer</h1>
          <p className="text-sm text-[#A1A1AA]">
            Just enter your name to jump straight in. No email, no password, no login.
          </p>
        </div>

        <form onSubmit={handleEnter} className="space-y-4">
          <input
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError('');
            }}
            placeholder="What's your name?"
            maxLength={32}
            autoFocus
            className="w-full min-h-[58px] px-5 rounded-2xl bg-[#0B0B0F] border-2 border-[#272733] focus:border-[#E50914] text-[#F4F4F6] text-lg font-bold text-center focus:outline-none transition-colors"
          />

          {error && <p className="text-sm text-[#E50914] font-medium">{error}</p>}

          <button
            type="submit"
            className="w-full min-h-[58px] rounded-2xl bg-[#E50914] hover:bg-[#c80812] text-white text-lg font-extrabold flex items-center justify-center gap-2 shadow-lg transition-transform active:scale-[0.98]"
          >
            Enter FamilyPlayer
            <ArrowRight className="w-5 h-5" />
          </button>
        </form>
      </div>
    </div>
  );
}
