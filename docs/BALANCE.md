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

## v4: endless shift, ends after 10 hungry otters (current)
Playtest: the round should end on otters who didn't get their sushi. There is no turn limit and no target any more. Orders and kitchen supply are generated endlessly; the shop closes when `maxMissed = 10` otters have left hungry. Starting patience is 8 and drops by 1 every 8 otters served (minimum 4).
Bug fixed at the same time: an otter who sat down with a wanted plate already in front of it never ate it (eating only happened right after the belt moved). Newly seated otters now take that plate straight away.

16 seeds per strategy:

| Strategy | Mean score | Served | Turns [min / median / max] |
|---|---:|---:|---|
| random | 1078 | 8.1 | 39.6 [32 / 39 / 51] |
| clockwise | 3134 | 25.3 | 57.9 [52 / 58 / 63] |
| greedy | 2091 | 17.4 | 47.6 [41 / 48 / 59] |
| lookahead | 3813 | 28.8 | 60.4 [50 / 62 / 67] |

Planning (lookahead) serves about 3.5× as many otters as random play and scores about 22% more than spinning one way.

### v4.1 view fixes
- Belt desync (the "otter ate sushi that isn't in its bubble" report): with two kitchens, the view redrew both kitchen queues after the first refill, so the second kitchen slid its *next* plate onto the belt. The belt on screen then disagreed with the rules. Kitchens are now redrawn once after all refills. A safety net rebuilds any mismatched plate, and the smoke test checks the belt against the rules after every turn and requires zero repairs.
- Bubbles follow the animation: a finishing otter's bubble no longer switches to the next otter's order while it is still eating.
- Happier otters: closed ^ ^ eyes, rosy cheeks, a head wiggle and hearts on every bite. A finished otter gets a round full tummy, leans back, pats it, and its bubble says "So full!".

## v5: new seating (current)
Playtest: otters sitting right next to a kitchen felt odd, plates overlapped, and it was unclear which belt spot belonged to which otter. Seats moved from slots 2/5/8/11 to 2/4/8/10, so every otter is two slots from a kitchen and the layout is symmetric. The belt radius grew from 3.6 to 4.2 and plates shrank to 88% of their size. Each otter has its own colour on its cushion, a placemat with an arrow, a ring around its belt spot, and its bubble border.
A property test (300 random rounds) confirms that no otter ever leaves a wanted plate in front of it, so the "didn't eat" reports were about which spot looked like the otter's. The rings now show this.
The new spacing is a little harder, so starting patience went from 8 to 9.

| Strategy | Mean score | Served | Turns [min / median / max] |
|---|---:|---:|---|
| random | 818 | 5.6 | 40.1 [31 / 41 / 49] |
| clockwise | 3532 | 28.4 | 64.7 [56 / 65 / 79] |
| greedy | 2677 | 22.1 | 59.3 [47 / 58 / 78] |
| lookahead | 4198 | 32.3 | 71.1 [56 / 72 / 84] |
