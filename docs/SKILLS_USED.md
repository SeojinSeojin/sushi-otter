# Skills used

All skills were copied unmodified from upstream into the batch-level project folder `~/game-batch/.claude/skills/` (project-local, not global) and pinned to the upstream commit cloned on 2026-12-16. No third-party install scripts or hooks were run.

| Skill | Source (commit) | Used for | Evidence |
|---|---|---|---|
| `puzzle` | gamedev-skills/awesome-gamedev-agent-skills (b673603) | Rules as plain data with a pure `turn(dir) → TurnEvent[]` (rotate, simultaneous eat, together, done/leave, arrive, refill, end). The view only animates events and input is locked while it plays. A deterministic `clone()` enables search. | `src/game/rules.ts`, `tests/rules.test.ts` |
| `procedural-gen` | same | The seeded order queue and kitchen supply are built from upcoming demand, shuffled in windows of 6, with ~12% decoys, so every plate is eventually wanted. `?seed=`; the seed is shown on the result card. | `Game` constructor |
| `game-feel` | same | Belt slide with an ease-in-out, plates arc into the otters' paws, crumbs burst, a chomp bob, a toast and chime for eating together, a star burst and spin for a full otter, a droop for leaving hungry, and patience dots that wobble when low. Reduced motion is supported. | `src/main.ts` `play()` |
| `web-game-playtest` | same | The before → input → after route with real pointer/touch input, captures, and console/page/request error capture. Our `scripts/smoke.mjs` is a project-specific adaptation of its runner workflow (the bundled `playtest.mjs` was reviewed; we use the same Playwright approach with a game hook). | `scripts/play.mjs`, `artifacts/smoke-report.json`, `docs/screenshots/` |
| `test-playable-web-games` | MengTo/Skills (f83641b) | Deterministic fixture (seed 777, read-only `?test` hook with `suggest()`). The route plays a full round, checks the result card against the hook, the local best, same-seed retry and restart. | `scripts/play.mjs` |
| `build-mobile-threejs-games` | MengTo/Skills (f83641b) | Two large direction buttons with previews, swipe as an alternative, bubbles scaled for 390 px, a bottom safe-area inset. | `docs/screenshots/mobile-*.png` |
| `build-game-audio-feedback` | MengTo/Skills (f83641b) | A distinct cue per event (select, belt move, bite, together, full, leave, refill, round end). Audio unlocks on first gesture; persistent mute. | `src/engine/audio.ts` |
| `threejs-qa-release` | majidmanzarpour/threejs-game-skills (def2d5b) | Release pass: relative base path, debug hook gated behind `?test`, production preview tested on two viewports. The canvas-inspector script was not run (our smoke screenshots cover non-blank rendering). | `vite.config.ts`, `src/engine/loop.ts` |
| `balance-check` | Donchitos/Claude-Code-Game-Studios (abc0de7) | Four bots across seeds exposed that always-clockwise dominated v0. This drove the patience and together-bonus redesign. | `docs/BALANCE.md`, `tests/variants.test.ts` |

Reviewed but not used: openai/skills (deprecated repo, no `develop-web-game` skill), xikhar/papercraft (paper style didn't fit), threejs-game-director's scaffold script (we used our own smaller starter).
