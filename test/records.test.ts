import { describe, expect, it } from 'vitest';
import { improvements, isBetter, leaderboard, mergeBests, parseRecord, rankOf } from '../src/lib/records';

const s = (good: number, ms: number) => ({ good, ms, at: 1 });

describe('records', () => {
  it('plus de bonnes réponses, puis plus rapide', () => {
    expect(isBetter(s(8, 90000), s(7, 10000))).toBe(true);
    expect(isBetter(s(8, 20000), s(8, 30000))).toBe(true);
    expect(isBetter(s(8, 30000), s(8, 30000))).toBe(false);
    expect(isBetter(s(0, 1), undefined)).toBe(true);
  });

  it('lecture tolérante', () => {
    const r = parseRecord('u1', { displayName: 'Léa', best: { son: { good: 6, ms: 4000 }, mix: 'x', pions: { good: 1, ms: 1 } } });
    expect(r.best).toEqual({ son: { good: 6, ms: 4000, at: 0 } });
    expect(parseRecord('u2', null)).toEqual({ uid: 'u2', displayName: '', best: {} });
  });

  it('fusion entre familles et améliorations à écrire', () => {
    const merged = mergeBests([{ son: s(5, 100) }, { son: s(7, 100), image: s(3, 1) }]);
    expect(merged).toEqual({ son: s(7, 100), image: s(3, 1) });
    expect(improvements({ son: s(7, 100) }, merged)).toEqual({ image: s(3, 1) });
  });

  it('classement par mode, membres partis masqués', () => {
    const records = [
      parseRecord('a', { displayName: 'Ana', best: { mix: s(8, 50000) } }),
      parseRecord('b', { displayName: 'Bob', best: { mix: s(9, 90000), son: s(2, 1) } }),
      parseRecord('c', { displayName: 'Cléo', best: { mix: s(10, 1) } }),
    ];
    const members = new Map([
      ['a', 'Ana'],
      ['b', 'Bobby'],
    ]);
    const board = leaderboard(records, 'mix', members);
    expect(board.map((e) => e.name)).toEqual(['Bobby', 'Ana']);
    expect(rankOf(board, 'a')).toBe(2);
    expect(rankOf(board, 'c')).toBe(0);
    expect(leaderboard(records, 'image', null)).toEqual([]);
  });
});
