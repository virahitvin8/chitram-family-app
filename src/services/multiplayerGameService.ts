import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

export type MultiplayerGameType = 'rps' | 'country' | 'math' | 'trivia' | 'snakes' | 'ludo';

export interface MultiplayerPlayer {
  name: string;
  score: number;
  position?: number;
  lastMove?: string | number;
  updatedAt: number;
}

export interface MultiplayerRoomState {
  roomCode: string;
  gameType: MultiplayerGameType;
  round: number;
  questionIndex: number;
  players: Record<string, MultiplayerPlayer>;
  turnPlayer?: string;
  winner?: string;
}

export type MultiplayerEvent =
  | { type: 'join'; player: string; gameType: MultiplayerGameType }
  | { type: 'state_sync'; state: MultiplayerRoomState; from: string }
  | {
      type: 'move';
      player: string;
      gameType: MultiplayerGameType;
      value: string | number;
      round: number;
    }
  | { type: 'score_update'; player: string; score: number; position?: number }
  | { type: 'round_reset'; gameType: MultiplayerGameType; round: number; questionIndex: number; from: string };

export interface CountryQuestion {
  flag: string;
  hint: string;
  options: string[];
  answer: string;
}

export interface TriviaQuestion {
  question: string;
  options: string[];
  answer: string;
}

export interface MathQuestion {
  prompt: string;
  options: number[];
  answer: number;
}

export const COUNTRY_QUESTIONS: CountryQuestion[] = [
  { flag: '🇮🇳', hint: 'Home to the Taj Mahal and Telugu cinema', options: ['India', 'Nepal', 'Sri Lanka', 'Bangladesh'], answer: 'India' },
  { flag: '🇯🇵', hint: 'Land of the Rising Sun & Mount Fuji', options: ['China', 'South Korea', 'Japan', 'Thailand'], answer: 'Japan' },
  { flag: '🇮🇹', hint: 'Shaped like a boot; famous for pizza & Rome', options: ['Spain', 'Italy', 'Greece', 'France'], answer: 'Italy' },
  { flag: '🇫🇷', hint: 'Known for the Eiffel Tower & croissants', options: ['Belgium', 'France', 'Switzerland', 'Netherlands'], answer: 'France' },
  { flag: '🇧🇷', hint: 'Home to the Amazon Rainforest & Rio', options: ['Argentina', 'Brazil', 'Colombia', 'Peru'], answer: 'Brazil' },
  { flag: '🇦🇺', hint: 'Famous for kangaroos & the Sydney Opera House', options: ['New Zealand', 'Australia', 'Fiji', 'South Africa'], answer: 'Australia' },
  { flag: '🇪🇬', hint: 'Ancient Pyramids & the Nile River', options: ['Egypt', 'Morocco', 'Jordan', 'Turkey'], answer: 'Egypt' },
  { flag: '🇨🇦', hint: 'Maple leaf flag & Niagara Falls', options: ['USA', 'Canada', 'UK', 'Ireland'], answer: 'Canada' },
  { flag: '🇬🇧', hint: 'Big Ben, London Bridge & Buckingham Palace', options: ['UK', 'Scotland', 'Australia', 'Germany'], answer: 'UK' },
  { flag: '🇩🇪', hint: 'Known for Autobahn, Berlin & pretzels', options: ['Austria', 'Germany', 'Poland', 'Sweden'], answer: 'Germany' },
  { flag: '🇲🇽', hint: 'Home to Chichen Itza & tacos', options: ['Mexico', 'Spain', 'Chile', 'Peru'], answer: 'Mexico' },
  { flag: '🇰🇷', hint: 'Seoul, K-Pop & kimchi', options: ['Japan', 'Vietnam', 'South Korea', 'Singapore'], answer: 'South Korea' },
  { flag: '🇨🇭', hint: 'Alps mountains, watches & chocolates', options: ['Austria', 'Switzerland', 'Norway', 'Denmark'], answer: 'Switzerland' },
  { flag: '🇦🇪', hint: 'Burj Khalifa in Dubai', options: ['Qatar', 'Saudi Arabia', 'UAE', 'Oman'], answer: 'UAE' },
  { flag: '🇸🇬', hint: 'The Lion City island nation in Southeast Asia', options: ['Malaysia', 'Singapore', 'Indonesia', 'Philippines'], answer: 'Singapore' },
  { flag: '🇬🇷', hint: 'Birthplace of the Olympic Games & Athens', options: ['Greece', 'Italy', 'Turkey', 'Cyprus'], answer: 'Greece' },
];

export const TRIVIA_QUESTIONS: TriviaQuestion[] = [
  { question: 'Which planet is known as the Red Planet?', options: ['Venus', 'Mars', 'Jupiter', 'Saturn'], answer: 'Mars' },
  { question: 'How many continents are there on Earth?', options: ['5', '6', '7', '8'], answer: '7' },
  { question: 'What is the largest mammal in the world?', options: ['African Elephant', 'Blue Whale', 'Giraffe', 'Hippopotamus'], answer: 'Blue Whale' },
  { question: 'Which gas do plants absorb from the air?', options: ['Oxygen', 'Nitrogen', 'Carbon Dioxide', 'Helium'], answer: 'Carbon Dioxide' },
  { question: 'In the Ramayanam, who is Rama’s devoted younger brother who went to the forest?', options: ['Bharata', 'Lakshmana', 'Shatrughna', 'Sugreeva'], answer: 'Lakshmana' },
  { question: 'How many colors are in a rainbow?', options: ['5', '6', '7', '9'], answer: '7' },
  { question: 'Which ocean is the largest on Earth?', options: ['Atlantic', 'Indian', 'Pacific', 'Arctic'], answer: 'Pacific' },
  { question: 'What is the hardest natural substance on Earth?', options: ['Gold', 'Iron', 'Diamond', 'Quartz'], answer: 'Diamond' },
  { question: 'Which instrument has 88 keys?', options: ['Violin', 'Piano', 'Flute', 'Tabla'], answer: 'Piano' },
  { question: 'What is the boiling point of water at sea level?', options: ['50°C', '90°C', '100°C', '120°C'], answer: '100°C' },
  { question: 'Who painted the Mona Lisa?', options: ['Michelangelo', 'Leonardo da Vinci', 'Pablo Picasso', 'Vincent van Gogh'], answer: 'Leonardo da Vinci' },
  { question: 'Which bird can fly backward?', options: ['Eagle', 'Sparrow', 'Hummingbird', 'Peacock'], answer: 'Hummingbird' },
  { question: 'How many players are on a standard cricket team on the field?', options: ['9', '10', '11', '12'], answer: '11' },
  { question: 'Which organ pumps blood through the human body?', options: ['Lungs', 'Brain', 'Heart', 'Liver'], answer: 'Heart' },
  { question: 'What is the capital city of Telangana?', options: ['Vijayawada', 'Warangal', 'Hyderabad', 'Visakhapatnam'], answer: 'Hyderabad' },
  { question: 'Which festival is known as the Festival of Lights?', options: ['Holi', 'Diwali', 'Sankranti', 'Ugadi'], answer: 'Diwali' },
];

export function generateMathQuestion(seed?: number): MathQuestion {
  const r1 = seed !== undefined ? ((seed * 7 + 3) % 18) + 2 : Math.floor(Math.random() * 18) + 2;
  const r2 = seed !== undefined ? ((seed * 11 + 5) % 12) + 2 : Math.floor(Math.random() * 12) + 2;
  const opIdx = seed !== undefined ? seed % 3 : Math.floor(Math.random() * 3);

  let prompt = '';
  let answer = 0;
  if (opIdx === 0) {
    prompt = `${r1} + ${r2} = ?`;
    answer = r1 + r2;
  } else if (opIdx === 1) {
    const big = Math.max(r1, r2) + 5;
    const small = Math.min(r1, r2);
    prompt = `${big} − ${small} = ?`;
    answer = big - small;
  } else {
    const a = (r1 % 10) + 2;
    const b = (r2 % 9) + 2;
    prompt = `${a} × ${b} = ?`;
    answer = a * b;
  }

  const distractors = new Set<number>([answer]);
  while (distractors.size < 4) {
    const offset = Math.floor(Math.random() * 9) - 4;
    const candidate = answer + (offset === 0 ? 3 : offset);
    if (candidate >= 0) distractors.add(candidate);
  }
  const options = Array.from(distractors).sort((a, b) => a - b);
  return { prompt, options, answer };
}

export function resolveRpsWinner(
  choiceA: 'rock' | 'paper' | 'scissors',
  choiceB: 'rock' | 'paper' | 'scissors'
): 'draw' | 'a' | 'b' {
  if (choiceA === choiceB) return 'draw';
  if (
    (choiceA === 'rock' && choiceB === 'scissors') ||
    (choiceA === 'paper' && choiceB === 'rock') ||
    (choiceA === 'scissors' && choiceB === 'paper')
  ) {
    return 'a';
  }
  return 'b';
}

// Deterministic Snakes & Ladders (1..100)
export const LADDERS_MAP: Record<number, number> = {
  4: 14,
  9: 31,
  20: 38,
  28: 84,
  40: 59,
  51: 67,
  63: 81,
  71: 91,
};

export const SNAKES_MAP: Record<number, number> = {
  17: 7,
  54: 34,
  62: 19,
  64: 60,
  87: 24,
  93: 73,
  95: 75,
  99: 78,
};

export function rollDice(): number {
  return Math.floor(Math.random() * 6) + 1;
}

export function applySnakesAndLadders(
  currentPos: number,
  roll: number
): { nextPos: number; event: 'normal' | 'ladder' | 'snake' | 'win' | 'bounce' } {
  const target = currentPos + roll;
  if (target > 100) {
    return { nextPos: currentPos, event: 'bounce' };
  }
  if (target === 100) {
    return { nextPos: 100, event: 'win' };
  }
  if (LADDERS_MAP[target]) {
    return { nextPos: LADDERS_MAP[target], event: 'ladder' };
  }
  if (SNAKES_MAP[target]) {
    return { nextPos: SNAKES_MAP[target], event: 'snake' };
  }
  return { nextPos: target, event: 'normal' };
}

// Ludo 0..56 home-stretch helper
export const LUDO_FINISH_POS = 56;

export function advanceLudoToken(
  currentPos: number,
  roll: number
): { nextPos: number; event: 'locked' | 'unlocked' | 'moved' | 'win' | 'overshoot' } {
  if (currentPos === 0) {
    if (roll === 6) return { nextPos: 1, event: 'unlocked' };
    return { nextPos: 0, event: 'locked' };
  }
  const target = currentPos + roll;
  if (target > LUDO_FINISH_POS) {
    return { nextPos: currentPos, event: 'overshoot' };
  }
  if (target === LUDO_FINISH_POS) {
    return { nextPos: LUDO_FINISH_POS, event: 'win' };
  }
  return { nextPos: target, event: 'moved' };
}

export function normalizeGameRoomCode(raw: string): string {
  return raw.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 6);
}

export function generateGameRoomCode(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

export function subscribeToGameRoom(
  roomCode: string,
  onEvent: (event: MultiplayerEvent) => void,
  onStatus?: (status: string) => void
): RealtimeChannel {
  const code = normalizeGameRoomCode(roomCode) || 'FAM1';
  const channel = supabase.channel(`fp_game_${code}`, {
    config: { broadcast: { self: false } },
  });

  channel
    .on('broadcast', { event: 'game_evt' }, ({ payload }) => {
      if (payload && typeof payload === 'object' && 'type' in payload) {
        onEvent(payload as MultiplayerEvent);
      }
    })
    .subscribe((status) => {
      onStatus?.(status);
    });

  return channel;
}

export async function broadcastGameEvent(
  channel: RealtimeChannel | null,
  event: MultiplayerEvent
): Promise<boolean> {
  if (!channel) return false;
  try {
    await channel.send({
      type: 'broadcast',
      event: 'game_evt',
      payload: event,
    });
    return true;
  } catch {
    return false;
  }
}
