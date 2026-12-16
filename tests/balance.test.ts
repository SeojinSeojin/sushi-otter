/** Opt-in balance report: BALANCE=1 npx vitest run tests/balance.test.ts --silent=false
 *  VARIANTS='{"rampEvery":6};{"patience":7}' to compare configs. */
import { it } from 'vitest';
import { playOut } from '../src/game/bots';
import { DEFAULT_CONFIG, type Config } from '../src/game/rules';
const env = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {};
it.skipIf(!env.BALANCE)('balance report', () => {
  const cfgs: Partial<Config>[] = [{}, ...(env.VARIANTS ?? '').split(';').filter(Boolean).map((v) => JSON.parse(v))];
  for (const v of cfgs) {
    const cfg = { ...DEFAULT_CONFIG, ...v };
    console.log('config', JSON.stringify(v));
    for (const strat of ['random', 'clockwise', 'greedy', 'lookahead'] as const) {
      const rs: ReturnType<typeof playOut>[] = [];
      for (let s = 101; s <= 116; s++) rs.push(playOut(s, strat, cfg));
      const t = rs.map((r) => r.turns).sort((a, b) => a - b);
      const mean = (f: (r: (typeof rs)[number]) => number) => (rs.reduce((a, r) => a + f(r), 0) / rs.length).toFixed(1);
      console.log(`${strat.padEnd(9)} score ${mean((r) => r.score)} served ${mean((r) => r.served)} turns ${mean((r) => r.turns)} [min ${t[0]} med ${t[8]} max ${t[15]}]`);
    }
  }
}, 1800000);
