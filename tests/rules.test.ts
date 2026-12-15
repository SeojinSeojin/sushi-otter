import { describe, expect, it } from 'vitest';
import { Game, DEFAULT_CONFIG, POINTS, TOGETHER, type Order } from '../src/game/rules';
import { playOut } from '../src/game/bots';

const order = (id: number, items: Order['items']): Order => ({ id, items, eaten: items.map(() => false), patience: 99 });
function blank(seed = 1): Game {
  const g = new Game(seed);
  g.ring = new Array(12).fill(null);
  g.kitchen = [];
  g.kitchen2 = [];
  return g;
}

describe('ring', () => {
  it('rotates with circular indexing in both directions', () => {
    const g = blank();
    g.seats = [null, null, null, null];
    g.ring[11] = 'onigiri'; g.ring[0] = 'maki';
    g.turn(1);
    expect(g.ring[0]).toBe('onigiri'); expect(g.ring[1]).toBe('maki');
    g.turn(-1); g.turn(-1);
    expect(g.ring[10]).toBe('onigiri'); expect(g.ring[11]).toBe('maki');
  });
  it('twelve steps return every plate to where it started', () => {
    const g = new Game(5);
    g.seats = [null, null, null, null];
    g.kitchen = [];
    g.kitchen2 = [];
    const before = g.ring.slice();
    for (let i = 0; i < 12; i++) g.turn(-1);
    expect(g.ring).toEqual(before);
  });
});

describe('serving', () => {
  it('every otter eats a needed sushi in front of it at the same time, and gets a together bonus', () => {
    const g = blank();
    g.seats = [order(1, ['onigiri', 'maki']), order(2, ['salmon', 'salmon']), order(3, ['tamago', 'onigiri']), null];
    // seats at slots 2,5,8 — put plates one step before so a clockwise turn delivers them
    g.ring[1] = 'onigiri'; g.ring[4] = 'salmon'; g.ring[7] = 'maki';
    const ev = g.turn(1);
    const eats = ev.filter((e) => e.kind === 'eat');
    expect(eats.length).toBe(2); // otter 3 doesn't want maki
    expect(g.ring[8]).toBe('maki');
    expect(ev.some((e) => e.kind === 'together' && e.count === 2 && e.points === TOGETHER[2])).toBe(true);
    expect(g.score.eaten).toBe(2 * POINTS.eat);
  });
  it('an otter eats at most one plate per turn and only items still needed', () => {
    const g = blank();
    g.seats = [order(1, ['onigiri']), null, null, null];
    g.ring[1] = 'maki';
    g.turn(1);
    expect(g.ring[2]).toBe('maki');
    expect(g.seats[0]!.eaten).toEqual([false]);
  });
  it('a finished otter leaves, scores, and the next otter sits down', () => {
    const g = blank();
    g.seats = [order(1, ['onigiri', 'maki']), null, null, null];
    g.seats[0]!.eaten[1] = true;
    g.orderQueue = [order(9, ['salmon', 'tamago'])];
    g.ring[1] = 'onigiri';
    const ev = g.turn(1);
    expect(ev.some((e) => e.kind === 'done' && e.orderId === 1)).toBe(true);
    expect(ev.some((e) => e.kind === 'arrive' && e.order.id === 9)).toBe(true);
    expect(g.seats[0]!.id).toBe(9);
    expect(g.served).toBe(1);
    expect(g.score.orders).toBe(POINTS.order + 2 * POINTS.perItem);
  });
  it('the inlet refills only when its plate is empty, from the visible kitchen queue', () => {
    const g = blank();
    g.seats = [null, null, null, null];
    g.kitchen = ['salmon', 'onigiri'];
    g.ring[11] = 'maki'; // moves onto the inlet (slot 0)
    let ev = g.turn(1);
    expect(ev.some((e) => e.kind === 'refill')).toBe(false);
    expect(g.ring[0]).toBe('maki');
    ev = g.turn(1);
    expect(ev.some((e) => e.kind === 'refill' && e.sushi === 'salmon')).toBe(true);
    expect(g.ring[0]).toBe('salmon');
    expect(g.kitchen).toEqual(['onigiri']);
  });
});

describe('patience', () => {
  it('an otter that waits too long leaves and the next one arrives; a bite buys more time', () => {
    const g = blank();
    const o = order(1, ['onigiri', 'onigiri']); o.patience = 2;
    g.seats = [o, null, null, null];
    g.orderQueue = [order(7, ['maki', 'maki'])];
    g.ring[1] = 'onigiri';
    g.turn(1); // eats: patience 2 + 2 - 1 = 3
    expect(g.seats[0]!.patience).toBe(3);
    g.turn(1); g.turn(1);
    const ev = g.turn(1);
    expect(ev.some((e) => e.kind === 'leave' && e.orderId === 1)).toBe(true);
    expect(g.seats[0]!.id).toBe(7);
    expect(g.missed).toBe(1);
  });
});

describe('round end', () => {
  it('ends when the turn budget runs out or every otter has been and gone', () => {
    const g = new Game(3);
    let n = 0;
    while (!g.over) { g.turn(1); n++; }
    expect(n).toBeLessThanOrEqual(DEFAULT_CONFIG.turns);
    expect(g.turnsLeft === 0 || g.served === DEFAULT_CONFIG.targetOrders).toBe(true);
    expect(g.turn(1)).toEqual([]);
  });
  it('serving every order early ends the round with a bonus for unused turns', () => {
    const g = blank();
    g.served = DEFAULT_CONFIG.targetOrders - 1;
    g.missed = 0;
    g.orderQueue = [];
    g.seats = [order(1, ['onigiri']), null, null, null];
    g.ring[1] = 'onigiri';
    const ev = g.turn(1);
    expect(g.over && g.allServed).toBe(true);
    expect(ev.some((e) => e.kind === 'end' && e.bonus === (DEFAULT_CONFIG.turns - 1) * POINTS.unusedTurn)).toBe(true);
  });
  it('same seed replays identically', () => {
    const a = playOut(42, 'random'), b = playOut(42, 'random');
    expect(a).toEqual(b);
  });
});

describe('balance', () => {
  it('lookahead beats greedy beats random, and both directions get used by good play', () => {
    const sum = { random: 0, greedy: 0, lookahead: 0, clockwise: 0 } as Record<string, number>;
    let cw = 0, ccw = 0;
    for (let s = 1; s <= 30; s++) {
      for (const k of Object.keys(sum)) { const r = playOut(s, k as 'random'); sum[k] += r.score; if (k === 'lookahead') { cw += r.cw; ccw += r.ccw; } }
    }
    expect(sum.greedy).toBeGreaterThan(sum.random);
    expect(sum.lookahead).toBeGreaterThan(sum.greedy);
    expect(sum.lookahead).toBeGreaterThan(sum.clockwise); // planning both ways beats spinning one way (≈+8% over 60 seeds)
    expect(Math.min(cw, ccw) / (cw + ccw)).toBeGreaterThan(0.25);
  }, 300000);
});
