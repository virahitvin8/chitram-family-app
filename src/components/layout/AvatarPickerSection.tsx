import { useEffect, useState } from 'react';
import { Camera, ImagePlus, X } from 'lucide-react';
import { PRESET_AVATARS } from '../../services/profilePersistenceService';
import type { AvatarCategory, IllustratedAvatarOption } from '../../services/avatarService';
import { useRef } from 'react';

export default function AvatarPickerSection({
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
  const [category, setCategory] = useState<AvatarCategory>('all');
  const [illustrated, setIllustrated] = useState<IllustratedAvatarOption[]>([]);

  useEffect(() => {
    let alive = true;
    import('../../services/avatarService').then((mod) => {
      if (alive) setIllustrated(mod.getIllustratedAvatars());
    });
    return () => {
      alive = false;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const filteredAvatars =
    category === 'all' ? illustrated : illustrated.filter((a) => a.category === category);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  };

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
        canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height);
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
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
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
    const vw = v.videoWidth || size;
    const vh = v.videoHeight || size;
    const minSide = Math.min(vw, vh);
    const sx = (vw - minSide) / 2;
    const sy = (vh - minSide) / 2;
    canvas.getContext('2d')?.drawImage(v, sx, sy, minSide, minSide, 0, 0, size, size);
    onChange(avatarEmoji, canvas.toDataURL('image/jpeg', 0.8));
    stopCamera();
  };

  return (
    <div className="space-y-3 text-left">
      <div className="flex items-center gap-3">
        <div className="w-14 h-14 rounded-2xl bg-[#0c291b] border-2 border-[#4ade80] flex items-center justify-center overflow-hidden text-3xl flex-shrink-0 shadow-md">
          {avatarUrl ? (
            <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
          ) : (
            avatarEmoji
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <input ref={fileInputRef} type="file" accept="image/*" onChange={handleGalleryFile} className="hidden" />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[48px] px-3.5 rounded-xl bg-[#133d28] border border-[#3f7e52] text-[#f8fafc] text-xs font-bold flex items-center gap-1.5"
          >
            <ImagePlus className="w-4 h-4 text-[#4ade80]" />
            Gallery
          </button>
          <button
            type="button"
            onClick={cameraOpen ? stopCamera : handleStartCamera}
            className="min-h-[48px] px-3.5 rounded-xl bg-[#133d28] border border-[#3f7e52] text-[#f8fafc] text-xs font-bold flex items-center gap-1.5"
          >
            <Camera className="w-4 h-4 text-[#38bdf8]" />
            {cameraOpen ? 'Close Cam' : 'Take Selfie'}
          </button>
        </div>
      </div>

      {camError && <p className="text-xs font-bold text-[#fb7185]">{camError}</p>}

      {cameraOpen && (
        <div className="rounded-2xl bg-black/80 p-3 space-y-2">
          <video ref={videoRef} playsInline muted className="w-full max-h-48 rounded-xl object-cover" />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleSnapSelfie}
              className="flex-1 min-h-[48px] rounded-xl bg-[#22C55E] text-[#052e16] font-extrabold text-sm"
            >
              Snap Selfie
            </button>
            <button
              type="button"
              onClick={stopCamera}
              className="min-h-[48px] px-4 rounded-xl bg-[#133d28] text-[#f8fafc] font-bold text-sm flex items-center gap-1"
            >
              <X className="w-4 h-4" />
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-1.5">
        {(['all', 'boys', 'girls', 'playful'] as AvatarCategory[]).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`px-3 py-1.5 rounded-full text-xs font-bold capitalize border ${
              category === cat
                ? 'bg-[#22c55e] text-[#052e16] border-[#15803d]'
                : 'bg-[#0c291b]/90 text-[#cbead5] border-[#3f7e52]/70'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        {filteredAvatars.map((item) => {
          const selected = avatarUrl === item.dataUrl;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChange(avatarEmoji, item.dataUrl)}
              title={`${item.label} (${item.licenseNote})`}
              className={`w-12 h-12 rounded-2xl overflow-hidden border-2 transition-transform ${
                selected
                  ? 'border-[#fbbf24] scale-105 ring-2 ring-[#4ade80]'
                  : 'border-[#3f7e52]/70 opacity-90 hover:opacity-100'
              }`}
            >
              <img src={item.dataUrl} alt={item.label} className="w-full h-full object-cover" />
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-1.5 pt-1">
        {[...PRESET_AVATARS.men, ...PRESET_AVATARS.women, ...PRESET_AVATARS.universal].map((em) => (
          <button
            key={em}
            type="button"
            onClick={() => onChange(em, '')}
            className={`w-10 h-10 rounded-xl text-lg flex items-center justify-center border ${
              !avatarUrl && avatarEmoji === em
                ? 'bg-[#22c55e]/25 border-[#22c55e]'
                : 'bg-[#0c291b]/80 border-[#3f7e52]/60'
            }`}
          >
            {em}
          </button>
        ))}
      </div>
    </div>
  );
}
