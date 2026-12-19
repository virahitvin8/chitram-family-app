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

const GREEN_BG = ['b6e3f4', 'c0aede', 'd1d4f9', 'a7f3d0', 'bbf7d0', 'fef08a'];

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
  { id: 'boy-arjun', label: 'Arjun', category: 'boys', style: adventurer, seed: 'ArjunHero', licenseNote: 'CC BY 4.0' },
  { id: 'boy-ravi', label: 'Ravi', category: 'boys', style: micah, seed: 'RaviCool', licenseNote: 'CC BY 4.0' },
  { id: 'boy-kabir', label: 'Kabir', category: 'boys', style: bigSmile, seed: 'KabirSmile', licenseNote: 'CC BY 4.0' },
  { id: 'boy-karthik', label: 'Karthik', category: 'boys', style: notionists, seed: 'KarthikCool', licenseNote: 'CC0 1.0' },
  { id: 'boy-dev', label: 'Dev', category: 'boys', style: openPeeps, seed: 'DevMeadow', licenseNote: 'CC0 1.0' },

  { id: 'girl-ananya', label: 'Ananya', category: 'girls', style: lorelei, seed: 'AnanyaLotus', licenseNote: 'CC0 1.0' },
  { id: 'girl-divya', label: 'Divya', category: 'girls', style: adventurer, seed: 'DivyaBloom', licenseNote: 'CC BY 4.0' },
  { id: 'girl-meera', label: 'Meera', category: 'girls', style: micah, seed: 'MeeraRose', licenseNote: 'CC BY 4.0' },
  { id: 'girl-sita', label: 'Sita', category: 'girls', style: bigSmile, seed: 'SitaBright', licenseNote: 'CC BY 4.0' },
  { id: 'girl-kavya', label: 'Kavya', category: 'girls', style: lorelei, seed: 'KavyaLeaf', licenseNote: 'CC0 1.0' },

  { id: 'fun-spark', label: 'Spark', category: 'playful', style: funEmoji, seed: 'FamilySpark', licenseNote: 'CC BY 4.0' },
  { id: 'fun-sunny', label: 'Sunny', category: 'playful', style: funEmoji, seed: 'SunnyLeaf', licenseNote: 'CC BY 4.0' },
  { id: 'fun-leafy', label: 'Leafy', category: 'playful', style: thumbs, seed: 'GreenWave', licenseNote: 'CC0 1.0' },
  { id: 'fun-buddy', label: 'Buddy', category: 'playful', style: thumbs, seed: 'HappyFam', licenseNote: 'CC0 1.0' },
];

let cachedLibrary: IllustratedAvatarOption[] | null = null;

export function getIllustratedAvatars(): IllustratedAvatarOption[] {
  if (cachedLibrary) return cachedLibrary;
  cachedLibrary = AVATAR_SPECS.map((spec) => {
    const svg = createAvatar(spec.style, {
      seed: spec.seed,
      backgroundColor: GREEN_BG,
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
  const svg = createAvatar(thumbs, {
    seed: clean,
    backgroundColor: GREEN_BG,
    size: 160,
  }).toString();
  return svgToDataUrl(svg);
}
