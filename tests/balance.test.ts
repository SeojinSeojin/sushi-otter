/** Opt-in balance report: BALANCE=1 npx vitest run tests/balance.test.ts */
import { it } from 'vitest';
import { playOut } from '../src/game/bots';
const env = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {};
it.skipIf(!env.BALANCE)('balance report', () => {
  for (const strat of ['random', 'clockwise', 'greedy', 'lookahead'] as const) {
    let score = 0, served = 0, all = 0, cw = 0, ccw = 0;
    for (let s = 101; s <= 120; s++) { const r = playOut(s, strat); score += r.score; served += r.served; all += r.allServed ? 1 : 0; cw += r.cw; ccw += r.ccw; }
    console.log(`${strat}: mean score ${(score / 20).toFixed(0)}, mean served ${(served / 20).toFixed(1)}/12, all served ${all}/20, cw:ccw ${cw}:${ccw}`);
  }
}, 600000);
