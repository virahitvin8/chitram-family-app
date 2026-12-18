import type { ReactNode } from 'react';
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
  ShieldCheck,
  BookOpen,
} from 'lucide-react';
import { useAppStore, type AppTab } from '../../store/useAppStore';
import { useProfileStore } from '../../store/useProfileStore';
import { UI_STRINGS } from '../../i18n/strings';

interface AppShellProps {
  children: ReactNode;
  unreadChatCount: number;
}

export default function AppShell({ children, unreadChatCount }: AppShellProps) {
  const { activeTab, setActiveTab, lang } = useAppStore();
  const { activeBracket, setShowProfilePicker, getActiveProfile } = useProfileStore();
  const profile = getActiveProfile();
  const t = UI_STRINGS[lang];

  const navItems: { id: AppTab; label: string; icon: typeof Home; badge?: number }[] = [
    { id: 'home', label: t.home, icon: Home },
    { id: 'livetv', label: t.liveTv, icon: Tv },
    { id: 'shorts', label: t.shorts, icon: PlaySquare },
    ...(activeBracket !== 'little'
      ? [{ id: 'chat' as AppTab, label: t.chat, icon: MessageCircle, badge: unreadChatCount }]
      : []),
    { id: 'hub', label: t.hub, icon: Compass },
    { id: 'vault', label: t.vault, icon: Film },
  ];

  return (
    <div className="min-h-screen bg-[#0B0B0F] text-[#F4F4F6] flex flex-col md:flex-row">
      {/* Desktop / Tablet Left Rail */}
      <aside className="hidden md:flex md:w-20 lg:w-60 flex-col border-r border-[#272733] bg-[#111117] p-3 justify-between sticky top-0 h-screen">
        <div className="space-y-6">
          <button
            onClick={() => setActiveTab('home')}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-2xl hover:bg-[#16161D] text-left"
          >
            <img
              src="./icons/icon-192.png"
              alt="FamilyPlayer"
              className="w-10 h-10 rounded-xl object-cover flex-shrink-0 shadow-md"
            />
            <span className="hidden lg:block text-lg font-extrabold tracking-tight">
              {t.appName}
            </span>
          </button>

          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`relative w-full min-h-[52px] px-3 rounded-2xl flex items-center gap-3 font-bold text-sm transition-colors focus-visible:outline focus-visible:outline-3 focus-visible:outline-[#E50914] ${
                    active
                      ? 'bg-[#E50914] text-white'
                      : 'text-[#A1A1AA] hover:bg-[#16161D] hover:text-white'
                  }`}
                >
                  <Icon className="w-6 h-6 flex-shrink-0" />
                  <span className="hidden lg:inline">{item.label}</span>
                  {item.badge && item.badge > 0 ? (
                    <span className="ml-auto min-w-[22px] h-[22px] px-1.5 rounded-full bg-[#22C55E] text-black text-[11px] font-extrabold flex items-center justify-center">
                      {item.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2">
          <button
            onClick={() => setActiveTab('tvconnect')}
            className={`w-full min-h-[48px] px-3 rounded-2xl flex items-center gap-3 font-bold text-sm ${
              activeTab === 'tvconnect'
                ? 'bg-[#3B82F6] text-white'
                : 'text-[#A1A1AA] hover:bg-[#16161D]'
            }`}
          >
            <Cast className="w-5 h-5 flex-shrink-0" />
            <span className="hidden lg:inline">TV Connect</span>
          </button>
          <button
            onClick={() => setActiveTab('guide')}
            className={`w-full min-h-[48px] px-3 rounded-2xl flex items-center gap-3 font-bold text-sm ${
              activeTab === 'guide'
                ? 'bg-[#20202A] text-white'
                : 'text-[#A1A1AA] hover:bg-[#16161D]'
            }`}
          >
            <BookOpen className="w-5 h-5 flex-shrink-0" />
            <span className="hidden lg:inline">How It Works</span>
          </button>
          <button
            onClick={() => setActiveTab('admin')}
            className={`w-full min-h-[48px] px-3 rounded-2xl flex items-center gap-3 font-bold text-sm ${
              activeTab === 'admin'
                ? 'bg-[#20202A] text-[#22C55E]'
                : 'text-[#A1A1AA] hover:bg-[#16161D]'
            }`}
          >
            <ShieldCheck className="w-5 h-5 flex-shrink-0" />
            <span className="hidden lg:inline">Admin</span>
          </button>
          <button
            onClick={() => setActiveTab('search')}
            className={`w-full min-h-[48px] px-3 rounded-2xl flex items-center gap-3 font-bold text-sm ${
              activeTab === 'search'
                ? 'bg-[#20202A] text-white'
                : 'text-[#A1A1AA] hover:bg-[#16161D]'
            }`}
          >
            <Search className="w-5 h-5 flex-shrink-0" />
            <span className="hidden lg:inline">{t.search}</span>
          </button>
          <button
            onClick={() => setActiveTab('settings')}
            className={`w-full min-h-[48px] px-3 rounded-2xl flex items-center gap-3 font-bold text-sm ${
              activeTab === 'settings'
                ? 'bg-[#20202A] text-white'
                : 'text-[#A1A1AA] hover:bg-[#16161D]'
            }`}
          >
            <Settings className="w-5 h-5 flex-shrink-0" />
            <span className="hidden lg:inline">{t.settings}</span>
          </button>
          <button
            onClick={() => setShowProfilePicker(true)}
            className="w-full min-h-[52px] px-3 rounded-2xl bg-[#16161D] border border-[#272733] flex items-center gap-3 hover:border-[#3f3f52]"
          >
            <span className="text-2xl">{profile.avatar}</span>
            <span className="hidden lg:block text-xs font-bold truncate">{profile.name}</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Mobile Header */}
        <header className="md:hidden sticky top-0 z-30 bg-[#0B0B0F]/90 backdrop-blur-md border-b border-[#272733] px-4 py-2.5 flex items-center justify-between">
          <button
            onClick={() => setActiveTab('home')}
            className="flex items-center gap-2.5"
          >
            <img
              src="./icons/icon-192.png"
              alt="FamilyPlayer"
              className="w-9 h-9 rounded-xl object-cover shadow-md"
            />
            <span className="hidden sm:inline font-extrabold text-base">{t.appName}</span>
          </button>

          <div className="flex items-center gap-1">
            <button
              onClick={() => setActiveTab('tvconnect')}
              className="w-12 h-12 rounded-xl bg-[#16161D] flex items-center justify-center text-[#3B82F6]"
              aria-label="TV Connect"
            >
              <Cast className="w-5 h-5" />
            </button>
            <button
              onClick={() => setActiveTab('admin')}
              className="w-12 h-12 rounded-xl bg-[#16161D] flex items-center justify-center text-[#22C55E]"
              aria-label="Admin"
            >
              <ShieldCheck className="w-5 h-5" />
            </button>
            <button
              onClick={() => setActiveTab('search')}
              className="w-12 h-12 rounded-xl bg-[#16161D] flex items-center justify-center text-[#F4F4F6]"
              aria-label="Search"
            >
              <Search className="w-5 h-5" />
            </button>
            <button
              onClick={() => setActiveTab('downloads')}
              className="w-12 h-12 rounded-xl bg-[#16161D] flex items-center justify-center text-[#22C55E]"
              aria-label="Downloads"
            >
              <Download className="w-5 h-5" />
            </button>
            <button
              onClick={() => setActiveTab('settings')}
              className="w-12 h-12 rounded-xl bg-[#16161D] flex items-center justify-center text-[#A1A1AA]"
              aria-label="Settings"
            >
              <Settings className="w-5 h-5" />
            </button>
            <button
              onClick={() => setShowProfilePicker(true)}
              className="w-12 h-12 rounded-xl bg-[#16161D] border border-[#272733] flex items-center justify-center text-xl"
              aria-label="Switch Profile"
            >
              {profile.avatar}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-6 pb-24 md:pb-6 max-w-7xl w-full mx-auto">
          {children}
        </main>

        {/* Mobile Bottom Navigation */}
        <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#111117]/95 backdrop-blur-lg border-t border-[#272733] px-1 py-1.5 flex items-center justify-around">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`relative min-w-[56px] min-h-[52px] px-2 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold ${
                  active ? 'text-[#E50914]' : 'text-[#A1A1AA]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{item.label}</span>
                {item.badge && item.badge > 0 ? (
                  <span className="absolute top-1 right-2 min-w-[18px] h-[18px] px-1 rounded-full bg-[#22C55E] text-black text-[10px] font-extrabold flex items-center justify-center">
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
