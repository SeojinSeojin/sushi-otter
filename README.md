# Sushi Otter

<!-- play -->
**▶ Play in your browser: [https://seojinseojin.github.io/sushi-otter/](https://seojinseojin.github.io/sushi-otter/)** (desktop or phone)

<p>
  <img src="docs/screenshots/desktop-03-midround.png" alt="Desktop gameplay" width="620">
  <img src="docs/screenshots/mobile-04-later.png" alt="Phone gameplay" width="200">
</p>


A cozy turn-based puzzle at a conveyor-belt sushi bar. Turn the belt one step left or right. After each turn, every otter grabs a plate it ordered if that plate has stopped on its spot (the ring in the otter's colour). Feed several otters on the same turn for a big bonus.

**Rule in one sentence:** turn the belt so the plates each otter ordered stop in front of it. Serve as many otters as you can; the shop closes when 10 otters have left hungry.

## How it plays
- The belt has 12 plate spots and 4 seats. Each otter orders 2–3 pieces from four kinds of sushi: salmon, tamago, maki and onigiri. Each kind has its own shape, its own plate-rim colour and its own icon.
- Each turn: the belt moves one step, every otter facing a plate it still needs eats it (all at once), and each of the two kitchens (back and front) puts its next plate (visible on the hatch) onto its spot if it is empty. An otter who sits down facing a plate it wants eats it right away.
- Points: 10 per bite. A finished order earns 30 plus 10 per piece. Eating together earns 30 / 90 / 200 for 2 / 3 / 4 otters on the same turn.
- Patience dots: each turn an otter waits costs one dot, and each bite adds two. An otter whose dots run out leaves hungry and the next otter sits down. Otters arrive with less patience as more are served. The shop closes after 10 hungry otters. Nothing ticks in real time, so take as long as you like per turn.
- The direction buttons preview how many otters would eat right now.

## Controls
- **Mouse / touch:** Left / Right buttons, or swipe left/right on the scene.
- **Keyboard:** ← / A, → / D. R starts a new round.
- **Toolbar:** help, reduced motion, sound, restart.

## Run, build, test
Node ≥ 20.19 (developed on Node 22).
```bash
npm ci
npm run dev       # http://127.0.0.1:5306
npm test          # rules + balance guard (vitest)
npm run build     # static site in dist/
npm run smoke     # serves dist on :4306 and plays a full round in Chromium (desktop mouse + phone touch)
BALANCE=1 npx vitest run tests/balance.test.ts    # strategy report
```
`?seed=123` fixes the round.

## Deploy
`dist/` is a relative-path static site. `.github/workflows/deploy.yml` deploys to GitHub Pages when you run it by hand, after Pages is enabled with "GitHub Actions" as the source. Live at https://seojinseojin.github.io/sushi-otter/.

## Credits
All 3D art (otters, sushi, belt, kitchen) is procedural and lives in `src/game/`. Sounds are synthesised; the audio engine is adapted from the author's Autumn Pantry. Font: Fredoka (OFL). Code: MIT.
