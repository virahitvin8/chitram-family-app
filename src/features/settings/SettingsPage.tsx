import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  UserCheck,
  Bell,
  RefreshCw,
  Globe,
  Download,
  BookOpen,
  ShieldCheck,
  LogOut,
  Users,
  Copy,
  Check,
  Sparkles,
  PlusCircle,
  KeyRound,
  BatteryCharging,
  Satellite,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { UI_STRINGS } from '../../i18n/strings';
import {
  applyInAppOtaAndReload,
  checkForOtaUpdate,
  getCurrentAppVersion,
  type OtaCheckResult,
} from '../../services/otaService';
import {
  createFamilyRoom,
  generateScopedInviteCode,
  joinFamilyRoomByInvite,
  listMyFamilyRooms,
} from '../../services/familyRoomService';
import { saveAndPersistProfile } from '../../services/profilePersistenceService';
import { getNativeAppInfo, type NativeAppInfo } from '../../services/nativeBridge';
import WavePanel from '../../components/layout/WavePanel';

export default function SettingsPage() {
  const qc = useQueryClient();
  const {
    userName,
    userAvatarEmoji,
    userAvatarUrl,
    setUserName,
    lang,
    setLang,
    reducedMotion,
    setReducedMotion,
    lowPowerMode,
    setLowPowerMode,
    notificationsEnabled,
    setNotificationsEnabled,
    activeRoomId,
    activeRoomName,
    activeRoomCode,
    activeRoomRole,
    families,
    setFamilies,
    setActiveRoom,
    setActiveTab,
    signOutReset,
  } = useAppStore();
  const t = UI_STRINGS[lang];

  const [otaStatus, setOtaStatus] = useState<OtaCheckResult | null>(null);
  const [checkingOta, setCheckingOta] = useState(false);
  const [nativeInfo, setNativeInfo] = useState<NativeAppInfo | null>(null);

  const [joinCode, setJoinCode] = useState('');
  const [newRoomName, setNewRoomName] = useState('');
  const [roomMsg, setRoomMsg] = useState('');
  const [roomErr, setRoomErr] = useState('');
  const [generatedInvite, setGeneratedInvite] = useState('');
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [confirmSignOut, setConfirmSignOut] = useState(false);

  useEffect(() => {
    listMyFamilyRooms().then(setFamilies).catch(() => {});
    getNativeAppInfo().then(setNativeInfo).catch(() => {});
  }, [setFamilies]);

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

  const handleSwitchRoom = (roomId: string) => {
    const found = families.find((f) => f.id === roomId);
    if (!found) return;
    setActiveRoom(found);
    qc.invalidateQueries();
    setRoomMsg(`Switched active family to ${found.name}.`);
    setRoomErr('');
  };

  const handleJoinRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setRoomErr('');
    setRoomMsg('');
    try {
      const joined = await joinFamilyRoomByInvite({
        inviteCode: joinCode,
        displayName: userName || 'Family Member',
      });
      setActiveRoom(joined);
      setJoinCode('');
      qc.invalidateQueries();
      setRoomMsg(`Joined family room: ${joined.name}`);
    } catch (err) {
      setRoomErr(err instanceof Error ? err.message : 'Unable to join room.');
    }
  };

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setRoomErr('');
    setRoomMsg('');
    try {
      const created = await createFamilyRoom({
        roomName: newRoomName || `${userName || 'My'} Family`,
        displayName: userName || 'Family Owner',
      });
      setActiveRoom(created);
      setNewRoomName('');
      qc.invalidateQueries();
      setRoomMsg(`Created room "${created.name}" (${created.inviteCode})`);
    } catch (err) {
      setRoomErr(err instanceof Error ? err.message : 'Unable to create family room.');
    }
  };

  const handleCreateInvite = async () => {
    if (!activeRoomId || activeRoomId.startsWith('local_')) {
      setGeneratedInvite(activeRoomCode || 'OFFLINE');
      return;
    }
    setRoomErr('');
    try {
      const code = await generateScopedInviteCode(activeRoomId);
      setGeneratedInvite(code);
    } catch (err) {
      setRoomErr(err instanceof Error ? err.message : 'Could not create scoped invite.');
    }
  };

  const handleCopyInvite = () => {
    const textToCopy = generatedInvite || activeRoomCode;
    if (!textToCopy) return;
    navigator.clipboard?.writeText(textToCopy);
    setCopiedInvite(true);
    setTimeout(() => setCopiedInvite(false), 2000);
  };

  const handleSignOut = async () => {
    await signOutReset();
    qc.clear();
    window.location.reload();
  };

  return (
    <div className="space-y-6 pb-8 max-w-3xl">
      <WavePanel compact>
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-extrabold">{t.settings}</h1>
            <p className="text-xs text-[#dcfce7] mt-0.5">
              {activeRoomName ? `Active Family: ${activeRoomName}` : 'Manage rooms, privacy & updates'}
            </p>
          </div>
          <button
            onClick={() => setActiveTab('guide')}
            className="min-h-[48px] px-4 rounded-xl bg-[#0b3320]/90 border border-[#86efac]/40 text-[#f8fafc] text-sm font-bold flex items-center gap-2"
          >
            <BookOpen className="w-4 h-4 text-[#4ade80]" />
            {t.howItWorks}
          </button>
        </div>
      </WavePanel>

      {/* Multi-Family Switcher & Invites */}
      <section className="rounded-2xl fp-glass-green p-5 space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <Users className="w-6 h-6 text-[#4ade80]" />
            <div>
              <h2 className="font-bold text-[#F8FAFC]">{t.switchProfile}</h2>
              <p className="text-xs text-[#cbead5]">
                Each family room keeps messages, stories, map pins, and vault private.
              </p>
            </div>
          </div>
          {activeRoomCode && (
            <button
              onClick={handleCopyInvite}
              className="min-h-[44px] px-3.5 rounded-xl bg-[#0c291b] border border-[#4ade80]/50 text-xs font-extrabold text-[#4ade80] flex items-center gap-1.5"
            >
              {copiedInvite ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              Code: {generatedInvite || activeRoomCode}
            </button>
          )}
        </div>

        {families.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {families.map((room) => {
              const active = room.id === activeRoomId;
              return (
                <button
                  key={room.id}
                  onClick={() => handleSwitchRoom(room.id)}
                  className={`min-h-[44px] px-3.5 rounded-xl text-xs font-extrabold border ${
                    active
                      ? 'bg-[#22C55E] text-[#052e16] border-[#4ade80]'
                      : 'bg-[#0c291b] text-[#cbead5] border-[#3f7e52]'
                  }`}
                >
                  {room.name} ({room.role}){room.localOnly ? ' • Offline' : ''}
                </button>
              );
            })}
          </div>
        )}

        {activeRoomRole === 'owner' && activeRoomId && !activeRoomId.startsWith('local_') && (
          <button
            onClick={handleCreateInvite}
            className="min-h-[44px] px-4 rounded-xl bg-[#164730] border border-[#4ade80]/40 text-xs font-bold text-[#f8fafc]"
          >
            Generate Expiring Scoped Invite Code
          </button>
        )}

        <div className="grid sm:grid-cols-2 gap-3 pt-2 border-t border-[#3f7e52]/60">
          <form onSubmit={handleJoinRoom} className="flex gap-2">
            <input
              type="text"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              placeholder={t.inviteCode}
              className="flex-1 min-h-[48px] px-3 rounded-xl bg-[#0c291b] border border-[#3f7e52] text-sm text-white uppercase"
            />
            <button
              type="submit"
              className="min-h-[48px] px-4 rounded-xl bg-[#22C55E] text-[#052e16] font-extrabold text-xs flex items-center gap-1"
            >
              <KeyRound className="w-4 h-4" />
              Join
            </button>
          </form>

          <form onSubmit={handleCreateRoom} className="flex gap-2">
            <input
              type="text"
              value={newRoomName}
              onChange={(e) => setNewRoomName(e.target.value)}
              placeholder="New Family Room Name"
              className="flex-1 min-h-[48px] px-3 rounded-xl bg-[#0c291b] border border-[#3f7e52] text-sm text-white"
            />
            <button
              type="submit"
              className="min-h-[48px] px-4 rounded-xl bg-[#F59E0B] text-[#052e16] font-extrabold text-xs flex items-center gap-1"
            >
              <PlusCircle className="w-4 h-4" />
              Create
            </button>
          </form>
        </div>

        {roomMsg && <p className="text-xs font-bold text-[#4ade80]">{roomMsg}</p>}
        {roomErr && <p className="text-xs font-bold text-[#fb7185]">{roomErr}</p>}
      </section>

      {/* Display Name */}
      <section className="rounded-2xl fp-glass-green p-5 space-y-3">
        <div className="flex items-center gap-3">
          <UserCheck className="w-6 h-6 text-[#4ade80]" />
          <div>
            <h2 className="font-bold text-[#F8FAFC]">{t.displayName}</h2>
            <p className="text-xs text-[#cbead5]">{t.displayNameDesc}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={userName}
            onChange={(e) => setUserName(e.target.value)}
            placeholder="Enter your name"
            className="flex-1 min-h-[48px] px-4 rounded-xl bg-[#0c291b] border border-[#3f7e52] text-[#F8FAFC] text-sm focus:outline-none focus:border-[#4ade80]"
          />
          <button
            onClick={() =>
              saveAndPersistProfile({
                name: userName,
                avatarEmoji: userAvatarEmoji,
                avatarUrl: userAvatarUrl || undefined,
              })
            }
            className="min-h-[48px] px-4 rounded-xl bg-[#22C55E] text-[#052e16] font-extrabold text-xs"
          >
            Save
          </button>
        </div>
      </section>

      {/* Language, Notifications & Quiet Mode */}
      <section className="rounded-2xl fp-glass-green p-5 grid sm:grid-cols-3 gap-3">
        <button
          onClick={() => setLang(lang === 'en' ? 'te' : 'en')}
          className="min-h-[56px] px-4 rounded-xl bg-[#164730] border border-[#3f7e52] text-[#F8FAFC] font-bold flex items-center justify-between text-sm"
        >
          <span className="flex items-center gap-2">
            <Globe className="w-5 h-5 text-[#38bdf8]" />
            {t.language}
          </span>
          <span className="text-xs font-extrabold text-[#fbbf24]">
            {lang === 'en' ? 'English' : 'తెలుగు'}
          </span>
        </button>

        <button
          onClick={handleToggleNotifications}
          className="min-h-[56px] px-4 rounded-xl bg-[#164730] border border-[#3f7e52] text-[#F8FAFC] font-bold flex items-center justify-between text-sm"
        >
          <span className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-[#4ade80]" />
            {t.notifications}
          </span>
          <span className="text-xs font-extrabold text-[#4ade80]">
            {notificationsEnabled ? 'ON' : 'OFF'}
          </span>
        </button>

        <button
          onClick={() => setReducedMotion(!reducedMotion)}
          className="min-h-[56px] px-4 rounded-xl bg-[#164730] border border-[#3f7e52] text-[#F8FAFC] font-bold flex items-center justify-between text-sm"
        >
          <span className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#fbbf24]" />
            Quiet Mode
          </span>
          <span className="text-xs font-extrabold text-[#fbbf24]">
            {reducedMotion ? 'ON' : 'OFF'}
          </span>
        </button>

        <button
          onClick={() => setLowPowerMode(!lowPowerMode)}
          className="min-h-[56px] px-4 rounded-xl bg-[#164730] border border-[#3f7e52] text-[#F8FAFC] font-bold flex items-center justify-between text-sm"
        >
          <span className="flex items-center gap-2">
            <BatteryCharging className="w-5 h-5 text-[#4ade80]" />
            Blackout Low-Power Mode
          </span>
          <span className="text-xs font-extrabold text-[#4ade80]">
            {lowPowerMode ? 'ON' : 'OFF'}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('astra')}
          className="sm:col-span-2 min-h-[54px] px-4 rounded-xl bg-[#0c291b] border border-[#fbbf24]/60 text-[#fde047] font-extrabold flex items-center justify-between text-sm"
        >
          <span className="flex items-center gap-2">
            <Satellite className="w-5 h-5 text-[#fbbf24]" />
            Open Astra Offline Resilience, Emergency Kit &amp; Map Packs
          </span>
          <span>Open →</span>
        </button>
      </section>

      {/* OTA & App Version */}
      <section className="rounded-2xl fp-glass-green p-5 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <RefreshCw className="w-6 h-6 text-[#4ade80]" />
            <div>
              <h2 className="font-bold text-[#F8FAFC]">{t.otaUpdates}</h2>
              <p className="text-xs text-[#cbead5]">
                JS Bundle v{getCurrentAppVersion()}
                {nativeInfo ? ` • Android Code ${nativeInfo.versionCode} (${nativeInfo.versionName})` : ''}
              </p>
            </div>
          </div>
          <button
            onClick={handleCheckOta}
            disabled={checkingOta}
            className="min-h-[48px] px-4 rounded-xl bg-[#22C55E] text-[#052e16] font-extrabold text-sm flex items-center gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${checkingOta ? 'animate-spin' : ''}`} />
            {checkingOta ? t.checking : t.checkUpdates}
          </button>
        </div>

        {otaStatus && (
          <div className="rounded-xl bg-[#0c291b] border border-[#3f7e52] p-3.5 text-sm space-y-2">
            {otaStatus.appliedOta ? (
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <p className="text-[#4ade80] font-semibold">
                  OTA update v{otaStatus.latestVersion} staged! Reload to activate.
                </p>
                <button
                  onClick={() =>
                    applyInAppOtaAndReload(
                      otaStatus.bundleUrl,
                      otaStatus.latestVersion,
                      otaStatus.sha256
                    )
                  }
                  className="min-h-[44px] px-4 rounded-xl bg-[#22C55E] text-[#052e16] font-extrabold text-xs"
                >
                  Reload Now
                </button>
              </div>
            ) : otaStatus.updateAvailable ? (
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <span className="text-[#fbbf24] font-semibold">
                  {t.updateAvailable}: v{otaStatus.latestVersion}
                </span>
                {otaStatus.apkUrl && (
                  <a
                    href={otaStatus.apkUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[48px] px-4 rounded-xl bg-[#22C55E] text-[#052e16] font-extrabold text-xs flex items-center gap-1.5"
                  >
                    <Download className="w-4 h-4" />
                    {t.downloadApk}
                  </a>
                )}
              </div>
            ) : (
              <p className="text-[#cbead5]">
                {t.upToDate} (v{otaStatus.currentVersion}).
              </p>
            )}
            {otaStatus.diagnosticNote && (
              <p className="text-[11px] text-[#86efac]">
                OTA Diagnostics: {otaStatus.diagnosticNote}
              </p>
            )}
          </div>
        )}
      </section>

      {/* Admin Dashboard */}
      <section className="rounded-2xl fp-glass-green p-5 flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-[#22C55E]/20 text-[#4ade80] flex items-center justify-center">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h2 className="font-bold text-[#F8FAFC]">{t.adminDashboard}</h2>
            <p className="text-xs text-[#cbead5]">{t.adminDesc}</p>
          </div>
        </div>
        <button
          onClick={() => setActiveTab('admin')}
          className="min-h-[52px] px-5 rounded-xl bg-[#22C55E] text-[#052e16] font-extrabold text-sm flex items-center gap-2"
        >
          <ShieldCheck className="w-5 h-5" />
          {t.openAdmin}
        </button>
      </section>

      {/* Sign Out (Requested inside Settings) */}
      <section className="rounded-2xl fp-glass-green border-[#e11d48]/50 p-5 flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-[#e11d48]/20 text-[#fb7185] flex items-center justify-center">
            <LogOut className="w-6 h-6" />
          </div>
          <div>
            <h2 className="font-bold text-[#F8FAFC]">{t.signOut}</h2>
            <p className="text-xs text-[#cbead5]">{t.signOutDesc}</p>
          </div>
        </div>

        {!confirmSignOut ? (
          <button
            onClick={() => setConfirmSignOut(true)}
            className="min-h-[52px] px-5 rounded-xl fp-danger bg-[#e11d48] text-white font-extrabold text-sm flex items-center gap-2"
          >
            <LogOut className="w-4 h-4" />
            {t.signOut}
          </button>
        ) : (
          <div className="flex gap-2">
            <button
              onClick={handleSignOut}
              className="min-h-[48px] px-4 rounded-xl fp-danger bg-[#e11d48] text-white font-extrabold text-xs"
            >
              Confirm Sign Out
            </button>
            <button
              onClick={() => setConfirmSignOut(false)}
              className="min-h-[48px] px-4 rounded-xl bg-[#164730] text-[#f8fafc] font-bold text-xs"
            >
              Cancel
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
