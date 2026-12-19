import { lazy, Suspense, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Tv,
  Film,
  PlaySquare,
  MessageCircle,
  Pencil,
  X,
  Clapperboard,
  Newspaper,
  Gamepad2,
  MapPin,
  Sparkles,
  ExternalLink,
} from 'lucide-react';
import { useAppStore, type AppTab } from '../../store/useAppStore';
import { fetchVaultItems, getLocalWatchProgress } from '../../services/vaultService';
import { saveAndPersistProfile } from '../../services/profilePersistenceService';
import { createFamilyRoom, joinFamilyRoomByInvite, renameFamilyRoom } from '../../services/familyRoomService';
import { fetchShortNews } from '../../services/newsService';
import { supabase } from '../../lib/supabase';
import { UI_STRINGS } from '../../i18n/strings';
import VideoCard from '../../components/cards/VideoCard';
import WavePanel from '../../components/layout/WavePanel';
import LandsatNameBackdrop from '../../components/layout/LandsatNameBackdrop';

const AvatarPickerSection = lazy(() => import('../../components/layout/AvatarPickerSection'));

interface ActivityEvent {
  id: string;
  actor_name: string;
  event_type: string;
  title: string;
  target_tab?: string | null;
  created_at: string;
}

export default function HomePage() {
  const {
    lang,
    userName,
    userAvatarEmoji,
    userAvatarUrl,
    activeRoomId,
    activeRoomName,
    activeRoomCode,
    activeRoomRole,
    setActiveRoom,
    setUserAvatar,
    setActiveTab,
    openWatchItem,
    shareToChat,
  } = useAppStore();
  const t = UI_STRINGS[lang];

  const [editingAvatar, setEditingAvatar] = useState(false);
  const [draftEmoji, setDraftEmoji] = useState(userAvatarEmoji);
  const [draftUrl, setDraftUrl] = useState(userAvatarUrl);
  const [homeJoinCode, setHomeJoinCode] = useState('');
  const [homeRoomMsg, setHomeRoomMsg] = useState('');
  const [renamingRoom, setRenamingRoom] = useState(false);
  const [roomNameDraft, setRoomNameDraft] = useState('');

  const quickLaunch: { id: AppTab; label: string; icon: typeof Tv; badgeColor: string }[] = [
    { id: 'livetv', label: t.liveTv, icon: Tv, badgeColor: '#38bdf8' },
    { id: 'youtube', label: t.youtube, icon: PlaySquare, badgeColor: '#fb7185' },
    { id: 'vault', label: t.movies, icon: Film, badgeColor: '#c084fc' },
    { id: 'chat', label: t.familyChat, icon: MessageCircle, badgeColor: '#4ade80' },
    { id: 'stories', label: t.stories, icon: Clapperboard, badgeColor: '#fbbf24' },
    { id: 'news', label: t.news, icon: Newspaper, badgeColor: '#2dd4bf' },
    { id: 'funhub', label: t.funhub, icon: Gamepad2, badgeColor: '#a3e635' },
    { id: 'map', label: t.map, icon: MapPin, badgeColor: '#34d399' },
  ];

  const { data: vaultItems = [] } = useQuery({
    queryKey: ['vault-items', activeRoomId],
    queryFn: fetchVaultItems,
  });

  // Private family activity feed (strictly activeRoomId)
  const { data: familyUpdates = [] } = useQuery<ActivityEvent[]>({
    queryKey: ['family-activity', activeRoomId],
    queryFn: async () => {
      if (!activeRoomId || activeRoomId.startsWith('local_')) return [];
      try {
        const { data } = await supabase
          .from('family_activity_events')
          .select('id, actor_name, event_type, title, target_tab, created_at')
          .eq('room_id', activeRoomId)
          .order('created_at', { ascending: false })
          .limit(6);
        return (data as ActivityEvent[]) || [];
      } catch {
        return [];
      }
    },
  });

  // Clearly separated public Short News preview
  const { data: newsRes } = useQuery({
    queryKey: ['home-short-news', lang],
    queryFn: () => fetchShortNews(lang),
    staleTime: 10 * 60 * 1000,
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
      {/* Living-Green Wavy Welcome Banner with NASA Landsat Satellite Name Backdrop */}
      <WavePanel>
        <LandsatNameBackdrop name={userName || 'Family'} />
        <div className="relative z-10 flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3.5 min-w-0">
            <button
              onClick={() => {
                setDraftEmoji(userAvatarEmoji);
                setDraftUrl(userAvatarUrl);
                setEditingAvatar(true);
              }}
              className="relative w-14 h-14 rounded-2xl bg-[#0c291b] border-2 border-[#fbbf24] flex items-center justify-center overflow-hidden text-2xl flex-shrink-0 shadow-lg"
              aria-label="Edit Avatar"
            >
              {userAvatarUrl ? (
                <img src={userAvatarUrl} alt={userName} className="w-full h-full object-cover" />
              ) : (
                userAvatarEmoji
              )}
              <span className="absolute bottom-0 right-0 w-5 h-5 rounded-tl-md bg-[#22C55E] text-[#052e16] flex items-center justify-center">
                <Pencil className="w-3 h-3" />
              </span>
            </button>
            <div className="min-w-0">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight truncate">
                {t.welcome}, {userName || 'Friend'}
              </h1>
              <button
                onClick={() => setActiveTab('settings')}
                className="mt-1 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#052e16]/65 border border-[#86efac]/45 text-xs font-bold text-[#dcfce7]"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#fbbf24]" />
                {activeRoomName || 'Personal Family Space'}
              </button>
            </div>
          </div>
        </div>
      </WavePanel>

      {/* Family Room Status & Quick Join / Create (Max 20 Members) */}
      <section className="rounded-2xl fp-glass-green p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs">
            {activeRoomId && !activeRoomId.startsWith('local_') ? (
              <span className="text-[#2dd4bf] font-extrabold">
                Joined Family Room: <span className="text-white">{activeRoomName}</span>
                {activeRoomCode ? ` • Code: ${activeRoomCode}` : ''}
                {activeRoomRole === 'owner' ? ' • Admin' : ''}
              </span>
            ) : (
              <span className="text-[#fbbf24] font-extrabold">
                Not in a synced Family Room yet — Create or enter a Family Code below
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {activeRoomRole === 'owner' && activeRoomId && !activeRoomId.startsWith('local_') && (
              <button
                type="button"
                onClick={() => {
                  setRoomNameDraft(activeRoomName || '');
                  setRenamingRoom((v) => !v);
                }}
                className="px-3 py-1.5 rounded-xl bg-[#071e30] border border-[#1d6f8a] text-[11px] font-bold text-[#bae6fd]"
              >
                Rename Group
              </button>
            )}
            {(!activeRoomId || activeRoomId.startsWith('local_')) && (
              <button
                type="button"
                onClick={async () => {
                  setHomeRoomMsg('');
                  try {
                    const room = await createFamilyRoom({
                      roomName: `${userName || 'My'} Family`,
                      displayName: userName || 'Owner',
                    });
                    setActiveRoom(room);
                    setHomeRoomMsg(`Created ${room.name}! Share code ${room.inviteCode} (up to 20 members).`);
                  } catch (err) {
                    setHomeRoomMsg(err instanceof Error ? err.message : 'Unable to create room.');
                  }
                }}
                className="px-3 py-1.5 rounded-xl bg-[#22C55E] text-white text-[11px] font-extrabold"
              >
                Create Synced Room
              </button>
            )}
          </div>
        </div>

        {renamingRoom && activeRoomId && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                const updated = await renameFamilyRoom(activeRoomId, roomNameDraft);
                if (updated) setActiveRoom(updated);
                setRenamingRoom(false);
                setHomeRoomMsg('Family group name updated.');
              } catch (err) {
                setHomeRoomMsg(err instanceof Error ? err.message : 'Rename failed.');
              }
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={roomNameDraft}
              onChange={(e) => setRoomNameDraft(e.target.value)}
              placeholder="New Family Group Name"
              className="flex-1 min-h-[40px] px-3 rounded-xl bg-[#071e30] border border-[#1d6f8a] text-xs text-white"
            />
            <button type="submit" className="px-3 rounded-xl bg-[#22C55E] text-white text-xs font-extrabold">
              Save
            </button>
          </form>
        )}

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!homeJoinCode.trim()) return;
            setHomeRoomMsg('');
            try {
              const joined = await joinFamilyRoomByInvite({
                inviteCode: homeJoinCode.trim(),
                displayName: userName || 'Family Member',
              });
              setActiveRoom(joined);
              setHomeJoinCode('');
              setHomeRoomMsg(`Joined ${joined.name}!`);
            } catch (err) {
              setHomeRoomMsg(err instanceof Error ? err.message : 'Invite code invalid or room full.');
            }
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={homeJoinCode}
            onChange={(e) => setHomeJoinCode(e.target.value.toUpperCase())}
            placeholder="Enter Family Room Invite Code to join..."
            className="flex-1 min-h-[42px] px-3 rounded-xl bg-[#071e30] border border-[#1d6f8a] text-xs text-white uppercase"
          />
          <button
            type="submit"
            className="min-h-[42px] px-4 rounded-xl bg-[#F59E0B] text-[#061826] text-xs font-extrabold"
          >
            Join Room
          </button>
        </form>
        {homeRoomMsg && <p className="text-[11px] font-bold text-[#2dd4bf]">{homeRoomMsg}</p>}
      </section>

      {/* Primary Destinations Grid */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {quickLaunch.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className="min-h-[60px] px-4 py-3 rounded-2xl fp-glass-green hover:border-[#4ade80] flex items-center gap-3 text-left"
            >
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{ backgroundColor: `${item.badgeColor}24`, color: item.badgeColor }}
              >
                <Icon className="w-5 h-5" />
              </div>
              <span className="font-bold text-sm sm:text-base text-[#F8FAFC] truncate">
                {item.label}
              </span>
            </button>
          );
        })}
      </section>

      {/* Private Family Activity Feed + Separated Public Telugu/India News */}
      <div className="grid lg:grid-cols-2 gap-5">
        <section className="rounded-2xl fp-glass-green p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold text-[#F8FAFC] flex items-center gap-2">
              <MessageCircle className="w-5 h-5 text-[#4ade80]" />
              {t.familyUpdates}
            </h2>
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#0c291b] text-[#86efac]">
              Private Room Only
            </span>
          </div>

          {familyUpdates.length === 0 ? (
            <div className="rounded-xl bg-[#0c291b]/70 border border-[#3f7e52]/60 p-4 text-xs text-[#cbead5] space-y-2">
              <p>No recent updates yet in {activeRoomName || 'your family room'}.</p>
              <div className="flex gap-2">
                <button
                  onClick={() => setActiveTab('chat')}
                  className="px-3 py-2 rounded-lg bg-[#22C55E] text-[#052e16] font-extrabold text-xs"
                >
                  Open Family Chat
                </button>
                <button
                  onClick={() => setActiveTab('stories')}
                  className="px-3 py-2 rounded-lg bg-[#164730] text-white font-bold text-xs"
                >
                  Post 7-Day Story
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              {familyUpdates.map((ev) => (
                <button
                  key={ev.id}
                  onClick={() => setActiveTab((ev.target_tab as AppTab) || 'chat')}
                  className="w-full text-left rounded-xl bg-[#0c291b]/80 border border-[#3f7e52]/60 hover:border-[#4ade80] px-3.5 py-2.5 flex items-center justify-between gap-2"
                >
                  <span className="text-xs font-bold text-[#F8FAFC] truncate">{ev.title}</span>
                  <span className="text-[10px] text-[#86efac] flex-shrink-0">
                    {new Date(ev.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl fp-glass-green p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold text-[#F8FAFC] flex items-center gap-2">
              <Newspaper className="w-5 h-5 text-[#fbbf24]" />
              {t.teluguNewsTitle}
            </h2>
            <button
              onClick={() => setActiveTab('news')}
              className="text-xs font-extrabold text-[#4ade80] hover:underline"
            >
              Swipe Deck →
            </button>
          </div>
          <div className="space-y-2">
            {(newsRes?.items || []).slice(0, 3).map((item) => (
              <div
                key={item.id}
                onClick={() => setActiveTab('news')}
                className="cursor-pointer rounded-xl bg-[#0c291b]/80 border border-[#3f7e52]/60 hover:border-[#fbbf24] px-3.5 py-2.5 space-y-1"
              >
                <div className="flex items-center justify-between gap-2 text-[10px] text-[#fbbf24] font-bold">
                  <span>{item.sourceName}</span>
                  <span className="inline-flex items-center gap-1">
                    {item.category} <ExternalLink className="w-3 h-3" />
                  </span>
                </div>
                <p className="text-xs font-bold text-[#F8FAFC] line-clamp-2">{item.title}</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Edit Avatar Modal */}
      {editingAvatar && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl fp-glass-green p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-[#F8FAFC]">Edit Your Avatar</h2>
              <button
                onClick={() => setEditingAvatar(false)}
                className="w-10 h-10 rounded-xl bg-[#0c291b] text-[#cbead5] flex items-center justify-center"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <Suspense fallback={<div className="py-4 text-xs text-[#86efac]">Loading avatars...</div>}>
              <AvatarPickerSection
                avatarEmoji={draftEmoji}
                avatarUrl={draftUrl}
                onChange={(em, url) => {
                  setDraftEmoji(em);
                  setDraftUrl(url);
                }}
              />
            </Suspense>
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
          <h2 className="text-lg font-extrabold text-[#F8FAFC]">{t.continueWatching}</h2>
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
            <h2 className="text-lg font-extrabold text-[#F8FAFC]">{t.familyVault}</h2>
            <button
              onClick={() => setActiveTab('vault')}
              className="min-h-[48px] px-4 rounded-xl text-sm font-bold text-[#4ade80] hover:bg-[#164730]"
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
