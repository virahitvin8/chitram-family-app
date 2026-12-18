import type { AgeBracket } from '../types/profile';

export interface FollowedChannel {
  channelId: string;
  name: string;
  category: string;
  brackets: AgeBracket[];
}

export const DEFAULT_FOLLOWED_CHANNELS: FollowedChannel[] = [
  {
    channelId: 'UCYO_jab_esuFRV4b17AJtAw',
    name: '3Blue1Brown (Math & AI Visuals)',
    category: 'Science & Math',
    brackets: ['explorer', 'youth', 'adult'],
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
    channelId: 'UC8butISFwT-Wl7EV0hUK0BQ',
    name: 'freeCodeCamp.org',
    category: 'Coding',
    brackets: ['youth', 'adult'],
  },
];
