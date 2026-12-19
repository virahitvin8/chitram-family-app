import { supabase, supabaseUrl } from '../lib/supabase';

export type NewsLanguage = 'te' | 'hi' | 'en';
export type NewsCategory =
  | 'All'
  | 'Telugu States'
  | 'India'
  | 'Science'
  | 'Historical'
  | 'Kids'
  | 'Devotional'
  | 'World';

export const NEWS_CATEGORIES: NewsCategory[] = [
  'All',
  'Telugu States',
  'India',
  'Science',
  'Historical',
  'Kids',
  'Devotional',
];

export interface ShortNewsItem {
  id: string;
  title: string;
  summary: string;
  sourceName: string;
  sourceUrl: string;
  publishedAt: string;
  language: NewsLanguage;
  category: NewsCategory;
  imageUrl?: string;
}

export const NEWS_PUBLISHERS = [
  { id: 'abp-te', name: 'ABP Desam Telugu', lang: 'te' as NewsLanguage, category: 'Telugu States' as NewsCategory, rssUrl: 'https://telugu.abplive.com/news/feed' },
  { id: 'tv9-te', name: 'TV9 Telugu', lang: 'te' as NewsLanguage, category: 'Telugu States' as NewsCategory, rssUrl: 'https://tv9telugu.com/feed' },
  { id: 'gnews-ap', name: 'Google News AP & TS', lang: 'te' as NewsLanguage, category: 'Telugu States' as NewsCategory, rssUrl: 'https://news.google.com/rss/search?q=Andhra+Pradesh+Telangana&hl=te&gl=IN&ceid=IN:te' },
  { id: 'gnews-te', name: 'Google News తెలుగు', lang: 'te' as NewsLanguage, category: 'All' as NewsCategory, rssUrl: 'https://news.google.com/rss?hl=te&gl=IN&ceid=IN:te' },
  { id: 'gnews-hi', name: 'Google News हिन्दी', lang: 'hi' as NewsLanguage, category: 'India' as NewsCategory, rssUrl: 'https://news.google.com/rss?hl=hi&gl=IN&ceid=IN:hi' },
  { id: 'gnews-hi-sci', name: 'हिन्दी विज्ञान समाचार', lang: 'hi' as NewsLanguage, category: 'Science' as NewsCategory, rssUrl: 'https://news.google.com/rss/search?q=ISRO+India+science&hl=hi&gl=IN&ceid=IN:hi' },
  { id: 'gnews-en', name: 'Google News India', lang: 'en' as NewsLanguage, category: 'India' as NewsCategory, rssUrl: 'https://news.google.com/rss?hl=en-IN&gl=IN&ceid=IN:en' },
  { id: 'gnews-sci', name: 'Science & ISRO Digest', lang: 'en' as NewsLanguage, category: 'Science' as NewsCategory, rssUrl: 'https://news.google.com/rss/search?q=science+ISRO+space+discoveries&hl=en-IN&gl=IN&ceid=IN:en' },
  { id: 'gnews-hist', name: 'Indian History & Heritage', lang: 'en' as NewsLanguage, category: 'Historical' as NewsCategory, rssUrl: 'https://news.google.com/rss/search?q=India+history+heritage+culture&hl=en-IN&gl=IN&ceid=IN:en' },
  { id: 'gnews-kids', name: 'Kids & Education India', lang: 'en' as NewsLanguage, category: 'Kids' as NewsCategory, rssUrl: 'https://news.google.com/rss/search?q=children+education+india&hl=en-IN&gl=IN&ceid=IN:en' },
  { id: 'gnews-devo', name: 'Temples & Devotional Digest', lang: 'en' as NewsLanguage, category: 'Devotional' as NewsCategory, rssUrl: 'https://news.google.com/rss/search?q=Hindu+temples+devotional+festivals+india&hl=en-IN&gl=IN&ceid=IN:en' },
];

const NEWS_CACHE_KEY = 'fp_short_news_cache_v1';

function stripHtml(raw: string): string {
  return raw
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&zwnj;|&#8204;|&#x200c;|\u200c|\u200b|\u200d|\ufeff|ZWNJ\s*:/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function clipWords(text: string, maxWords = 55): string {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length <= maxWords) return words.join(' ');
  return `${words.slice(0, maxWords).join(' ')}…`;
}

export function parseRssXml(
  xmlText: string,
  sourceName: string,
  language: NewsLanguage,
  defaultCategory: NewsCategory
): ShortNewsItem[] {
  if (typeof DOMParser === 'undefined') return [];
  try {
    const doc = new DOMParser().parseFromString(xmlText, 'text/xml');
    const items = Array.from(doc.querySelectorAll('item, entry'));
    return items.slice(0, 15).map((node, idx) => {
      const title = stripHtml(node.querySelector('title')?.textContent || 'News Update');
      const link =
        node.querySelector('link')?.getAttribute('href') ||
        node.querySelector('link')?.textContent?.trim() ||
        'https://news.google.com';
      const rawHtmlDesc =
        node.querySelector('description, summary, content')?.textContent || '';
      const desc = stripHtml(rawHtmlDesc);
      const pubDate =
        node.querySelector('pubDate, published, updated')?.textContent?.trim() ||
        new Date().toISOString();
      const mediaContent =
        node.querySelector('media\\:content, media\\:thumbnail, content, enclosure')?.getAttribute('url') ||
        rawHtmlDesc.match(/<img[^>]+src=["'](https?:\/\/[^"']+)["']/i)?.[1] ||
        '';
      const safeImage = /^https?:\/\//i.test(mediaContent) ? mediaContent : undefined;

      return {
        id: `${sourceName.toLowerCase().replace(/\s+/g, '-')}-${idx}-${title.slice(0, 16)}`,
        title,
        summary: clipWords(desc || title, 55),
        sourceName,
        sourceUrl: /^https?:\/\//i.test(link) ? link : 'https://news.google.com',
        publishedAt: pubDate,
        language,
        category: defaultCategory,
        imageUrl: safeImage,
      };
    });
  } catch {
    return [];
  }
}

export async function fetchShortNews(language: NewsLanguage = 'te'): Promise<{
  items: ShortNewsItem[];
  fromCache: boolean;
}> {
  // 1. Primary path: Supabase Edge Function `news-rss-proxy` (zero CORS failures)
  try {
    const { data, error } = await supabase.functions.invoke('news-rss-proxy', {
      body: { language },
    });
    if (!error && Array.isArray(data?.items) && data.items.length > 0) {
      try {
        localStorage.setItem(`${NEWS_CACHE_KEY}_${language}`, JSON.stringify(data.items));
      } catch {}
      return { items: data.items as ShortNewsItem[], fromCache: false };
    }
  } catch {}

  // 2. Direct Edge URL fallback in case client invoke header differs
  try {
    const res = await fetch(`${supabaseUrl}/functions/v1/news-rss-proxy?lang=${language}`);
    if (res.ok) {
      const json = await res.json();
      if (Array.isArray(json?.items) && json.items.length > 0) {
        try {
          localStorage.setItem(`${NEWS_CACHE_KEY}_${language}`, JSON.stringify(json.items));
        } catch {}
        return { items: json.items as ShortNewsItem[], fromCache: false };
      }
    }
  } catch {}

  // 3. Cached copy if network unavailable or Edge Function not deployed yet
  try {
    const raw = localStorage.getItem(`${NEWS_CACHE_KEY}_${language}`);
    if (raw) {
      const parsed = JSON.parse(raw) as ShortNewsItem[];
      if (parsed.length > 0) return { items: parsed, fromCache: true };
    }
  } catch {}

  // 4. Direct RSS link references (explicit publisher index)
  const sources = NEWS_PUBLISHERS.filter((p) => p.lang === language);
  return {
    items: sources.map((s) => ({
      id: `pub_${s.id}`,
      title:
        language === 'te'
          ? `${s.name} — లైవ్ తెలుగు వార్తలు చదవండి`
          : language === 'hi'
            ? `${s.name} — ताज़ा हिन्दी समाचार पढ़ें`
            : `${s.name} — Live Headlines`,
      summary:
        language === 'te'
          ? 'తాజా తెలుగు రాష్ట్రాల, జాతీయ మరియు అంతర్జాతీయ వార్తల కోసం అధికారిక ప్రచురణకర్త ఫీడ్‌ను తెరవండి. (సర్వర్ RSS ప్రాక్సీ డిప్లాయ్ చేసిన తర్వాత ఆటోమేటిక్ కార్డులు లోడ్ అవుతాయి.)'
          : language === 'hi'
            ? 'ताज़ा राष्ट्रीय, विज्ञान और परिवार समाचार के लिए आधिकारिक प्रकाशक फ़ीड खोलें या लाइव कार्ड हेतु Supabase Edge Function `news-rss-proxy` डिप्लॉय करें।'
            : 'Open verified publisher headlines directly or deploy Supabase Edge Function `news-rss-proxy` for live swipeable summaries.',
      sourceName: s.name,
      sourceUrl: s.rssUrl.includes('news.google.com')
        ? `https://news.google.com/topstories?hl=${
            language === 'te' ? 'te&gl=IN&ceid=IN:te' : language === 'hi' ? 'hi&gl=IN&ceid=IN:hi' : 'en-IN&gl=IN&ceid=IN:en'
          }`
        : new URL(s.rssUrl).origin,
      publishedAt: new Date().toISOString(),
      language,
      category: s.category,
    })),
    fromCache: true,
  };
}
