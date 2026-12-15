# Balance notes

Bots are in `src/game/bots.ts`:
- **random**: picks a direction at random.
- **clockwise**: always turns the same way.
- **greedy**: picks the direction that feeds the most otters this turn.
- **lookahead**: depth-5 search over both directions, scoring points plus "wanted plates close to the otters who want them".

## Iterations
1. **v0** (no patience, 15 per extra otter eating together): always-clockwise served 11.9/12 and fully cleared 14 of 15 rounds. That matched or beat the planner, so the direction choice was meaningless. Uneven seat spacing and tighter budgets didn't change this.
2. **v1**: escalating together bonus (30/90/200). The planner beat spinning by about 7%.
3. **v2 (current)**: turn-based patience, 8 to start and +2 per bite, plus 8 spare otters so seats stay busy. Now the short way round matters.

## Current results (seeds 101–120)
| Strategy | Mean score | Served /12 | Rounds fully served | cw:ccw turns |
|---|---|---|---|---|
| random | 595 | 4.4 | 0/20 | 404:396 |
| clockwise | 1156 | 9.8 | 1/20 | 800:0 |
| greedy | 812 | 6.8 | 1/20 | 327:463 |
| lookahead | 1349 | 11.2 | 8/20 | 339:441 |

Over seeds 1–60 the planner averaged 1280 against 1187 for always-clockwise, a gain of about 8%, and won 41 of 60 rounds. Spinning one way stays a reasonable fallback. Planning with both directions is better, but not by a huge margin; a stronger human planner may do better than this bot. The unit test asserts lookahead > clockwise over 30 seeds.

**Limitations:** the bots are not humans. Turn count is fixed at 40, but human session length and fun are unverified.

## v3: two kitchens (after playtest feedback, current)
Playtest: "so difficult". A second kitchen hatch at slot 6, opposite the first, feeds its own visible queue; the supply is dealt alternately to the two kitchens.

| Strategy | Mean score | Served /12 | Rounds fully served |
|---|---|---|---|
| random | 954 | 6.8 | 0/20 |
| clockwise | 1622 | 12.3 | 20/20 |
| greedy | 1430 | 11.6 | 13/20 |
| lookahead | 1796 | 12.7 | 20/20 |

Serving everyone is now achievable. Score is where planning shows: the lookahead scores about 11% more than spinning one way, mostly from "together" bonuses and unused-turn bonuses.
