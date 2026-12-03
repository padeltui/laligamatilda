import { describe, expect, it } from 'vitest';
import type { RoundMatch } from './db';
import { categoryOf, formatSets, kindLabel, playedMatches, proposeNextGroups, roundProgress, roundStandings, slotDate, unplayedGroups } from './league';

const match = (id: string, pair1: [string, string], pair2: [string, string], sets: [number, number][], estado: RoundMatch['estado'] = 'jugado'): RoundMatch => ({
  id,
  week: 1,
  kind: 'A',
  pair1,
  pair2,
  estado,
  updatedAt: '2026-01-01T00:00:00Z',
  slot: null,
  sets: sets.map(([pair1, pair2]) => ({ pair1, pair2 })),
});

const groups = [
  { id: 'A', players: ['a1', 'a2', 'a3', 'a4'] },
  { id: 'B', players: ['b1', 'b2', 'b3', 'b4'] },
];

describe('league', () => {
  it('solo cuenta partidos jugados con resultado válido', () => {
    const matches = [
      match('1', ['a1', 'a2'], ['a3', 'a4'], [[6, 1], [6, 1]]),
      match('2', ['a1', 'a3'], ['a2', 'a4'], [], 'pendiente'),
      match('3', ['a1', 'a4'], ['a2', 'a3'], [[6, 5], [6, 1]]),
    ];
    expect(playedMatches(matches).map((m) => (m as RoundMatch).id)).toEqual(['1']);
    expect(roundStandings({ groups, matches }).get('A')![0]).toMatchObject({ points: 1, played: 1 });
  });

  it('propone los grupos siguientes: suben los 2 primeros y bajan los 2 últimos', () => {
    const matches = [
      match('1', ['a1', 'a2'], ['a3', 'a4'], [[6, 1], [6, 1]]),
      { ...match('2', ['b3', 'b4'], ['b1', 'b2'], [[6, 1], [6, 1]]), kind: 'B' },
    ];
    const next = proposeNextGroups({ groups, matches });
    const withFinal = proposeNextGroups({ groups, matches, finalRanking: new Map([['A', ['a4', 'a3', 'a2', 'a1']], ['B', ['b1', 'b2', 'b3', 'b4']]]) });
    expect([...withFinal[0].players].sort()).toEqual(['a3', 'a4', 'b1', 'b2']);
    expect([...next[0].players].sort()).toEqual(['a1', 'a2', 'b3', 'b4']);
    expect([...next[1].players].sort()).toEqual(['a3', 'a4', 'b1', 'b2']);
  });

  it('formatea los sets', () => {
    expect(formatSets(match('1', ['a', 'b'], ['c', 'd'], [[6, 4], [3, 6], [7, 5]]))).toBe('6-4  3-6  7-5');
  });
});

describe('roundProgress', () => {
  it('marca semanas completas y la semana actual', () => {
    const m = (week: number, estado: RoundMatch['estado']) => ({
      ...match(String(week), ['a', 'b'], ['c', 'd'], estado === 'jugado' ? [[6, 1], [6, 1]] : [], estado),
      week,
    });
    const progress = roundProgress([m(1, 'jugado'), m(1, 'jugado'), m(2, 'jugado'), m(2, 'aplazado'), m(3, 'pendiente')]);
    expect(progress.weeks).toEqual([
      { week: 1, complete: true },
      { week: 2, complete: false },
      { week: 3, complete: false },
    ]);
    expect(progress).toMatchObject({ currentWeek: 2, played: 3, total: 5 });
    expect(roundProgress([m(1, 'jugado')]).currentWeek).toBeNull();
  });

  it('categorías y etiquetas de tipo', () => {
    expect(categoryOf('A').name).toBe('Oro');
    expect(kindLabel('C')).toBe('Bronce');
  });
});

describe('grupos no disputados', () => {
  it('un grupo sin partidos jugados no tiene movimientos con sus vecinos', () => {
    const three = [...groups, { id: 'C', players: ['c1', 'c2', 'c3', 'c4'] }];
    const matches = [
      match('1', ['a1', 'a2'], ['a3', 'a4'], [[6, 1], [6, 1]]),
      { ...match('2', ['b1', 'b2'], ['b3', 'b4'], [[6, 1], [6, 1]]), kind: 'B' },
      { ...match('3', ['c1', 'c2'], ['c3', 'c4'], [], 'pendiente'), kind: 'C' },
    ];
    expect([...unplayedGroups({ groups: three, matches })]).toEqual(['C']);
    const next = proposeNextGroups({ groups: three, matches });
    expect([...next[2].players].sort()).toEqual(['c1', 'c2', 'c3', 'c4']);
    expect(next[1].players).toHaveLength(4);
    expect(next[1].players.filter((p) => p.startsWith('b'))).toHaveLength(2);
  });
});


describe('slotDate', () => {
  it('sábado y domingo de la semana, y el martes siguiente al fin de semana', () => {
    const day = (slot: string) => slotDate('2026-11-30', slot).toISOString().slice(0, 10);
    expect(day('sab_manana')).toBe('2026-12-05');
    expect(day('dom_tarde')).toBe('2026-12-06');
    expect(day('mar_manana')).toBe('2026-12-08');
    expect(day('mar_tarde')).toBe('2026-12-08');
  });
});
