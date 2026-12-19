import type { AgeBracket } from '../types/profile';

export interface FollowedChannel {
  channelId: string;
  name: string;
  category: string;
  brackets: AgeBracket[];
}

export const DEFAULT_FOLLOWED_CHANNELS: FollowedChannel[] = [
  {
    channelId: 'UCSs9H1cyB3OHdy8wkit8ZKg',
    name: 'ETV Telugu (Entertainment & Shows)',
    category: 'Telugu',
    brackets: ['explorer', 'youth', 'adult', 'senior'],
  },
  {
    channelId: 'UCPXTXMecYqnRKNdqdVOGSFg',
    name: 'TV9 Telugu Live',
    category: 'Telugu News',
    brackets: ['youth', 'adult', 'senior'],
  },
  {
    channelId: 'UCHvoq_rGmOKJKGId1nD1V4Q',
    name: 'Infobells Telugu (Kids Rhymes & Stories)',
    category: 'Kids',
    brackets: ['little', 'explorer', 'adult', 'senior'],
  },
  {
    channelId: 'UCsooa4yRKGN_zEE8iknghZA',
    name: 'TED-Ed (Animated Explainers)',
    category: 'Education',
    brackets: ['little', 'explorer', 'youth', 'adult', 'senior'],
  },
  {
    channelId: 'UCsXVk37bltHxD1rDPwtNM8Q',
    name: 'Kurzgesagt – In a Nutshell',
    category: 'Science',
    brackets: ['explorer', 'youth', 'adult'],
  },
  {
    channelId: 'UCYO_jab_esuFRV4b17AJtAw',
    name: '3Blue1Brown (Math & AI Visuals)',
    category: 'Science & Math',
    brackets: ['explorer', 'youth', 'adult'],
  },
];
