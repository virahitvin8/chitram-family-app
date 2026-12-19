import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Swiper, SwiperSlide } from 'swiper/react';
import 'swiper/css';
import {
  Bell,
  ExternalLink,
  Newspaper,
  RefreshCw,
  Type,
} from 'lucide-react';
import {
  fetchShortNews,
  type NewsLanguage,
} from '../../services/newsService';
import { openExternalHttpUrl } from '../../services/nativeBridge';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Capacitor } from '@capacitor/core';
import WavePanel from '../../components/layout/WavePanel';
import JumpingLogoLoader from '../../components/layout/JumpingLogoLoader';

export default function NewsPage() {
  const [newsLang, setNewsLang] = useState<NewsLanguage>('te');
  const [largeText, setLargeText] = useState(false);
  const [alertsOn, setAlertsOn] = useState(
    () => localStorage.getItem('fp_news_alerts_v1') === 'true'
  );
  const [activeSlide, setActiveSlide] = useState(0);

  const { data, isFetching, refetch } = useQuery({
    queryKey: ['short-news', newsLang],
    queryFn: () => fetchShortNews(newsLang),
    staleTime: 5 * 60 * 1000,
    refetchInterval: alertsOn ? 10 * 60 * 1000 : false,
  });

  const items = data?.items || [];

  useEffect(() => {
    if (!alertsOn || items.length === 0) return;
    const latestId = items[0].id;
    const lastNotified = localStorage.getItem(`fp_last_news_${newsLang}`);
    if (lastNotified && lastNotified !== latestId) {
      if (Capacitor.isNativePlatform()) {
        LocalNotifications.schedule({
          notifications: [
            {
              id: Math.floor(Date.now() % 100000),
              title: `${items[0].sourceName} Breaking Update`,
              body: items[0].title,
            },
          ],
        }).catch(() => {});
      }
    }
    localStorage.setItem(`fp_last_news_${newsLang}`, latestId);
  }, [alertsOn, items, newsLang]);

  const toggleAlerts = async () => {
    const next = !alertsOn;
    if (next && Capacitor.isNativePlatform()) {
      await LocalNotifications.requestPermissions().catch(() => {});
    }
    localStorage.setItem('fp_news_alerts_v1', String(next));
    setAlertsOn(next);
  };

  return (
    <div className="space-y-4 pb-6">
      <WavePanel compact>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold flex items-center gap-2.5">
              <Newspaper className="w-7 h-7 text-[#fbbf24]" />
              {newsLang === 'te' ? 'తెలుగు షార్ట్ న్యూస్' : 'India Short News'}
            </h1>
            <p className="text-xs text-[#dcfce7]">
              Official public publisher RSS summaries • Swipe ↑↓ like Shorts &amp; read full stories at source.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-xl bg-[#0c291b]/80 p-1 border border-[#4ade80]/30">
              <button
                onClick={() => setNewsLang('te')}
                className={`px-3 py-1.5 rounded-lg text-xs font-extrabold ${
                  newsLang === 'te' ? 'bg-[#22C55E] text-[#052e16]' : 'text-[#cbead5]'
                }`}
              >
                తెలుగు News
              </button>
              <button
                onClick={() => setNewsLang('en')}
                className={`px-3 py-1.5 rounded-lg text-xs font-extrabold ${
                  newsLang === 'en' ? 'bg-[#22C55E] text-[#052e16]' : 'text-[#cbead5]'
                }`}
              >
                English
              </button>
            </div>

            <button
              onClick={() => setLargeText(!largeText)}
              className={`min-h-[44px] px-3 rounded-xl border text-xs font-bold flex items-center gap-1 ${
                largeText
                  ? 'bg-[#22C55E] text-[#052e16] border-[#4ade80]'
                  : 'bg-[#0c291b] text-[#cbead5] border-[#3f7e52]'
              }`}
              title="Toggle larger text for seniors"
            >
              <Type className="w-4 h-4" />
              {largeText ? 'Large' : 'Normal'}
            </button>

            <button
              onClick={toggleAlerts}
              className={`min-h-[44px] px-3 rounded-xl border text-xs font-bold flex items-center gap-1 ${
                alertsOn
                  ? 'bg-[#F59E0B] text-[#052e16] border-[#fbbf24]'
                  : 'bg-[#0c291b] text-[#cbead5] border-[#3f7e52]'
              }`}
            >
              <Bell className="w-4 h-4" />
              {alertsOn ? 'Alerts ON' : 'Alerts OFF'}
            </button>

            <button
              onClick={() => refetch()}
              className="w-11 h-11 rounded-xl bg-[#0c291b] border border-[#3f7e52] text-[#4ade80] flex items-center justify-center"
              aria-label="Refresh News"
            >
              <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      </WavePanel>

      {isFetching && items.length === 0 ? (
        <JumpingLogoLoader label="Fetching Telugu & India RSS News..." />
      ) : (
        <div className="h-[calc(100dvh-250px)] min-h-[440px] rounded-3xl overflow-hidden fp-glass-green">
          <Swiper
            direction="vertical"
            className="w-full h-full"
            onSlideChange={(sw) => setActiveSlide(sw.activeIndex)}
          >
            {items.map((item, idx) => (
              <SwiperSlide key={item.id} className="p-4 sm:p-6 flex flex-col justify-between">
                <div className="flex-1 flex flex-col justify-between rounded-2xl bg-[#0c291b]/90 border border-[#3f7e52] p-5 sm:p-7 overflow-y-auto space-y-4">
                  {item.imageUrl && (
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      className="w-full max-h-52 object-cover rounded-2xl bg-black/40"
                    />
                  )}

                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold">
                      <span className="px-3 py-1 rounded-full bg-[#22C55E]/20 text-[#4ade80]">
                        {item.sourceName}
                      </span>
                      <span className="text-[#fbbf24]">
                        {idx + 1} / {items.length} • Swipe ↑↓
                      </span>
                    </div>

                    <h2
                      className={`font-extrabold text-white leading-snug ${
                        largeText ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl'
                      }`}
                    >
                      {item.title}
                    </h2>

                    <p
                      className={`text-[#cbead5] leading-relaxed ${
                        largeText ? 'text-lg' : 'text-sm sm:text-base'
                      }`}
                    >
                      {item.summary}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#3f7e52]/60 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-[11px] text-[#86efac]">
                      {new Date(item.publishedAt).toLocaleString()}
                    </span>
                    <button
                      onClick={() => openExternalHttpUrl(item.sourceUrl)}
                      className="min-h-[48px] px-5 rounded-xl bg-[#22C55E] text-[#052e16] font-extrabold text-xs flex items-center gap-1.5"
                    >
                      Read Full Story at {item.sourceName}
                      <ExternalLink className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </SwiperSlide>
            ))}
          </Swiper>
          <div className="text-center text-[11px] text-[#86efac] py-1">
            Card {activeSlide + 1} of {items.length}
          </div>
        </div>
      )}
    </div>
  );
}
