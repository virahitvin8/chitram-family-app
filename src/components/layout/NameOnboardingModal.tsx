import { useState } from 'react';
import { ArrowRight, KeyRound, PlusCircle, Sparkles } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { saveAndPersistProfile } from '../../services/profilePersistenceService';
import {
  createFamilyRoom,
  joinFamilyRoomByInvite,
  logFamilyActivity,
} from '../../services/familyRoomService';
import AvatarPickerSection from './AvatarPickerSection';
import { isUserOnboarded, markUserOnboarded } from './onboardingState';

export { isUserOnboarded, markUserOnboarded, AvatarPickerSection };

export default function NameOnboardingModal({ onDone }: { onDone: () => void }) {
  const { setUserName, setUserAvatar, setActiveRoom } = useAppStore();
  const [mode, setMode] = useState<'join' | 'create'>('join');
  const [name, setName] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [roomName, setRoomName] = useState('');
  const [avatarEmoji, setAvatarEmoji] = useState('🌿');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleEnter = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = name.trim();
    if (cleaned.length < 2) {
      setError('Type your name (at least 2 letters).');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      let room;
      if (mode === 'join' && roomCode.trim()) {
        room = await joinFamilyRoomByInvite({
          inviteCode: roomCode.trim(),
          displayName: cleaned,
        });
      } else {
        room = await createFamilyRoom({
          roomName: roomName.trim() || `${cleaned}'s Family`,
          displayName: cleaned,
          customCode: mode === 'join' ? undefined : undefined,
        });
      }

      const finalAvatarUrl =
        avatarUrl ||
        (await import('../../services/avatarService')).generateDeterministicAvatarDataUrl(cleaned);
      markUserOnboarded(cleaned);
      setUserName(cleaned);
      setUserAvatar(avatarEmoji, finalAvatarUrl);
      setActiveRoom(room);

      const profile = await saveAndPersistProfile({
        name: cleaned,
        avatarEmoji,
        avatarUrl: finalAvatarUrl,
      });

      if (profile.userId) {
        useAppStore.getState().setUserId(profile.userId);
      }

      await logFamilyActivity({
        roomId: room.id,
        actorName: cleaned,
        eventType: 'member',
        title: `${cleaned} joined ${room.name}`,
        targetTab: 'home',
      });

      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to enter family room.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 overflow-y-auto"
      style={{
        background: 'linear-gradient(180deg, #38bdf8 0%, #60a5fa 32%, #86efac 72%, #16a34a 100%)',
      }}
    >
      <div className="pointer-events-none absolute top-10 left-6 w-28 h-10 rounded-full bg-white/85 shadow-lg fp-welcome-cloud" />
      <div
        className="pointer-events-none absolute top-20 right-10 w-36 h-12 rounded-full bg-white/80 shadow-lg fp-welcome-cloud"
        style={{ animationDelay: '-3s' }}
      />

      <svg
        viewBox="0 0 1440 220"
        className="pointer-events-none absolute bottom-0 -left-4 w-[calc(100%+2rem)] h-36 sm:h-48 fp-welcome-hill"
        preserveAspectRatio="none"
      >
        <path d="M0,120 C240,20 480,190 760,90 C1040,0 1240,150 1440,80 L1440,220 L0,220 Z" fill="#16a34a" />
      </svg>
      <svg
        viewBox="0 0 1440 220"
        className="pointer-events-none absolute bottom-0 -left-4 w-[calc(100%+2rem)] h-36 sm:h-48 fp-welcome-hill"
        style={{ animationDelay: '-3s' }}
        preserveAspectRatio="none"
      >
        <path d="M0,155 C300,90 580,210 900,130 C1150,70 1320,160 1440,125 L1440,220 L0,220 Z" fill="#15803d" />
      </svg>

      <div
        className="relative z-10 w-full max-w-md rounded-[32px] p-6 sm:p-7 text-center space-y-5 fp-pop my-auto"
        style={{
          background: 'linear-gradient(180deg, #fffbeb 0%, #dcfce7 100%)',
          border: '4px solid #15803d',
          boxShadow: '0 10px 0 #14532d, 0 24px 48px rgba(0,0,0,0.35)',
        }}
      >
        <img
          src="./icons/icon-192.png"
          alt="FamilyPlayer"
          className="w-20 h-20 rounded-3xl mx-auto shadow-xl object-cover border-4 border-[#fbbf24] fp-welcome-float"
        />

        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#22c55e] text-[#052e16] text-xs font-extrabold shadow-sm">
            <Sparkles className="w-3.5 h-3.5" />
            FamilyPlayer Island
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#14532d] tracking-tight">
            Welcome Home!
          </h1>
        </div>

        {/* Join Existing Family Code vs Create New Family Room */}
        <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-[#0c291b]/15">
          <button
            type="button"
            onClick={() => {
              setMode('join');
              setError('');
            }}
            className={`min-h-[48px] rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 ${
              mode === 'join' ? 'bg-[#16a34a] text-white shadow' : 'text-[#14532d]'
            }`}
          >
            <KeyRound className="w-4 h-4" />
            Join Family Code
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('create');
              setError('');
            }}
            className={`min-h-[48px] rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 ${
              mode === 'create' ? 'bg-[#16a34a] text-white shadow' : 'text-[#14532d]'
            }`}
          >
            <PlusCircle className="w-4 h-4" />
            Create Family
          </button>
        </div>

        <form onSubmit={handleEnter} className="space-y-4">
          <div className="flex items-center justify-center gap-2 text-2xl sm:text-3xl font-bold text-[#14532d] flex-wrap">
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
              className="w-48 sm:w-56 min-h-[52px] px-4 rounded-2xl bg-white border-4 border-[#22c55e] focus:border-[#15803d] text-[#052e16] placeholder:text-[#16a34a]/50 text-xl sm:text-2xl font-bold text-center focus:outline-none shadow-inner"
            />
            <span>.</span>
          </div>

          {mode === 'join' ? (
            <input
              type="text"
              value={roomCode}
              onChange={(e) => {
                setRoomCode(e.target.value.toUpperCase());
                setError('');
              }}
              placeholder="Family Invite Code (leave blank to auto-create)"
              className="w-full min-h-[48px] px-3.5 rounded-xl bg-white/95 border-2 border-[#16a34a]/60 text-[#052e16] placeholder:text-[#15803d]/55 text-xs font-bold uppercase tracking-wide focus:outline-none focus:border-[#15803d]"
            />
          ) : (
            <input
              type="text"
              value={roomName}
              onChange={(e) => setRoomName(e.target.value)}
              placeholder="Family Room Name (e.g., Green Valley Home)"
              className="w-full min-h-[48px] px-3.5 rounded-xl bg-white/95 border-2 border-[#16a34a]/60 text-[#052e16] placeholder:text-[#15803d]/55 text-xs font-bold focus:outline-none focus:border-[#15803d]"
            />
          )}

          <AvatarPickerSection
            avatarEmoji={avatarEmoji}
            avatarUrl={avatarUrl}
            onChange={(em, url) => {
              setAvatarEmoji(em);
              setAvatarUrl(url);
            }}
          />

          {error && <p className="text-sm font-extrabold text-[#be123c]">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[56px] rounded-2xl bg-[#22C55E] text-[#052e16] text-lg font-bold flex items-center justify-center gap-2 tracking-wide"
          >
            {submitting ? 'Setting Up Room...' : 'Let’s Play & Watch'}
            <ArrowRight className="w-5 h-5" />
          </button>
        </form>
      </div>
    </div>
  );
}
