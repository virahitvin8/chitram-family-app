export type TvCategory =
  | 'All'
  | 'Telugu'
  | 'Kids'
  | 'News'
  | 'Movies'
  | 'Science'
  | 'Music'
  | 'Devotional'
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
