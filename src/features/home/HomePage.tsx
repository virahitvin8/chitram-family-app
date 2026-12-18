import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Tv, Film, PlaySquare, MessageCircle, Pencil, X } from 'lucide-react';
import { useAppStore, type AppTab } from '../../store/useAppStore';
import { fetchVaultItems, getLocalWatchProgress } from '../../services/vaultService';
import { saveAndPersistProfile } from '../../services/profilePersistenceService';
import { UI_STRINGS } from '../../i18n/strings';
import VideoCard from '../../components/cards/VideoCard';
import { AvatarPickerSection } from '../../components/layout/NameOnboardingModal';

export default function HomePage() {
  const {
    lang,
    userName,
    userAvatarEmoji,
    userAvatarUrl,
    setUserAvatar,
    setActiveTab,
    openWatchItem,
    shareToChat,
  } = useAppStore();
  const t = UI_STRINGS[lang];

  const [editingAvatar, setEditingAvatar] = useState(false);
  const [draftEmoji, setDraftEmoji] = useState(userAvatarEmoji);
  const [draftUrl, setDraftUrl] = useState(userAvatarUrl);

  const quickLaunch: { id: AppTab; label: string; icon: typeof Tv; color: string }[] = [
    { id: 'livetv', label: t.liveTv, icon: Tv, color: '#3B82F6' },
    { id: 'youtube', label: t.youtube, icon: PlaySquare, color: '#E50914' },
    { id: 'vault', label: t.movies, icon: Film, color: '#A855F7' },
    { id: 'chat', label: t.familyChat, icon: MessageCircle, color: '#22C55E' },
  ];

  const { data: vaultItems = [] } = useQuery({
    queryKey: ['vault-items'],
    queryFn: fetchVaultItems,
  });

  const continueList = getLocalWatchProgress();

  const handleSaveAvatar = async () => {
    setUserAvatar(draftEmoji, draftUrl);
    await saveAndPersistProfile({
      name: userName,
      avatarEmoji: draftEmoji,
      avatarUrl: draftUrl || undefined,
    });
    setEditingAvatar(false);
  };

  return (
    <div className="space-y-8 pb-10">
      {/* Warm Greeting + Avatar + Compact 4-Button Quick Launch */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => {
                setDraftEmoji(userAvatarEmoji);
                setDraftUrl(userAvatarUrl);
                setEditingAvatar(true);
              }}
              className="relative w-12 h-12 rounded-2xl bg-[#16161D] border-2 border-[#3f7e52] flex items-center justify-center overflow-hidden text-2xl flex-shrink-0"
              aria-label="Edit Avatar"
            >
              {userAvatarUrl ? (
                <img src={userAvatarUrl} alt={userName} className="w-full h-full object-cover" />
              ) : (
                userAvatarEmoji
              )}
              <span className="absolute bottom-0 right-0 w-4 h-4 rounded-tl-md bg-[#22C55E] text-[#052e16] flex items-center justify-center">
                <Pencil className="w-2.5 h-2.5" />
              </span>
            </button>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#F4F4F6] tracking-tight truncate">
              {t.welcome}, {userName}
            </h1>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {quickLaunch.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className="min-h-[56px] px-4 py-3 rounded-2xl bg-[#16161D] border border-[#272733] hover:border-[#3f7e52] flex items-center gap-3 text-left transition-colors"
              >
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                  style={{ backgroundColor: `${item.color}20`, color: item.color }}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <span className="font-bold text-sm sm:text-base text-[#F4F4F6] truncate">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Edit Avatar Modal */}
      {editingAvatar && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-[#16161D] border border-[#272733] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-[#F4F4F6]">Edit Your Avatar</h2>
              <button
                onClick={() => setEditingAvatar(false)}
                className="w-10 h-10 rounded-xl bg-[#20202A] text-[#A1A1AA] flex items-center justify-center"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <AvatarPickerSection
              avatarEmoji={draftEmoji}
              avatarUrl={draftUrl}
              onChange={(em, url) => {
                setDraftEmoji(em);
                setDraftUrl(url);
              }}
            />
            <button
              onClick={handleSaveAvatar}
              className="w-full min-h-[48px] rounded-xl bg-[#22C55E] text-[#052e16] font-extrabold text-sm"
            >
              Save Avatar
            </button>
          </div>
        </div>
      )}

      {/* Continue Watching */}
      {continueList.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-lg font-extrabold text-[#F4F4F6]">{t.continueWatching}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {continueList.slice(0, 3).map((cw) => {
              const pct = cw.durationSeconds
                ? Math.round((cw.positionSeconds / cw.durationSeconds) * 100)
                : 35;
              const item = {
                id: cw.mediaKey,
                title: cw.title,
                sourceType: cw.sourceType,
                sourceUrl: cw.sourceUrl,
                thumbnailUrl: cw.thumbnailUrl,
                downloadable: cw.sourceType === 'direct_video' || cw.sourceType === 'google_drive',
                positionSeconds: cw.positionSeconds,
              };
              return (
                <VideoCard
                  key={cw.mediaKey}
                  item={item}
                  progressPct={pct}
                  onPlay={openWatchItem}
                />
              );
            })}
          </div>
        </section>
      )}

      {/* Family Movies */}
      {vaultItems.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold text-[#F4F4F6]">{t.familyVault}</h2>
            <button
              onClick={() => setActiveTab('vault')}
              className="min-h-[48px] px-4 rounded-xl text-sm font-bold text-[#E50914] hover:bg-[#16161D]"
            >
              {t.viewAll}
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {vaultItems.slice(0, 6).map((item) => (
              <VideoCard
                key={item.id}
                item={item}
                onPlay={openWatchItem}
                onShare={(it) =>
                  shareToChat({
                    kind: 'media',
                    id: it.id,
                    title: it.title,
                    subtitle: it.collection || it.sourceType,
                    url: it.sourceUrl,
                    sourceType: it.sourceType,
                    thumbnailUrl: it.thumbnailUrl,
                  })
                }
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
