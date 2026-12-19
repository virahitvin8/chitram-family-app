import type { AgeBracket } from '../types/profile';

export type FollowedChannelCategory =
  | 'Telugu'
  | 'English'
  | 'Hindi'
  | 'Indian'
  | 'Science'
  | 'Historical'
  | 'Kids'
  | 'Devotional';

export interface FollowedChannel {
  channelId: string;
  name: string;
  category: FollowedChannelCategory;
  brackets: AgeBracket[];
}

// All channel IDs below verified HTTP 200 OK via live YouTube XML RSS probes (Dec 2026)
export const DEFAULT_FOLLOWED_CHANNELS: FollowedChannel[] = [
  // Telugu
  {
    channelId: 'UCSs9H1cyB3OHdy8wkit8ZKg',
    name: 'ETV Telugu (Shows & Family)',
    category: 'Telugu',
    brackets: ['explorer', 'youth', 'adult', 'senior'],
  },
  {
    channelId: 'UCPXTXMecYqnRKNdqdVOGSFg',
    name: 'TV9 Telugu (Regional Updates)',
    category: 'Telugu',
    brackets: ['youth', 'adult', 'senior'],
  },
  // Devotional (Telugu + Indian Sanskrit/Hindi)
  {
    channelId: 'UCSzOZ97LOpU-_AVlGfmD4rQ',
    name: 'Bhakthi TV (Telugu Devotional)',
    category: 'Devotional',
    brackets: ['little', 'explorer', 'youth', 'adult', 'senior'],
  },
  {
    channelId: 'UCaayLD9i5x4MmIoVZxXSv_g',
    name: 'T-Series Bhakti Sagar',
    category: 'Devotional',
    brackets: ['little', 'explorer', 'youth', 'adult', 'senior'],
  },
  // Kids
  {
    channelId: 'UCHvoq_rGmOKJKGId1nD1V4Q',
    name: 'Infobells Telugu (Kids Rhymes & Stories)',
    category: 'Kids',
    brackets: ['little', 'explorer', 'adult', 'senior'],
  },
  {
    channelId: 'UCBnZ16ahKA2DZ_T5W0FPUXg',
    name: 'ChuChu TV Kids Songs',
    category: 'Kids',
    brackets: ['little', 'explorer', 'adult', 'senior'],
  },
  {
    channelId: 'UCsooa4yRKGN_zEE8iknghZA',
    name: 'TED-Ed (Animated Learning)',
    category: 'Kids',
    brackets: ['little', 'explorer', 'youth', 'adult', 'senior'],
  },
  // Hindi
  {
    channelId: 'UCt4t-jeY85JegMlZ-E5UWtA',
    name: 'Aaj Tak (Hindi Updates)',
    category: 'Hindi',
    brackets: ['youth', 'adult', 'senior'],
  },
  {
    channelId: 'UCOutOIcn_oho8pyVN3Ng-Pg',
    name: 'TV9 Bharatvarsh (Hindi)',
    category: 'Hindi',
    brackets: ['youth', 'adult', 'senior'],
  },
  // Indian National & Space
  {
    channelId: 'UCKwucPzHZ7zCUIf7If-Wo1g',
    name: 'DD News (Indian National)',
    category: 'Indian',
    brackets: ['explorer', 'youth', 'adult', 'senior'],
  },
  {
    channelId: 'UCw5hEVOTfz_AfzsNFWyNlNg',
    name: 'ISRO Official (India Space Missions)',
    category: 'Indian',
    brackets: ['little', 'explorer', 'youth', 'adult', 'senior'],
  },
  // English
  {
    channelId: 'UCAuUUnT6oDeKwE6v1NGQxug',
    name: 'TED (English Ideas & Talks)',
    category: 'English',
    brackets: ['youth', 'adult', 'senior'],
  },
  {
    channelId: 'UCsT0YIqwnpJCM-mx7-gSA4Q',
    name: 'TEDx Talks (English)',
    category: 'English',
    brackets: ['youth', 'adult', 'senior'],
  },
  // Science
  {
    channelId: 'UCsXVk37bltHxD1rDPwtNM8Q',
    name: 'Kurzgesagt – Science Explained',
    category: 'Science',
    brackets: ['explorer', 'youth', 'adult', 'senior'],
  },
  {
    channelId: 'UC6107grRI4m0o2-emgoDnAA',
    name: 'SmarterEveryDay (Science Lab)',
    category: 'Science',
    brackets: ['explorer', 'youth', 'adult', 'senior'],
  },
  {
    channelId: 'UC7_gcs09iThXybpVgjHZ_7g',
    name: 'PBS Space Time',
    category: 'Science',
    brackets: ['youth', 'adult', 'senior'],
  },
  {
    channelId: 'UCYO_jab_esuFRV4b17AJtAw',
    name: '3Blue1Brown (Math & AI Visuals)',
    category: 'Science',
    brackets: ['explorer', 'youth', 'adult'],
  },
  // Historical
  {
    channelId: 'UCNIuvl7V8zACPpTmmNIqP2A',
    name: 'OverSimplified (Historical Stories)',
    category: 'Historical',
    brackets: ['explorer', 'youth', 'adult', 'senior'],
  },
  {
    channelId: 'UCX6b17PVsYBQ0ip5gyeme-Q',
    name: 'CrashCourse (History & Civilization)',
    category: 'Historical',
    brackets: ['explorer', 'youth', 'adult', 'senior'],
  },
  {
    channelId: 'UCpVm7bg6pXKo1Pr6k5kxG9A',
    name: 'National Geographic (History & Earth)',
    category: 'Historical',
    brackets: ['little', 'explorer', 'youth', 'adult', 'senior'],
  },
];
