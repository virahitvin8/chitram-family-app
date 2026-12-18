import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Camera, ImagePlus, Sparkles, X } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import {
  PRESET_AVATARS,
  saveAndPersistProfile,
} from '../../services/profilePersistenceService';

const ONBOARDING_KEY = 'fp_user_onboarded_v1';

export function isUserOnboarded(): boolean {
  return Boolean(localStorage.getItem(ONBOARDING_KEY) && localStorage.getItem('chitram_user')?.trim());
}

export function markUserOnboarded(name: string): void {
  localStorage.setItem(ONBOARDING_KEY, '1');
  localStorage.setItem('chitram_user', name.trim());
  localStorage.setItem('fp_profile_picker_seen', '1');
}

export function AvatarPickerSection({
  avatarEmoji,
  avatarUrl,
  onChange,
}: {
  avatarEmoji: string;
  avatarUrl: string;
  onChange: (emoji: string, url: string) => void;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [camError, setCamError] = useState('');

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  };

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const handleGalleryFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const max = 256;
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
        onChange(avatarEmoji, canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleStartCamera = async () => {
    setCamError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user' },
      });
      streamRef.current = stream;
      setCameraOpen(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      });
    } catch {
      setCamError('Camera permission denied or unavailable.');
    }
  };

  const handleSnapSelfie = () => {
    const v = videoRef.current;
    if (!v) return;
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const vw = v.videoWidth || size;
    const vh = v.videoHeight || size;
    const minSide = Math.min(vw, vh);
    const sx = (vw - minSide) / 2;
    const sy = (vh - minSide) / 2;
    ctx?.drawImage(v, sx, sy, minSide, minSide, 0, 0, size, size);
    onChange(avatarEmoji, canvas.toDataURL('image/jpeg', 0.8));
    stopCamera();
  };

  return (
    <div className="space-y-3 text-left">
      <div className="flex items-center gap-3">
        <div className="w-14 h-14 rounded-2xl bg-[#0c291b] border-2 border-[#22c55e] flex items-center justify-center overflow-hidden text-3xl flex-shrink-0">
          {avatarUrl ? (
            <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
          ) : (
            avatarEmoji
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleGalleryFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[44px] px-3 rounded-xl bg-[#133d28] border border-[#3f7e52] text-[#f8fafc] text-xs font-bold flex items-center gap-1.5"
          >
            <ImagePlus className="w-4 h-4 text-[#22c55e]" />
            Gallery
          </button>
          <button
            type="button"
            onClick={cameraOpen ? stopCamera : handleStartCamera}
            className="min-h-[44px] px-3 rounded-xl bg-[#133d28] border border-[#3f7e52] text-[#f8fafc] text-xs font-bold flex items-center gap-1.5"
          >
            <Camera className="w-4 h-4 text-[#38bdf8]" />
            {cameraOpen ? 'Close Cam' : 'Take Selfie'}
          </button>
        </div>
      </div>

      {camError && <p className="text-xs font-bold text-[#fb7185]">{camError}</p>}

      {cameraOpen && (
        <div className="rounded-2xl bg-black/80 p-3 space-y-2">
          <video
            ref={videoRef}
            playsInline
            muted
            className="w-full max-h-48 rounded-xl object-cover"
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleSnapSelfie}
              className="flex-1 min-h-[44px] rounded-xl bg-[#22C55E] text-[#052e16] font-extrabold text-sm"
            >
              Snap Selfie
            </button>
            <button
              type="button"
              onClick={stopCamera}
              className="min-h-[44px] px-4 rounded-xl bg-[#133d28] text-[#f8fafc] font-bold text-sm flex items-center gap-1"
            >
              <X className="w-4 h-4" />
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="space-y-1.5">
        <div className="flex flex-wrap gap-1.5">
          {[...PRESET_AVATARS.men, ...PRESET_AVATARS.women, ...PRESET_AVATARS.universal].map(
            (em) => (
              <button
                key={em}
                type="button"
                onClick={() => onChange(em, '')}
                className={`w-10 h-10 rounded-xl text-xl flex items-center justify-center border ${
                  !avatarUrl && avatarEmoji === em
                    ? 'bg-[#22c55e]/25 border-[#22c55e]'
                    : 'bg-[#0c291b]/80 border-[#3f7e52]/60'
                }`}
              >
                {em}
              </button>
            )
          )}
        </div>
      </div>
    </div>
  );
}

export default function NameOnboardingModal({ onDone }: { onDone: () => void }) {
  const { setUserName, setUserAvatar } = useAppStore();
  const [name, setName] = useState('');
  const [contactInfo, setContactInfo] = useState('');
  const [avatarEmoji, setAvatarEmoji] = useState('🌟');
  const [avatarUrl, setAvatarUrl] = useState('');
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
    setUserAvatar(avatarEmoji, avatarUrl);
    await saveAndPersistProfile({
      name: cleaned,
      avatarEmoji,
      avatarUrl: avatarUrl || undefined,
      contactInfo: contactInfo.trim() || undefined,
    });
    onDone();
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 overflow-y-auto"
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
        className="relative z-10 w-full max-w-md rounded-[32px] p-6 sm:p-7 text-center space-y-5 fp-pop my-auto"
        style={{
          background: 'linear-gradient(180deg, #fffbeb 0%, #fef3c7 100%)',
          border: '4px solid #b45309',
          boxShadow: '0 10px 0 #78350f, 0 24px 48px rgba(0,0,0,0.35)',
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
          <h1 className="text-2xl sm:text-3xl font-bold text-[#78350f] tracking-tight">
            Welcome Home!
          </h1>
        </div>

        <form onSubmit={handleEnter} className="space-y-4">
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
              className="w-48 sm:w-56 min-h-[52px] px-4 rounded-2xl bg-white border-4 border-[#f59e0b] focus:border-[#16a34a] text-[#451a03] placeholder:text-[#d97706]/50 text-xl sm:text-2xl font-bold text-center focus:outline-none shadow-inner"
            />
            <span>.</span>
          </div>

          <input
            type="text"
            value={contactInfo}
            onChange={(e) => setContactInfo(e.target.value)}
            placeholder="Email or Mobile (optional, for backup)"
            className="w-full min-h-[44px] px-3.5 rounded-xl bg-white/90 border-2 border-[#f59e0b]/70 text-[#451a03] placeholder:text-[#92400e]/60 text-xs font-semibold focus:outline-none focus:border-[#16a34a]"
          />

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
            className="w-full min-h-[56px] rounded-2xl bg-[#22C55E] text-[#052e16] text-lg font-bold flex items-center justify-center gap-2 tracking-wide"
          >
            Let’s Play &amp; Watch
            <ArrowRight className="w-5 h-5" />
          </button>
        </form>
      </div>
    </div>
  );
}
