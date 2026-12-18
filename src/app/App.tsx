import { useEffect, useState } from 'react';
import { QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { App as CapApp } from '@capacitor/app';
import { MessageCircle, Download, X, Megaphone } from 'lucide-react';
import { queryClient } from '../lib/queryClient';
import { supabase, ensureAnonymousAuth } from '../lib/supabase';
import { useAppStore } from '../store/useAppStore';
import { useProfileStore } from '../store/useProfileStore';
import {
  checkForOtaUpdate,
  notifyAppReady,
  type OtaCheckResult,
} from '../services/otaService';
import {
  FAMILY_GROUP_ID,
  fetchAllChatMessages,
  getLastReadMap,
  isChannelForUser,
  requestChatNotificationPermission,
  triggerChatNotification,
} from '../services/chatService';
import {
  getOrCreateTvDisplayCode,
  subscribeToTvChannel,
} from '../services/tvCastService';
import { incrementTodayMinutes } from '../services/screenTime';
import type { ChatMessage } from '../types/chat';

import ErrorBoundary from './ErrorBoundary';
import AppShell from '../components/layout/AppShell';
import ProfilePickerModal from '../components/layout/ProfilePickerModal';
import NameOnboardingModal, { isUserOnboarded } from '../components/layout/NameOnboardingModal';
import HomePage from '../features/home/HomePage';
import LiveTvPage from '../features/tv/LiveTvPage';
import ShortsPage from '../features/shorts/ShortsPage';
import ChatPage from '../features/chat/ChatPage';
import HubPage from '../features/hub/HubPage';
import VaultPage from '../features/vault/VaultPage';
import TvConnectPage from '../features/tvconnect/TvConnectPage';
import AdminDashboardPage from '../features/admin/AdminDashboardPage';
import HowItWorksPage from '../features/guide/HowItWorksPage';
import SearchPage from '../features/search/SearchPage';
import WatchPage from '../features/watch/WatchPage';
import DownloadsPage from '../features/downloads/DownloadsPage';
import SettingsPage from '../features/settings/SettingsPage';

function FamilyPlayerRoot() {
  const qc = useQueryClient();
  const { activeTab, setActiveTab, userName, notificationsEnabled, tvModeActive, openWatchItem, openTvChannel } = useAppStore();
  const { activeBracket } = useProfileStore();

  const [onboarded, setOnboarded] = useState(isUserOnboarded);
  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const [chatToast, setChatToast] = useState<ChatMessage | null>(null);
  const [otaBanner, setOtaBanner] = useState<OtaCheckResult | null>(null);
  const [announcement, setAnnouncement] = useState('');

  // 1. Initialize anonymous Supabase auth + notify Capgo OTA ready + check OTA updates + load announcement
  useEffect(() => {
    ensureAnonymousAuth();
    notifyAppReady();
    if (notificationsEnabled) {
      requestChatNotificationPermission().catch(() => {});
    }

    supabase
      .from('app_config')
      .select('value')
      .eq('key', 'family_announcement')
      .maybeSingle()
      .then(
        ({ data }) => {
          if (data?.value) setAnnouncement(String(data.value));
        },
        () => {}
      );

    const runOtaCheck = async () => {
      const res = await checkForOtaUpdate(true);
      if (res.updateAvailable && !res.appliedOta) {
        setOtaBanner(res);
      } else if (res.appliedOta) {
        setOtaBanner(res);
      }
    };
    runOtaCheck();

    let listenerHandle: { remove: () => Promise<void> } | null = null;
    CapApp.addListener('appStateChange', ({ isActive }) => {
      if (isActive) runOtaCheck();
    })
      .then((h) => {
        listenerHandle = h;
      })
      .catch(() => {});

    return () => {
      listenerHandle?.remove();
    };
  }, []);

  // 2. Screen time minute ticker
  useEffect(() => {
    const id = window.setInterval(() => {
      if (!document.hidden) {
        incrementTodayMinutes(activeBracket, 1);
      }
    }, 60000);
    return () => window.clearInterval(id);
  }, [activeBracket]);

  // 2.5 TV Mode Realtime Remote Control Listener (6-digit pairing code)
  useEffect(() => {
    if (!tvModeActive) return;
    const code = getOrCreateTvDisplayCode();
    const tvChannel = subscribeToTvChannel(code, (cmd) => {
      if (cmd.type === 'cast_media') {
        openWatchItem(cmd.item);
      } else if (cmd.type === 'cast_tv') {
        openTvChannel(cmd.channel);
      } else if (cmd.type === 'nav') {
        setActiveTab(cmd.tab);
      } else if (cmd.type === 'remote') {
        if (cmd.action === 'home') setActiveTab('home');
        if (cmd.action === 'back') setActiveTab('home');
        if (cmd.action === 'play_pause') {
          const v = document.querySelector('video');
          if (v) {
            if (v.paused) v.play().catch(() => {});
            else v.pause();
          }
        }
        if (cmd.action === 'mute') {
          const v = document.querySelector('video');
          if (v) v.muted = !v.muted;
        }
        if (cmd.action === 'next' || cmd.action === 'prev') {
          window.dispatchEvent(new CustomEvent('fp-remote-action', { detail: cmd.action }));
        }
      }
    });
    return () => {
      supabase.removeChannel(tvChannel);
    };
  }, [tvModeActive, openWatchItem, openTvChannel, setActiveTab]);

  // 3. Real-time Chat Listener + Unread Badge + In-App & Browser Notifications
  useEffect(() => {
    const refreshUnread = async () => {
      const msgs = await fetchAllChatMessages();
      const lastRead = getLastReadMap();
      const unread = msgs.filter((m) => {
        const ch = m.channel_id || FAMILY_GROUP_ID;
        if (!isChannelForUser(ch, userName)) return false;
        const lr = lastRead[ch] || 0;
        return m.timestamp > lr && m.sender_name.toLowerCase() !== userName.toLowerCase();
      }).length;
      setUnreadChatCount(activeTab === 'chat' ? 0 : unread);
    };

    refreshUnread();

    const channel = supabase
      .channel('fp_realtime_chat')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'chat_messages' },
        (payload) => {
          const msg = payload.new as ChatMessage;
          qc.invalidateQueries({ queryKey: ['chat-messages'] });
          const ch = msg.channel_id || FAMILY_GROUP_ID;
          if (
            isChannelForUser(ch, userName) &&
            msg.sender_name?.toLowerCase() !== userName.toLowerCase()
          ) {
            if (activeTab !== 'chat') {
              setUnreadChatCount((c) => c + 1);
              if (notificationsEnabled) {
                setChatToast(msg);
                window.setTimeout(() => setChatToast(null), 5000);
                triggerChatNotification(msg, userName);
              }
            }
          }
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'chat_messages' },
        () => {
          qc.invalidateQueries({ queryKey: ['chat-messages'] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userName, activeTab, notificationsEnabled, qc]);

  const renderPage = () => {
    switch (activeTab) {
      case 'home':
        return <HomePage />;
      case 'livetv':
        return <LiveTvPage />;
      case 'shorts':
        return <ShortsPage />;
      case 'chat':
        return <ChatPage />;
      case 'hub':
        return <HubPage />;
      case 'vault':
        return <VaultPage />;
      case 'tvconnect':
        return <TvConnectPage />;
      case 'admin':
        return <AdminDashboardPage />;
      case 'guide':
        return <HowItWorksPage />;
      case 'search':
        return <SearchPage />;
      case 'watch':
        return <WatchPage />;
      case 'downloads':
        return <DownloadsPage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <HomePage />;
    }
  };

  return (
    <>
      {!onboarded && <NameOnboardingModal onDone={() => setOnboarded(true)} />}

      {announcement && (
        <div className="bg-[#F59E0B] text-black px-4 py-2 text-xs sm:text-sm font-bold flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Megaphone className="w-4 h-4 flex-shrink-0" />
            <span>{announcement}</span>
          </div>
          <button
            onClick={() => setAnnouncement('')}
            aria-label="Dismiss announcement"
            className="min-w-[48px] min-h-[48px] flex items-center justify-center rounded-xl"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <AppShell unreadChatCount={unreadChatCount}>{renderPage()}</AppShell>
      <ProfilePickerModal />

      {/* OTA Update Banner */}
      {otaBanner && (
        <div className="fixed top-4 right-4 z-50 max-w-sm rounded-2xl bg-[#16161D] border border-[#22C55E]/40 p-4 shadow-2xl flex items-start gap-3">
          <Download className="w-5 h-5 text-[#22C55E] flex-shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-extrabold text-[#F4F4F6]">
              {otaBanner.appliedOta
                ? `Updated to v${otaBanner.latestVersion}!`
                : `FamilyPlayer v${otaBanner.latestVersion} Ready`}
            </p>
            <p className="text-xs text-[#A1A1AA] mt-0.5">
              {otaBanner.appliedOta
                ? 'New Git updates applied automatically over the air.'
                : 'Tap Update to install the latest APK / version.'}
            </p>
            {!otaBanner.appliedOta && otaBanner.apkUrl && (
              <a
                href={otaBanner.apkUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block mt-2 px-3 py-1.5 rounded-lg bg-[#22C55E] text-black text-xs font-bold"
              >
                Update Now
              </a>
            )}
          </div>
          <button
            onClick={() => setOtaBanner(null)}
            className="text-[#A1A1AA] hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Real-time Chat Notification Toast */}
      {chatToast && (
        <button
          onClick={() => {
            setChatToast(null);
            setActiveTab('chat');
          }}
          className="fixed bottom-20 md:bottom-6 right-4 z-50 max-w-sm rounded-2xl bg-[#20202A] border border-[#3B82F6]/50 p-3.5 shadow-2xl flex items-center gap-3 text-left"
        >
          <div className="w-10 h-10 rounded-xl bg-[#3B82F6]/20 text-[#3B82F6] flex items-center justify-center flex-shrink-0">
            <MessageCircle className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-[#3B82F6]">{chatToast.sender_name}</p>
            <p className="text-sm text-[#F4F4F6] truncate">
              {chatToast.shared_media
                ? `Shared: ${chatToast.shared_media.title}`
                : chatToast.media_type === 'image'
                ? '📷 Sent a photo'
                : chatToast.message || 'New message'}
            </p>
          </div>
        </button>
      )}
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <FamilyPlayerRoot />
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
