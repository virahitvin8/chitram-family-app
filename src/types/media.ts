export type AgeProfileId = '0-8' | '8-16' | '16-25' | '25-45' | '45-80';

export type MediaSourceType =
  | 'direct_video'
  | 'hls'
  | 'google_drive'
  | 'youtube_video'
  | 'youtube_short'
  | 'youtube_playlist'
  | 'external_transfer';

export interface NormalizedMediaLink {
  sourceType: MediaSourceType;
  originalUrl: string;
  streamUrl: string;
  externalId?: string;
  downloadUrl?: string;
  downloadable: boolean;
  needsExternalPlayerHint?: boolean;
  note?: string;
}

export interface MediaItem {
  id: string;
  roomId?: string;
  visibility?: 'family' | 'private';
  title: string;
  teluguTitle?: string;
  sourceType: MediaSourceType;
  sourceUrl: string;
  externalId?: string;
  thumbnailUrl?: string;
  channelTitle?: string;
  durationSeconds?: number;
  collection?: string;
  minAgeProfile?: AgeProfileId;
  downloadable: boolean;
  positionSeconds?: number;
  notes?: string;
  createdAt?: string;
  addedBy?: string;
}

export interface WatchProgressItem {
  mediaKey: string;
  title: string;
  thumbnailUrl?: string;
  sourceType: MediaSourceType;
  sourceUrl: string;
  positionSeconds: number;
  durationSeconds?: number;
  updatedAt: string;
}

export interface FamilyRoom {
  id: string;
  name: string;
  inviteCode: string;
  createdAt: string;
}

export interface SavedChannel {
  id: string;
  channelId: string;
  channelName: string;
  avatarUrl?: string;
}
