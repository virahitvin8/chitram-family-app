import { useState, type ReactNode } from 'react';
import { Capacitor } from '@capacitor/core';
import { Smartphone, Headphones, X } from 'lucide-react';
import {
  Home,
  Tv,
  PlaySquare,
  MessageCircle,
  Compass,
  Film,
  Search,
  Settings,
  Download,
  Cast,
  BookOpen,
  MapPin,
  Satellite,
  Clapperboard,
  Newspaper,
} from 'lucide-react';
import { useAppStore, type AppTab } from '../../store/useAppStore';
import { UI_STRINGS } from '../../i18n/strings';

interface AppShellProps {
  children: ReactNode;
  unreadChatCount: number;
}

export default function AppShell({ children, unreadChatCount }: AppShellProps) {
  const { activeTab, setActiveTab, lang, activeRoomName, bgAudio, clearBgAudio } = useAppStore();
  const [installMenuOpen, setInstallMenuOpen] = useState(false);
  const t = UI_STRINGS[lang];
  const isWebDemo = !Capacitor.isNativePlatform();

  const navItems: { id: AppTab; label: string; icon: typeof Home; badge?: number }[] = [
    { id: 'home', label: t.home, icon: Home },
    { id: 'livetv', label: t.liveTv, icon: Tv },
    { id: 'youtube', label: t.youtube, icon: PlaySquare },
    { id: 'stories', label: t.stories, icon: Clapperboard },
    { id: 'news', label: t.news, icon: Newspaper },
    { id: 'chat', label: t.chat, icon: MessageCircle, badge: unreadChatCount },
    { id: 'funhub', label: t.funhub, icon: Compass },
    { id: 'vault', label: t.vault, icon: Film },
  ];

  // Keep mobile bottom bar crisp & >=52px wide with 6 high-frequency destinations
  const mobileBottomItems = navItems.filter((item) =>
    ['home', 'livetv', 'youtube', 'chat', 'funhub', 'vault'].includes(item.id)
  );

  return (
    <div className="min-h-screen text-[#F8FAFC] flex flex-col md:flex-row">
      {/* Desktop / Tablet Left Rail */}
      <aside className="hidden md:flex md:w-20 lg:w-64 flex-col border-r border-[#3f7e52] bg-[#0b3320]/95 p-3 justify-between sticky top-0 h-screen overflow-y-auto">
        <div className="space-y-5">
          <button
            onClick={() => setActiveTab('home')}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-2xl hover:bg-[#164730] text-left"
          >
            <img
              src="./icons/icon-192.png"
              alt="FamilyPlayer"
              className="w-10 h-10 rounded-xl object-cover flex-shrink-0 border-2 border-[#4ade80] shadow-md"
            />
            <div className="hidden lg:block min-w-0">
              <div className="text-lg font-extrabold tracking-tight truncate">{t.appName}</div>
              {activeRoomName && (
                <div className="text-[11px] font-bold text-[#86efac] truncate">{activeRoomName}</div>
              )}
            </div>
          </button>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`relative w-full min-h-[48px] px-3 rounded-2xl flex items-center gap-3 font-bold text-sm transition-colors focus-visible:outline focus-visible:outline-3 focus-visible:outline-[#4ade80] ${
                    active
                      ? 'bg-[#22C55E] text-[#052e16] shadow-md'
                      : 'text-[#cbead5] hover:bg-[#164730] hover:text-white'
                  }`}
                >
                  <Icon className="w-5 h-5 flex-shrink-0" />
                  <span className="hidden lg:inline">{item.label}</span>
                  {item.badge && item.badge > 0 ? (
                    <span className="ml-auto min-w-[22px] h-[22px] px-1.5 rounded-full bg-[#fbbf24] text-[#052e16] text-[11px] font-extrabold flex items-center justify-center">
                      {item.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-1 pt-3 border-t border-[#3f7e52]/60">
          <button
            onClick={() => setActiveTab('map')}
            className={`w-full min-h-[48px] px-3 rounded-2xl flex items-center gap-3 font-bold text-sm ${
              activeTab === 'map'
                ? 'bg-[#22C55E] text-[#052e16]'
                : 'text-[#cbead5] hover:bg-[#164730]'
            }`}
          >
            <MapPin className="w-5 h-5 flex-shrink-0" />
            <span className="hidden lg:inline">{t.map}</span>
          </button>
          <button
            onClick={() => setActiveTab('tvconnect')}
            className={`w-full min-h-[48px] px-3 rounded-2xl flex items-center gap-3 font-bold text-sm ${
              activeTab === 'tvconnect'
                ? 'bg-[#3B82F6] text-white'
                : 'text-[#cbead5] hover:bg-[#164730]'
            }`}
          >
            <Cast className="w-5 h-5 flex-shrink-0" />
            <span className="hidden lg:inline">{t.tvconnect}</span>
          </button>
          <button
            onClick={() => setActiveTab('guide')}
            className={`w-full min-h-[48px] px-3 rounded-2xl flex items-center gap-3 font-bold text-sm ${
              activeTab === 'guide'
                ? 'bg-[#164730] text-white border border-[#4ade80]/50'
                : 'text-[#cbead5] hover:bg-[#164730]'
            }`}
          >
            <BookOpen className="w-5 h-5 flex-shrink-0" />
            <span className="hidden lg:inline">{t.howItWorks}</span>
          </button>
          <button
            onClick={() => setActiveTab('search')}
            className={`w-full min-h-[48px] px-3 rounded-2xl flex items-center gap-3 font-bold text-sm ${
              activeTab === 'search'
                ? 'bg-[#164730] text-white border border-[#4ade80]/50'
                : 'text-[#cbead5] hover:bg-[#164730]'
            }`}
          >
            <Search className="w-5 h-5 flex-shrink-0" />
            <span className="hidden lg:inline">{t.search}</span>
          </button>
          <button
            onClick={() => setActiveTab('settings')}
            className={`w-full min-h-[48px] px-3 rounded-2xl flex items-center gap-3 font-bold text-sm ${
              activeTab === 'settings'
                ? 'bg-[#22C55E] text-[#052e16]'
                : 'text-[#cbead5] hover:bg-[#164730]'
            }`}
          >
            <Settings className="w-5 h-5 flex-shrink-0" />
            <span className="hidden lg:inline">{t.settings}</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Mobile Header */}
        <header className="md:hidden sticky top-0 z-30 bg-[#0b3320]/95 backdrop-blur-md border-b border-[#3f7e52] px-3 py-2 flex items-center justify-between gap-2">
          <button onClick={() => setActiveTab('home')} className="flex items-center gap-2 min-w-0">
            <img
              src="./icons/icon-192.png"
              alt="FamilyPlayer"
              className="w-9 h-9 rounded-xl object-cover shadow-md border border-[#4ade80] flex-shrink-0"
            />
            <div className="text-left min-w-0 hidden xs:block">
              <div className="font-extrabold text-sm leading-tight truncate">{t.appName}</div>
              {activeRoomName && (
                <div className="text-[10px] font-bold text-[#86efac] truncate">{activeRoomName}</div>
              )}
            </div>
          </button>

          <div className="flex items-center gap-1">
            <button
              onClick={() => setActiveTab('stories')}
              className={`w-11 h-11 rounded-xl flex items-center justify-center ${
                activeTab === 'stories' ? 'bg-[#22C55E] text-[#052e16]' : 'bg-[#103624] text-[#4ade80]'
              }`}
              aria-label={t.stories}
            >
              <Clapperboard className="w-5 h-5" />
            </button>
            <button
              onClick={() => setActiveTab('news')}
              className={`w-11 h-11 rounded-xl flex items-center justify-center ${
                activeTab === 'news' ? 'bg-[#22C55E] text-[#052e16]' : 'bg-[#103624] text-[#fbbf24]'
              }`}
              aria-label={t.news}
            >
              <Newspaper className="w-5 h-5" />
            </button>
            <button
              onClick={() => setActiveTab('map')}
              className={`w-11 h-11 rounded-xl flex items-center justify-center ${
                activeTab === 'map' ? 'bg-[#22C55E] text-[#052e16]' : 'bg-[#103624] text-[#22C55E]'
              }`}
              aria-label={t.map}
            >
              <MapPin className="w-5 h-5" />
            </button>
            <button
              onClick={() => setActiveTab('tvconnect')}
              className={`w-11 h-11 rounded-xl flex items-center justify-center ${
                activeTab === 'tvconnect' ? 'bg-[#3B82F6] text-white' : 'bg-[#103624] text-[#38bdf8]'
              }`}
              aria-label={t.tvconnect}
            >
              <Cast className="w-5 h-5" />
            </button>
            <button
              onClick={() => setActiveTab('downloads')}
              className={`w-11 h-11 rounded-xl flex items-center justify-center ${
                activeTab === 'downloads' ? 'bg-[#22C55E] text-[#052e16]' : 'bg-[#103624] text-[#cbead5]'
              }`}
              aria-label={t.downloads}
            >
              <Download className="w-5 h-5" />
            </button>
            <button
              onClick={() => setActiveTab('settings')}
              className={`w-11 h-11 rounded-xl flex items-center justify-center ${
                activeTab === 'settings' ? 'bg-[#22C55E] text-[#052e16]' : 'bg-[#103624] text-[#cbead5]'
              }`}
              aria-label={t.settings}
            >
              <Settings className="w-5 h-5" />
            </button>
          </div>
        </header>

        {isWebDemo && (
          <div className="fixed top-3 right-3 z-40 hidden md:block">
            <div className="relative">
              <button
                type="button"
                onClick={() => setInstallMenuOpen((o) => !o)}
                className="min-h-[40px] px-3.5 rounded-xl bg-[#22C55E] text-[#052e16] text-xs font-extrabold flex items-center gap-1.5 shadow-lg border border-[#4ade80]"
              >
                <Smartphone className="w-4 h-4" />
                Install App
              </button>
              {installMenuOpen && (
                <div className="absolute right-0 mt-2 w-60 rounded-2xl fp-glass-green border-[#4ade80] p-3 shadow-2xl space-y-2">
                  <p className="text-[11px] font-bold text-[#cbead5]">
                    Install FamilyPlayer on your device:
                  </p>
                  <a
                    href="https://github.com/virahitvin8/chitram-family-app/releases/latest/download/FamilyPlayer.apk"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full min-h-[40px] px-3 rounded-xl bg-[#22C55E] text-[#052e16] text-xs font-extrabold flex items-center justify-center"
                  >
                    Android APK (Signed)
                  </a>
                  <a
                    href="https://github.com/virahitvin8/chitram-family-app/releases/latest/download/FamilyPlayer-iOS-Unsigned.ipa"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full min-h-[40px] px-3 rounded-xl bg-[#0ea5e9] text-white text-xs font-extrabold flex items-center justify-center"
                  >
                    iOS / macOS IPA
                  </a>
                </div>
              )}
            </div>
          </div>
        )}

        <main className="flex-1 p-4 md:p-6 pb-24 md:pb-6 max-w-7xl w-full mx-auto">
          {children}
        </main>

        {/* Floating Earphone Background Music Player */}
        {bgAudio && (
          <div className="fixed bottom-16 md:bottom-4 right-3 left-3 md:left-auto md:w-96 z-40 rounded-2xl fp-glass-green border-[#4ade80] p-3 shadow-2xl space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Headphones className="w-4 h-4 text-[#fbbf24] animate-pulse flex-shrink-0" />
                <span className="text-xs font-extrabold text-white truncate">{bgAudio.title}</span>
              </div>
              <button
                type="button"
                onClick={clearBgAudio}
                className="w-7 h-7 rounded-lg bg-[#0c291b] text-[#cbead5] flex items-center justify-center"
                aria-label="Close Background Audio"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <audio
              key={bgAudio.url}
              src={bgAudio.url}
              controls
              autoPlay
              className="w-full h-9"
            />
          </div>
        )}

        {/* Mobile Bottom Navigation */}
        <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#0b3320]/95 backdrop-blur-md border-t border-[#3f7e52] px-1 py-1.5 flex items-center justify-around">
          {mobileBottomItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`relative min-w-[54px] min-h-[50px] px-2 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold ${
                  active
                    ? 'bg-[#22C55E]/20 text-[#4ade80] border border-[#4ade80]/40'
                    : 'text-[#cbead5]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{item.label}</span>
                {item.badge && item.badge > 0 ? (
                  <span className="absolute top-0.5 right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#fbbf24] text-[#052e16] text-[10px] font-extrabold flex items-center justify-center">
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
