export type TvCategory =
  | 'All'
  | 'Telugu'
  | 'English'
  | 'Hindi'
  | 'Indian'
  | 'Science'
  | 'Historical'
  | 'Kids'
  | 'Devotional'
  | 'News'
  | 'Movies'
  | 'Music'
  | 'Serials'
  | 'General';

export interface IptvChannel {
  id: string;
  name: string;
  url: string;
  logo?: string;
  group: string;
  category: TvCategory;
  language?: string;
  kidSafe: boolean;
}

export interface IptvSource {
  id: string;
  name: string;
  url: string;
  language?: string;
  enabled: boolean;
}
