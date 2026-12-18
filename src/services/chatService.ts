import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { supabase } from '../lib/supabase';
import type { ChatMessage, FamilyMemberDirectory, SharedMediaPayload } from '../types/chat';
import { NGRK_FAMILIES } from '../app/constants';

const LOCAL_CHAT_KEY = 'fp_local_chat_messages_v1';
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

export function getKnownFamilyMembers(): FamilyMemberDirectory[] {
  const list: FamilyMemberDirectory[] = [];
  for (const fam of NGRK_FAMILIES) {
    for (const member of fam.members) {
      list.push({
        name: member,
        surname: fam.surname,
        avatarEmoji: member[0].toUpperCase(),
        lastSeen: Date.now(),
      });
    }
  }
  return list;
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

function readLocalMessages(): ChatMessage[] {
  try {
    const raw = localStorage.getItem(LOCAL_CHAT_KEY);
    return raw ? (JSON.parse(raw) as ChatMessage[]) : [];
  } catch {
    return [];
  }
}

function writeLocalMessages(msgs: ChatMessage[]): void {
  try {
    localStorage.setItem(LOCAL_CHAT_KEY, JSON.stringify(msgs.slice(-400)));
  } catch {}
}

export async function fetchAllChatMessages(): Promise<ChatMessage[]> {
  try {
    const { data, error } = await supabase
      .from('chat_messages')
      .select('*')
      .order('timestamp', { ascending: true })
      .limit(500);

    if (!error && data) {
      const normalized: ChatMessage[] = data.map((row: any) => ({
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
      writeLocalMessages(normalized);
      return normalized;
    }
  } catch {}

  return readLocalMessages();
}

export async function sendChatMessage(input: {
  channelId: string;
  senderName: string;
  message?: string;
  mediaUrl?: string;
  mediaType?: 'image' | 'video' | 'audio';
  sharedMedia?: SharedMediaPayload;
  replyTo?: string;
}): Promise<ChatMessage> {
  const msg: ChatMessage = {
    id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    channel_id: input.channelId || FAMILY_GROUP_ID,
    sender_name: input.senderName,
    message: input.message?.trim() || null,
    media_url: input.mediaUrl || null,
    media_type: input.mediaType || null,
    shared_media: input.sharedMedia || null,
    reactions: {},
    timestamp: Date.now(),
    reply_to: input.replyTo || null,
  };

  // Persist locally immediately
  const local = readLocalMessages();
  writeLocalMessages([...local, msg]);

  // Persist to Supabase (handles both upgraded schema and legacy Chitram chat_messages schema)
  try {
    const { error } = await supabase.from('chat_messages').insert(msg);
    if (error) {
      // Fallback if new columns haven't been migrated in Supabase yet
      const fallbackText =
        msg.shared_media
          ? `${msg.message ? msg.message + '\n' : ''}🎬 ${msg.shared_media.title} — ${msg.shared_media.url}`
          : msg.message;
      await supabase.from('chat_messages').insert({
        id: msg.id,
        sender_name: msg.sender_name,
        message: fallbackText,
        media_url: msg.media_url,
        media_type: msg.media_type,
        timestamp: msg.timestamp,
        reply_to: msg.reply_to,
      });
    }
  } catch {}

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

  const local = readLocalMessages();
  writeLocalMessages(
    local.map((m) => (m.id === msg.id ? { ...m, reactions: current } : m))
  );

  try {
    await supabase.from('chat_messages').update({ reactions: current }).eq('id', msg.id);
  } catch {}

  return current;
}

export async function registerFamilyUserPresence(name: string): Promise<void> {
  if (!name.trim()) return;
  try {
    await supabase.from('family_users').upsert(
      {
        name: name.trim(),
        last_seen: Date.now(),
      },
      { onConflict: 'name' }
    );
  } catch {}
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
    ? '📷 Sent a photo'
    : msg.media_type === 'audio'
    ? '🎤 Voice note'
    : msg.message || 'New message';

  if (Capacitor.isNativePlatform()) {
    LocalNotifications.schedule({
      notifications: [
        {
          id: Math.floor(Date.now() % 2147483647),
          title: `${msg.sender_name} • Family Group`,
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
