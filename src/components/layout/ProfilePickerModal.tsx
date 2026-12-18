import { useState } from 'react';
import { Lock, X } from 'lucide-react';
import { AGE_PROFILES, type AgeBracket } from '../../types/profile';
import { useProfileStore } from '../../store/useProfileStore';
import ParentGate from './ParentGate';

export default function ProfilePickerModal() {
  const { activeBracket, showProfilePicker, setActiveBracket, setShowProfilePicker } =
    useProfileStore();
  const [pendingBracket, setPendingBracket] = useState<AgeBracket | null>(null);

  if (!showProfilePicker) return null;

  const isCurrentlyKid = activeBracket === 'little' || activeBracket === 'explorer';

  const handleSelect = (bracket: AgeBracket, pinProtected: boolean) => {
    if (isCurrentlyKid && pinProtected) {
      setPendingBracket(bracket);
      return;
    }
    setActiveBracket(bracket);
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0B0B0F]/95 backdrop-blur-xl flex flex-col items-center justify-center p-6 overflow-y-auto">
      <div className="w-full max-w-3xl space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#F4F4F6]">
              Who is watching?
            </h1>
            <p className="text-sm text-[#A1A1AA] mt-1">
              Choose an age profile to customize movies, Live TV, games, and learning.
            </p>
          </div>
          <button
            onClick={() => setShowProfilePicker(false)}
            className="w-12 h-12 rounded-2xl bg-[#16161D] border border-[#272733] flex items-center justify-center text-[#A1A1AA] hover:text-white"
            aria-label="Close profile picker"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
          {AGE_PROFILES.map((profile) => {
            const isActive = profile.bracket === activeBracket;
            return (
              <button
                key={profile.id}
                onClick={() => handleSelect(profile.bracket, profile.pinProtected)}
                className={`group relative flex flex-col items-center justify-center p-5 rounded-3xl border-2 transition-all min-h-[150px] focus-visible:outline focus-visible:outline-3 focus-visible:outline-[#E50914] ${
                  isActive
                    ? 'bg-[#20202A] border-[#E50914] scale-[1.02]'
                    : 'bg-[#16161D] border-[#272733] hover:border-[#3f3f52]'
                }`}
              >
                <div
                  className="w-16 h-16 rounded-2xl flex items-center justify-center text-4xl mb-3 shadow-lg"
                  style={{ backgroundColor: `${profile.color}22`, border: `2px solid ${profile.color}55` }}
                >
                  {profile.avatar}
                </div>
                <span className="text-base font-bold text-[#F4F4F6] text-center">
                  {profile.name}
                </span>
                <span className="text-xs text-[#A1A1AA] mt-0.5">{profile.ageLabel}</span>
                {isCurrentlyKid && profile.pinProtected && (
                  <span className="absolute top-3 right-3 text-[#A1A1AA]">
                    <Lock className="w-4 h-4" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <ParentGate
        open={pendingBracket !== null}
        title="Switch to Older Profile"
        onSuccess={() => {
          if (pendingBracket) setActiveBracket(pendingBracket);
          setPendingBracket(null);
        }}
        onCancel={() => setPendingBracket(null)}
      />
    </div>
  );
}
