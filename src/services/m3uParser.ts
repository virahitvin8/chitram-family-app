import type { IptvChannel, TvCategory } from '../types/tv';
import type { AgeBracket } from '../types/profile';
import { isSafeHttpUrl } from './linkNormalizer';

const NSFW_BLOCKLIST = [
  'xxx',
  'adult',
  '18+',
  'nsfw',
  'erotic',
  'porn',
  'sex',
  'playboy',
  'brazzers',
  'penthouse',
  'hentai',
];

const KIDS_ALLOWED_GROUPS = [
  'kids',
  'cartoon',
  'animation',
  'children',
  'education',
  'science',
  'historical',
  'history',
  'documentary',
  'family',
];

export function inferTvCategory(group: string, name: string, language = 'Global'): TvCategory {
  const g = `${group} ${name}`.toLowerCase();
  const lang = language.toLowerCase();

  if (
    g.includes('devotional') ||
    g.includes('bhakti') ||
    g.includes('svbc') ||
    g.includes('spiritual') ||
    g.includes('sanskar') ||
    g.includes('aastha') ||
    g.includes('satsang') ||
    g.includes('temple')
  ) {
    return 'Devotional';
  }
  if (
    g.includes('kid') ||
    g.includes('cartoon') ||
    g.includes('nick') ||
    g.includes('pogo') ||
    g.includes('disney') ||
    g.includes('chutti') ||
    g.includes('kushi') ||
    g.includes('hungama') ||
    g.includes('rhymes')
  ) {
    return 'Kids';
  }
  if (
    g.includes('history') ||
    g.includes('historical') ||
    g.includes('heritage') ||
    g.includes('epic tv') ||
    g.includes('archival') ||
    g.includes('museum')
  ) {
    return 'Historical';
  }
  if (
    g.includes('science') ||
    g.includes('nasa') ||
    g.includes('discovery') ||
    g.includes('nat geo') ||
    g.includes('national geographic') ||
    g.includes('edu') ||
    g.includes('gyan') ||
    g.includes('isro') ||
    g.includes('documentary')
  ) {
    return 'Science';
  }
  if (
    g.includes('telugu') ||
    g.includes('etv') ||
    g.includes('maa') ||
    g.includes('gemini') ||
    g.includes('tv9 telugu') ||
    g.includes('ntv') ||
    g.includes('abn') ||
    g.includes('sakshi') ||
    g.includes('tnews') ||
    g.includes('v6') ||
    lang.includes('telugu')
  ) {
    return 'Telugu';
  }
  if (
    g.includes('hindi') ||
    g.includes('aaj tak') ||
    g.includes('abp news') ||
    g.includes('zee news') ||
    g.includes('dd national') ||
    g.includes('bharat') ||
    lang.includes('hindi')
  ) {
    return 'Hindi';
  }
  if (
    g.includes('dd india') ||
    g.includes('dd news') ||
    g.includes('doordarshan') ||
    g.includes('sansad') ||
    g.includes('india') ||
    lang.includes('indian')
  ) {
    return 'Indian';
  }
  if (g.includes('news') || g.includes('cnn') || g.includes('bbc') || g.includes('al jazeera')) {
    return 'News';
  }
  if (g.includes('movie') || g.includes('cinema') || g.includes('film')) {
    return 'Movies';
  }
  if (g.includes('music') || g.includes('mtv') || g.includes('vh1')) {
    return 'Music';
  }
  if (lang.includes('english') || g.includes('english') || g.includes('pbs') || g.includes('dw ')) {
    return 'English';
  }
  return 'General';
}

function isNsfwEntry(text: string): boolean {
  const lower = text.toLowerCase();
  return NSFW_BLOCKLIST.some((kw) => lower.includes(kw));
}

function isKidSafeEntry(group: string, name: string, category: TvCategory): boolean {
  if (category === 'Kids' || category === 'Science' || category === 'Historical') return true;
  const combined = `${group} ${name}`.toLowerCase();
  return KIDS_ALLOWED_GROUPS.some((kw) => combined.includes(kw));
}

export function parseM3uPlaylist(rawText: string, defaultLanguage = 'Global'): IptvChannel[] {
  const lines = rawText.split(/\r?\n/);
  const channels: IptvChannel[] = [];
  let pendingMeta: {
    name: string;
    logo?: string;
    group: string;
    language?: string;
  } | null = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    if (line.startsWith('#EXTINF:')) {
      const logoMatch = line.match(/tvg-logo="([^"]*)"/i);
      const groupMatch = line.match(/group-title="([^"]*)"/i);
      const langMatch = line.match(/tvg-language="([^"]*)"/i);
      const commaIdx = line.lastIndexOf(',');
      const name = commaIdx >= 0 ? line.slice(commaIdx + 1).trim() : 'Live Channel';
      const group = groupMatch?.[1]?.trim() || 'General';
      pendingMeta = {
        name: name || 'Live Channel',
        logo: logoMatch?.[1]?.trim() || undefined,
        group,
        language: langMatch?.[1]?.trim() || defaultLanguage,
      };
    } else if (!line.startsWith('#') && pendingMeta) {
      if (isSafeHttpUrl(line) && !isNsfwEntry(`${pendingMeta.group} ${pendingMeta.name} ${line}`)) {
        const effectiveLang = pendingMeta.language || defaultLanguage;
        const category = inferTvCategory(pendingMeta.group, pendingMeta.name, effectiveLang);
        const kidSafe = isKidSafeEntry(pendingMeta.group, pendingMeta.name, category);
        channels.push({
          id: `tv_${channels.length}_${pendingMeta.name.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14)}`,
          name: pendingMeta.name,
          url: line,
          logo: pendingMeta.logo && isSafeHttpUrl(pendingMeta.logo) ? pendingMeta.logo : undefined,
          group: pendingMeta.group,
          category,
          language: effectiveLang,
          kidSafe,
        });
      }
      pendingMeta = null;
    }
  }

  return channels;
}

export function filterChannelsForBracket(channels: IptvChannel[], bracket: AgeBracket): IptvChannel[] {
  if (bracket === 'little') {
    return channels.filter((c) => c.kidSafe || c.category === 'Kids');
  }
  if (bracket === 'explorer') {
    return channels.filter(
      (c) =>
        c.kidSafe ||
        c.category === 'Kids' ||
        c.category === 'Science' ||
        c.category === 'Historical' ||
        c.category === 'Telugu' ||
        c.category === 'Hindi' ||
        c.category === 'English' ||
        c.category === 'Indian' ||
        c.category === 'Devotional'
    );
  }
  return channels;
}

export function matchesTvCategory(channel: IptvChannel, selected: TvCategory): boolean {
  if (selected === 'All') return true;
  if (channel.category === selected) return true;
  const lang = (channel.language || '').toLowerCase();
  if (selected === 'Telugu' || selected === 'Hindi' || selected === 'English') {
    return lang.includes(selected.toLowerCase());
  }
  if (selected === 'Indian') {
    return (
      lang.includes('indian') ||
      lang.includes('hindi') ||
      lang.includes('telugu') ||
      channel.category === 'Telugu' ||
      channel.category === 'Hindi'
    );
  }
  if (selected === 'Serials') {
    const g = `${channel.group} ${channel.name}`.toLowerCase();
    return (
      g.includes('serial') ||
      g.includes('zee telugu') ||
      g.includes('star maa') ||
      g.includes('maa tv') ||
      g.includes('gemini') ||
      g.includes('etv') ||
      g.includes('sun tv')
    );
  }
  return false;
}
