import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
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
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import {
  verifyAdminPassword,
  updateAdminPassword,
} from '../../lib/adminAuth';
import { fetchVaultItems, deleteVaultItem } from '../../services/vaultService';
import { fetchAllChatMessages } from '../../services/chatService';
import {
  checkForOtaUpdate,
  getCurrentAppVersion,
  type OtaCheckResult,
} from '../../services/otaService';
import { getCustomIptvSources, saveCustomIptvSources } from '../../services/tvService';
import { isSafeHttpUrl } from '../../services/linkNormalizer';
import { useAppStore } from '../../store/useAppStore';

export default function AdminDashboardPage() {
  const qc = useQueryClient();
  const { setActiveTab } = useAppStore();
  const [unlocked, setUnlocked] = useState(false);
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  // Admin form states
  const [announcement, setAnnouncement] = useState('');
  const [newAdminPass, setNewAdminPass] = useState('');
  const [m3uName, setM3uName] = useState('');
  const [m3uUrl, setM3uUrl] = useState('');
  const [otaInfo, setOtaInfo] = useState<OtaCheckResult | null>(null);
  const [customSources, setCustomSources] = useState(getCustomIptvSources);

  const { data: vaultItems = [] } = useQuery({
    queryKey: ['vault-items'],
    queryFn: fetchVaultItems,
    enabled: unlocked,
  });

  const { data: chatMessages = [] } = useQuery({
    queryKey: ['chat-messages', useAppStore.getState().activeRoomId],
    queryFn: () => fetchAllChatMessages(useAppStore.getState().activeRoomId),
    enabled: unlocked,
  });

  const uniqueUsers = Array.from(
    new Set(chatMessages.map((m) => m.sender_name).filter(Boolean))
  );

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const ok = await verifyAdminPassword(password);
    if (ok) {
      setUnlocked(true);
      setPassword('');
    } else {
      setAuthError('Incorrect Admin Password.');
    }
  };

  const handleBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    const msg = announcement.trim();
    try {
      await supabase.from('app_config').upsert(
        {
          key: 'family_announcement',
          value: msg,
          updated_at: Date.now(),
        },
        { onConflict: 'key' }
      );
      setStatusMsg(msg ? 'Broadcast sent to all FamilyPlayer devices!' : 'Announcement cleared.');
    } catch {
      setStatusMsg('Saved announcement locally (check Supabase permissions).');
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newAdminPass.trim().length < 6) {
      setStatusMsg('Admin password must be at least 6 characters.');
      return;
    }
    await updateAdminPassword(newAdminPass.trim());
    setNewAdminPass('');
    setStatusMsg('Admin password updated on this device.');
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
    await qc.invalidateQueries({ queryKey: ['vault-items'] });
    setStatusMsg('Removed item from Family Vault.');
  };

  const handleCheckOta = async () => {
    const res = await checkForOtaUpdate(false);
    setOtaInfo(res);
  };

  if (!unlocked) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-3xl bg-[#16161D] border border-[#272733] p-7 space-y-5 text-center">
          <div className="w-16 h-16 rounded-2xl bg-[#E50914]/15 text-[#E50914] flex items-center justify-center mx-auto">
            <Lock className="w-8 h-8" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-[#F4F4F6]">Admin Dashboard</h1>
            <p className="text-sm text-[#A1A1AA] mt-1">
              Enter your Admin Password to manage movies, users, broadcasts, Live TV, and OTA updates.
            </p>
          </div>
          <form onSubmit={handleLogin} className="space-y-4">
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Admin Password"
              autoFocus
              className="w-full min-h-[52px] px-4 rounded-xl bg-[#0B0B0F] border border-[#272733] text-[#F4F4F6] text-center focus:outline-none focus:border-[#E50914]"
            />
            {authError && <p className="text-sm text-[#E50914]">{authError}</p>}
            <button
              type="submit"
              className="w-full min-h-[52px] rounded-xl bg-[#E50914] text-white font-extrabold"
            >
              Unlock Admin View
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8 max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#F4F4F6] flex items-center gap-2.5">
            <ShieldCheck className="w-7 h-7 text-[#22C55E]" />
            FamilyPlayer Admin Dashboard
          </h1>
          <p className="text-sm text-[#A1A1AA]">
            Full control over movies, users, broadcasts, Live TV playlists, and Git OTA updates.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab('guide')}
            className="min-h-[48px] px-4 rounded-xl bg-[#20202A] text-[#3B82F6] font-bold text-sm flex items-center gap-2"
          >
            <BookOpen className="w-4 h-4" />
            Admin & User Guide
          </button>
          <button
            onClick={() => setUnlocked(false)}
            className="min-h-[48px] px-4 rounded-xl bg-[#16161D] border border-[#272733] text-[#A1A1AA] font-bold text-sm"
          >
            Lock
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="rounded-xl bg-[#22C55E]/15 border border-[#22C55E]/30 px-4 py-3 text-sm text-[#22C55E] font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5" />
          {statusMsg}
        </div>
      )}

      {/* Quick Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-2xl bg-[#16161D] border border-[#272733] p-4">
          <Film className="w-5 h-5 text-[#E50914] mb-1" />
          <p className="text-2xl font-black text-[#F4F4F6]">{vaultItems.length}</p>
          <p className="text-xs text-[#A1A1AA]">Vault Movies/Links</p>
        </div>
        <div className="rounded-2xl bg-[#16161D] border border-[#272733] p-4">
          <Users className="w-5 h-5 text-[#3B82F6] mb-1" />
          <p className="text-2xl font-black text-[#F4F4F6]">{uniqueUsers.length}</p>
          <p className="text-xs text-[#A1A1AA]">Active Chat Users</p>
        </div>
        <div className="rounded-2xl bg-[#16161D] border border-[#272733] p-4">
          <Tv className="w-5 h-5 text-[#F59E0B] mb-1" />
          <p className="text-2xl font-black text-[#F4F4F6]">{customSources.length + 2}</p>
          <p className="text-xs text-[#A1A1AA]">IPTV Playlists</p>
        </div>
        <div className="rounded-2xl bg-[#16161D] border border-[#272733] p-4">
          <RefreshCw className="w-5 h-5 text-[#22C55E] mb-1" />
          <p className="text-2xl font-black text-[#F4F4F6]">v{getCurrentAppVersion()}</p>
          <p className="text-xs text-[#A1A1AA]">Installed Version</p>
        </div>
      </div>

      {/* Broadcast Announcement */}
      <section className="rounded-2xl bg-[#16161D] border border-[#272733] p-5 space-y-3">
        <h2 className="font-extrabold text-[#F4F4F6] flex items-center gap-2">
          <Megaphone className="w-5 h-5 text-[#F59E0B]" />
          Broadcast Announcement to All Family Devices
        </h2>
        <form onSubmit={handleBroadcast} className="flex flex-wrap gap-2">
          <input
            type="text"
            value={announcement}
            onChange={(e) => setAnnouncement(e.target.value)}
            placeholder="e.g. Movie night tonight at 8 PM! (Leave blank to clear)"
            className="flex-1 min-w-[240px] min-h-[48px] px-4 rounded-xl bg-[#0B0B0F] border border-[#272733] text-[#F4F4F6] text-sm"
          />
          <button
            type="submit"
            className="min-h-[48px] px-5 rounded-xl bg-[#F59E0B] text-black font-bold text-sm"
          >
            Send Broadcast
          </button>
        </form>
      </section>

      {/* Active Users */}
      <section className="rounded-2xl bg-[#16161D] border border-[#272733] p-5 space-y-3">
        <h2 className="font-extrabold text-[#F4F4F6]">Active Family Members</h2>
        <div className="flex flex-wrap gap-2">
          {uniqueUsers.length === 0 ? (
            <p className="text-sm text-[#A1A1AA]">No chat users recorded yet.</p>
          ) : (
            uniqueUsers.map((u) => (
              <span
                key={u}
                className="px-3.5 py-2 rounded-xl bg-[#20202A] border border-[#272733] text-sm font-bold text-[#F4F4F6]"
              >
                {u}
              </span>
            ))
          )}
        </div>
      </section>

      {/* OTA Status */}
      <section className="rounded-2xl bg-[#16161D] border border-[#272733] p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-extrabold text-[#F4F4F6]">OTA Updates Monitor</h2>
          <p className="text-xs text-[#A1A1AA]">
            {otaInfo
              ? `Latest on GitHub: v${otaInfo.latestVersion} (${otaInfo.updateAvailable ? 'Update Available' : 'Up to date'})`
              : 'Check GitHub Pages ota-manifest.json for new releases'}
          </p>
        </div>
        <button
          onClick={handleCheckOta}
          className="min-h-[48px] px-4 rounded-xl bg-[#22C55E] text-black font-bold text-sm flex items-center gap-2"
        >
          <RefreshCw className="w-4 h-4" />
          Check GitHub OTA
        </button>
      </section>

      {/* Vault Manager */}
      <section className="rounded-2xl bg-[#16161D] border border-[#272733] p-5 space-y-3">
        <h2 className="font-extrabold text-[#F4F4F6]">Manage Family Vault Items</h2>
        <div className="space-y-2 max-h-72 overflow-y-auto">
          {vaultItems.map((it) => (
            <div
              key={it.id}
              className="p-3 rounded-xl bg-[#0B0B0F] border border-[#272733] flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="font-bold text-sm text-[#F4F4F6] truncate">{it.title}</p>
                <p className="text-xs text-[#A1A1AA] truncate">{it.sourceType} • {it.collection}</p>
              </div>
              <button
                onClick={() => handleDeleteMovie(it.id)}
                className="min-w-[48px] min-h-[48px] rounded-xl bg-[#20202A] text-[#E50914] flex items-center justify-center"
                aria-label="Delete item"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* IPTV Playlists */}
      <section className="rounded-2xl bg-[#16161D] border border-[#272733] p-5 space-y-3">
        <h2 className="font-extrabold text-[#F4F4F6]">Add Custom Live TV M3U Playlist</h2>
        <form onSubmit={handleAddM3u} className="grid sm:grid-cols-3 gap-2">
          <input
            type="text"
            value={m3uName}
            onChange={(e) => setM3uName(e.target.value)}
            placeholder="Playlist name"
            className="min-h-[48px] px-3 rounded-xl bg-[#0B0B0F] border border-[#272733] text-sm text-[#F4F4F6]"
          />
          <input
            type="url"
            value={m3uUrl}
            onChange={(e) => setM3uUrl(e.target.value)}
            placeholder="https://.../list.m3u8"
            className="min-h-[48px] px-3 rounded-xl bg-[#0B0B0F] border border-[#272733] text-sm text-[#F4F4F6]"
          />
          <button
            type="submit"
            className="min-h-[48px] px-4 rounded-xl bg-[#3B82F6] text-white font-bold text-sm"
          >
            Add Playlist
          </button>
        </form>
      </section>

      {/* Change Admin Password */}
      <section className="rounded-2xl bg-[#16161D] border border-[#272733] p-5 space-y-3">
        <h2 className="font-extrabold text-[#F4F4F6] flex items-center gap-2">
          <KeyRound className="w-5 h-5 text-[#E50914]" />
          Change Admin Password
        </h2>
        <form onSubmit={handleChangePassword} className="flex flex-wrap gap-2">
          <input
            type="password"
            value={newAdminPass}
            onChange={(e) => setNewAdminPass(e.target.value)}
            placeholder="New Admin Password (6+ chars)"
            className="flex-1 min-w-[220px] min-h-[48px] px-4 rounded-xl bg-[#0B0B0F] border border-[#272733] text-sm text-[#F4F4F6]"
          />
          <button
            type="submit"
            className="min-h-[48px] px-5 rounded-xl bg-[#E50914] text-white font-bold text-sm"
          >
            Update Password
          </button>
        </form>
      </section>
    </div>
  );
}
