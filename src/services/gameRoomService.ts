import { ensureAnonymousAuth, supabase } from '../lib/supabase';
import { getStoredActiveRoom, logFamilyActivity } from './familyRoomService';

export type AuthoritativeGameType =
  | 'chess'
  | 'jigsaw'
  | 'tictactoe'
  | 'memory'
  | 'snakes'
  | 'ludo';

export interface GameRoomRecord {
  id: string;
  room_id: string;
  join_code: string;
  game_type: AuthoritativeGameType;
  host_id: string;
  state_json: Record<string, any>;
  players_json: { userId: string; name: string; color?: string; seat: number }[];
  turn_user_id: string | null;
  winner_id: string | null;
  version: number;
  status: 'waiting' | 'active' | 'finished';
  updated_at: string;
}

export function generateRoomJoinCode(prefix = 'GM'): string {
  const bytes = new Uint8Array(3);
  crypto.getRandomValues(bytes);
  return `${prefix}-${Array.from(bytes, (b) => (b % 36).toString(36).toUpperCase()).join('')}`;
}

export async function createAuthoritativeGameRoom(input: {
  gameType: AuthoritativeGameType;
  initialState: Record<string, any>;
  playerName: string;
}): Promise<GameRoomRecord> {
  const activeRoom = getStoredActiveRoom();
  const roomId = activeRoom?.id || '';
  const uid = (await ensureAnonymousAuth()) || `local_${Date.now()}`;
  const joinCode = generateRoomJoinCode(input.gameType.slice(0, 2).toUpperCase());

  const players = [{ userId: uid, name: input.playerName || 'Player 1', seat: 0 }];

  if (!roomId || roomId.startsWith('local_') || uid.startsWith('local_')) {
    return {
      id: `local_game_${Date.now()}`,
      room_id: roomId || 'local',
      join_code: joinCode,
      game_type: input.gameType,
      host_id: uid,
      state_json: input.initialState,
      players_json: players,
      turn_user_id: uid,
      winner_id: null,
      version: 1,
      status: 'active',
      updated_at: new Date().toISOString(),
    };
  }

  const { data, error } = await supabase
    .from('game_rooms')
    .insert({
      room_id: roomId,
      join_code: joinCode,
      game_type: input.gameType,
      host_id: uid,
      state_json: input.initialState,
      players_json: players,
      turn_user_id: uid,
      version: 1,
      status: 'waiting',
    })
    .select('*')
    .single();

  if (error || !data) {
    throw new Error(error?.message || 'Could not create game room.');
  }

  logFamilyActivity({
    roomId,
    actorName: input.playerName,
    eventType: 'game',
    title: `${input.playerName} opened a ${input.gameType} room (${joinCode})`,
    targetTab: 'funhub',
  });

  return data as GameRoomRecord;
}

export async function joinAuthoritativeGameRoom(input: {
  joinCode: string;
  gameType: AuthoritativeGameType;
  playerName: string;
}): Promise<GameRoomRecord> {
  const uid = await ensureAnonymousAuth();
  if (!uid) throw new Error('Sign in required to join a multiplayer game.');
  const code = input.joinCode.trim().toUpperCase();

  const { data, error } = await supabase
    .from('game_rooms')
    .select('*')
    .eq('join_code', code)
    .eq('game_type', input.gameType)
    .maybeSingle();

  if (error || !data) {
    throw new Error('Game room code not found in your family room.');
  }

  const room = data as GameRoomRecord;
  const players = Array.isArray(room.players_json) ? [...room.players_json] : [];
  if (!players.some((p) => p.userId === uid)) {
    players.push({ userId: uid, name: input.playerName || `Player ${players.length + 1}`, seat: players.length });
    const { data: updated } = await supabase
      .from('game_rooms')
      .update({
        players_json: players,
        status: 'active',
        updated_at: new Date().toISOString(),
      })
      .eq('id', room.id)
      .select('*')
      .single();
    if (updated) return updated as GameRoomRecord;
  }

  return room;
}

/**
 * Optimistic concurrency update: commits next state ONLY if `version` matches expectedVersion.
 */
export async function commitGameMove(input: {
  room: GameRoomRecord;
  nextState: Record<string, any>;
  nextTurnUserId: string | null;
  winnerId?: string | null;
}): Promise<GameRoomRecord> {
  const status = input.winnerId ? 'finished' : 'active';
  if (input.room.id.startsWith('local_game_')) {
    return {
      ...input.room,
      state_json: input.nextState,
      turn_user_id: input.nextTurnUserId,
      winner_id: input.winnerId || null,
      version: input.room.version + 1,
      status,
      updated_at: new Date().toISOString(),
    };
  }

  const { data, error } = await supabase
    .from('game_rooms')
    .update({
      state_json: input.nextState,
      turn_user_id: input.nextTurnUserId,
      winner_id: input.winnerId || null,
      status,
      version: input.room.version + 1,
      updated_at: new Date().toISOString(),
    })
    .eq('id', input.room.id)
    .eq('version', input.room.version)
    .select('*')
    .single();

  if (error || !data) {
    throw new Error('Board updated by another player — synced latest state.');
  }
  return data as GameRoomRecord;
}

export function subscribeGameRoomUpdates(
  gameRoomId: string,
  onUpdate: (room: GameRoomRecord) => void
) {
  return supabase
    .channel(`fp_game_${gameRoomId}`)
    .on(
      'postgres_changes',
      { event: 'UPDATE', schema: 'public', table: 'game_rooms', filter: `id=eq.${gameRoomId}` },
      (payload) => {
        if (payload.new) onUpdate(payload.new as GameRoomRecord);
      }
    )
    .subscribe();
}
