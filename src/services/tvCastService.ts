import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import type { MediaItem } from '../types/media';
import type { IptvChannel } from '../types/tv';

export type TvRemoteCommand =
  | { type: 'pair_request'; from: string }
  | { type: 'pair_ack'; from: string }
  | { type: 'cast_media'; item: MediaItem; from: string }
  | { type: 'cast_tv'; channel: IptvChannel; from: string }
  | {
      type: 'cast_gallery';
      mediaType: 'image' | 'video';
      dataUrl: string;
      title: string;
      from: string;
    }
  | {
      type: 'nav';
      tab: 'home' | 'livetv' | 'youtube' | 'shorts' | 'chat' | 'funhub' | 'hub' | 'vault' | 'map';
      from: string;
    }
  | { type: 'remote'; action: 'play_pause' | 'mute' | 'next' | 'prev' | 'back' | 'home'; from: string }
  | {
      type: 'game_control';
      game?: 'chess' | 'board' | 'arcade' | 'brain';
      action: 'launch' | 'roll_dice' | 'up' | 'down' | 'left' | 'right' | 'select';
      from: string;
    };

const TV_CODE_KEY = 'fp_tv_display_code';

export function normalizePairCode(raw: string): string {
  return raw.replace(/[^0-9]/g, '').slice(0, 6);
}

export function formatPairCode(code: string): string {
  const digits = normalizePairCode(code);
  if (digits.length <= 3) return digits;
  return `${digits.slice(0, 3)}-${digits.slice(3)}`;
}

export function getOrCreateTvDisplayCode(): string {
  const existing = localStorage.getItem(TV_CODE_KEY);
  if (existing && /^[0-9]{6}$/.test(existing)) return existing;
  const fresh = String(Math.floor(100000 + Math.random() * 900000));
  localStorage.setItem(TV_CODE_KEY, fresh);
  return fresh;
}

export function regenerateTvDisplayCode(): string {
  const fresh = String(Math.floor(100000 + Math.random() * 900000));
  localStorage.setItem(TV_CODE_KEY, fresh);
  return fresh;
}

export function subscribeToTvChannel(
  rawCode: string,
  onCommand: (cmd: TvRemoteCommand) => void,
  onStatus?: (status: string) => void
): RealtimeChannel {
  const code = normalizePairCode(rawCode);
  const channel = supabase.channel(`tv_pair_${code}`, {
    config: { broadcast: { self: false } },
  });

  channel
    .on('broadcast', { event: 'tv_cmd' }, ({ payload }) => {
      if (payload && typeof payload === 'object' && 'type' in payload) {
        onCommand(payload as TvRemoteCommand);
      }
    })
    .subscribe((status) => {
      onStatus?.(status);
    });

  return channel;
}

export async function sendTvCommand(rawCode: string, command: TvRemoteCommand): Promise<boolean> {
  const code = normalizePairCode(rawCode);
  if (code.length !== 6) return false;
  const ch = supabase.channel(`tv_pair_${code}`);
  await new Promise<void>((resolve) => {
    ch.subscribe((status) => {
      if (status === 'SUBSCRIBED' || status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        resolve();
      }
    });
    window.setTimeout(resolve, 2000);
  });

  try {
    await ch.send({
      type: 'broadcast',
      event: 'tv_cmd',
      payload: command,
    });
    window.setTimeout(() => {
      supabase.removeChannel(ch);
    }, 300);
    return true;
  } catch {
    supabase.removeChannel(ch);
    return false;
  }
}
