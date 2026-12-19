import { createAvatar } from '@dicebear/core';
import {
  adventurer,
  bigSmile,
  funEmoji,
  lorelei,
  micah,
  notionists,
  openPeeps,
  thumbs,
} from '@dicebear/collection';

export type AvatarCategory = 'all' | 'boys' | 'girls' | 'playful';

export interface IllustratedAvatarOption {
  id: string;
  label: string;
  category: Exclude<AvatarCategory, 'all'>;
  dataUrl: string;
  licenseNote: string;
}

const PEACOCK_BG = ['bae6fd', '99f6e4', 'fde68a', 'c7d2fe', 'a5f3fc', 'ddd6fe'];

function svgToDataUrl(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

// Verified CC0 1.0 & CC BY 4.0 collections from @dicebear/collection
const AVATAR_SPECS: {
  id: string;
  label: string;
  category: Exclude<AvatarCategory, 'all'>;
  style: any;
  seed: string;
  licenseNote: string;
}[] = [
  { id: 'fam-father', label: 'Father', category: 'boys', style: notionists, seed: 'FatherWise', licenseNote: 'CC0 1.0' },
  { id: 'fam-uncle', label: 'Uncle', category: 'boys', style: micah, seed: 'UncleGentle', licenseNote: 'CC BY 4.0' },
  { id: 'fam-grandpa', label: 'Grandpa', category: 'boys', style: notionists, seed: 'GrandpaCalm', licenseNote: 'CC0 1.0' },
  { id: 'fam-brother', label: 'Brother', category: 'boys', style: openPeeps, seed: 'BrotherSmart', licenseNote: 'CC0 1.0' },
  { id: 'boy-arjun', label: 'Arjun', category: 'boys', style: adventurer, seed: 'ArjunHero', licenseNote: 'CC BY 4.0' },
  { id: 'boy-karthik', label: 'Karthik', category: 'boys', style: notionists, seed: 'KarthikCool', licenseNote: 'CC0 1.0' },

  { id: 'fam-mother', label: 'Mother', category: 'girls', style: lorelei, seed: 'MotherGrace', licenseNote: 'CC0 1.0' },
  { id: 'fam-aunt', label: 'Aunt', category: 'girls', style: micah, seed: 'AuntWarmth', licenseNote: 'CC BY 4.0' },
  { id: 'fam-grandma', label: 'Grandma', category: 'girls', style: openPeeps, seed: 'GrandmaKind', licenseNote: 'CC0 1.0' },
  { id: 'fam-sister', label: 'Sister', category: 'girls', style: lorelei, seed: 'SisterBright', licenseNote: 'CC0 1.0' },
  { id: 'girl-ananya', label: 'Ananya', category: 'girls', style: lorelei, seed: 'AnanyaLotus', licenseNote: 'CC0 1.0' },
  { id: 'girl-meera', label: 'Meera', category: 'girls', style: micah, seed: 'MeeraRose', licenseNote: 'CC BY 4.0' },

  { id: 'fun-doctor', label: 'Scholar', category: 'playful', style: notionists, seed: 'FamilyScholar', licenseNote: 'CC0 1.0' },
  { id: 'fun-spark', label: 'Spark', category: 'playful', style: funEmoji, seed: 'FamilySpark', licenseNote: 'CC BY 4.0' },
  { id: 'fun-buddy', label: 'Buddy', category: 'playful', style: bigSmile, seed: 'HappyFam', licenseNote: 'CC BY 4.0' },
];

let cachedLibrary: IllustratedAvatarOption[] | null = null;

export function getIllustratedAvatars(): IllustratedAvatarOption[] {
  if (cachedLibrary) return cachedLibrary;
  cachedLibrary = AVATAR_SPECS.map((spec) => {
    const svg = createAvatar(spec.style, {
      seed: spec.seed,
      backgroundColor: PEACOCK_BG,
      size: 160,
    }).toString();
    return {
      id: spec.id,
      label: spec.label,
      category: spec.category,
      dataUrl: svgToDataUrl(svg),
      licenseNote: spec.licenseNote,
    };
  });
  return cachedLibrary;
}

export function generateDeterministicAvatarDataUrl(name: string): string {
  const clean = name.trim() || 'FamilyMember';
  const svg = createAvatar(notionists, {
    seed: clean,
    backgroundColor: PEACOCK_BG,
    size: 160,
  }).toString();
  return svgToDataUrl(svg);
}
