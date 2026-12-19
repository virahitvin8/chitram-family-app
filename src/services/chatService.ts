import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { ensureAnonymousAuth, supabase } from '../lib/supabase';
import type { ChatMessage, FamilyMemberDirectory, SharedMediaPayload } from '../types/chat';
import { fetchRegisteredFamilyUsers, syncUserToSupabase } from './profilePersistenceService';
import { getStoredActiveRoom, logFamilyActivity } from './familyRoomService';

const LOCAL_CHAT_KEY = 'fp_local_chat_messages_v2';
const LAST_READ_KEY = 'fp_chat_last_read_v1';

export const FAMILY_GROUP_ID = 'family_group';

export function buildDmChannelId(userA: string, userB: string): string {
  const pair = [userA.trim().toLowerCase(), userB.trim().toLowerCase()].sort();
  return `dm:${pair[0]}__${pair[1]}`;
}

export function isChannelForUser(channelId: string, userName: string): boolean {
  const ch = channelId || FAMILY_GROUP_ID;
  if (ch === FAMILY_GROUP_ID) return true;
  if (ch.startsWith('dm:')) {
    const normalized = userName.trim().toLowerCase();
    if (!normalized) return false;
    const participants = ch.slice(3).split('__');
    return participants.includes(normalized);
  }
  return false;
}

export async function getKnownFamilyMembers(roomId?: string): Promise<FamilyMemberDirectory[]> {
  const targetRoom = roomId || getStoredActiveRoom()?.id;
  return fetchRegisteredFamilyUsers(targetRoom);
}

export function getLastReadMap(): Record<string, number> {
  try {
    const raw = localStorage.getItem(LAST_READ_KEY);
    return raw ? (JSON.parse(raw) as Record<string, number>) : {};
  } catch {
    return {};
  }
}

export function markChannelRead(channelId: string): void {
  const map = getLastReadMap();
  map[channelId] = Date.now();
  localStorage.setItem(LAST_READ_KEY, JSON.stringify(map));
}

export function getUnreadCountForChannel(
  channelId: string,
  messages: ChatMessage[],
  currentUser: string
): number {
  const lastRead = getLastReadMap()[channelId] || 0;
  return messages.filter(
    (m) =>
      (m.channel_id || FAMILY_GROUP_ID) === channelId &&
      m.timestamp > lastRead &&
      m.sender_name.toLowerCase() !== currentUser.toLowerCase()
  ).length;
}

function getScopedStorageKey(roomId?: string): string {
  return roomId ? `${LOCAL_CHAT_KEY}_${roomId}` : LOCAL_CHAT_KEY;
}

function readLocalMessages(roomId?: string): ChatMessage[] {
  try {
    const raw = localStorage.getItem(getScopedStorageKey(roomId));
    return raw ? (JSON.parse(raw) as ChatMessage[]) : [];
  } catch {
    return [];
  }
}

function writeLocalMessages(msgs: ChatMessage[], roomId?: string): void {
  try {
    localStorage.setItem(getScopedStorageKey(roomId), JSON.stringify(msgs.slice(-400)));
  } catch {}
}

export async function fetchAllChatMessages(roomIdInput?: string): Promise<ChatMessage[]> {
  const roomId = roomIdInput || getStoredActiveRoom()?.id || '';
  if (!roomId || roomId.startsWith('local_')) {
    return readLocalMessages(roomId);
  }

  try {
    const uid = await ensureAnonymousAuth();
    if (!uid) return readLocalMessages(roomId);

    const { data, error } = await supabase
      .from('chat_messages')
      .select('*')
      .eq('room_id', roomId)
      .order('timestamp', { ascending: true })
      .limit(500);

    if (!error && Array.isArray(data)) {
      const normalized: ChatMessage[] = data.map((row: any) => ({
        id: String(row.id),
        room_id: row.room_id || roomId,
        channel_id: row.channel_id || FAMILY_GROUP_ID,
        sender_id: row.sender_id || null,
        sender_name: row.sender_name || 'Family Member',
        message: row.message || null,
        media_url: row.media_url || null,
        media_type: row.media_type || null,
        shared_media: row.shared_media || null,
        reactions: row.reactions || {},
        delivery_status: row.delivery_status || 'delivered',
        timestamp: Number(row.timestamp) || Date.now(),
        reply_to: row.reply_to || null,
      }));
      writeLocalMessages(normalized, roomId);
      return normalized;
    }

    // Backwards compatibility before 003 migration is executed in Supabase SQL Editor
    if (error && /column.*room_id/i.test(error.message || '')) {
      const { data: legacy } = await supabase
        .from('chat_messages')
        .select('*')
        .order('timestamp', { ascending: true })
        .limit(300);
      if (Array.isArray(legacy)) {
        return legacy.map((row: any) => ({
          id: String(row.id),
          channel_id: row.channel_id || FAMILY_GROUP_ID,
          sender_name: row.sender_name || 'Family Member',
          message: row.message || null,
          media_url: row.media_url || null,
          media_type: row.media_type || null,
          shared_media: row.shared_media || null,
          reactions: row.reactions || {},
          timestamp: Number(row.timestamp) || Date.now(),
          reply_to: row.reply_to || null,
        }));
      }
    }
  } catch {}

  return readLocalMessages(roomId);
}

export async function sendChatMessage(input: {
  roomId?: string;
  channelId: string;
  senderName: string;
  message?: string;
  mediaUrl?: string;
  mediaType?: 'image' | 'video' | 'audio';
  sharedMedia?: SharedMediaPayload;
  replyTo?: string;
}): Promise<ChatMessage> {
  const roomId = input.roomId || getStoredActiveRoom()?.id || '';
  const uid = await ensureAnonymousAuth();
  const msg: ChatMessage = {
    id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    room_id: roomId || undefined,
    channel_id: input.channelId || FAMILY_GROUP_ID,
    sender_id: uid,
    sender_name: input.senderName,
    message: input.message?.trim() || null,
    media_url: input.mediaUrl || null,
    media_type: input.mediaType || null,
    shared_media: input.sharedMedia || null,
    reactions: {},
    delivery_status: 'queued',
    timestamp: Date.now(),
    reply_to: input.replyTo || null,
  };

  const local = readLocalMessages(roomId);
  writeLocalMessages([...local, msg], roomId);

  if (!roomId || roomId.startsWith('local_') || !uid) {
    return msg;
  }

  try {
    const { error } = await supabase.from('chat_messages').insert({
      id: msg.id,
      room_id: roomId,
      channel_id: msg.channel_id,
      sender_id: uid,
      sender_name: msg.sender_name,
      message: msg.message,
      media_url: msg.media_url,
      media_type: msg.media_type,
      shared_media: msg.shared_media,
      reactions: msg.reactions,
      delivery_status: 'sent',
      timestamp: msg.timestamp,
      reply_to: msg.reply_to,
    });

    if (error && /column.*(room_id|sender_id|delivery_status)/i.test(error.message || '')) {
      const { error: legacyErr } = await supabase.from('chat_messages').insert({
        id: msg.id,
        channel_id: msg.channel_id,
        sender_name: msg.sender_name,
        message: msg.message,
        media_url: msg.media_url,
        media_type: msg.media_type,
        shared_media: msg.shared_media,
        reactions: msg.reactions,
        timestamp: msg.timestamp,
        reply_to: msg.reply_to,
      });
      msg.delivery_status = legacyErr ? 'failed' : 'sent';
    } else {
      msg.delivery_status = error ? 'failed' : 'sent';
    }
    writeLocalMessages(
      readLocalMessages(roomId).map((m) => (m.id === msg.id ? msg : m)),
      roomId
    );

    if (!error && msg.channel_id === FAMILY_GROUP_ID) {
      logFamilyActivity({
        roomId,
        actorName: msg.sender_name,
        eventType: 'message',
        title: msg.shared_media
          ? `${msg.sender_name} shared "${msg.shared_media.title}" in chat`
          : `${msg.sender_name}: ${(msg.message || msg.media_type || 'New message').slice(0, 60)}`,
        targetTab: 'chat',
      });
    }
  } catch {
    msg.delivery_status = 'failed';
  }

  return msg;
}

export async function toggleChatReaction(
  msg: ChatMessage,
  emoji: string,
  userName: string
): Promise<Record<string, string[]>> {
  const current = { ...(msg.reactions || {}) };
  const users = new Set(current[emoji] || []);
  if (users.has(userName)) {
    users.delete(userName);
  } else {
    users.add(userName);
  }
  if (users.size === 0) {
    delete current[emoji];
  } else {
    current[emoji] = Array.from(users);
  }

  const roomId = msg.room_id || getStoredActiveRoom()?.id;
  const local = readLocalMessages(roomId);
  writeLocalMessages(
    local.map((m) => (m.id === msg.id ? { ...m, reactions: current } : m)),
    roomId
  );

  if (roomId && !roomId.startsWith('local_')) {
    try {
      await supabase.from('chat_messages').update({ reactions: current }).eq('id', msg.id);
    } catch {}
  }

  return current;
}

export async function registerFamilyUserPresence(name: string): Promise<void> {
  if (!name.trim()) return;
  await syncUserToSupabase({ name: name.trim() });
}

export async function requestChatNotificationPermission(): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    try {
      await LocalNotifications.requestPermissions();
    } catch {}
    return;
  }
  if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
    await Notification.requestPermission().catch(() => {});
  }
}

export function triggerChatNotification(msg: ChatMessage, currentUser: string): void {
  if (msg.sender_name.toLowerCase() === currentUser.toLowerCase()) return;
  if (!isChannelForUser(msg.channel_id || FAMILY_GROUP_ID, currentUser)) return;
  const body = msg.shared_media
    ? `Shared: ${msg.shared_media.title}`
    : msg.media_type === 'image'
    ? 'Sent a photo'
    : msg.media_type === 'audio'
    ? 'Voice note'
    : msg.message || 'New message';

  if (Capacitor.isNativePlatform()) {
    LocalNotifications.schedule({
      notifications: [
        {
          id: Math.floor(Date.now() % 2147483647),
          title: `${msg.sender_name} • Family Chat`,
          body,
          schedule: { at: new Date(Date.now() + 100) },
        },
      ],
    }).catch(() => {});
    return;
  }

  if (typeof Notification !== 'undefined' && Notification.permission === 'granted' && document.hidden) {
    try {
      new Notification(`${msg.sender_name} • FamilyPlayer Chat`, {
        body,
        icon: './icons/icon-192.png',
      });
    } catch {}
  }
}

export async function deleteChatMessage(messageId: string): Promise<void> {
  try {
    const raw = localStorage.getItem(LOCAL_CHAT_KEY);
    if (raw) {
      const list = JSON.parse(raw) as ChatMessage[];
      localStorage.setItem(
        LOCAL_CHAT_KEY,
        JSON.stringify(list.filter((m) => m.id !== messageId))
      );
    }
  } catch {}
  try {
    await supabase.from('chat_messages').delete().eq('id', messageId);
  } catch {}
}
