import { useState } from 'react';
import {
  UserCheck,
  Shield,
  Key,
  Tv,
  Bell,
  RefreshCw,
  Globe,
  CheckCircle2,
  Download,
  Lock,
  BookOpen,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { useProfileStore } from '../../store/useProfileStore';
import { NGRK_FAMILIES } from '../../app/constants';
import { saveParentPin, clearParentPin, hasParentPin } from '../../lib/pin';
import { getYouTubeApiKey, setCustomYouTubeApiKey } from '../../services/youtubeService';
import { getCustomIptvSources, saveCustomIptvSources } from '../../services/tvService';
import { isSafeHttpUrl } from '../../services/linkNormalizer';
import { checkForOtaUpdate, getCurrentAppVersion, type OtaCheckResult } from '../../services/otaService';
import { getTodayMinutes } from '../../services/screenTime';
import ParentGate from '../../components/layout/ParentGate';

export default function SettingsPage() {
  const {
    userName,
    setUserName,
    lang,
    setLang,
    notificationsEnabled,
    setNotificationsEnabled,
    setActiveTab,
  } = useAppStore();
  const { activeBracket, setShowProfilePicker, getActiveProfile } = useProfileStore();
  const profile = getActiveProfile();

  const [newPin, setNewPin] = useState('');
  const [pinSaved, setPinSaved] = useState(hasParentPin());
  const [ytKey, setYtKey] = useState(getYouTubeApiKey);
  const [m3uName, setM3uName] = useState('');
  const [m3uUrl, setM3uUrl] = useState('');
  const [customSources, setCustomSources] = useState(getCustomIptvSources);
  const [otaStatus, setOtaStatus] = useState<OtaCheckResult | null>(null);
  const [checkingOta, setCheckingOta] = useState(false);
  const [msg, setMsg] = useState('');
  const [parentUnlocked, setParentUnlocked] = useState(false);
  const [showParentGate, setShowParentGate] = useState(false);

  const isKidProfile = activeBracket === 'little' || activeBracket === 'explorer';
  const showParentControls = !isKidProfile || parentUnlocked;

  const allFamilyMembers = NGRK_FAMILIES.flatMap((f) => f.members);

  const handleSavePin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPin.trim().length < 4) return;
    await saveParentPin(newPin.trim());
    setPinSaved(true);
    setNewPin('');
    setMsg('Parent PIN saved.');
  };

  const handleAddM3u = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSafeHttpUrl(m3uUrl.trim())) {
      setMsg('Please enter a valid http/https M3U URL.');
      return;
    }
    const next = [
      ...customSources,
      {
        id: `custom_${Date.now()}`,
        name: m3uName.trim() || 'Custom IPTV',
        url: m3uUrl.trim(),
        enabled: true,
      },
    ];
    saveCustomIptvSources(next);
    setCustomSources(next);
    setM3uName('');
    setM3uUrl('');
    setMsg('Custom M3U playlist added.');
  };

  const handleCheckOta = async () => {
    setCheckingOta(true);
    const res = await checkForOtaUpdate(true);
    setOtaStatus(res);
    setCheckingOta(false);
  };

  const handleToggleNotifications = async () => {
    const next = !notificationsEnabled;
    if (next && typeof Notification !== 'undefined' && Notification.permission === 'default') {
      await Notification.requestPermission().catch(() => {});
    }
    setNotificationsEnabled(next);
  };

  return (
    <div className="space-y-6 pb-8 max-w-3xl">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-2xl font-extrabold text-[#F4F4F6]">Settings & Parent Controls</h1>
        <button
          onClick={() => setActiveTab('guide')}
          className="min-h-[48px] px-4 rounded-xl bg-[#20202A] text-[#F4F4F6] text-sm font-bold flex items-center gap-2"
        >
          <BookOpen className="w-4 h-4 text-[#3B82F6]" />
          How It Works
        </button>
      </div>

      {msg && (
        <div className="rounded-xl bg-[#22C55E]/15 border border-[#22C55E]/30 px-4 py-3 text-sm text-[#22C55E] font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5" />
          {msg}
        </div>
      )}

      {/* Family Identity & Profile */}
      <section className="rounded-2xl bg-[#16161D] border border-[#272733] p-5 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <UserCheck className="w-6 h-6 text-[#3B82F6]" />
            <div>
              <h2 className="font-bold text-[#F4F4F6]">Your Family Identity & Age Profile</h2>
              <p className="text-xs text-[#A1A1AA]">
                Active: {profile.avatar} {profile.name} • Today: {getTodayMinutes(activeBracket)} min
              </p>
            </div>
          </div>
          <button
            onClick={() => setShowProfilePicker(true)}
            className="min-h-[48px] px-4 rounded-xl bg-[#20202A] text-[#F4F4F6] text-sm font-bold"
          >
            Switch Profile
          </button>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-bold text-[#A1A1AA] uppercase">
            Your Display Name (No Login Required — Used for Chat & Progress)
          </label>
          <input
            type="text"
            value={userName}
            onChange={(e) => setUserName(e.target.value)}
            placeholder="Enter your name"
            className="w-full min-h-[48px] px-4 rounded-xl bg-[#0B0B0F] border border-[#272733] text-[#F4F4F6] text-sm focus:outline-none focus:border-[#E50914]"
          />
          <div className="flex flex-wrap gap-2 pt-1">
            {allFamilyMembers.map((member) => (
              <button
                key={member}
                onClick={() => setUserName(member)}
                className={`min-h-[48px] px-3.5 rounded-xl text-sm font-bold ${
                  userName.toLowerCase() === member.toLowerCase()
                    ? 'bg-[#E50914] text-white'
                    : 'bg-[#0B0B0F] text-[#A1A1AA] border border-[#272733]'
                }`}
              >
                {member}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* OTA Updates (Automatic Git -> Phone) */}
      <section className="rounded-2xl bg-[#16161D] border border-[#272733] p-5 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <RefreshCw className="w-6 h-6 text-[#22C55E]" />
            <div>
              <h2 className="font-bold text-[#F4F4F6]">Over-The-Air (OTA) Updates</h2>
              <p className="text-xs text-[#A1A1AA]">
                Current Version: v{getCurrentAppVersion()} • Auto-syncs with GitHub releases
              </p>
            </div>
          </div>
          <button
            onClick={handleCheckOta}
            disabled={checkingOta}
            className="min-h-[48px] px-4 rounded-xl bg-[#22C55E] text-black font-bold text-sm flex items-center gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${checkingOta ? 'animate-spin' : ''}`} />
            {checkingOta ? 'Checking...' : 'Check for Updates'}
          </button>
        </div>

        {otaStatus && (
          <div className="rounded-xl bg-[#0B0B0F] border border-[#272733] p-3.5 text-sm space-y-2">
            {otaStatus.appliedOta ? (
              <p className="text-[#22C55E] font-semibold">
                OTA update v{otaStatus.latestVersion} downloaded and applied! Restart app to enjoy.
              </p>
            ) : otaStatus.updateAvailable ? (
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <span className="text-[#F59E0B] font-semibold">
                  Update available: v{otaStatus.latestVersion}
                </span>
                {otaStatus.apkUrl && (
                  <a
                    href={otaStatus.apkUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[48px] px-4 rounded-xl bg-[#E50914] text-white font-bold text-xs flex items-center gap-1.5"
                  >
                    <Download className="w-4 h-4" />
                    Download APK
                  </a>
                )}
              </div>
            ) : (
              <p className="text-[#A1A1AA]">You are on the latest version (v{otaStatus.currentVersion}).</p>
            )}
          </div>
        )}
      </section>

      {/* Language & Notifications */}
      <section className="rounded-2xl bg-[#16161D] border border-[#272733] p-5 grid sm:grid-cols-2 gap-4">
        <button
          onClick={() => setLang(lang === 'en' ? 'te' : 'en')}
          className="min-h-[56px] px-4 rounded-xl bg-[#20202A] text-[#F4F4F6] font-bold flex items-center justify-between"
        >
          <span className="flex items-center gap-2">
            <Globe className="w-5 h-5 text-[#3B82F6]" />
            Language
          </span>
          <span className="text-sm text-[#F59E0B]">{lang === 'en' ? 'English' : 'తెలుగు'}</span>
        </button>

        <button
          onClick={handleToggleNotifications}
          className="min-h-[56px] px-4 rounded-xl bg-[#20202A] text-[#F4F4F6] font-bold flex items-center justify-between"
        >
          <span className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-[#22C55E]" />
            Chat Notifications
          </span>
          <span className="text-sm text-[#22C55E]">{notificationsEnabled ? 'ON' : 'OFF'}</span>
        </button>
      </section>

      {!showParentControls ? (
        <section className="rounded-2xl bg-[#16161D] border border-[#272733] p-5 flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[#E50914]/15 flex items-center justify-center">
              <Lock className="w-6 h-6 text-[#E50914]" />
            </div>
            <div>
              <h2 className="font-bold text-[#F4F4F6]">Parent Controls Locked</h2>
              <p className="text-xs text-[#A1A1AA]">
                Parent PIN, YouTube API key, and Custom IPTV playlists are protected in kid profiles.
              </p>
            </div>
          </div>
          <button
            onClick={() => setShowParentGate(true)}
            className="min-h-[48px] px-5 rounded-xl bg-[#E50914] text-white font-bold text-sm flex items-center gap-2"
          >
            <Lock className="w-4 h-4" />
            Unlock Parent Controls
          </button>
        </section>
      ) : (
        <>
          {/* Parent PIN */}
          <section className="rounded-2xl bg-[#16161D] border border-[#272733] p-5 space-y-3">
            <div className="flex items-center gap-2.5">
              <Shield className="w-5 h-5 text-[#E50914]" />
              <h2 className="font-bold text-[#F4F4F6]">Parent Lock PIN</h2>
            </div>
            <form onSubmit={handleSavePin} className="flex gap-2">
              <input
                type="password"
                inputMode="numeric"
                value={newPin}
                onChange={(e) => setNewPin(e.target.value)}
                placeholder={pinSaved ? 'Enter new 4+ digit PIN' : 'Set a 4+ digit Parent PIN'}
                className="flex-1 min-h-[48px] px-4 rounded-xl bg-[#0B0B0F] border border-[#272733] text-[#F4F4F6]"
              />
              <button
                type="submit"
                className="min-h-[48px] px-5 rounded-xl bg-[#E50914] text-white font-bold"
              >
                Save PIN
              </button>
              {pinSaved && (
                <button
                  type="button"
                  onClick={() => {
                    clearParentPin();
                    setPinSaved(false);
                    setMsg('Parent PIN cleared (math gate active).');
                  }}
                  className="min-h-[48px] px-4 rounded-xl bg-[#20202A] text-[#A1A1AA] font-semibold"
                >
                  Reset
                </button>
              )}
            </form>
          </section>

          {/* Custom YouTube API Key */}
          <section className="rounded-2xl bg-[#16161D] border border-[#272733] p-5 space-y-3">
            <div className="flex items-center gap-2.5">
              <Key className="w-5 h-5 text-[#F59E0B]" />
              <h2 className="font-bold text-[#F4F4F6]">Optional YouTube Data API v3 Key</h2>
            </div>
            <p className="text-xs text-[#A1A1AA]">
              Stored only on this device in localStorage. Leave blank to use direct YouTube links and RSS feeds.
            </p>
            <div className="flex gap-2">
              <input
                type="password"
                value={ytKey}
                onChange={(e) => setYtKey(e.target.value)}
                placeholder="AIza..."
                className="flex-1 min-h-[48px] px-4 rounded-xl bg-[#0B0B0F] border border-[#272733] text-[#F4F4F6]"
              />
              <button
                onClick={() => {
                  setCustomYouTubeApiKey(ytKey);
                  setMsg('YouTube API key saved locally.');
                }}
                className="min-h-[48px] px-5 rounded-xl bg-[#20202A] text-[#F4F4F6] font-bold"
              >
                Save
              </button>
            </div>
          </section>

          {/* Custom IPTV M3U Playlists */}
          <section className="rounded-2xl bg-[#16161D] border border-[#272733] p-5 space-y-3">
            <div className="flex items-center gap-2.5">
              <Tv className="w-5 h-5 text-[#3B82F6]" />
              <h2 className="font-bold text-[#F4F4F6]">Custom Live TV M3U Playlists</h2>
            </div>
            <p className="text-xs text-[#A1A1AA]">
              Stream availability is not guaranteed for public IPTV links. Adult/NSFW entries are stripped automatically.
            </p>
            <form onSubmit={handleAddM3u} className="grid sm:grid-cols-3 gap-2">
              <input
                type="text"
                value={m3uName}
                onChange={(e) => setM3uName(e.target.value)}
                placeholder="Playlist name"
                className="min-h-[48px] px-3 rounded-xl bg-[#0B0B0F] border border-[#272733] text-[#F4F4F6] text-sm"
              />
              <input
                type="url"
                value={m3uUrl}
                onChange={(e) => setM3uUrl(e.target.value)}
                placeholder="https://.../playlist.m3u8"
                className="min-h-[48px] px-3 rounded-xl bg-[#0B0B0F] border border-[#272733] text-[#F4F4F6] text-sm"
              />
              <button
                type="submit"
                className="min-h-[48px] px-4 rounded-xl bg-[#3B82F6] text-white font-bold text-sm"
              >
                Add Playlist
              </button>
            </form>
          </section>
        </>
      )}

      <ParentGate
        open={showParentGate}
        title="Unlock Parent Controls"
        onSuccess={() => {
          setParentUnlocked(true);
          setShowParentGate(false);
        }}
        onCancel={() => setShowParentGate(false)}
      />
    </div>
  );
}
