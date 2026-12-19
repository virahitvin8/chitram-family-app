import { supabase } from '../lib/supabase';
import { getStoredActiveRoom, logFamilyActivity } from './familyRoomService';

export type LifeStage = 'all' | '0-12' | '13-25' | '26-60' | '61-100';
export type PanchangMethod = 'Drik Ganita (Modern)' | 'Surya Siddhanta' | 'Amanta (Telugu Standard)';

export interface GitaChapterSummary {
  chapter_number: number;
  name: string;
  meaning?: { en?: string; hi?: string };
  summary?: { en?: string; hi?: string };
  verses_count: number;
}

export interface GitaSlokDetail {
  chapter: number;
  verse: number;
  speaker?: string;
  slok: string;
  transliteration?: string;
  englishTranslation: string;
  commentary?: string;
}

export interface RamayanaVerse {
  kaanda: string;
  sarg: number;
  shloka: number;
  text: string;
  translation: string;
}

export interface PanchangResult {
  date: string;
  city: string;
  method: PanchangMethod;
  weekday: string;
  sunrise: string;
  tithi: string;
  paksha: string;
  nakshatra: string;
  yoga: string;
  karana: string;
  rahuKalam: string;
  yamagandam: string;
  gulikaKalam: string;
  abhijitMuhurta: string;
  offlineFallback?: boolean;
}

export interface WikipediaDailyDigest {
  dateLabel: string;
  featuredTitle: string;
  featuredExtract: string;
  featuredImage?: string;
  onThisDay: { year: number; text: string }[];
}

export interface HistoryEraBlock {
  era: string;
  highlights: string[];
}

export interface GutenbergBook {
  id: number;
  title: string;
  authors: string[];
  subjects: string[];
  textUrl?: string;
  coverUrl?: string;
}

export interface ArchiveItemSummary {
  identifier: string;
  title: string;
  creator: string;
  mediatype: string;
  description: string;
}

export interface LichessDailyPuzzle {
  id: string;
  pgn: string;
  rating: number;
  themes: string[];
  solution: string[];
}

export interface WellnessRoutine {
  id: string;
  name: string;
  stage: LifeStage;
  category: string;
  instructions: string;
}

export interface TedTalkEntry {
  id: string;
  title: string;
  summary: string;
  mp4Url?: string;
  linkUrl: string;
  pubDate: string;
}

export const RAMAYANA_KANDAS = [
  { id: '1_balakanda.json', label: '1. Bala Kanda (బాలకాండ)' },
  { id: '2_ayodhyakanda.json', label: '2. Ayodhya Kanda (అయోధ్యకాండ)' },
  { id: '3_aranyakanda.json', label: '3. Aranya Kanda (అరణ్యకాండ)' },
  { id: '4_kishkindhakanda.json', label: '4. Kishkindha Kanda (కిష్కింధాకాండ)' },
  { id: '5_sundarakanda.json', label: '5. Sundara Kanda (సుందరకాండ)' },
  { id: '6_yudhhakanda.json', label: '6. Yuddha Kanda (యుద్ధకాండ)' },
  { id: '7_uttarakanda.json', label: '7. Uttara Kanda (ఉత్తరకాండ)' },
];

export const PANCHANG_CITIES = [
  { name: 'Vijayawada, AP', lat: 16.5062, lng: 80.648 },
  { name: 'Tirupati, AP', lat: 13.6288, lng: 79.4192 },
  { name: 'Visakhapatnam, AP', lat: 17.6868, lng: 83.2185 },
  { name: 'Hyderabad, TS', lat: 17.385, lng: 78.4867 },
  { name: 'Guntur, AP', lat: 16.3067, lng: 80.4365 },
  { name: 'Warangal, TS', lat: 17.9689, lng: 79.5941 },
  { name: 'Bengaluru, KA', lat: 12.9716, lng: 77.5946 },
  { name: 'New Delhi, DL', lat: 28.6139, lng: 77.209 },
];

export const LEGACY_WISDOM_PROMPTS = [
  'What was the biggest lesson you learned in your 20s?',
  'Share a childhood festival memory with the family.',
  'How do you stay calm and handle tough times?',
  'Share a traditional family recipe or village story.',
  'One piece of advice for the youngest child in our family.',
];

function stripTags(html: string): string {
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

export async function fetchGitaChapters(): Promise<GitaChapterSummary[]> {
  const cacheKey = 'fp_gita_chapters_v1';
  try {
    const res = await fetch('https://vedicscriptures.github.io/chapters');
    if (res.ok) {
      const data = (await res.json()) as GitaChapterSummary[];
      if (Array.isArray(data) && data.length > 0) {
        try { localStorage.setItem(cacheKey, JSON.stringify(data)); } catch {}
        return data;
      }
    }
  } catch {}
  try {
    const cached = localStorage.getItem(cacheKey);
    if (cached) return JSON.parse(cached) as GitaChapterSummary[];
  } catch {}
  return [
    { chapter_number: 1, name: 'Arjuna Vishada Yoga', meaning: { en: 'Lamenting the Consequence of War' }, verses_count: 47 },
    { chapter_number: 2, name: 'Sankhya Yoga', meaning: { en: 'Contents of the Gita Summarized' }, verses_count: 72 },
    { chapter_number: 3, name: 'Karma Yoga', meaning: { en: 'Selfless Action' }, verses_count: 43 },
    { chapter_number: 12, name: 'Bhakti Yoga', meaning: { en: 'Path of Devotion' }, verses_count: 20 },
  ];
}

export async function fetchGitaSlok(chapter: number, verse: number): Promise<GitaSlokDetail> {
  const cacheKey = `fp_gita_slok_${chapter}_${verse}`;
  try {
    const res = await fetch(`https://vedicscriptures.github.io/slok/${chapter}/${verse}/index.json`);
    if (res.ok) {
      const raw = await res.json();
      const detail: GitaSlokDetail = {
        chapter: Number(raw.chapter || chapter),
        verse: Number(raw.verse || verse),
        speaker: raw.speaker || undefined,
        slok: raw.slok || '',
        transliteration: raw.transliteration || undefined,
        englishTranslation: raw.siva?.et || raw.purohit?.et || raw.adi?.et || raw.prabhu?.et || 'Translation unavailable offline.',
        commentary: raw.siva?.ec || raw.chinmay?.hc || raw.tej?.ht || undefined,
      };
      try { localStorage.setItem(cacheKey, JSON.stringify(detail)); } catch {}
      return detail;
    }
  } catch {}
  try {
    const cached = localStorage.getItem(cacheKey);
    if (cached) return JSON.parse(cached) as GitaSlokDetail;
  } catch {}
  return {
    chapter,
    verse,
    speaker: 'Dhritarashtra',
    slok: 'धर्मक्षेत्रे कुरुक्षेत्रे समवेता युयुत्सवः । मामकाः पाण्डवाश्चैव किमकुर्वत सञ्जय ॥१-१॥',
    transliteration: 'dharmakṣetre kurukṣetre samavetā yuyutsavaḥ...',
    englishTranslation: 'Dhritarashtra said: O Sanjaya, assembled on the holy plain of Kurukshetra, what did my sons and the sons of Pandu do?',
  };
}

export async function fetchRamayanaKanda(kandaFile: string): Promise<RamayanaVerse[]> {
  const cacheKey = `fp_ramayana_${kandaFile}`;
  try {
    const cached = localStorage.getItem(cacheKey);
    if (cached) return JSON.parse(cached) as RamayanaVerse[];
  } catch {}
  const res = await fetch(
    `https://raw.githubusercontent.com/bhavykhatri/DharmicData/main/ValmikiRamayana/${encodeURIComponent(kandaFile)}`
  );
  if (!res.ok) throw new Error('Unable to load Kanda dataset.');
  const data = (await res.json()) as RamayanaVerse[];
  // Cache first 250 verses for fast offline browsing
  try {
    localStorage.setItem(cacheKey, JSON.stringify(data.slice(0, 250)));
  } catch {}
  return data;
}

const RAHU_SEGMENT: Record<string, number> = {
  Sunday: 7, Monday: 1, Tuesday: 6, Wednesday: 4, Thursday: 5, Friday: 3, Saturday: 2,
};
const YAMA_SEGMENT: Record<string, number> = {
  Sunday: 4, Monday: 3, Tuesday: 2, Wednesday: 1, Thursday: 0, Friday: 6, Saturday: 5,
};
const GULIKA_SEGMENT: Record<string, number> = {
  Sunday: 6, Monday: 5, Tuesday: 4, Wednesday: 3, Thursday: 2, Friday: 1, Saturday: 0,
};

function formatTimeRange(baseDate: Date, startOffsetMin: number, durationMin: number): string {
  const s = new Date(baseDate.getTime() + startOffsetMin * 60000);
  const e = new Date(s.getTime() + durationMin * 60000);
  const fmt = (d: Date) =>
    d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
  return `${fmt(s)} – ${fmt(e)}`;
}

export async function fetchTeluguPanchangam(
  cityName: string,
  method: PanchangMethod = 'Amanta (Telugu Standard)'
): Promise<PanchangResult> {
  const city = PANCHANG_CITIES.find((c) => c.name === cityName) || PANCHANG_CITIES[0];
  try {
    const res = await fetch(
      `https://www.freehoroscopeapi.com/api/v1/panchang?lat=${city.lat}&lng=${city.lng}`,
      { signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(6000) : undefined }
    );
    if (res.ok) {
      const json = await res.json();
      const sunrise = json.window?.start ? new Date(json.window.start) : new Date();
      const dayLenMin = 720; // 12h daytime approximation -> 90m segments
      const segMin = dayLenMin / 8;
      const weekday = String(json.weekday || sunrise.toLocaleDateString('en-US', { weekday: 'long' }));
      return {
        date: String(json.date || new Date().toISOString().slice(0, 10)),
        city: city.name,
        method,
        weekday,
        sunrise: sunrise.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }),
        tithi: json.tithi?.at_start?.name || 'Panchami',
        paksha: json.tithi?.at_start?.paksha || 'Shukla',
        nakshatra: json.nakshatra?.at_start?.name || 'Rohini',
        yoga: json.yoga?.at_start?.name || 'Siddha',
        karana: json.karana?.at_start?.name || 'Bava',
        rahuKalam: formatTimeRange(sunrise, (RAHU_SEGMENT[weekday] ?? 7) * segMin, segMin),
        yamagandam: formatTimeRange(sunrise, (YAMA_SEGMENT[weekday] ?? 4) * segMin, segMin),
        gulikaKalam: formatTimeRange(sunrise, (GULIKA_SEGMENT[weekday] ?? 6) * segMin, segMin),
        abhijitMuhurta: formatTimeRange(sunrise, 336, 48),
      };
    }
  } catch {}

  const today = new Date();
  const weekday = today.toLocaleDateString('en-US', { weekday: 'long' });
  const fallbackSunrise = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 6, 30, 0);
  return {
    date: today.toISOString().slice(0, 10),
    city: city.name,
    method,
    weekday,
    sunrise: '06:30 AM (Local est.)',
    tithi: 'Amanta Local Cycle',
    paksha: 'Shukla / Krishna',
    nakshatra: 'Offline Almanac Mode',
    yoga: 'Connect to internet for exact Drik Ganita ephemeris',
    karana: 'Local',
    rahuKalam: formatTimeRange(fallbackSunrise, (RAHU_SEGMENT[weekday] ?? 7) * 90, 90),
    yamagandam: formatTimeRange(fallbackSunrise, (YAMA_SEGMENT[weekday] ?? 4) * 90, 90),
    gulikaKalam: formatTimeRange(fallbackSunrise, (GULIKA_SEGMENT[weekday] ?? 6) * 90, 90),
    abhijitMuhurta: formatTimeRange(fallbackSunrise, 336, 48),
    offlineFallback: true,
  };
}

export async function fetchWikimediaDaily(): Promise<WikipediaDailyDigest> {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const url = `https://en.wikipedia.org/api/rest_v1/feed/featured/${yyyy}/${mm}/${dd}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Unable to load Wikipedia daily digest.');
  const json = await res.json();
  return {
    dateLabel: `${dd}/${mm}/${yyyy}`,
    featuredTitle: json.tfa?.normalizedtitle || json.tfa?.title || 'Today on Wikipedia',
    featuredExtract: json.tfa?.extract || 'Explore encyclopedic history and science.',
    featuredImage: json.tfa?.thumbnail?.source || undefined,
    onThisDay: Array.isArray(json.onthisday)
      ? json.onthisday.slice(0, 8).map((it: any) => ({
          year: Number(it.year || 0),
          text: String(it.text || ''),
        }))
      : [],
  };
}

export async function fetchIndianHistoryTimeline(): Promise<HistoryEraBlock[]> {
  const cacheKey = 'fp_indian_history_timeline_v1';
  try {
    const res = await fetch(
      'https://raw.githubusercontent.com/manjunath5496/Timeline-of-Indian-history/master/README.md'
    );
    if (res.ok) {
      const md = await res.text();
      const blocks: HistoryEraBlock[] = [];
      let currentEra = 'Ancient & Classical India';
      let currentLines: string[] = [];
      for (const line of md.split('\n')) {
        const hMatch = line.match(/<span[^>]*class="mw-headline"[^>]*>([\s\S]*?)<\/span>/i);
        if (hMatch) {
          if (currentLines.length > 0) {
            blocks.push({ era: currentEra, highlights: currentLines.slice(0, 10) });
          }
          currentEra = stripTags(hMatch[1]);
          currentLines = [];
        } else if (line.trim().startsWith('*') || /^\d{3,4}/.test(line.trim())) {
          const clean = stripTags(line.replace(/^\*+\s*/, ''));
          if (clean.length > 12) currentLines.push(clean);
        }
      }
      if (currentLines.length > 0) {
        blocks.push({ era: currentEra, highlights: currentLines.slice(0, 10) });
      }
      if (blocks.length > 0) {
        try { localStorage.setItem(cacheKey, JSON.stringify(blocks.slice(0, 18))); } catch {}
        return blocks.slice(0, 18);
      }
    }
  } catch {}
  try {
    const cached = localStorage.getItem(cacheKey);
    if (cached) return JSON.parse(cached) as HistoryEraBlock[];
  } catch {}
  return [
    {
      era: 'Indus Valley & Vedic Heritage',
      highlights: [
        '3300–1300 BCE: Harappa, Mohenjo-daro, Dholavira & Lothal urban sanitation & maritime trade.',
        'Rigveda, Upanishads & early mathematical/astronomical traditions.',
      ],
    },
    {
      era: 'Satavahana, Gupta & Telugu Empires',
      highlights: [
        'Maurya & Gupta Golden Ages (Ashoka, Aryabhata, Kalidasa, Nalanda University).',
        'Satavahanas at Amaravati/Dharanikota, Kakatiyas (Warangal/Ramappa), and Vijayanagara (Sri Krishnadevaraya).',
      ],
    },
  ];
}

export async function searchGutendexBooks(query = 'india'): Promise<GutenbergBook[]> {
  const q = query.trim() || 'india';
  const res = await fetch(`https://gutendex.com/books?search=${encodeURIComponent(q)}`);
  if (!res.ok) throw new Error('Gutendex library is temporarily slow — please retry.');
  const data = await res.json();
  return (data.results || []).slice(0, 16).map((b: any) => {
    const formats = b.formats || {};
    const textUrl =
      formats['text/plain; charset=utf-8'] ||
      formats['text/plain; charset=us-ascii'] ||
      formats['text/plain'] ||
      undefined;
    return {
      id: Number(b.id),
      title: String(b.title || 'Untitled Book'),
      authors: Array.isArray(b.authors) ? b.authors.map((a: any) => String(a.name)) : [],
      subjects: Array.isArray(b.subjects) ? b.subjects.slice(0, 3).map(String) : [],
      textUrl,
      coverUrl: formats['image/jpeg'] || undefined,
    };
  });
}

export async function fetchBookExcerpt(url: string): Promise<string> {
  const res = await fetch(url);
  if (!res.ok) throw new Error('Book text unavailable from mirror.');
  const text = await res.text();
  return text.slice(0, 28000);
}

export async function searchArchiveOrgMedia(query = 'indian history OR ramayana OR mahabharata'): Promise<ArchiveItemSummary[]> {
  const url = `https://archive.org/advancedsearch.php?q=${encodeURIComponent(
    `(${query}) AND mediatype:(movies OR audio OR texts)`
  )}&fl[]=identifier&fl[]=title&fl[]=creator&fl[]=mediatype&fl[]=description&rows=12&output=json`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Unable to reach Internet Archive.');
  const data = await res.json();
  return (data.response?.docs || []).map((d: any) => ({
    identifier: String(d.identifier),
    title: String(d.title || d.identifier),
    creator: Array.isArray(d.creator) ? d.creator[0] : String(d.creator || 'Internet Archive'),
    mediatype: String(d.mediatype || 'texts'),
    description: stripTags(Array.isArray(d.description) ? d.description[0] || '' : String(d.description || '')).slice(0, 200),
  }));
}

export async function resolveArchiveStreamUrl(identifier: string): Promise<{ streamUrl: string; sourceType: 'direct_video' | 'external_transfer' } | null> {
  const res = await fetch(`https://archive.org/metadata/${encodeURIComponent(identifier)}/files`);
  if (!res.ok) return null;
  const json = await res.json();
  const files = (json.result || []) as { name: string; format?: string }[];
  const mp4 = files.find((f) => /\.mp4$/i.test(f.name) && !/\.ia\.mp4$/i.test(f.name)) || files.find((f) => /\.mp4$/i.test(f.name));
  if (mp4) {
    return {
      streamUrl: `https://archive.org/download/${encodeURIComponent(identifier)}/${encodeURIComponent(mp4.name)}`,
      sourceType: 'direct_video',
    };
  }
  const mp3 = files.find((f) => /\.mp3$/i.test(f.name));
  if (mp3) {
    return {
      streamUrl: `https://archive.org/download/${encodeURIComponent(identifier)}/${encodeURIComponent(mp3.name)}`,
      sourceType: 'direct_video',
    };
  }
  return null;
}

export async function fetchLichessDailyPuzzle(): Promise<LichessDailyPuzzle> {
  const res = await fetch('https://lichess.org/api/puzzle/daily');
  if (!res.ok) throw new Error('Unable to load Lichess daily puzzle.');
  const json = await res.json();
  return {
    id: String(json.puzzle?.id || 'daily'),
    pgn: String(json.game?.pgn || ''),
    rating: Number(json.puzzle?.rating || 1400),
    themes: Array.isArray(json.puzzle?.themes) ? json.puzzle.themes : [],
    solution: Array.isArray(json.puzzle?.solution) ? json.puzzle.solution : [],
  };
}

export const CURATED_WELLNESS_ROUTINES: WellnessRoutine[] = [
  { id: 'kids-balance', name: 'Tree Pose & Animal Walk (0–12)', stage: '0-12', category: 'Kids Mobility', instructions: 'Stand on one foot for 20s per leg like a tall neem tree, then hop gently across the room 10 times.' },
  { id: 'youth-core', name: 'Surya Namaskar Flow (13–25)', stage: '13-25', category: 'Energy & Focus', instructions: 'Complete 6 slow Sun Salutations breathing deeply with nose-inhale and steady exhale before study.' },
  { id: 'adult-posture', name: 'Desk Spine Reset & Plank (26–60)', stage: '26-60', category: 'Posture Care', instructions: 'Interlace fingers overhead for 30s, roll shoulders back 10x, hold elbow plank 45s.' },
  { id: 'senior-pranayama', name: 'Anulom Vilom & Joint Circles (61–100)', stage: '61-100', category: 'Gentle Mobility', instructions: 'Seated neck/wrist/ankle circles (10x each), followed by 5 minutes of calm alternate-nostril breathing.' },
];

export async function fetchWgerExercises(): Promise<WellnessRoutine[]> {
  try {
    const res = await fetch('https://wger.de/api/v2/exerciseinfo/?language=2&limit=10');
    if (res.ok) {
      const json = await res.json();
      const apiItems: WellnessRoutine[] = (json.results || [])
        .map((r: any, idx: number): WellnessRoutine => {
          const t = Array.isArray(r.translations) ? r.translations.find((tr: any) => tr.language === 2) || r.translations[0] : null;
          return {
            id: `wger-${r.id || idx}`,
            name: String(t?.name || r.category?.name || 'Bodyweight Exercise'),
            stage: idx % 2 === 0 ? '13-25' : '26-60',
            category: String(r.category?.name || 'Strength & Mobility'),
            instructions: stripTags(String(t?.description || 'Perform 3 calm sets with steady breathing.')).slice(0, 220),
          };
        })
        .filter((x: WellnessRoutine) => x.name && x.instructions);
      return [...CURATED_WELLNESS_ROUTINES, ...apiItems];
    }
  } catch {}
  return CURATED_WELLNESS_ROUTINES;
}

export async function fetchTedTalksViaProxy(): Promise<TedTalkEntry[]> {
  try {
    const { data, error } = await supabase.functions.invoke('news-rss-proxy', {
      body: { customUrl: 'https://www.ted.com/talks/rss' },
    });
    if (!error && Array.isArray(data?.items)) {
      return data.items.slice(0, 12).map((it: any, idx: number) => ({
        id: it.id || `ted-${idx}`,
        title: String(it.title || 'TED Talk'),
        summary: String(it.summary || ''),
        mp4Url: it.enclosureUrl || it.mp4Url || undefined,
        linkUrl: String(it.sourceUrl || 'https://www.ted.com/talks'),
        pubDate: String(it.publishedAt || ''),
      }));
    }
  } catch {}
  return [];
}

export interface FamilyHabitEntry {
  key: string;
  label: string;
  doneBy: string[];
}

const HABITS_KEY = 'fp_daily_habits_v1';

export function getTodayHabits(): FamilyHabitEntry[] {
  const today = new Date().toISOString().slice(0, 10);
  const defaults: FamilyHabitEntry[] = [
    { key: 'read', label: 'Read 1 Chapter / Shloka / News Card', doneBy: [] },
    { key: 'move', label: '15 Min Walk / Yoga / Pranayama', doneBy: [] },
    { key: 'brain', label: 'Solve Daily Chess / Sudoku / Math Level', doneBy: [] },
    { key: 'connect', label: 'Share Gratitude or Call a Family Elder', doneBy: [] },
  ];
  try {
    const raw = localStorage.getItem(`${HABITS_KEY}_${today}`);
    if (raw) return JSON.parse(raw) as FamilyHabitEntry[];
  } catch {}
  return defaults;
}

export function toggleTodayHabit(key: string, memberName: string): FamilyHabitEntry[] {
  const today = new Date().toISOString().slice(0, 10);
  const list = getTodayHabits().map((h) => {
    if (h.key !== key) return h;
    const exists = h.doneBy.includes(memberName);
    return {
      ...h,
      doneBy: exists ? h.doneBy.filter((n) => n !== memberName) : [...h.doneBy, memberName],
    };
  });
  try {
    localStorage.setItem(`${HABITS_KEY}_${today}`, JSON.stringify(list));
  } catch {}
  return list;
}

export async function pinWisdomToFamilyBoard(memberName: string, note: string, targetTab = 'funhub'): Promise<void> {
  const room = getStoredActiveRoom();
  if (room && !room.id.startsWith('local_')) {
    await logFamilyActivity({
      roomId: room.id,
      actorName: memberName || 'Family Member',
      eventType: 'story',
      title: `📌 ${memberName}: ${note}`,
      targetTab,
    });
  }
}

export async function inspectZimHeader(file: File): Promise<{
  fileName: string;
  sizeMb: string;
  validZimMagic: boolean;
  articleCount?: number;
}> {
  const slice = file.slice(0, 64);
  const buf = new Uint8Array(await slice.arrayBuffer());
  // Official openZIM magic bytes: 0x5A 0x49 0x4D 0x04 ('ZIM\x04') or integer 72173914 LE
  const view = new DataView(buf.buffer);
  const magic = buf.byteLength >= 4 ? view.getUint32(0, true) : 0;
  const validZimMagic = magic === 72173914 || (buf[0] === 0x5a && buf[1] === 0x49 && buf[2] === 0x4d);
  const articleCount = validZimMagic && buf.byteLength >= 28 ? view.getUint32(24, true) : undefined;
  return {
    fileName: file.name,
    sizeMb: (file.size / (1024 * 1024)).toFixed(1),
    validZimMagic,
    articleCount,
  };
}
