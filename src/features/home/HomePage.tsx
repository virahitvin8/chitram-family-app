import { useQuery } from '@tanstack/react-query';
import {
  Tv,
  Film,
  PlaySquare,
  MessageCircle,
  BookOpen,
  Rocket,
  Sparkles,
  Download,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { useProfileStore } from '../../store/useProfileStore';
import { fetchVaultItems, getLocalWatchProgress } from '../../services/vaultService';
import { fetchChannelRssFeed } from '../../services/youtubeService';
import { DEFAULT_FOLLOWED_CHANNELS } from '../../data/followedChannels';
import { getQuoteOfTheDay } from '../../data/quotes';
import { UI_STRINGS } from '../../i18n/strings';
import BigTile from '../../components/cards/BigTile';
import VideoCard from '../../components/cards/VideoCard';

export default function HomePage() {
  const { lang, setActiveTab, openWatchItem, shareToChat } = useAppStore();
  const { activeBracket, getActiveProfile } = useProfileStore();
  const profile = getActiveProfile();
  const t = UI_STRINGS[lang];
  const quote = getQuoteOfTheDay();

  const { data: vaultItems = [] } = useQuery({
    queryKey: ['vault-items'],
    queryFn: fetchVaultItems,
  });

  const matchingChannels = DEFAULT_FOLLOWED_CHANNELS.filter((c) =>
    c.brackets.includes(activeBracket)
  );

  const { data: rssVideos = [] } = useQuery({
    queryKey: ['rss-home', activeBracket],
    queryFn: async () => {
      const target = matchingChannels[0];
      if (!target) return [];
      return fetchChannelRssFeed(target.channelId, target.name);
    },
    staleTime: 1000 * 60 * 30,
  });

  const continueList = getLocalWatchProgress();
  const isKidOrSenior = activeBracket === 'little' || activeBracket === 'senior';

  return (
    <div className={`space-y-7 pb-8 ${activeBracket === 'senior' ? 'text-[115%]' : ''}`}>
      {/* Welcome & Profile Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-[#16161D] via-[#20202A] to-[#16161D] border border-[#272733] p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl"
            style={{ backgroundColor: `${profile.color}25`, border: `2px solid ${profile.color}66` }}
          >
            {profile.avatar}
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#F4F4F6]">
              {profile.name} Mode
            </h1>
            <p className="text-sm text-[#A1A1AA]">
              {profile.ageLabel} • Zero-Ad Family Hub
            </p>
          </div>
        </div>

        <button
          onClick={() => setActiveTab('downloads')}
          className="min-h-[48px] px-4 py-2 rounded-xl bg-[#20202A] hover:bg-[#2a2a36] border border-[#272733] text-[#F4F4F6] text-sm font-semibold flex items-center gap-2"
        >
          <Download className="w-4 h-4 text-[#22C55E]" />
          {t.downloads}
        </button>
      </div>

      {/* Zero-Reading Big Icon Tiles (especially prominent for Little Kids 0-8 & Seniors 45-80) */}
      <section className="space-y-3">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
          <BigTile
            title={t.liveTv}
            subtitle="Swipe Channels"
            icon={Tv}
            color="#3B82F6"
            minimalText={activeBracket === 'little'}
            onClick={() => setActiveTab('livetv')}
          />
          <BigTile
            title={t.vault}
            subtitle="Family Movies"
            icon={Film}
            color="#E50914"
            minimalText={activeBracket === 'little'}
            onClick={() => setActiveTab('vault')}
          />
          <BigTile
            title={t.shorts}
            subtitle="Quick Clips"
            icon={PlaySquare}
            color="#A855F7"
            minimalText={activeBracket === 'little'}
            onClick={() => setActiveTab('shorts')}
          />
          {activeBracket !== 'little' && (
            <BigTile
              title={t.chat}
              subtitle="Group & DMs"
              icon={MessageCircle}
              color="#22C55E"
              onClick={() => setActiveTab('chat')}
            />
          )}
          <BigTile
            title="Stories"
            subtitle="Books & Audio"
            icon={BookOpen}
            color="#F59E0B"
            minimalText={activeBracket === 'little'}
            onClick={() => setActiveTab('hub')}
          />
          <BigTile
            title={activeBracket === 'little' ? 'Play' : 'Learn & Games'}
            subtitle="Science & Telugu"
            icon={Rocket}
            color="#06B6D4"
            minimalText={activeBracket === 'little'}
            onClick={() => setActiveTab('hub')}
          />
        </div>
      </section>

      {/* Thought of the Day (hidden on Little Kids to keep zero-reading pure) */}
      {activeBracket !== 'little' && (
        <section className="rounded-2xl bg-[#16161D] border border-[#272733] p-5 flex items-start gap-4">
          <div className="w-11 h-11 rounded-xl bg-[#F59E0B]/15 text-[#F59E0B] flex items-center justify-center flex-shrink-0">
            <Sparkles className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider font-bold text-[#F59E0B]">
              {t.thoughtOfTheDay}
            </p>
            <p className="text-base text-[#F4F4F6] font-medium mt-1">
              {lang === 'te' && quote.textTe ? quote.textTe : quote.text}
            </p>
            <p className="text-xs text-[#A1A1AA] mt-1">— {quote.author}</p>
          </div>
        </section>
      )}

      {/* Continue Watching */}
      {continueList.length > 0 && !isKidOrSenior && (
        <section className="space-y-3">
          <h2 className="text-lg font-extrabold text-[#F4F4F6]">{t.continueWatching}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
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

      {/* Family Movie Vault Preview */}
      {vaultItems.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold text-[#F4F4F6]">{t.familyVault}</h2>
            <button
              onClick={() => setActiveTab('vault')}
              className="min-h-[48px] px-4 rounded-xl text-sm font-bold text-[#E50914] hover:bg-[#16161D]"
            >
              View All →
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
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

      {/* Zero-Quota YouTube RSS Channels */}
      {rssVideos.length > 0 && activeBracket !== 'little' && (
        <section className="space-y-3">
          <h2 className="text-lg font-extrabold text-[#F4F4F6]">
            Followed Channels (Zero-Quota RSS)
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {rssVideos.slice(0, 6).map((item) => (
              <VideoCard
                key={item.id}
                item={item}
                onPlay={openWatchItem}
                onShare={(it) =>
                  shareToChat({
                    kind: 'media',
                    id: it.id,
                    title: it.title,
                    subtitle: it.channelTitle || 'YouTube',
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
