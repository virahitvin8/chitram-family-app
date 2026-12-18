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
  PlaySquare,
  Compass,
  CheckCircle2,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { fetchVaultItems } from '../../services/vaultService';
import {
  formatPairCode,
  getOrCreateTvDisplayCode,
  normalizePairCode,
  regenerateTvDisplayCode,
  sendTvCommand,
} from '../../services/tvCastService';

export default function TvConnectPage() {
  const { userName, activeTvCode, setActiveTvCode, tvModeActive, setTvModeActive } = useAppStore();
  const [mode, setMode] = useState<'remote' | 'tv'>(tvModeActive ? 'tv' : 'remote');
  const [inputCode, setInputCode] = useState(activeTvCode || '');
  const [tvCode, setTvCode] = useState(getOrCreateTvDisplayCode);
  const [paired, setPaired] = useState(Boolean(activeTvCode));
  const [status, setStatus] = useState('');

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
      setStatus('Please enter all 6 digits shown on your TV.');
      return;
    }
    setActiveTvCode(cleaned);
    const ok = await sendTvCommand(cleaned, { type: 'pair_ack', from: userName });
    setPaired(ok);
    setStatus(ok ? `Connected to TV ${formatPairCode(cleaned)}!` : 'Could not reach TV channel.');
  };

  const handleRemoteAction = async (
    action: 'play_pause' | 'mute' | 'next' | 'prev' | 'back' | 'home'
  ) => {
    const code = normalizePairCode(inputCode || activeTvCode);
    if (code.length !== 6) return;
    await sendTvCommand(code, { type: 'remote', action, from: userName });
    setStatus(`Sent "${action.replace('_', ' ')}" to TV`);
  };

  const handleNavOnTv = async (
    tab: 'home' | 'livetv' | 'shorts' | 'chat' | 'hub' | 'vault'
  ) => {
    const code = normalizePairCode(inputCode || activeTvCode);
    if (code.length !== 6) return;
    await sendTvCommand(code, { type: 'nav', tab, from: userName });
    setStatus(`Opened ${tab.toUpperCase()} on TV`);
  };

  const handleCastMovie = async (itemId: string) => {
    const code = normalizePairCode(inputCode || activeTvCode);
    const item = vaultItems.find((m) => m.id === itemId);
    if (!item || code.length !== 6) return;
    await sendTvCommand(code, { type: 'cast_media', item, from: userName });
    setStatus(`Casting "${item.title}" to TV!`);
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
            No QR codes. No cables. Enter the 6-digit number from your TV to cast and remote-control everything.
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

      {status && (
        <div className="rounded-xl bg-[#22C55E]/15 border border-[#22C55E]/30 px-4 py-3 text-sm text-[#22C55E] font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5" />
          {status}
        </div>
      )}

      {mode === 'tv' ? (
        <div className="rounded-3xl bg-[#16161D] border-2 border-[#3B82F6]/40 p-8 sm:p-12 text-center space-y-6">
          <div className="w-20 h-20 rounded-3xl bg-[#3B82F6]/20 text-[#3B82F6] flex items-center justify-center mx-auto">
            <Tv className="w-10 h-10" />
          </div>
          <div>
            <p className="text-sm uppercase tracking-widest text-[#A1A1AA] font-bold">
              TV DISPLAY MODE ACTIVE
            </p>
            <h2 className="text-5xl sm:text-7xl font-black tracking-[0.18em] text-[#F4F4F6] mt-3 select-all">
              {formatPairCode(tvCode)}
            </h2>
            <p className="text-sm text-[#A1A1AA] mt-4 max-w-md mx-auto">
              Open FamilyPlayer on your phone → tap <strong>TV Connect</strong> → type this 6-digit number to cast movies, Live TV, Shorts, Games, or Chat directly onto this screen.
            </p>
          </div>
          <button
            onClick={() => {
              const next = regenerateTvDisplayCode();
              setTvCode(next);
              setStatus('Generated new 6-digit TV code.');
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
            <label className="text-xs font-bold text-[#A1A1AA] uppercase">
              Enter 6-Digit Code Shown on TV
            </label>
            <div className="flex gap-3">
              <input
                type="text"
                inputMode="numeric"
                maxLength={7}
                value={inputCode}
                onChange={(e) => setInputCode(e.target.value)}
                placeholder="482-915"
                className="flex-1 min-h-[58px] px-5 rounded-2xl bg-[#0B0B0F] border border-[#272733] text-2xl font-black tracking-[0.2em] text-center text-[#F4F4F6] focus:outline-none focus:border-[#3B82F6]"
              />
              <button
                type="submit"
                className="min-h-[58px] px-6 rounded-2xl bg-[#3B82F6] text-white font-extrabold flex items-center gap-2"
              >
                <Send className="w-5 h-5" />
                Connect
              </button>
            </div>
          </form>

          {/* Remote Controls */}
          <div
            className={`space-y-5 transition-opacity ${
              paired || normalizePairCode(inputCode).length === 6 ? 'opacity-100' : 'opacity-50'
            }`}
          >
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

            {/* Quick Open App Screens on TV */}
            <section className="rounded-2xl bg-[#16161D] border border-[#272733] p-5 space-y-3">
              <h2 className="font-extrabold text-[#F4F4F6]">Open on TV Screen</h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <button
                  onClick={() => handleNavOnTv('livetv')}
                  className="min-h-[56px] rounded-2xl bg-[#20202A] text-[#3B82F6] font-bold flex items-center justify-center gap-2"
                >
                  <Tv className="w-5 h-5" /> Live TV
                </button>
                <button
                  onClick={() => handleNavOnTv('shorts')}
                  className="min-h-[56px] rounded-2xl bg-[#20202A] text-[#A855F7] font-bold flex items-center justify-center gap-2"
                >
                  <PlaySquare className="w-5 h-5" /> Shorts
                </button>
                <button
                  onClick={() => handleNavOnTv('hub')}
                  className="min-h-[56px] rounded-2xl bg-[#20202A] text-[#F59E0B] font-bold flex items-center justify-center gap-2"
                >
                  <Compass className="w-5 h-5" /> Hub & Games
                </button>
                <button
                  onClick={() => handleNavOnTv('chat')}
                  className="min-h-[56px] rounded-2xl bg-[#20202A] text-[#22C55E] font-bold flex items-center justify-center gap-2"
                >
                  <MessageCircle className="w-5 h-5" /> Family Group
                </button>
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
