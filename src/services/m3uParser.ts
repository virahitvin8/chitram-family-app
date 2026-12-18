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
  'documentary',
  'family',
];

function inferCategory(group: string, name: string): TvCategory {
  const g = `${group} ${name}`.toLowerCase();
  if (g.includes('telugu') || g.includes('etv') || g.includes('maa') || g.includes('gemini') || g.includes('tv9') || g.includes('ntv') || g.includes('abn') || g.includes('sakshi') || g.includes('tnews')) {
    return 'Telugu';
  }
  if (g.includes('kid') || g.includes('cartoon') || g.includes('nick') || g.includes('pogo') || g.includes('disney') || g.includes('chutti') || g.includes('kushi')) {
    return 'Kids';
  }
  if (g.includes('news') || g.includes('cnn') || g.includes('bbc') || g.includes('al jazeera')) {
    return 'News';
  }
  if (g.includes('movie') || g.includes('cinema') || g.includes('film')) {
    return 'Movies';
  }
  if (g.includes('science') || g.includes('nasa') || g.includes('discovery') || g.includes('nat geo') || g.includes('edu')) {
    return 'Science';
  }
  if (g.includes('music') || g.includes('mtv') || g.includes('vh1')) {
    return 'Music';
  }
  if (g.includes('devotional') || g.includes('bhakti') || g.includes('svbc') || g.includes('spiritual')) {
    return 'Devotional';
  }
  return 'General';
}

function isNsfwEntry(text: string): boolean {
  const lower = text.toLowerCase();
  return NSFW_BLOCKLIST.some((kw) => lower.includes(kw));
}

function isKidSafeEntry(group: string, name: string, category: TvCategory): boolean {
  if (category === 'Kids' || category === 'Science') return true;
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
        const category = inferCategory(pendingMeta.group, pendingMeta.name);
        const kidSafe = isKidSafeEntry(pendingMeta.group, pendingMeta.name, category);
        channels.push({
          id: `tv_${channels.length}_${pendingMeta.name.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14)}`,
          name: pendingMeta.name,
          url: line,
          logo: pendingMeta.logo && isSafeHttpUrl(pendingMeta.logo) ? pendingMeta.logo : undefined,
          group: pendingMeta.group,
          category,
          language: pendingMeta.language,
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
    const kidsOnly = channels.filter((c) => c.kidSafe || c.category === 'Kids');
    return kidsOnly.length > 0 ? kidsOnly : channels.slice(0, 10);
  }
  if (bracket === 'explorer') {
    return channels.filter(
      (c) => c.kidSafe || c.category === 'Kids' || c.category === 'Science' || c.category === 'Telugu'
    );
  }
  return channels;
}
