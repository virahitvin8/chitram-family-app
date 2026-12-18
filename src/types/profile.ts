import type { AgeProfileId } from './media';

export type AgeBracket = 'little' | 'explorer' | 'youth' | 'adult' | 'senior';

export interface Profile {
  id: string;
  name: string;
  bracket: AgeBracket;
  ageProfileId: AgeProfileId;
  ageLabel: string;
  avatar: string;
  color: string;
  pinProtected: boolean;
  dailyLimitMinutes?: number;
  language: 'te' | 'en';
}

export const AGE_PROFILES: Profile[] = [
  {
    id: 'profile-little',
    name: 'Little Kids',
    bracket: 'little',
    ageProfileId: '0-8',
    ageLabel: '0–8 yrs',
    avatar: '🧸',
    color: '#F59E0B',
    pinProtected: false,
    dailyLimitMinutes: 60,
    language: 'en',
  },
  {
    id: 'profile-explorer',
    name: 'Explorers',
    bracket: 'explorer',
    ageProfileId: '8-16',
    ageLabel: '8–16 yrs',
    avatar: '🔭',
    color: '#3B82F6',
    pinProtected: false,
    dailyLimitMinutes: 120,
    language: 'en',
  },
  {
    id: 'profile-youth',
    name: 'Youth & Tech',
    bracket: 'youth',
    ageProfileId: '16-25',
    ageLabel: '16–25 yrs',
    avatar: '🎓',
    color: '#A855F7',
    pinProtected: true,
    language: 'en',
  },
  {
    id: 'profile-adult',
    name: 'Adults',
    bracket: 'adult',
    ageProfileId: '25-45',
    ageLabel: '25–45 yrs',
    avatar: '🏠',
    color: '#E50914',
    pinProtected: true,
    language: 'en',
  },
  {
    id: 'profile-senior',
    name: 'Seniors',
    bracket: 'senior',
    ageProfileId: '45-80',
    ageLabel: '45–80 yrs',
    avatar: '🌿',
    color: '#22C55E',
    pinProtected: false,
    language: 'te',
  },
];

export function bracketToAgeId(bracket: AgeBracket): AgeProfileId {
  const map: Record<AgeBracket, AgeProfileId> = {
    little: '0-8',
    explorer: '8-16',
    youth: '16-25',
    adult: '25-45',
    senior: '45-80',
  };
  return map[bracket];
}
