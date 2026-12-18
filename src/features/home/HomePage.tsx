import { useQuery } from '@tanstack/react-query';
import {
  Tv,
  Film,
  PlaySquare,
  MessageCircle,
  Gamepad2,
  MapPin,
  Sparkles,
  Download,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { fetchVaultItems, getLocalWatchProgress } from '../../services/vaultService';
import { getQuoteOfTheDay } from '../../data/quotes';
import { UI_STRINGS } from '../../i18n/strings';
import BigTile from '../../components/cards/BigTile';
import VideoCard from '../../components/cards/VideoCard';

export default function HomePage() {
  const { lang, userName, setActiveTab, openWatchItem, shareToChat } = useAppStore();
  const t = UI_STRINGS[lang];
  const quote = getQuoteOfTheDay();

  const { data: vaultItems = [] } = useQuery({
    queryKey: ['vault-items'],
    queryFn: fetchVaultItems,
  });

  const continueList = getLocalWatchProgress();

  return (
    <div className="space-y-7 pb-8">
      {/* Welcome Banner */}
      <div className="rounded-3xl bg-[#16161D] border border-[#272733] p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <img
            src="./icons/icon-192.png"
            alt="FamilyPlayer"
            className="w-14 h-14 rounded-2xl object-cover"
          />
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#F4F4F6]">
              Welcome, {userName}!
            </h1>
            <p className="text-sm text-[#A1A1AA]">
              Zero-Ad Family Hub • Live TV, YouTube, Games & Chat
            </p>
          </div>
        </div>

        <button
          onClick={() => setActiveTab('downloads')}
          className="min-h-[48px] px-4 py-2 rounded-xl bg-[#20202A] border border-[#272733] text-[#F4F4F6] text-sm font-semibold flex items-center gap-2"
        >
          <Download className="w-4 h-4 text-[#22C55E]" />
          {t.downloads}
        </button>
      </div>

      {/* Big Icon Tiles */}
      <section className="space-y-3">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
          <BigTile
            title={t.liveTv}
            subtitle="Swipe Channels"
            icon={Tv}
            color="#3B82F6"
            onClick={() => setActiveTab('livetv')}
          />
          <BigTile
            title="YouTube"
            subtitle="Videos & Shorts"
            icon={PlaySquare}
            color="#E50914"
            onClick={() => setActiveTab('youtube')}
          />
          <BigTile
            title="Movies"
            subtitle="Family Vault"
            icon={Film}
            color="#A855F7"
            onClick={() => setActiveTab('vault')}
          />
          <BigTile
            title="Family Group"
            subtitle="Chat & Calls"
            icon={MessageCircle}
            color="#22C55E"
            onClick={() => setActiveTab('chat')}
          />
          <BigTile
            title="Fun Hub"
            subtitle="Games & Stories"
            icon={Gamepad2}
            color="#F59E0B"
            onClick={() => setActiveTab('funhub')}
          />
          <BigTile
            title="Family Map"
            subtitle="Find & Connect"
            icon={MapPin}
            color="#06B6D4"
            onClick={() => setActiveTab('map')}
          />
        </div>
      </section>

      {/* Thought of the Day */}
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

      {/* Continue Watching */}
      {continueList.length > 0 && (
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

    </div>
  );
}
