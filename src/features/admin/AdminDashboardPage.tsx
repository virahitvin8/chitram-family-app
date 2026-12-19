import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts';
import {
  ShieldCheck,
  Lock,
  Trash2,
  Megaphone,
  RefreshCw,
  Users,
  Film,
  Tv,
  KeyRound,
  CheckCircle2,
  BookOpen,
  ShieldAlert,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import {
  clearCustomDevicePin,
  hasCustomDevicePin,
  setCustomDevicePin,
  verifyDevicePin,
} from '../../lib/adminAuth';
import { fetchVaultItems, deleteVaultItem } from '../../services/vaultService';
import { fetchAllChatMessages } from '../../services/chatService';
import { getOfflineOutbox } from '../../services/astraOfflineService';
import {
  checkForOtaUpdate,
  getCurrentAppVersion,
  type OtaCheckResult,
} from '../../services/otaService';
import { getCustomIptvSources, saveCustomIptvSources } from '../../services/tvService';
import { isSafeHttpUrl } from '../../services/linkNormalizer';
import { useAppStore } from '../../store/useAppStore';
import WavePanel from '../../components/layout/WavePanel';

export default function AdminDashboardPage() {
  const qc = useQueryClient();
  const { setActiveTab, activeRoomId, activeRoomName, activeRoomRole, userName, setActiveRoom } = useAppStore();
  const [creatingOwnerRoom, setCreatingOwnerRoom] = useState(false);

  const isRoomOwner = activeRoomRole === 'owner';
  const [pinConfigured, setPinConfigured] = useState(hasCustomDevicePin);
  const [pinVerified, setPinVerified] = useState(() => isRoomOwner && !hasCustomDevicePin());
  const [pinInput, setPinInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  const [announcement, setAnnouncement] = useState('');
  const [newPin, setNewPin] = useState('');
  const [m3uName, setM3uName] = useState('');
  const [m3uUrl, setM3uUrl] = useState('');
  const [otaInfo, setOtaInfo] = useState<OtaCheckResult | null>(null);
  const [customSources, setCustomSources] = useState(getCustomIptvSources);

  const unlocked = isRoomOwner && (!pinConfigured || pinVerified);

  const { data: vaultItems = [] } = useQuery({
    queryKey: ['vault-items', activeRoomId],
    queryFn: fetchVaultItems,
    enabled: unlocked,
  });

  const { data: chatMessages = [] } = useQuery({
    queryKey: ['chat-messages', activeRoomId],
    queryFn: () => fetchAllChatMessages(activeRoomId),
    enabled: unlocked,
  });

  const offlineQueueCount = useMemo(() => getOfflineOutbox().length, [unlocked]);
  const uniqueUsers = useMemo(
    () => Array.from(new Set(chatMessages.map((m) => m.sender_name).filter(Boolean))),
    [chatMessages]
  );

  const chartData = useMemo(
    () => [
      { metric: 'Vault Media', count: vaultItems.length, fill: '#4ade80' },
      { metric: 'Chat Messages', count: chatMessages.length, fill: '#38bdf8' },
      { metric: 'Active Senders', count: uniqueUsers.length, fill: '#fbbf24' },
      { metric: 'IPTV Lists', count: customSources.length + 2, fill: '#a3e635' },
      { metric: 'Offline Queue', count: offlineQueueCount, fill: '#f59e0b' },
    ],
    [vaultItems.length, chatMessages.length, uniqueUsers.length, customSources.length, offlineQueueCount]
  );

  const handleUnlockWithPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const ok = await verifyDevicePin(pinInput);
    if (ok) {
      setPinVerified(true);
      setPinInput('');
    } else {
      setAuthError('Incorrect device PIN configured for this installation.');
    }
  };

  const handleBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    const msg = announcement.trim();
    try {
      const { error } = await supabase.from('app_config').upsert(
        { key: 'family_announcement', value: msg, updated_at: Date.now() },
        { onConflict: 'key' }
      );
      if (error) throw error;
      setStatusMsg(msg ? 'Broadcast published to app_config!' : 'Announcement cleared.');
    } catch {
      setStatusMsg('Requires server/owner policy permission on app_config (003 migration).');
    }
  };

  const handleSaveDevicePin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPin.trim().length < 4) {
      setStatusMsg('Device PIN must be at least 4 characters.');
      return;
    }
    await setCustomDevicePin(newPin.trim());
    setPinConfigured(true);
    setPinVerified(true);
    setNewPin('');
    setStatusMsg('Optional device PIN lock updated locally.');
  };

  const handleAddM3u = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSafeHttpUrl(m3uUrl.trim())) {
      setStatusMsg('Please enter a valid http/https M3U URL.');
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
    setStatusMsg('Added Live TV M3U playlist.');
  };

  const handleDeleteMovie = async (id: string) => {
    await deleteVaultItem(id);
    await qc.invalidateQueries({ queryKey: ['vault-items', activeRoomId] });
    setStatusMsg('Removed item from Family Vault.');
  };

  const handleCheckOta = async () => {
    const res = await checkForOtaUpdate(false);
    setOtaInfo(res);
  };

  if (!isRoomOwner) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-3xl fp-glass-green p-7 space-y-4 text-center">
          <div className="w-16 h-16 rounded-2xl bg-[#78350f]/50 text-[#fbbf24] flex items-center justify-center mx-auto">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-extrabold text-white">Room Owner Access Only</h1>
          <p className="text-sm text-[#cbead5]">
            Admin controls unlock automatically for whoever creates the active family room ({activeRoomName || 'None'}). Create your own Family Room below to become its Admin &amp; set an optional Device PIN.
          </p>
          <div className="flex flex-wrap gap-2 justify-center">
            <button
              disabled={creatingOwnerRoom}
              onClick={async () => {
                setCreatingOwnerRoom(true);
                try {
                  const { createFamilyRoom } = await import('../../services/familyRoomService');
                  const room = await createFamilyRoom({
                    roomName: `${userName || 'My'} Family`,
                    displayName: userName || 'Admin',
                  });
                  setActiveRoom(room);
                } finally {
                  setCreatingOwnerRoom(false);
                }
              }}
              className="min-h-[48px] px-5 rounded-xl bg-[#22C55E] text-white font-extrabold text-sm"
            >
              {creatingOwnerRoom ? 'Creating...' : 'Create My Family Room (Become Admin)'}
            </button>
            <button
              onClick={() => setActiveTab('settings')}
              className="min-h-[48px] px-5 rounded-xl bg-[#071e30] border border-[#1d6f8a] text-[#bae6fd] font-extrabold text-sm"
            >
              Go to Settings
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!unlocked) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-3xl fp-glass-green p-7 space-y-5 text-center">
          <div className="w-16 h-16 rounded-2xl bg-[#0c291b] border border-[#4ade80] text-[#4ade80] flex items-center justify-center mx-auto">
            <Lock className="w-8 h-8" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-white">Device Admin PIN Lock</h1>
            <p className="text-xs text-[#cbead5] mt-1">
              Verified room owner ({activeRoomName}). Enter your personal device PIN to unlock controls.
            </p>
          </div>
          <form onSubmit={handleUnlockWithPin} className="space-y-4">
            <div className="relative">
              <input
                type="text"
                inputMode="numeric"
                maxLength={8}
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value.replace(/\s+/g, ''))}
                autoFocus
                className="opacity-0 absolute inset-0 w-full h-full cursor-pointer"
                aria-label="Enter Admin PIN"
              />
              <div className="grid grid-cols-4 gap-2.5">
                {[0, 1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="h-14 rounded-xl border-2 border-dashed border-[#4ade80]/75 bg-transparent flex items-center justify-center text-2xl font-black text-white"
                  >
                    {pinInput[idx] || <span className="text-[#86efac]/45">{idx + 1}</span>}
                  </div>
                ))}
              </div>
            </div>
            {authError && <p className="text-sm text-[#fb7185] font-bold">{authError}</p>}
            <button
              type="submit"
              className="w-full min-h-[52px] rounded-xl bg-[#22C55E] text-[#052e16] font-extrabold"
            >
              Unlock Owner Workspace
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8 max-w-5xl">
      <WavePanel compact>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-white flex items-center gap-2.5">
              <ShieldCheck className="w-7 h-7 text-[#4ade80]" />
              Family Owner Admin Workspace
            </h1>
            <p className="text-xs text-[#dcfce7] mt-0.5">
              Role-scoped to room owner of <strong>{activeRoomName || 'Active Room'}</strong> • Live telemetry, playlists &amp; OTA
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setActiveTab('guide')}
              className="min-h-[48px] px-4 rounded-xl bg-[#0c291b] border border-[#3f7e52] text-[#86efac] font-bold text-sm flex items-center gap-2"
            >
              <BookOpen className="w-4 h-4" />
              Admin &amp; User Guide
            </button>
            {pinConfigured && (
              <button
                onClick={() => setPinVerified(false)}
                className="min-h-[48px] px-4 rounded-xl bg-[#164730] text-white font-bold text-sm"
              >
                Lock PIN
              </button>
            )}
          </div>
        </div>
      </WavePanel>

      {statusMsg && (
        <div className="rounded-xl bg-[#103624] border border-[#4ade80] px-4 py-3 text-sm text-[#86efac] font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5" />
          {statusMsg}
        </div>
      )}

      {/* Quick Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-2xl fp-glass-green p-4">
          <Film className="w-5 h-5 text-[#4ade80] mb-1" />
          <p className="text-2xl font-black text-white">{vaultItems.length}</p>
          <p className="text-xs text-[#cbead5]">Vault Movies/Links</p>
        </div>
        <div className="rounded-2xl fp-glass-green p-4">
          <Users className="w-5 h-5 text-[#38bdf8] mb-1" />
          <p className="text-2xl font-black text-white">{uniqueUsers.length}</p>
          <p className="text-xs text-[#cbead5]">Active Chat Senders</p>
        </div>
        <div className="rounded-2xl fp-glass-green p-4">
          <Tv className="w-5 h-5 text-[#fbbf24] mb-1" />
          <p className="text-2xl font-black text-white">{customSources.length + 2}</p>
          <p className="text-xs text-[#cbead5]">IPTV Playlists</p>
        </div>
        <div className="rounded-2xl fp-glass-green p-4">
          <RefreshCw className="w-5 h-5 text-[#4ade80] mb-1" />
          <p className="text-2xl font-black text-white">v{getCurrentAppVersion()}</p>
          <p className="text-xs text-[#cbead5]">Installed Version</p>
        </div>
      </div>

      {/* Unified Recharts Room Telemetry Panel */}
      <section className="rounded-2xl fp-glass-green p-5 space-y-3">
        <div>
          <h2 className="font-extrabold text-white">Live Family Room Telemetry (Count by Module)</h2>
          <p className="text-xs text-[#cbead5]">
            Actual room item counts measured from your active Supabase room &amp; device offline outbox (units: count).
          </p>
        </div>
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 16, left: -10, bottom: 5 }}>
              <CartesianGrid stroke="var(--fp-chart-grid)" strokeDasharray="3 3" />
              <XAxis dataKey="metric" stroke="#cbead5" fontSize={12} />
              <YAxis allowDecimals={false} stroke="#cbead5" fontSize={12} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0c291b',
                  borderColor: '#4ade80',
                  borderRadius: '12px',
                  color: '#f8fafc',
                }}
              />
              <Bar dataKey="count" radius={[8, 8, 0, 0]} name="Items (Count)">
                {chartData.map((entry, idx) => (
                  <Cell key={`cell-${idx}`} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Broadcast Announcement */}
      <section className="rounded-2xl fp-glass-green p-5 space-y-3">
        <h2 className="font-extrabold text-white flex items-center gap-2">
          <Megaphone className="w-5 h-5 text-[#fbbf24]" />
          Broadcast Announcement
        </h2>
        <form onSubmit={handleBroadcast} className="flex flex-wrap gap-2">
          <input
            type="text"
            value={announcement}
            onChange={(e) => setAnnouncement(e.target.value)}
            placeholder="e.g. Movie night tonight at 8 PM! (Leave blank to clear)"
            className="flex-1 min-w-[240px] min-h-[48px] px-4 rounded-xl bg-[#0c291b] border border-[#3f7e52] text-white text-sm"
          />
          <button
            type="submit"
            className="min-h-[48px] px-5 rounded-xl bg-[#F59E0B] text-[#052e16] font-extrabold text-sm"
          >
            Send Broadcast
          </button>
        </form>
      </section>

      {/* OTA Status */}
      <section className="rounded-2xl fp-glass-green p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-extrabold text-white">OTA Updates Monitor</h2>
          <p className="text-xs text-[#cbead5]">
            {otaInfo
              ? `Latest manifest: v${otaInfo.latestVersion} (${otaInfo.updateAvailable ? 'Update Available' : 'Up to date'})`
              : 'Check GitHub Pages / Supabase ota-manifest.json'}
          </p>
        </div>
        <button
          onClick={handleCheckOta}
          className="min-h-[48px] px-4 rounded-xl bg-[#22C55E] text-[#052e16] font-extrabold text-sm flex items-center gap-2"
        >
          <RefreshCw className="w-4 h-4" />
          Check GitHub OTA
        </button>
      </section>

      {/* Vault Manager */}
      <section className="rounded-2xl fp-glass-green p-5 space-y-3">
        <h2 className="font-extrabold text-white">Manage Family Vault Items</h2>
        <div className="space-y-2 max-h-72 overflow-y-auto">
          {vaultItems.map((it) => (
            <div
              key={it.id}
              className="p-3 rounded-xl bg-[#0c291b] border border-[#3f7e52] flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="font-bold text-sm text-white truncate">{it.title}</p>
                <p className="text-xs text-[#86efac] truncate">{it.sourceType} • {it.collection}</p>
              </div>
              <button
                onClick={() => handleDeleteMovie(it.id)}
                className="min-w-[48px] min-h-[48px] rounded-xl fp-danger bg-[#e11d48]/20 text-[#fb7185] flex items-center justify-center"
                aria-label="Delete item"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* IPTV Playlists */}
      <section className="rounded-2xl fp-glass-green p-5 space-y-3">
        <h2 className="font-extrabold text-white">Add Custom Live TV M3U Playlist</h2>
        <form onSubmit={handleAddM3u} className="grid sm:grid-cols-3 gap-2">
          <input
            type="text"
            value={m3uName}
            onChange={(e) => setM3uName(e.target.value)}
            placeholder="Playlist name"
            className="min-h-[48px] px-3 rounded-xl bg-[#0c291b] border border-[#3f7e52] text-sm text-white"
          />
          <input
            type="url"
            value={m3uUrl}
            onChange={(e) => setM3uUrl(e.target.value)}
            placeholder="https://.../list.m3u8"
            className="min-h-[48px] px-3 rounded-xl bg-[#0c291b] border border-[#3f7e52] text-sm text-white"
          />
          <button
            type="submit"
            className="min-h-[48px] px-4 rounded-xl bg-[#3B82F6] text-white font-bold text-sm"
          >
            Add Playlist
          </button>
        </form>
      </section>

      {/* Optional Local Device Screen PIN */}
      <section className="rounded-2xl fp-glass-green p-5 space-y-3">
        <h2 className="font-extrabold text-white flex items-center gap-2">
          <KeyRound className="w-5 h-5 text-[#4ade80]" />
          Optional Local Device Screen PIN
        </h2>
        <form onSubmit={handleSaveDevicePin} className="flex flex-wrap gap-2">
          <input
            type="password"
            value={newPin}
            onChange={(e) => setNewPin(e.target.value)}
            placeholder="Set optional 4+ char device PIN"
            className="flex-1 min-w-[220px] min-h-[48px] px-4 rounded-xl bg-[#0c291b] border border-[#3f7e52] text-sm text-white"
          />
          <button
            type="submit"
            className="min-h-[48px] px-5 rounded-xl bg-[#22C55E] text-[#052e16] font-extrabold text-sm"
          >
            Save Device PIN
          </button>
          {pinConfigured && (
            <button
              type="button"
              onClick={() => {
                clearCustomDevicePin();
                setPinConfigured(false);
                setPinVerified(true);
                setStatusMsg('Removed local device PIN lock.');
              }}
              className="min-h-[48px] px-4 rounded-xl bg-[#164730] text-[#cbead5] font-bold text-sm"
            >
              Remove PIN
            </button>
          )}
        </form>
      </section>

      {/* Admin Guide: How to Post Downloaded Phone Movies */}
      <section className="rounded-2xl fp-glass-green p-5 space-y-2">
        <h2 className="font-extrabold text-white text-sm">
          How to Share Downloaded Movies From Your Phone to Family Vault
        </h2>
        <ol className="list-decimal list-inside text-xs text-[#bae6fd] space-y-1">
          <li>Upload your downloaded MP4/MKV movie to Google Drive, Dropbox, or ToffeeShare (`toffeeshare.com`).</li>
          <li>Copy the shareable link, open <strong>Vault → Add Movie</strong>, paste the link and title, and save.</li>
          <li>Every family member can tap <strong>Watch</strong> (built-in / Media3 / VLC) or <strong>Download</strong> directly inside the app.</li>
          <li>YouTube remains inside official <code>youtube-nocookie.com</code> embeds (`cookies.txt` extraction is disallowed per `AGENTS.md` §14–15).</li>
        </ol>
      </section>
    </div>
  );
}
