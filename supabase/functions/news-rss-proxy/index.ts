import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const NEWS_FEEDS = {
  te: [
    { source: 'ABP Desam Telugu', category: 'Telugu States', url: 'https://telugu.abplive.com/news/feed' },
    { source: 'TV9 Telugu', category: 'Telugu States', url: 'https://tv9telugu.com/feed' },
    { source: 'Google News AP & TS', category: 'Telugu States', url: 'https://news.google.com/rss/search?q=Andhra+Pradesh+Telangana&hl=te&gl=IN&ceid=IN:te' },
    { source: 'Google News తెలుగు', category: 'All', url: 'https://news.google.com/rss?hl=te&gl=IN&ceid=IN:te' },
  ],
  hi: [
    { source: 'Google News हिन्दी', category: 'India', url: 'https://news.google.com/rss?hl=hi&gl=IN&ceid=IN:hi' },
    {
      source: 'हिन्दी विज्ञान समाचार',
      category: 'Science',
      url: 'https://news.google.com/rss/search?q=ISRO+India+science&hl=hi&gl=IN&ceid=IN:hi',
    },
  ],
  en: [
    { source: 'Google News India', category: 'India', url: 'https://news.google.com/rss?hl=en-IN&gl=IN&ceid=IN:en' },
    {
      source: 'Science & ISRO Digest',
      category: 'Science',
      url: 'https://news.google.com/rss/search?q=science+ISRO+space+discoveries&hl=en-IN&gl=IN&ceid=IN:en',
    },
    {
      source: 'Indian History & Heritage',
      category: 'Historical',
      url: 'https://news.google.com/rss/search?q=India+history+heritage+culture&hl=en-IN&gl=IN&ceid=IN:en',
    },
    {
      source: 'Kids & Education India',
      category: 'Kids',
      url: 'https://news.google.com/rss/search?q=children+education+india&hl=en-IN&gl=IN&ceid=IN:en',
    },
    {
      source: 'Temples & Devotional Digest',
      category: 'Devotional',
      url: 'https://news.google.com/rss/search?q=Hindu+temples+devotional+festivals+india&hl=en-IN&gl=IN&ceid=IN:en',
    },
  ],
} as const;

function decodeText(raw: string): string {
  // Decode entities FIRST so escaped HTML tags & zero-width markers (&zwnj;, \u200c, ZWNJ:) are stripped cleanly
  return raw
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&zwnj;|&#8204;|&#x200c;|\u200c|\u200b|\u200d|\ufeff|ZWNJ\s*:/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractImageUrl(itemXml: string): string | undefined {
  const unescaped = itemXml
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"');
  const match =
    unescaped.match(/<media:(?:thumbnail|content)[^>]+url=["'](https?:\/\/[^"']+)["']/i) ||
    unescaped.match(/<enclosure[^>]+url=["'](https?:\/\/[^"']+)["']/i) ||
    unescaped.match(/<img[^>]+src=["'](https?:\/\/[^"']+)["']/i) ||
    unescaped.match(/url=["'](https?:\/\/[^"']+\.(?:jpg|jpeg|png|webp)[^"']*)["']/i);
  return match?.[1];
}

function pickTag(block: string, tag: string): string {
  const re = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i');
  return block.match(re)?.[1] || '';
}

function clipWords(text: string, count = 55): string {
  const words = text.split(/\s+/).filter(Boolean);
  return words.length <= count ? words.join(' ') : `${words.slice(0, count).join(' ')}…`;
}

function parseRssBlocks(xml: string, sourceName: string, language: 'te' | 'hi' | 'en', category: string) {
  const blocks = xml.match(/<item\b[\s\S]*?<\/item>/gi) || [];
  return blocks.slice(0, 12).map((itemXml, idx) => {
    const title = decodeText(pickTag(itemXml, 'title') || 'Update');
    const linkMatch = itemXml.match(/<link>([\s\S]*?)<\/link>/i);
    const link = decodeText(linkMatch?.[1] || 'https://news.google.com');
    const desc = decodeText(pickTag(itemXml, 'description') || title);
    const pubDate = decodeText(pickTag(itemXml, 'pubDate')) || new Date().toISOString();
    const imageUrl = extractImageUrl(itemXml);
    const enclosureUrl = itemXml.match(/<enclosure[^>]+url=["'](https?:\/\/[^"']+)["']/i)?.[1];
    return {
      id: `${sourceName.replace(/\s+/g, '-').toLowerCase()}-${idx}-${title.slice(0, 14)}`,
      title,
      summary: clipWords(desc || title, 55),
      sourceName,
      sourceUrl: /^https?:\/\//i.test(link) ? link : 'https://news.google.com',
      publishedAt: pubDate,
      language,
      category,
      imageUrl,
      enclosureUrl,
    };
  });
}

function parseYoutubeAtom(xml: string, fallbackChannelName?: string) {
  const entries = xml.match(/<entry\b[\s\S]*?<\/entry>/gi) || [];
  return entries.slice(0, 15).map((entryXml) => {
    const videoId = decodeText(pickTag(entryXml, 'yt:videoId'));
    const title = decodeText(pickTag(entryXml, 'title') || 'YouTube Video');
    const author = decodeText(pickTag(entryXml, 'name')) || fallbackChannelName || 'YouTube Channel';
    const publishedAt = decodeText(pickTag(entryXml, 'published'));
    const linkHref = entryXml.match(/<link[^>]+href=["'](https?:\/\/[^"']+)["']/i)?.[1] || '';
    const isShort = linkHref.includes('/shorts/');
    return {
      id: `yt_${videoId}`,
      title,
      sourceType: isShort ? 'youtube_short' : 'youtube_video',
      sourceUrl: videoId ? `https://www.youtube.com/watch?v=${videoId}` : linkHref,
      externalId: videoId,
      thumbnailUrl: videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : undefined,
      channelTitle: author,
      downloadable: false,
      createdAt: publishedAt,
    };
  });
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS });
  }

  try {
    const url = new URL(req.url);
    const body = req.method === 'POST' ? await req.json().catch(() => ({})) : {};
    const customUrl = String(body.customUrl || '').trim();
    if (customUrl && /^https:\/\/(?:www\.ted\.com\/talks\/rss|pa\.tedcdn\.com\/feeds\/talks\.rss)/i.test(customUrl)) {
      const r = await fetch(customUrl, { headers: { 'User-Agent': 'FamilyPlayerRSS/3.6' } });
      if (r.ok) {
        const xml = await r.text();
        return new Response(JSON.stringify({ items: parseRssBlocks(xml, 'TED Talks', 'en', 'Science') }), {
          headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ items: [] }), {
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }
    const mode = body.mode || url.searchParams.get('mode') || 'news';

    if (mode === 'youtube') {
      const channelId = String(body.channelId || url.searchParams.get('channel_id') || '').trim();
      if (!/^UC[a-zA-Z0-9_-]{18,}$/.test(channelId)) {
        return new Response(JSON.stringify({ items: [], error: 'Invalid YouTube channelId' }), {
          status: 400,
          headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
        });
      }
      const rssRes = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`);
      if (!rssRes.ok) {
        return new Response(JSON.stringify({ items: [] }), {
          headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
        });
      }
      const xml = await rssRes.text();
      return new Response(JSON.stringify({ items: parseYoutubeAtom(xml, body.channelName) }), {
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    const rawLang = String(body.language || url.searchParams.get('lang') || 'te');
    const lang: 'te' | 'hi' | 'en' =
      rawLang === 'en' ? 'en' : rawLang === 'hi' ? 'hi' : 'te';
    const feeds = NEWS_FEEDS[lang];
    const settled = await Promise.allSettled(
      feeds.map(async (feed) => {
        const res = await fetch(feed.url, { headers: { 'User-Agent': 'FamilyPlayerRSS/3.1' } });
        if (!res.ok) return [];
        const xml = await res.text();
        return parseRssBlocks(xml, feed.source, lang, feed.category);
      })
    );

    const merged = settled.flatMap((s) => (s.status === 'fulfilled' ? s.value : []));
    return new Response(JSON.stringify({ items: merged }), {
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ items: [], error: String(err) }), {
      status: 500,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  }
});
