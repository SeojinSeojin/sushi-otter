# Status — Sushi Otter

**State: VERIFIED** (automated gate). Human playtesting not done.

| Gate item | Result | Evidence |
|---|---|---|
| `npm ci` / lockfile | PASS | `package-lock.json` |
| `npm test` | PASS: 11 tests (+2 opt-in reports) | `tests/rules.test.ts` covers circular indexing, simultaneous serving, the together bonus, one bite per turn, order completion and arrival, inlet refill, patience/leave, budget end, early all-served bonus, determinism, and strategy ordering |
| `npm run build` | PASS | `dist/` |
| `npm run smoke` | PASS on desktop (keys + buttons) and 390×844 touch (swipe + buttons) | `docs/screenshots/` |
| Full scoring run | A whole 40-turn round played through real button clicks; the result card matches the state and best is stored | `*-05-result.png` |
| Retry | "Same round" restarts seed 777 at zero; restart button | smoke checks |
| Errors | no console, page or request errors | smoke report |
| Balance | 4 strategies × 20 seeds | `docs/BALANCE.md` |

Known issues / unverified:
- The planner beats always-clockwise by only ~8% on average (it wins 41 of 60 rounds), so spinning one way is a viable if weaker strategy.
- On tall phones there is empty space above the counter.
- Fun and session length with real players are unverified; only Chromium emulation was tested.
