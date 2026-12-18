import { useState } from 'react';
import {
  UserCheck,
  Bell,
  RefreshCw,
  Globe,
  CheckCircle2,
  Download,
  BookOpen,
  ShieldCheck,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { checkForOtaUpdate, getCurrentAppVersion, type OtaCheckResult } from '../../services/otaService';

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

  const [otaStatus, setOtaStatus] = useState<OtaCheckResult | null>(null);
  const [checkingOta, setCheckingOta] = useState(false);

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
        <h1 className="text-2xl font-extrabold text-[#F4F4F6]">Settings</h1>
        <button
          onClick={() => setActiveTab('guide')}
          className="min-h-[48px] px-4 rounded-xl bg-[#20202A] text-[#F4F4F6] text-sm font-bold flex items-center gap-2"
        >
          <BookOpen className="w-4 h-4 text-[#3B82F6]" />
          How It Works
        </button>
      </div>

      {/* Your Display Name */}
      <section className="rounded-2xl bg-[#16161D] border border-[#272733] p-5 space-y-3">
        <div className="flex items-center gap-3">
          <UserCheck className="w-6 h-6 text-[#3B82F6]" />
          <div>
            <h2 className="font-bold text-[#F4F4F6]">Your Display Name</h2>
            <p className="text-xs text-[#A1A1AA]">
              Used for Family Chat, Map &amp; Watch Progress
            </p>
          </div>
        </div>
        <input
          type="text"
          value={userName}
          onChange={(e) => setUserName(e.target.value)}
          placeholder="Enter your name"
          className="w-full min-h-[48px] px-4 rounded-xl bg-[#0B0B0F] border border-[#272733] text-[#F4F4F6] text-sm focus:outline-none focus:border-[#E50914]"
        />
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

      {/* Admin Dashboard */}
      <section className="rounded-2xl bg-[#16161D] border border-[#272733] p-5 flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-[#22C55E]/15 text-[#22C55E] flex items-center justify-center">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h2 className="font-bold text-[#F4F4F6]">Admin Dashboard</h2>
            <p className="text-xs text-[#A1A1AA]">
              Manage family announcements, custom IPTV sources, vault items, and OTA releases
            </p>
          </div>
        </div>
        <button
          onClick={() => setActiveTab('admin')}
          className="min-h-[56px] px-6 rounded-xl bg-[#22C55E] text-black font-extrabold text-sm flex items-center gap-2"
        >
          <ShieldCheck className="w-5 h-5" />
          Open Admin Dashboard
        </button>
      </section>
    </div>
  );
}
