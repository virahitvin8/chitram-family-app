import type { Game } from 'boardgame.io';

// ============================================================================
// Pure deterministic game rules (shared by boardgame.io + room sync + Vitest)
// ============================================================================

export const SNAKES_MAP: Record<number, number> = {
  16: 6,
  47: 26,
  49: 11,
  56: 53,
  62: 19,
  64: 60,
  87: 24,
  93: 73,
  95: 75,
  98: 78,
};

export const LADDERS_MAP: Record<number, number> = {
  2: 38,
  4: 14,
  9: 31,
  21: 42,
  28: 84,
  36: 44,
  51: 67,
  71: 91,
  80: 100,
};

export function applySnakeLadderMove(pos: number, roll: number): {
  nextPos: number;
  event: 'ladder' | 'snake' | 'bounce' | 'win' | 'normal';
} {
  if (roll < 1 || roll > 6) return { nextPos: pos, event: 'normal' };
  const candidate = pos + roll;
  if (candidate > 100) {
    return { nextPos: pos, event: 'bounce' };
  }
  if (candidate === 100) {
    return { nextPos: 100, event: 'win' };
  }
  if (LADDERS_MAP[candidate]) {
    const dest = LADDERS_MAP[candidate];
    return { nextPos: dest, event: dest === 100 ? 'win' : 'ladder' };
  }
  if (SNAKES_MAP[candidate]) {
    return { nextPos: SNAKES_MAP[candidate], event: 'snake' };
  }
  return { nextPos: candidate, event: 'normal' };
}

export interface SnakesState {
  positions: Record<string, number>;
  turnIndex: number;
  lastRoll: number | null;
  lastNote: string;
  winner: string | null;
}

export function createSnakesGame(playerNames: string[]): Game<SnakesState> {
  const safeNames = playerNames.length > 0 ? playerNames : ['Player 1', 'Family Bot'];
  return {
    name: 'snakes-and-ladders',
    setup: () => ({
      positions: Object.fromEntries(safeNames.map((n) => [n, 1])),
      turnIndex: 0,
      lastRoll: null,
      lastNote: `${safeNames[0]}'s turn — Roll dice!`,
      winner: null,
    }),
    moves: {
      rollAndMove: ({ G, random }) => {
        if (G.winner) return G;
        const roll = random.D6();
        const actor = safeNames[G.turnIndex % safeNames.length];
        const res = applySnakeLadderMove(G.positions[actor] || 1, roll);
        G.positions[actor] = res.nextPos;
        G.lastRoll = roll;
        if (res.event === 'win') {
          G.winner = actor;
          G.lastNote = `${actor} rolled ${roll} and reached 100! Victory!`;
        } else if (res.event === 'ladder') {
          G.lastNote = `${actor} rolled ${roll} and climbed a ladder to ${res.nextPos}!`;
        } else if (res.event === 'snake') {
          G.lastNote = `${actor} rolled ${roll} and slid down a snake to ${res.nextPos}!`;
        } else if (res.event === 'bounce') {
          G.lastNote = `${actor} rolled ${roll} — needs exact roll for 100.`;
        } else {
          G.lastNote = `${actor} rolled ${roll} → square ${res.nextPos}.`;
        }
        G.turnIndex = (G.turnIndex + 1) % safeNames.length;
      },
    },
  };
}

// ----------------------------------------------------------------------------
// 4-Color Ludo Rules Engine (-1 = Yard, 0..50 = relative track steps, 51..55 = home col, 56 = Finish)
// ----------------------------------------------------------------------------
export const LUDO_COLORS = ['emerald', 'gold', 'sky', 'rose'] as const;
export type LudoColor = (typeof LUDO_COLORS)[number];
export const LUDO_OFFSETS: Record<LudoColor, number> = {
  emerald: 0,
  gold: 13,
  sky: 26,
  rose: 39,
};
// Global 52-track indices that are Safe Star squares
export const LUDO_SAFE_TRACK_INDICES = new Set([0, 8, 13, 21, 26, 34, 39, 47]);

export interface LudoState {
  tokens: Record<LudoColor, [number, number, number, number]>;
  turnColorIndex: number;
  activeColors: LudoColor[];
  lastRoll: number | null;
  lastNote: string;
  winner: LudoColor | null;
}

export function createLudoInitialState(activeColors: LudoColor[] = ['emerald', 'gold']): LudoState {
  return {
    tokens: {
      emerald: [-1, -1, -1, -1],
      gold: [-1, -1, -1, -1],
      sky: [-1, -1, -1, -1],
      rose: [-1, -1, -1, -1],
    },
    turnColorIndex: 0,
    activeColors,
    lastRoll: null,
    lastNote: `${activeColors[0].toUpperCase()} starts — Roll Dice!`,
    winner: null,
  };
}

export function toGlobalTrackIndex(color: LudoColor, relStep: number): number | null {
  if (relStep < 0 || relStep > 50) return null;
  return (LUDO_OFFSETS[color] + relStep) % 52;
}

export function getLegalLudoTokens(state: LudoState, color: LudoColor, roll: number): number[] {
  const arr = state.tokens[color];
  const legal: number[] = [];
  for (let i = 0; i < 4; i++) {
    const pos = arr[i];
    if (pos === -1) {
      if (roll === 6) legal.push(i);
    } else if (pos < 56 && pos + roll <= 56) {
      legal.push(i);
    }
  }
  return legal;
}

export function applyLudoTokenMove(
  state: LudoState,
  color: LudoColor,
  tokenIndex: number,
  roll: number
): LudoState {
  const legal = getLegalLudoTokens(state, color, roll);
  if (!legal.includes(tokenIndex) || state.winner) return state;

  const nextTokens: LudoState['tokens'] = {
    emerald: [...state.tokens.emerald] as [number, number, number, number],
    gold: [...state.tokens.gold] as [number, number, number, number],
    sky: [...state.tokens.sky] as [number, number, number, number],
    rose: [...state.tokens.rose] as [number, number, number, number],
  };

  const cur = nextTokens[color][tokenIndex];
  const nextPos = cur === -1 ? 0 : cur + roll;
  nextTokens[color][tokenIndex] = nextPos;

  let capturedSomeone = false;
  const landedTrack = toGlobalTrackIndex(color, nextPos);
  if (landedTrack !== null && !LUDO_SAFE_TRACK_INDICES.has(landedTrack)) {
    for (const opp of state.activeColors) {
      if (opp === color) continue;
      for (let k = 0; k < 4; k++) {
        const oppTrack = toGlobalTrackIndex(opp, nextTokens[opp][k]);
        if (oppTrack === landedTrack) {
          nextTokens[opp][k] = -1;
          capturedSomeone = true;
        }
      }
    }
  }

  const won = nextTokens[color].every((p) => p === 56);
  const extraTurn = !won && (roll === 6 || capturedSomeone || nextPos === 56);
  const nextTurnIdx = extraTurn
    ? state.turnColorIndex
    : (state.turnColorIndex + 1) % state.activeColors.length;

  const note = won
    ? `${color.toUpperCase()} sent all 4 tokens home and won Ludo!`
    : capturedSomeone
      ? `${color.toUpperCase()} captured an opponent token (+extra turn)!`
      : nextPos === 56
        ? `${color.toUpperCase()} finished token #${tokenIndex + 1} (+extra turn)!`
        : roll === 6
          ? `${color.toUpperCase()} rolled 6 and moved token #${tokenIndex + 1} (+extra turn)!`
          : `${color.toUpperCase()} moved token #${tokenIndex + 1}.`;

  return {
    ...state,
    tokens: nextTokens,
    turnColorIndex: nextTurnIdx,
    lastRoll: null,
    lastNote: note,
    winner: won ? color : null,
  };
}

// ----------------------------------------------------------------------------
// Tic-Tac-Toe Evaluation
// ----------------------------------------------------------------------------
const TTT_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

export function evaluateTicTacToe(board: ('X' | 'O' | null)[]): 'X' | 'O' | 'draw' | null {
  for (const [a, b, c] of TTT_LINES) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) return board[a];
  }
  return board.every(Boolean) ? 'draw' : null;
}

export function pickTicTacToeBotMove(board: ('X' | 'O' | null)[], botMark: 'X' | 'O' = 'O'): number {
  const human = botMark === 'O' ? 'X' : 'O';
  const empty = board.map((v, i) => (v === null ? i : -1)).filter((i) => i >= 0);
  if (empty.length === 0) return -1;

  // Win if possible
  for (const idx of empty) {
    const copy = [...board];
    copy[idx] = botMark;
    if (evaluateTicTacToe(copy) === botMark) return idx;
  }
  // Block human win
  for (const idx of empty) {
    const copy = [...board];
    copy[idx] = human;
    if (evaluateTicTacToe(copy) === human) return idx;
  }
  if (board[4] === null) return 4;
  for (const c of [0, 2, 6, 8]) {
    if (board[c] === null) return c;
  }
  return empty[0];
}
