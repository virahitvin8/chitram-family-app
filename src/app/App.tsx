import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { MessageCircle, Download, X, Megaphone } from 'lucide-react';
import { queryClient } from '../lib/queryClient';
import { supabase, ensureAnonymousAuth } from '../lib/supabase';
import { useAppStore, type AppTab } from '../store/useAppStore';
import {
  applyInAppOtaAndReload,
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
import { registerDevicePushNotifications } from '../services/pushService';
import { listMyFamilyRooms } from '../services/familyRoomService';
import { getOfflineOutbox, removeOfflineOutboxIds } from '../services/astraOfflineService';
import { connectivityBroker } from '../connectivity/connectivityBroker';
import { requestPersistentLocalStorage } from '../storage/familyLocalStore';
import { sendChatMessage } from '../services/chatService';
import {
  getOrCreateTvDisplayCode,
  subscribeToTvChannel,
} from '../services/tvCastService';
import type { ChatMessage } from '../types/chat';

import ErrorBoundary from './ErrorBoundary';
import AppShell from '../components/layout/AppShell';
import JumpingLogoLoader from '../components/layout/JumpingLogoLoader';
import { isUserOnboarded } from '../components/layout/onboardingState';
import GlobalCallOverlay from '../components/calls/GlobalCallOverlay';
import HomePage from '../features/home/HomePage';

const NameOnboardingModal = lazy(() => import('../components/layout/NameOnboardingModal'));

// Lazy-loaded feature bundles to keep initial startup crisp & eliminate cold-start hang
const LiveTvPage = lazy(() => import('../features/tv/LiveTvPage'));
const YouTubePage = lazy(() => import('../features/youtube/YouTubePage'));
const StoriesPage = lazy(() => import('../features/stories/StoriesPage'));
const NewsPage = lazy(() => import('../features/news/NewsPage'));
const ChatPage = lazy(() => import('../features/chat/ChatPage'));
const FunHubPage = lazy(() => import('../features/hub/FunHubPage'));
const VaultPage = lazy(() => import('../features/vault/VaultPage'));
const FamilyMapPage = lazy(() => import('../features/map/FamilyMapPage'));
const TvConnectPage = lazy(() => import('../features/tvconnect/TvConnectPage'));
const AdminDashboardPage = lazy(() => import('../features/admin/AdminDashboardPage'));
const HowItWorksPage = lazy(() => import('../features/guide/HowItWorksPage'));
const SearchPage = lazy(() => import('../features/search/SearchPage'));
const WatchPage = lazy(() => import('../features/watch/WatchPage'));
const DownloadsPage = lazy(() => import('../features/downloads/DownloadsPage'));
const SettingsPage = lazy(() => import('../features/settings/SettingsPage'));

function FamilyPlayerRoot() {
  const qc = useQueryClient();
  const {
    activeTab,
    setActiveTab,
    userName,
    activeRoomId,
    setUserId,
    setFamilies,
    setActiveRoom,
    notificationsEnabled,
    tvModeActive,
    openWatchItem,
    openTvChannel,
  } = useAppStore();

  const [onboarded, setOnboarded] = useState(isUserOnboarded);
  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const [chatToast, setChatToast] = useState<ChatMessage | null>(null);
  const [otaBanner, setOtaBanner] = useState<OtaCheckResult | null>(null);
  const [updatingOta, setUpdatingOta] = useState(false);
  const [otaError, setOtaError] = useState('');
  const [announcement, setAnnouncement] = useState('');
  const [tvGalleryOverlay, setTvGalleryOverlay] = useState<{
    mediaType: 'image' | 'video';
    dataUrl: string;
    title: string;
    from: string;
  } | null>(null);
  const lastOtaCheckRef = useRef(0);

  // 1. Initialize auth, restore joined rooms, register push tokens, OTA check & announcement
  useEffect(() => {
    ensureAnonymousAuth().then((uid) => {
      if (uid) setUserId(uid);
      listMyFamilyRooms().then((rooms) => {
        setFamilies(rooms);
        if (rooms.length > 0 && !useAppStore.getState().activeRoomId) {
          setActiveRoom(rooms[0]);
        }
      });
    });

    notifyAppReady();
    if (notificationsEnabled) {
      requestChatNotificationPermission().catch(() => {});
      registerDevicePushNotifications((data) => {
        if (data.tab) setActiveTab(data.tab as AppTab);
      }).catch(() => {});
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
      lastOtaCheckRef.current = Date.now();
      const res = await checkForOtaUpdate(false);
      if (res.updateAvailable) {
        setOtaBanner(res);
      }
    };
    runOtaCheck();

    let listenerHandle: { remove: () => Promise<void> } | null = null;
    CapApp.addListener('appStateChange', ({ isActive }) => {
      if (!isActive) {
        document.querySelectorAll('video').forEach((v) => v.pause());
        return;
      }
      if (Date.now() - lastOtaCheckRef.current >= 30 * 60 * 1000) {
        runOtaCheck();
      }
    })
      .then((h) => {
        listenerHandle = h;
      })
      .catch(() => {});

    return () => {
      listenerHandle?.remove();
    };
  }, []);

  // 1b. Persistent local quota + multi-transport broker sync on online transitions
  useEffect(() => {
    requestPersistentLocalStorage().catch(() => {});
    connectivityBroker.registerCloudHandler(async (pkt) => {
      if (!pkt.familyId || pkt.familyId.startsWith('local_') || !navigator.onLine) return false;
      await sendChatMessage({
        roomId: pkt.familyId,
        channelId: 'family_group',
        senderName: pkt.senderName,
        message: pkt.topic === 'emergency' ? `[EMERGENCY ${pkt.topic.toUpperCase()}] ${pkt.body}` : pkt.body,
      });
      return true;
    });

    const flushQueue = async () => {
      if (!navigator.onLine) return;
      await connectivityBroker.flushQueuedPackets().catch(() => {});
      const outbox = getOfflineOutbox();
      if (outbox.length === 0) return;
      const sentIds: string[] = [];
      for (const entry of outbox) {
        try {
          await sendChatMessage({
            roomId: entry.roomId || useAppStore.getState().activeRoomId,
            channelId: entry.channelId,
            senderName: useAppStore.getState().userName || 'Member',
            message: entry.body,
          });
          sentIds.push(entry.id);
        } catch {
          break;
        }
      }
      if (sentIds.length > 0) {
        removeOfflineOutboxIds(sentIds);
        qc.invalidateQueries({ queryKey: ['chat-messages', activeRoomId] });
      }
    };
    window.addEventListener('online', flushQueue);
    flushQueue();
    return () => window.removeEventListener('online', flushQueue);
  }, [activeRoomId, qc]);

  // 2. TV Mode Realtime Remote Control Listener (6-digit pairing code)
  useEffect(() => {
    if (!tvModeActive) return;
    const code = getOrCreateTvDisplayCode();
    const tvChannel = subscribeToTvChannel(code, (cmd) => {
      if (cmd.type === 'pair_request') {
        tvChannel
          .send({
            type: 'broadcast',
            event: 'tv_cmd',
            payload: { type: 'pair_ack', from: userName },
          })
          .catch(() => {});
      } else if (cmd.type === 'cast_gallery') {
        setTvGalleryOverlay({
          mediaType: cmd.mediaType,
          dataUrl: cmd.dataUrl,
          title: cmd.title,
          from: cmd.from,
        });
      } else if (cmd.type === 'cast_media') {
        setTvGalleryOverlay(null);
        openWatchItem(cmd.item);
      } else if (cmd.type === 'cast_tv') {
        setTvGalleryOverlay(null);
        openTvChannel(cmd.channel);
      } else if (cmd.type === 'nav') {
        setTvGalleryOverlay(null);
        const mappedTab =
          cmd.tab === 'hub' ? 'funhub' : cmd.tab === 'shorts' ? 'youtube' : cmd.tab;
        setActiveTab(mappedTab);
      } else if (cmd.type === 'remote') {
        if (cmd.action === 'home' || cmd.action === 'back') setActiveTab('home');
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
      } else if (cmd.type === 'game_control') {
        setTvGalleryOverlay(null);
        setActiveTab('funhub');
        window.dispatchEvent(new CustomEvent('fp-tv-game-control', { detail: cmd }));
      }
    });
    return () => {
      supabase.removeChannel(tvChannel);
    };
  }, [tvModeActive, userName, openWatchItem, openTvChannel, setActiveTab]);

  // 3. Room-scoped Real-time Chat Listener + Unread Badge + In-App Notifications
  useEffect(() => {
    const refreshUnread = async () => {
      const msgs = await fetchAllChatMessages(activeRoomId);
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

    if (!activeRoomId || activeRoomId.startsWith('local_')) return;

    const channel = supabase
      .channel(`fp_realtime_chat_${activeRoomId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'chat_messages',
          filter: `room_id=eq.${activeRoomId}`,
        },
        (payload) => {
          const msg = payload.new as ChatMessage;
          qc.invalidateQueries({ queryKey: ['chat-messages', activeRoomId] });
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
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'chat_messages',
          filter: `room_id=eq.${activeRoomId}`,
        },
        () => {
          qc.invalidateQueries({ queryKey: ['chat-messages', activeRoomId] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userName, activeRoomId, activeTab, notificationsEnabled, qc]);

  const renderPage = () => {
    switch (activeTab) {
      case 'home':
        return <HomePage />;
      case 'livetv':
        return <LiveTvPage />;
      case 'youtube':
        return <YouTubePage />;
      case 'stories':
        return <StoriesPage />;
      case 'news':
        return <NewsPage />;
      case 'chat':
        return <ChatPage />;
      case 'funhub':
        return <FunHubPage />;
      case 'vault':
        return <VaultPage />;
      case 'map':
        return <FamilyMapPage />;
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
      {!onboarded && (
        <Suspense fallback={null}>
          <NameOnboardingModal onDone={() => setOnboarded(true)} />
        </Suspense>
      )}

      {announcement && (
        <div className="bg-[#F59E0B] text-[#052e16] px-4 py-2 text-xs sm:text-sm font-bold flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Megaphone className="w-4 h-4 flex-shrink-0" />
            <span>{announcement}</span>
          </div>
          <button
            onClick={() => setAnnouncement('')}
            aria-label="Dismiss announcement"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <AppShell unreadChatCount={unreadChatCount}>
        <Suspense fallback={<JumpingLogoLoader fullScreen label="Opening section..." />}>
          {renderPage()}
        </Suspense>
      </AppShell>

      <GlobalCallOverlay />

      {/* Full-Screen TV Gallery Viewer Overlay */}
      {tvGalleryOverlay && (
        <div className="fixed inset-0 z-[70] bg-black flex flex-col">
          <div className="flex items-center justify-between px-5 py-3 bg-[#0c291b] border-b border-[#3f7e52]">
            <div className="min-w-0">
              <p className="text-base font-extrabold text-white truncate">
                {tvGalleryOverlay.title}
              </p>
              <p className="text-xs text-[#86efac]">Cast from {tvGalleryOverlay.from}</p>
            </div>
            <button
              onClick={() => setTvGalleryOverlay(null)}
              className="min-w-[48px] min-h-[48px] px-4 rounded-xl fp-danger bg-[#e11d48] text-white font-bold flex items-center gap-2"
              aria-label="Close TV Gallery Viewer"
            >
              <X className="w-5 h-5" />
              Close
            </button>
          </div>
          <div className="flex-1 flex items-center justify-center p-4 overflow-hidden">
            {tvGalleryOverlay.mediaType === 'image' ? (
              <img
                src={tvGalleryOverlay.dataUrl}
                alt={tvGalleryOverlay.title}
                className="max-w-full max-h-full object-contain rounded-xl"
              />
            ) : (
              <video
                src={tvGalleryOverlay.dataUrl}
                controls
                autoPlay
                playsInline
                className="max-w-full max-h-full rounded-xl"
              />
            )}
          </div>
        </div>
      )}

      {/* OTA Update Banner (Native: In-App OTA/APK; Web PWA: Refresh-only prompt) */}
      {otaBanner && (
        <div className="fixed top-4 right-4 z-50 max-w-sm rounded-2xl fp-glass-green border-[#4ade80] p-4 shadow-2xl flex items-start gap-3">
          <Download className="w-5 h-5 text-[#4ade80] flex-shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            {!Capacitor.isNativePlatform() ? (
              <>
                <p className="text-sm font-extrabold text-white">
                  New Version Ready (v{otaBanner.latestVersion})
                </p>
                <p className="text-xs text-[#cbead5] mt-0.5">
                  Refresh this page to load the latest FamilyPlayer updates.
                </p>
                <div className="mt-2">
                  <button
                    type="button"
                    disabled={updatingOta}
                    onClick={async () => {
                      setUpdatingOta(true);
                      await applyInAppOtaAndReload('', otaBanner.latestVersion);
                    }}
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-[#22C55E] text-[#052e16] text-xs font-extrabold disabled:opacity-60"
                  >
                    {updatingOta ? 'Refreshing...' : 'Refresh Now'}
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="text-sm font-extrabold text-white">
                  {otaBanner.requiresApkInstall
                    ? `APK Upgrade Required (v${otaBanner.latestVersion})`
                    : otaBanner.appliedOta
                      ? `Updated to v${otaBanner.latestVersion}!`
                      : `Update Available (v${otaBanner.latestVersion})`}
                </p>
                <p className="text-xs text-[#cbead5] mt-0.5">
                  {otaBanner.requiresApkInstall
                    ? 'This release includes native Android Calling permissions & Media3 player updates.'
                    : otaBanner.appliedOta
                      ? 'New updates applied automatically over the air.'
                      : 'Install the latest FamilyPlayer update right inside the app.'}
                </p>
                {otaError && <p className="text-xs text-[#fb7185] font-semibold mt-1">{otaError}</p>}
                {otaBanner.requiresApkInstall && otaBanner.apkUrl ? (
                  <a
                    href={otaBanner.apkUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex min-h-[44px] px-4 py-2 rounded-xl bg-[#F59E0B] text-[#052e16] text-xs font-extrabold items-center"
                  >
                    Download Updated APK
                  </a>
                ) : (
                  !otaBanner.appliedOta && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={updatingOta}
                        onClick={async () => {
                          setUpdatingOta(true);
                          setOtaError('');
                          const res = await applyInAppOtaAndReload(
                            otaBanner.bundleUrl || '',
                            otaBanner.latestVersion,
                            otaBanner.sha256
                          );
                          if (!res.ok) {
                            setOtaError(res.error || 'Update failed. Please try again.');
                            setUpdatingOta(false);
                          }
                        }}
                        className="min-h-[44px] px-4 py-2 rounded-xl bg-[#22C55E] text-[#052e16] text-xs font-extrabold disabled:opacity-60"
                      >
                        {updatingOta ? 'Updating & Reloading...' : 'Update & Reload Now'}
                      </button>
                      {otaError && otaBanner.apkUrl && (
                        <a
                          href={otaBanner.apkUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[44px] px-4 py-2 rounded-xl bg-[#F59E0B] text-[#052e16] text-xs font-extrabold inline-flex items-center"
                        >
                          Download APK Instead
                        </a>
                      )}
                    </div>
                  )
                )}
              </>
            )}
          </div>
          <button
            onClick={() => setOtaBanner(null)}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[#cbead5] hover:text-white"
            aria-label="Dismiss update banner"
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
          className="fixed bottom-20 md:bottom-6 right-4 z-50 max-w-sm rounded-2xl fp-glass-green border-[#38bdf8] p-3.5 shadow-2xl flex items-center gap-3 text-left"
        >
          <div className="w-10 h-10 rounded-xl bg-[#38bdf8]/20 text-[#38bdf8] flex items-center justify-center flex-shrink-0">
            <MessageCircle className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-[#38bdf8]">{chatToast.sender_name}</p>
            <p className="text-sm text-white truncate">
              {chatToast.shared_media
                ? `Shared: ${chatToast.shared_media.title}`
                : chatToast.media_type === 'image'
                  ? 'Sent a photo'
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
