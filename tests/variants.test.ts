import { it } from 'vitest';
import { playOut } from '../src/game/bots';
import { DEFAULT_CONFIG } from '../src/game/rules';
const env = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {};
it.skipIf(!env.VARIANTS)('variants', () => {
  const variants = [
    { name: 'p7+2', cfg: { ...DEFAULT_CONFIG } },
    { name: 'p8+2', cfg: { ...DEFAULT_CONFIG, patience: 8 } },
    { name: 'p9+2', cfg: { ...DEFAULT_CONFIG, patience: 9 } },
    { name: 'p9+3', cfg: { ...DEFAULT_CONFIG, patience: 9, patiencePerBite: 3 } },
  ];
  for (const v of variants) {
    const line: string[] = [];
    for (const strat of ['random', 'clockwise', 'greedy', 'lookahead'] as const) {
      let score = 0, served = 0, all = 0, cw = 0, ccw = 0;
      for (let s = 101; s <= 115; s++) { const r = playOut(s, strat, v.cfg); score += r.score; served += r.served; all += r.allServed ? 1 : 0; cw += r.cw; ccw += r.ccw; }
      line.push(`${strat} ${(score / 15).toFixed(0)}/${(served / 15).toFixed(1)}/${all}${strat === 'lookahead' ? ` cw%${(100 * cw / (cw + ccw)).toFixed(0)}` : ''}`);
    }
    console.log(`${v.name}: ${line.join(' | ')}`);
  }
}, 900000);
