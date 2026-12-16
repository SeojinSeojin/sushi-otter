import { describe, expect, it } from 'vitest';
import { Game } from '../src/game/rules';
import { Rng } from '../src/engine/rng';

describe('no otter ever ignores a wanted plate in front of it', () => {
  it('holds after every turn of many random rounds', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const g = new Game(seed);
      const rng = new Rng(seed * 7 + 1);
      while (!g.over && g.turns < 400) {
        g.turn(rng.float() < 0.5 ? 1 : -1);
        g.cfg.seats.forEach((slot, seat) => {
          const o = g.seats[seat], s = g.ring[slot];
          if (o && s && Game.needs(o, s) >= 0) throw new Error(`seed ${seed} turn ${g.turns}: seat ${seat} wants ${s} in front: ${JSON.stringify(o)}`);
        });
      }
    }
    expect(true).toBe(true);
  });
});
