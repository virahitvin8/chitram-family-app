import { create } from 'zustand';
import type { MediaItem } from '../types/media';
import type { IptvChannel } from '../types/tv';
import type { SharedMediaPayload } from '../types/chat';
import {
  getStoredActiveRoom,
  setStoredActiveRoom,
  signOutFromFamilyPlayer,
  type UserFamilyRoom,
} from '../services/familyRoomService';

export type AppTab =
  | 'home'
  | 'livetv'
  | 'youtube'
  | 'stories'
  | 'news'
  | 'chat'
  | 'funhub'
  | 'vault'
  | 'map'
  | 'tvconnect'
  | 'admin'
  | 'guide'
  | 'search'
  | 'watch'
  | 'downloads'
  | 'settings';

const REDUCED_MOTION_LS = 'fp_reduced_motion';
const LOW_POWER_LS = 'fp_low_power_mode';

function applyReducedMotionDom(enabled: boolean): void {
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.reducedMotion = enabled ? 'true' : 'false';
  }
}

function applyLowPowerDom(enabled: boolean): void {
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.lowPower = enabled ? 'true' : 'false';
  }
}

const initialReduced =
  typeof localStorage !== 'undefined' && localStorage.getItem(REDUCED_MOTION_LS) === 'true';
const initialLowPower =
  typeof localStorage !== 'undefined' && localStorage.getItem(LOW_POWER_LS) === 'true';
applyReducedMotionDom(initialReduced);
applyLowPowerDom(initialLowPower);

const initialRoom = typeof localStorage !== 'undefined' ? getStoredActiveRoom() : null;

interface AppState {
  activeTab: AppTab;
  previousTab: AppTab;
  userId: string;
  userName: string;
  userAvatarEmoji: string;
  userAvatarUrl: string;
  activeRoomId: string;
  activeRoomName: string;
  activeRoomCode: string;
  activeRoomRole: 'owner' | 'member';
  families: UserFamilyRoom[];
  lang: 'en' | 'te';
  reducedMotion: boolean;
  lowPowerMode: boolean;
  activeWatchItem: MediaItem | null;
  activeTvChannel: IptvChannel | null;
  pendingShareToChat: SharedMediaPayload | null;
  bgAudio: { title: string; url: string; artwork?: string } | null;
  notificationsEnabled: boolean;
  activeTvCode: string;
  tvModeActive: boolean;
  setActiveTab: (tab: AppTab) => void;
  setUserId: (uid: string) => void;
  setUserName: (name: string) => void;
  setUserAvatar: (emoji: string, url?: string) => void;
  setActiveRoom: (room: UserFamilyRoom | null) => void;
  setFamilies: (rooms: UserFamilyRoom[]) => void;
  setLang: (lang: 'en' | 'te') => void;
  setReducedMotion: (enabled: boolean) => void;
  setLowPowerMode: (enabled: boolean) => void;
  openWatchItem: (item: MediaItem) => void;
  openTvChannel: (channel: IptvChannel) => void;
  shareToChat: (payload: SharedMediaPayload) => void;
  clearPendingShare: () => void;
  setBgAudio: (audio: { title: string; url: string; artwork?: string } | null) => void;
  clearBgAudio: () => void;
  setNotificationsEnabled: (enabled: boolean) => void;
  setActiveTvCode: (code: string) => void;
  setTvModeActive: (active: boolean) => void;
  signOutReset: () => Promise<void>;
}

export const useAppStore = create<AppState>((set, get) => ({
  activeTab: 'home',
  previousTab: 'home',
  userId: '',
  userName: (typeof localStorage !== 'undefined' && localStorage.getItem('chitram_user')) || '',
  userAvatarEmoji: (typeof localStorage !== 'undefined' && localStorage.getItem('fp_avatar_emoji')) || '🌿',
  userAvatarUrl: (typeof localStorage !== 'undefined' && localStorage.getItem('fp_avatar_url')) || '',
  activeRoomId: initialRoom?.id || '',
  activeRoomName: initialRoom?.name || '',
  activeRoomCode: initialRoom?.inviteCode || '',
  activeRoomRole: initialRoom?.role || 'member',
  families: initialRoom ? [initialRoom] : [],
  lang: (typeof localStorage !== 'undefined' && (localStorage.getItem('chitram_lang') as 'en' | 'te')) || 'en',
  reducedMotion: initialReduced,
  lowPowerMode: initialLowPower,
  activeWatchItem: null,
  activeTvChannel: null,
  pendingShareToChat: null,
  bgAudio: null,
  notificationsEnabled:
    typeof localStorage !== 'undefined' ? localStorage.getItem('fp_notifications') !== 'false' : true,
  activeTvCode: (typeof localStorage !== 'undefined' && localStorage.getItem('fp_paired_tv_code')) || '',
  tvModeActive: false,

  setActiveTab: (tab) =>
    set((state) => ({
      previousTab: state.activeTab !== tab ? state.activeTab : state.previousTab,
      activeTab: tab,
    })),

  setUserId: (uid) => set({ userId: uid }),

  setUserName: (name) => {
    try {
      localStorage.setItem('chitram_user', name);
    } catch {}
    set({ userName: name });
  },

  setUserAvatar: (emoji, url = '') => {
    try {
      localStorage.setItem('fp_avatar_emoji', emoji);
      localStorage.setItem('fp_avatar_url', url);
    } catch {}
    set({ userAvatarEmoji: emoji, userAvatarUrl: url });
  },

  setActiveRoom: (room) => {
    setStoredActiveRoom(room);
    if (!room) {
      set({
        activeRoomId: '',
        activeRoomName: '',
        activeRoomCode: '',
        activeRoomRole: 'member',
      });
      return;
    }
    set((state) => ({
      activeRoomId: room.id,
      activeRoomName: room.name,
      activeRoomCode: room.inviteCode,
      activeRoomRole: room.role,
      families: state.families.some((f) => f.id === room.id)
        ? state.families
        : [room, ...state.families],
    }));
  },

  setFamilies: (rooms) => set({ families: rooms }),

  setLang: (lang) => {
    try {
      localStorage.setItem('chitram_lang', lang);
    } catch {}
    set({ lang });
  },

  setReducedMotion: (enabled) => {
    try {
      localStorage.setItem(REDUCED_MOTION_LS, String(enabled));
    } catch {}
    applyReducedMotionDom(enabled);
    set({ reducedMotion: enabled });
  },

  setLowPowerMode: (enabled) => {
    try {
      localStorage.setItem(LOW_POWER_LS, String(enabled));
    } catch {}
    applyLowPowerDom(enabled);
    set({ lowPowerMode: enabled });
  },

  openWatchItem: (item) =>
    set({
      previousTab: get().activeTab,
      activeWatchItem: item,
      activeTab: 'watch',
    }),

  openTvChannel: (channel) =>
    set({
      previousTab: get().activeTab,
      activeTvChannel: channel,
      activeTab: 'livetv',
    }),

  shareToChat: (payload) =>
    set({
      pendingShareToChat: payload,
      activeTab: 'chat',
    }),

  clearPendingShare: () => set({ pendingShareToChat: null }),

  setBgAudio: (audio) => set({ bgAudio: audio }),

  clearBgAudio: () => set({ bgAudio: null }),

  setNotificationsEnabled: (enabled) => {
    try {
      localStorage.setItem('fp_notifications', String(enabled));
    } catch {}
    set({ notificationsEnabled: enabled });
  },

  setActiveTvCode: (code) => {
    try {
      if (code) localStorage.setItem('fp_paired_tv_code', code);
      else localStorage.removeItem('fp_paired_tv_code');
    } catch {}
    set({ activeTvCode: code });
  },

  setTvModeActive: (active) => set({ tvModeActive: active }),

  signOutReset: async () => {
    await signOutFromFamilyPlayer();
    set({
      userId: '',
      userName: '',
      userAvatarEmoji: '🌿',
      userAvatarUrl: '',
      activeRoomId: '',
      activeRoomName: '',
      activeRoomCode: '',
      activeRoomRole: 'member',
      families: [],
      activeWatchItem: null,
      pendingShareToChat: null,
      activeTab: 'home',
    });
  },
}));
