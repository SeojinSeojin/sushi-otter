/** Strategies for balance checks: random, greedy (best immediate serving), lookahead search. */
import { Rng } from '../engine/rng';
import { Game } from './rules';

export function lookahead(g: Game, depth: number): 1 | -1 {
  let best: 1 | -1 = 1, bestV = -Infinity;
  for (const d of [1, -1] as const) {
    const v = search(g, d, depth);
    if (v > bestV) { bestV = v; best = d; }
  }
  return best;
}
/** Heuristic value: score so far plus how close wanted plates are to the otters wanting them. */
export function potential(g: Game): number {
  const n = g.cfg.ring;
  let v = 0;
  g.cfg.seats.forEach((slot, seat) => {
    const o = g.seats[seat];
    if (!o) return;
    for (let i = 0; i < n; i++) {
      const s = g.ring[i];
      if (!s || Game.needs(o, s) < 0) continue;
      const d = Math.min(Game.wrap(slot - i, n), Game.wrap(i - slot, n));
      v += (4 + 8 / Math.max(1, o.patience)) / (1 + d);
    }
  });
  return v;
}
function search(g: Game, d: 1 | -1, depth: number): number {
  const c = g.clone();
  c.turn(d);
  if (depth <= 1 || c.over) return c.score.total + c.served * 5 - c.missed * 80 - (c.over ? 5000 : 0) + (c.over ? 0 : potential(c));
  return Math.max(search(c, 1, depth - 1), search(c, -1, depth - 1));
}

export function playOut(seed: number, strategy: 'random' | 'greedy' | 'clockwise' | 'lookahead', cfg?: import('./rules').Config) {
  const g = new Game(seed, cfg);
  const rng = new Rng(seed ^ 0x5eed);
  let cw = 0, ccw = 0;
  while (!g.over && g.turns < 1000) {
    let d: 1 | -1;
    if (strategy === 'random') d = rng.float() < 0.5 ? 1 : -1;
    else if (strategy === 'clockwise') d = 1;
    else if (strategy === 'greedy') { const a = g.preview(1), b = g.preview(-1); d = a === b ? (rng.float() < 0.5 ? 1 : -1) : a > b ? 1 : -1; }
    else d = lookahead(g, 5);
    if (d === 1) cw++; else ccw++;
    g.turn(d);
  }
  return { seed, strategy, score: g.score.total, served: g.served, missed: g.missed, turns: g.turns, cw, ccw };
}
