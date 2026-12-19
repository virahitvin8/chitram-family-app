import type { MediaSourceType } from './media';

export interface SharedMediaPayload {
  kind: 'media' | 'tv' | 'hub';
  id: string;
  title: string;
  subtitle?: string;
  url: string;
  sourceType?: MediaSourceType;
  thumbnailUrl?: string;
  channelName?: string;
  category?: string;
}

export interface ChatMessage {
  id: string;
  room_id?: string;
  channel_id: string; // 'family_group' or 'dm:<sorted_a>__<sorted_b>'
  sender_id?: string | null;
  sender_name: string;
  message?: string | null;
  media_url?: string | null;
  media_type?: 'image' | 'video' | 'audio' | null;
  shared_media?: SharedMediaPayload | null;
  reactions?: Record<string, string[]>; // emoji -> array of user names
  delivery_status?: 'queued' | 'sent' | 'delivered' | 'read' | 'failed';
  timestamp: number;
  reply_to?: string | null;
}

export interface ChatThread {
  id: string; // 'family_group' or 'dm:...'
  type: 'group' | 'dm';
  title: string;
  subtitle: string;
  avatar: string;
  avatarUrl?: string;
  peerName?: string;
  peerUserId?: string;
  lastMessage?: ChatMessage;
  unreadCount: number;
  online?: boolean;
}

export interface FamilyMemberDirectory {
  userId?: string;
  roomId?: string;
  name: string;
  surname?: string;
  avatarEmoji: string;
  avatarUrl?: string;
  lastSeen: number;
  isOnline: boolean;
  lat?: number;
  lng?: number;
}
