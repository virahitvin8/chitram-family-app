import { create } from 'zustand';
import type { MediaItem } from '../types/media';
import type { IptvChannel } from '../types/tv';
import type { SharedMediaPayload } from '../types/chat';

export type AppTab =
  | 'home'
  | 'livetv'
  | 'youtube'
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

interface AppState {
  activeTab: AppTab;
  previousTab: AppTab;
  userName: string;
  userAvatarEmoji: string;
  userAvatarUrl: string;
  lang: 'en' | 'te';
  activeWatchItem: MediaItem | null;
  activeTvChannel: IptvChannel | null;
  pendingShareToChat: SharedMediaPayload | null;
  notificationsEnabled: boolean;
  activeTvCode: string;
  tvModeActive: boolean;
  setActiveTab: (tab: AppTab) => void;
  setUserName: (name: string) => void;
  setUserAvatar: (emoji: string, url?: string) => void;
  setLang: (lang: 'en' | 'te') => void;
  openWatchItem: (item: MediaItem) => void;
  openTvChannel: (channel: IptvChannel) => void;
  shareToChat: (payload: SharedMediaPayload) => void;
  clearPendingShare: () => void;
  setNotificationsEnabled: (enabled: boolean) => void;
  setActiveTvCode: (code: string) => void;
  setTvModeActive: (active: boolean) => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  activeTab: 'home',
  previousTab: 'home',
  userName: localStorage.getItem('chitram_user') || 'Akshit',
  userAvatarEmoji: localStorage.getItem('fp_avatar_emoji') || '🌟',
  userAvatarUrl: localStorage.getItem('fp_avatar_url') || '',
  lang: (localStorage.getItem('chitram_lang') as 'en' | 'te') || 'en',
  activeWatchItem: null,
  activeTvChannel: null,
  pendingShareToChat: null,
  notificationsEnabled: localStorage.getItem('fp_notifications') !== 'false',
  activeTvCode: localStorage.getItem('fp_paired_tv_code') || '',
  tvModeActive: false,

  setActiveTab: (tab) =>
    set((state) => ({
      previousTab: state.activeTab !== tab ? state.activeTab : state.previousTab,
      activeTab: tab,
    })),

  setUserName: (name) => {
    localStorage.setItem('chitram_user', name);
    set({ userName: name });
  },

  setUserAvatar: (emoji, url = '') => {
    localStorage.setItem('fp_avatar_emoji', emoji);
    localStorage.setItem('fp_avatar_url', url);
    set({ userAvatarEmoji: emoji, userAvatarUrl: url });
  },

  setLang: (lang) => {
    localStorage.setItem('chitram_lang', lang);
    set({ lang });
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

  setNotificationsEnabled: (enabled) => {
    localStorage.setItem('fp_notifications', String(enabled));
    set({ notificationsEnabled: enabled });
  },

  setActiveTvCode: (code) => {
    localStorage.setItem('fp_paired_tv_code', code);
    set({ activeTvCode: code });
  },

  setTvModeActive: (active) => set({ tvModeActive: active }),
}));
