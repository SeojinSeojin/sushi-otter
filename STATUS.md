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

## v4 (after playtest)
- Endless shift: no turn limit; the shop closes when 10 otters have left hungry (HUD: Served, Hungry n/10). Patience ramps down as more otters are served.
- Bug fix: an otter seated facing a plate it wanted never ate it; now it eats immediately.
- Two kitchens (v3). Tests: 13 pass; smoke covers careful play then spinning until 10 hungry.

## v5 (after playtest)
- Seats at slots 2/4/8/10 (none beside a kitchen); bigger belt and smaller plates (no overlap); colour-coded spot rings, placemats, cushions and bubbles; starting patience 9.
- Happier otters on every bite (^ ^ eyes, open smile, cheering paws, hearts, 'Yum!'), and a round full tummy with a 'So full!' bubble when an order is done.
- Property test: no otter ever leaves a wanted plate on its spot.
