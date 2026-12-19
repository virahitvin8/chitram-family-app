import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Tv,
  Smartphone,
  RefreshCw,
  Send,
  Play,
  VolumeX,
  SkipBack,
  SkipForward,
  Home,
  ArrowLeft,
  Film,
  MessageCircle,
  Youtube,
  Compass,
  CheckCircle2,
  AlertCircle,
  Image as ImageIcon,
  ExternalLink,
  Loader2,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { fetchVaultItems } from '../../services/vaultService';
import {
  formatPairCode,
  getOrCreateTvDisplayCode,
  normalizePairCode,
  regenerateTvDisplayCode,
  sendTvCommand,
  subscribeToTvChannel,
} from '../../services/tvCastService';

export default function TvConnectPage() {
  const { userName, activeTvCode, setActiveTvCode, tvModeActive, setTvModeActive } = useAppStore();
  const [mode, setMode] = useState<'remote' | 'tv'>(tvModeActive ? 'tv' : 'remote');
  const [inputCode, setInputCode] = useState(activeTvCode || '');
  const [tvCode, setTvCode] = useState(getOrCreateTvDisplayCode);
  const [paired, setPaired] = useState(false);
  const [searching, setSearching] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  const { data: vaultItems = [] } = useQuery({
    queryKey: ['vault-items'],
    queryFn: fetchVaultItems,
  });

  useEffect(() => {
    setTvModeActive(mode === 'tv');
  }, [mode, setTvModeActive]);

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = normalizePairCode(inputCode);
    if (cleaned.length !== 6) {
      setPaired(false);
      setStatus({ ok: false, text: 'Please enter all 6 digits shown on your TV.' });
      return;
    }

    setSearching(true);
    setPaired(false);
    setStatus({ ok: true, text: 'Searching for TV...' });

    const acked = await new Promise<string | null>((resolve) => {
      let settled = false;
      const timer = window.setTimeout(() => {
        if (!settled) {
          settled = true;
          resolve(null);
        }
      }, 5000);

      const ch = subscribeToTvChannel(
        cleaned,
        (cmd) => {
          if (cmd.type === 'pair_ack' && !settled) {
            settled = true;
            window.clearTimeout(timer);
            resolve(cmd.from || 'Family TV');
          }
        },
        (subStatus) => {
          if (subStatus === 'SUBSCRIBED') {
            sendTvCommand(cleaned, { type: 'pair_request', from: userName }).catch(() => {});
          }
        }
      );

      // Cleanup channel once resolved
      window.setTimeout(() => {
        ch.unsubscribe().catch(() => {});
      }, 5200);
    });

    setSearching(false);
    if (acked) {
      setActiveTvCode(cleaned);
      setPaired(true);
      setStatus({ ok: true, text: `Connected to TV (${acked}) • ${formatPairCode(cleaned)}` });
    } else {
      setPaired(false);
      setStatus({
        ok: false,
        text: `No TV responded on ${formatPairCode(cleaned)}. Make sure the TV is open on "This Device is TV".`,
      });
    }
  };

  const handleRemoteAction = async (
    action: 'play_pause' | 'mute' | 'next' | 'prev' | 'back' | 'home'
  ) => {
    const code = normalizePairCode(inputCode || activeTvCode);
    if (code.length !== 6) return;
    await sendTvCommand(code, { type: 'remote', action, from: userName });
    setStatus({ ok: true, text: `Sent "${action.replace('_', ' ')}" to TV` });
  };

  const handleNavOnTv = async (
    tab: 'home' | 'livetv' | 'youtube' | 'chat' | 'funhub' | 'vault'
  ) => {
    const code = normalizePairCode(inputCode || activeTvCode);
    if (code.length !== 6) return;
    await sendTvCommand(code, { type: 'nav', tab, from: userName });
    setStatus({ ok: true, text: `Opened ${tab.toUpperCase()} on TV` });
  };

  const handleGameControl = async (
    action: 'launch' | 'roll_dice' | 'up' | 'down' | 'left' | 'right' | 'select',
    game?: 'chess' | 'board' | 'arcade' | 'brain'
  ) => {
    const code = normalizePairCode(inputCode || activeTvCode);
    if (code.length !== 6) {
      setStatus({ ok: false, text: 'Connect to a 6-digit TV code first.' });
      return;
    }
    await sendTvCommand(code, { type: 'game_control', game, action, from: userName });
    setStatus({
      ok: true,
      text: game ? `Opened ${game.toUpperCase()} on TV` : `Sent game control "${action.replace('_', ' ')}" to TV`,
    });
  };

  const handleCastMovie = async (itemId: string) => {
    const code = normalizePairCode(inputCode || activeTvCode);
    const item = vaultItems.find((m) => m.id === itemId);
    if (!item || code.length !== 6) return;
    await sendTvCommand(code, { type: 'cast_media', item, from: userName });
    setStatus({ ok: true, text: `Casting "${item.title}" to TV!` });
  };

  const handleGalleryPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const code = normalizePairCode(inputCode || activeTvCode);
    if (!file || code.length !== 6) {
      if (code.length !== 6) {
        setStatus({ ok: false, text: 'Connect to a 6-digit TV code first.' });
      }
      return;
    }

    const isVideo = file.type.startsWith('video/');
    if (isVideo && file.size > 8 * 1024 * 1024) {
      setStatus({
        ok: false,
        text: 'Video is larger than 8 MB for instant broadcast. Upload it to Family Vault to cast any size!',
      });
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      const rawUrl = String(reader.result || '');
      if (!rawUrl) return;

      if (!isVideo) {
        const img = new Image();
        img.onload = async () => {
          const maxDim = 1280;
          const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          const ctx = canvas.getContext('2d');
          if (!ctx) return;
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const compressed = canvas.toDataURL('image/jpeg', 0.78);
          await sendTvCommand(code, {
            type: 'cast_gallery',
            mediaType: 'image',
            dataUrl: compressed,
            title: file.name,
            from: userName,
          });
          setStatus({ ok: true, text: `Cast photo "${file.name}" to TV!` });
        };
        img.src = rawUrl;
      } else {
        await sendTvCommand(code, {
          type: 'cast_gallery',
          mediaType: 'video',
          dataUrl: rawUrl,
          title: file.name,
          from: userName,
        });
        setStatus({ ok: true, text: `Cast video "${file.name}" to TV!` });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6 pb-8 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#F4F4F6] flex items-center gap-2.5">
            <Tv className="w-7 h-7 text-[#3B82F6]" />
            TV Connect (6-Digit Number Pairing)
          </h1>
          <p className="text-sm text-[#A1A1AA] mt-0.5">
            No QR codes. No cables. Real 2-way handshake to cast movies, gallery photos, and remote-control TV.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => setMode('remote')}
            className={`min-h-[48px] px-4 rounded-xl text-sm font-bold flex items-center gap-2 ${
              mode === 'remote'
                ? 'bg-[#E50914] text-white'
                : 'bg-[#16161D] text-[#A1A1AA] border border-[#272733]'
            }`}
          >
            <Smartphone className="w-4 h-4" />
            Phone Remote
          </button>
          <button
            onClick={() => setMode('tv')}
            className={`min-h-[48px] px-4 rounded-xl text-sm font-bold flex items-center gap-2 ${
              mode === 'tv'
                ? 'bg-[#3B82F6] text-white'
                : 'bg-[#16161D] text-[#A1A1AA] border border-[#272733]'
            }`}
          >
            <Tv className="w-4 h-4" />
            This Device is TV
          </button>
        </div>
      </div>

      {/* Clear 3-Step How to Connect Box */}
      <div className="rounded-2xl bg-[#16161D] border border-[#272733] p-4 grid sm:grid-cols-3 gap-3 text-xs">
        <div className="rounded-xl bg-[#0B0B0F] p-3 border border-[#272733]">
          <p className="font-extrabold text-[#3B82F6]">1. Open on TV</p>
          <p className="text-[#A1A1AA] mt-1">
            Tap <strong>This Device is TV</strong> on your TV to show the 6-digit code.
          </p>
        </div>
        <div className="rounded-xl bg-[#0B0B0F] p-3 border border-[#272733]">
          <p className="font-extrabold text-[#F59E0B]">2. Enter Code on Phone</p>
          <p className="text-[#A1A1AA] mt-1">
            On your phone tap <strong>Phone Remote</strong> and type the 6-digit code.
          </p>
        </div>
        <div className="rounded-xl bg-[#0B0B0F] p-3 border border-[#272733]">
          <p className="font-extrabold text-[#22C55E]">3. Tap Connect to TV</p>
          <p className="text-[#A1A1AA] mt-1">
            Wait for the green confirmation, then cast movies, gallery photos, or control TV!
          </p>
        </div>
      </div>

      {status && (
        <div
          className={`rounded-xl px-4 py-3 text-sm font-semibold flex items-center gap-2 border ${
            status.ok
              ? 'bg-[#22C55E]/15 border-[#22C55E]/30 text-[#22C55E]'
              : 'bg-[#E50914]/15 border-[#E50914]/30 text-[#fb7185]'
          }`}
        >
          {searching ? (
            <Loader2 className="w-5 h-5 animate-spin flex-shrink-0" />
          ) : status.ok ? (
            <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
          )}
          <span>{status.text}</span>
        </div>
      )}

      {mode === 'tv' ? (
        <div className="rounded-3xl bg-[#16161D] border-2 border-[#3B82F6]/40 p-8 sm:p-12 text-center space-y-6">
          <div className="w-20 h-20 rounded-3xl bg-[#3B82F6]/20 text-[#3B82F6] flex items-center justify-center mx-auto">
            <Tv className="w-10 h-10" />
          </div>
          <div>
            <p className="text-sm uppercase tracking-widest text-[#A1A1AA] font-bold">
              TV DISPLAY MODE ACTIVE • LISTENING ACROSS ALL TABS
            </p>
            <h2 className="text-5xl sm:text-7xl font-black tracking-[0.18em] text-[#F4F4F6] mt-3 select-all">
              {formatPairCode(tvCode)}
            </h2>
            <p className="text-sm text-[#A1A1AA] mt-4 max-w-md mx-auto">
              Type this 6-digit number on your phone to pair, cast movies or gallery photos, and remote-control this TV.
            </p>
          </div>
          <button
            onClick={() => {
              const next = regenerateTvDisplayCode();
              setTvCode(next);
              setStatus({ ok: true, text: 'Generated new 6-digit TV code.' });
            }}
            className="min-h-[52px] px-6 rounded-2xl bg-[#20202A] border border-[#272733] text-[#F4F4F6] font-bold inline-flex items-center gap-2"
          >
            <RefreshCw className="w-5 h-5" />
            Generate New Code
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Pair Form */}
          <form
            onSubmit={handleConnect}
            className="rounded-2xl bg-[#16161D] border border-[#272733] p-5 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-bold text-[#A1A1AA] uppercase">
                Enter 6-Digit Code Shown on TV
              </label>
              {paired && (
                <span className="px-2.5 py-1 rounded-full bg-[#22C55E]/20 text-[#22C55E] text-xs font-bold">
                  Connected to TV
                </span>
              )}
            </div>
            <div className="flex flex-wrap sm:flex-nowrap gap-3">
              <input
                type="text"
                inputMode="numeric"
                maxLength={7}
                value={inputCode}
                onChange={(e) => {
                  setInputCode(e.target.value);
                  setPaired(false);
                }}
                placeholder="482-915"
                className="flex-1 min-w-[180px] min-h-[58px] px-5 rounded-2xl bg-[#0B0B0F] border border-[#272733] text-2xl font-black tracking-[0.2em] text-center text-[#F4F4F6] focus:outline-none focus:border-[#3B82F6]"
              />
              <button
                type="submit"
                disabled={searching}
                className="min-h-[58px] px-6 rounded-2xl bg-[#3B82F6] text-white font-extrabold flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {searching ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
                {searching ? 'Searching...' : 'Connect to TV'}
              </button>
            </div>
          </form>

          {/* Play from Gallery */}
          <section className="rounded-2xl bg-[#16161D] border border-[#272733] p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-extrabold text-[#F4F4F6] flex items-center gap-2">
                <ImageIcon className="w-5 h-5 text-[#22C55E]" />
                Play from Gallery
              </h2>
              <p className="text-xs text-[#A1A1AA] mt-0.5">
                Pick any photo or short video from your phone gallery to show full-screen on TV.
              </p>
            </div>
            <label className="min-h-[52px] px-5 rounded-2xl bg-[#22C55E] text-black font-extrabold flex items-center gap-2 cursor-pointer">
              <ImageIcon className="w-5 h-5" />
              Pick Photo / Video
              <input
                type="file"
                accept="image/*,video/*"
                onChange={handleGalleryPick}
                className="hidden"
              />
            </label>
          </section>

          {/* Remote Controls */}
          <div className={`space-y-5 transition-opacity ${paired ? 'opacity-100' : 'opacity-65'}`}>
            <section className="rounded-2xl bg-[#16161D] border border-[#272733] p-5 space-y-4">
              <h2 className="font-extrabold text-[#F4F4F6]">Remote Control Pad</h2>
              <div className="grid grid-cols-3 gap-3 max-w-sm mx-auto">
                <button
                  onClick={() => handleRemoteAction('prev')}
                  className="min-h-[60px] rounded-2xl bg-[#20202A] hover:bg-[#2a2a36] text-white flex items-center justify-center"
                  aria-label="Previous"
                >
                  <SkipBack className="w-6 h-6" />
                </button>
                <button
                  onClick={() => handleRemoteAction('play_pause')}
                  className="min-h-[60px] rounded-2xl bg-[#E50914] text-white flex items-center justify-center shadow-lg"
                  aria-label="Play or Pause"
                >
                  <Play className="w-7 h-7 fill-current" />
                </button>
                <button
                  onClick={() => handleRemoteAction('next')}
                  className="min-h-[60px] rounded-2xl bg-[#20202A] hover:bg-[#2a2a36] text-white flex items-center justify-center"
                  aria-label="Next"
                >
                  <SkipForward className="w-6 h-6" />
                </button>
                <button
                  onClick={() => handleRemoteAction('back')}
                  className="min-h-[56px] rounded-2xl bg-[#20202A] text-[#F4F4F6] font-bold flex items-center justify-center gap-1.5"
                >
                  <ArrowLeft className="w-5 h-5" />
                  Back
                </button>
                <button
                  onClick={() => handleRemoteAction('home')}
                  className="min-h-[56px] rounded-2xl bg-[#20202A] text-[#F4F4F6] font-bold flex items-center justify-center gap-1.5"
                >
                  <Home className="w-5 h-5" />
                  Home
                </button>
                <button
                  onClick={() => handleRemoteAction('mute')}
                  className="min-h-[56px] rounded-2xl bg-[#20202A] text-[#F4F4F6] font-bold flex items-center justify-center gap-1.5"
                >
                  <VolumeX className="w-5 h-5" />
                  Mute
                </button>
              </div>
            </section>

            {/* Fun Hub Game Console & D-Pad for TV */}
            <section className="rounded-2xl bg-[#16161D] border border-[#272733] p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-extrabold text-[#F4F4F6] flex items-center gap-2">
                  <Compass className="w-5 h-5 text-[#22C55E]" />
                  Fun Hub TV Game Console
                </h2>
                <span className="text-[11px] font-bold text-[#2dd4bf]">Control TV Games</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <button
                  onClick={() => handleGameControl('launch', 'chess')}
                  className="min-h-[48px] rounded-xl bg-[#20202A] hover:bg-[#2a2a36] text-[#F4F4F6] text-xs font-extrabold"
                >
                  ♟️ Chess on TV
                </button>
                <button
                  onClick={() => handleGameControl('launch', 'board')}
                  className="min-h-[48px] rounded-xl bg-[#20202A] hover:bg-[#2a2a36] text-[#F4F4F6] text-xs font-extrabold"
                >
                  🎲 Ludo / Snakes
                </button>
                <button
                  onClick={() => handleGameControl('launch', 'arcade')}
                  className="min-h-[48px] rounded-xl bg-[#20202A] hover:bg-[#2a2a36] text-[#F4F4F6] text-xs font-extrabold"
                >
                  🕹️ Arcade on TV
                </button>
                <button
                  onClick={() => handleGameControl('launch', 'brain')}
                  className="min-h-[48px] rounded-xl bg-[#20202A] hover:bg-[#2a2a36] text-[#F4F4F6] text-xs font-extrabold"
                >
                  🧠 Brain Games
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2 max-w-[260px] mx-auto pt-1">
                <div />
                <button
                  onClick={() => handleGameControl('up')}
                  className="min-h-[48px] rounded-xl bg-[#20202A] text-white font-black"
                >
                  ↑
                </button>
                <div />
                <button
                  onClick={() => handleGameControl('left')}
                  className="min-h-[48px] rounded-xl bg-[#20202A] text-white font-black"
                >
                  ←
                </button>
                <button
                  onClick={() => handleGameControl('roll_dice')}
                  className="min-h-[48px] rounded-xl bg-[#22C55E] text-[#052e16] text-xs font-black"
                >
                  🎲 Roll
                </button>
                <button
                  onClick={() => handleGameControl('right')}
                  className="min-h-[48px] rounded-xl bg-[#20202A] text-white font-black"
                >
                  →
                </button>
                <div />
                <button
                  onClick={() => handleGameControl('down')}
                  className="min-h-[48px] rounded-xl bg-[#20202A] text-white font-black"
                >
                  ↓
                </button>
                <button
                  onClick={() => handleGameControl('select')}
                  className="min-h-[48px] rounded-xl bg-[#3B82F6] text-white text-xs font-black"
                >
                  OK
                </button>
              </div>
            </section>

            {/* Open Apps on TV */}
            <section className="rounded-2xl bg-[#16161D] border border-[#272733] p-5 space-y-4">
              <h2 className="font-extrabold text-[#F4F4F6]">Open Apps on TV</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <button
                  onClick={() => handleNavOnTv('youtube')}
                  className="min-h-[56px] rounded-2xl bg-[#20202A] text-[#E50914] font-bold flex items-center justify-center gap-2"
                >
                  <Youtube className="w-5 h-5" /> YouTube
                </button>
                <button
                  onClick={() => handleNavOnTv('livetv')}
                  className="min-h-[56px] rounded-2xl bg-[#20202A] text-[#3B82F6] font-bold flex items-center justify-center gap-2"
                >
                  <Tv className="w-5 h-5" /> Live TV
                </button>
                <button
                  onClick={() => handleNavOnTv('vault')}
                  className="min-h-[56px] rounded-2xl bg-[#20202A] text-[#fbbf24] font-bold flex items-center justify-center gap-2"
                >
                  <Film className="w-5 h-5" /> Movies
                </button>
                <button
                  onClick={() => handleNavOnTv('funhub')}
                  className="min-h-[56px] rounded-2xl bg-[#20202A] text-[#A855F7] font-bold flex items-center justify-center gap-2"
                >
                  <Compass className="w-5 h-5" /> Fun Hub
                </button>
                <button
                  onClick={() => handleNavOnTv('chat')}
                  className="min-h-[56px] rounded-2xl bg-[#20202A] text-[#22C55E] font-bold flex items-center justify-center gap-2"
                >
                  <MessageCircle className="w-5 h-5" /> Family Group
                </button>
              </div>

              <div className="pt-2 border-t border-[#272733] flex flex-wrap gap-2">
                <a
                  href="https://www.youtube.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[48px] px-4 rounded-xl bg-[#0B0B0F] border border-[#272733] text-xs font-bold text-[#F4F4F6] flex items-center gap-1.5"
                >
                  <ExternalLink className="w-4 h-4 text-[#E50914]" />
                  YouTube App
                </a>
                <a
                  href="https://wa.me/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[48px] px-4 rounded-xl bg-[#0B0B0F] border border-[#272733] text-xs font-bold text-[#F4F4F6] flex items-center gap-1.5"
                >
                  <ExternalLink className="w-4 h-4 text-[#22C55E]" />
                  WhatsApp
                </a>
                <a
                  href="https://www.google.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[48px] px-4 rounded-xl bg-[#0B0B0F] border border-[#272733] text-xs font-bold text-[#F4F4F6] flex items-center gap-1.5"
                >
                  <ExternalLink className="w-4 h-4 text-[#3B82F6]" />
                  Browser
                </a>
              </div>
            </section>

            {/* Cast Any Vault Movie to TV */}
            {vaultItems.length > 0 && (
              <section className="rounded-2xl bg-[#16161D] border border-[#272733] p-5 space-y-3">
                <h2 className="font-extrabold text-[#F4F4F6]">Cast a Movie to TV</h2>
                <div className="grid sm:grid-cols-2 gap-3">
                  {vaultItems.slice(0, 8).map((item) => (
                    <button
                      key={item.id}
                      onClick={() => handleCastMovie(item.id)}
                      className="min-h-[56px] p-3 rounded-2xl bg-[#0B0B0F] border border-[#272733] hover:border-[#3B82F6] text-left flex items-center gap-3"
                    >
                      <Film className="w-5 h-5 text-[#E50914] flex-shrink-0" />
                      <span className="font-bold text-sm text-[#F4F4F6] truncate flex-1">
                        {item.title}
                      </span>
                      <span className="text-xs font-bold text-[#3B82F6]">CAST →</span>
                    </button>
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
