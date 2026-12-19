import { describe, it, expect } from 'vitest';
import { Chess } from 'chess.js';
import { pickBestBotMove } from '../games/ChessGame';
import {
  applyLudoTokenMove,
  applySnakeLadderMove,
  createLudoInitialState,
  evaluateTicTacToe,
  getLegalLudoTokens,
  pickTicTacToeBotMove,
} from '../games/gameRules';

describe('Chess Rules & Bot (chess.js)', () => {
  it('validates legal opening moves and blocks illegal knight jumps', () => {
    const c = new Chess();
    expect(() => c.move('e4')).not.toThrow();
    expect(() => c.move('e5')).not.toThrow();
    expect(() => c.move('Qh5')).not.toThrow();
    expect(() => c.move('e1')).toThrow();
  });

  it('bot returns a legal move from starting black position', () => {
    const c = new Chess();
    c.move('e4');
    const san = pickBestBotMove(c.fen());
    expect(san).toBeTruthy();
    expect(() => c.move(san!)).not.toThrow();
  });
});

describe('Snakes & Ladders Engine', () => {
  it('climbs ladders, slides snakes, and requires exact roll to hit 100', () => {
    expect(applySnakeLadderMove(1, 1)).toEqual({ nextPos: 38, event: 'ladder' }); // 2 -> 38
    expect(applySnakeLadderMove(12, 4)).toEqual({ nextPos: 6, event: 'snake' }); // 16 -> 6
    expect(applySnakeLadderMove(97, 5)).toEqual({ nextPos: 97, event: 'bounce' }); // > 100 stays at 97
    expect(applySnakeLadderMove(96, 4)).toEqual({ nextPos: 100, event: 'win' });
  });
});

describe('Ludo Rules Engine', () => {
  it('requires a 6 to exit yard and grants extra turn on rolling 6', () => {
    const st = createLudoInitialState(['emerald', 'gold']);
    expect(getLegalLudoTokens(st, 'emerald', 4)).toEqual([]);
    expect(getLegalLudoTokens(st, 'emerald', 6)).toEqual([0, 1, 2, 3]);
    const next = applyLudoTokenMove(st, 'emerald', 0, 6);
    expect(next.tokens.emerald[0]).toBe(0);
    expect(next.turnColorIndex).toBe(0); // extra turn kept
  });

  it('protects tokens on global safe star squares from capture', () => {
    const st = createLudoInitialState(['emerald', 'gold']);
    // Gold relative 0 -> global 13 (safe star!). Emerald relative 13 -> global 13
    st.tokens.gold[0] = 0;
    st.tokens.emerald[0] = 10;
    const next = applyLudoTokenMove(st, 'emerald', 0, 3);
    expect(next.tokens.emerald[0]).toBe(13);
    expect(next.tokens.gold[0]).toBe(0); // safe! not sent to yard
  });

  it('captures opponent token on non-safe shared square', () => {
    const st = createLudoInitialState(['emerald', 'gold']);
    // Emerald step 14 == global 14 (non-safe); Gold step 1 == global 14
    st.tokens.gold[0] = 1;
    st.tokens.emerald[0] = 11;
    const next = applyLudoTokenMove(st, 'emerald', 0, 3);
    expect(next.tokens.emerald[0]).toBe(14);
    expect(next.tokens.gold[0]).toBe(-1); // captured back to yard
  });
});

describe('Tic-Tac-Toe Evaluation & Bot', () => {
  it('wins or blocks accurately', () => {
    expect(evaluateTicTacToe(['X', 'X', 'X', null, 'O', null, null, null, null])).toBe('X');
    const blockMove = pickTicTacToeBotMove(['X', 'X', null, null, 'O', null, null, null, null], 'O');
    expect(blockMove).toBe(2);
  });
});
