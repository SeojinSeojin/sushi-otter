import '@fontsource/fredoka/400.css';
import '@fontsource/fredoka/600.css';
import './engine/styles.css';
import './game/game.css';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { Stage } from './engine/stage';
import { Shell } from './engine/ui';
import { Tweens, ease } from './engine/tween';
import { Particles } from './engine/particles';
import { runLoop, exposeTestHook, urlSeed } from './engine/loop';
import { randomSeed } from './engine/rng';
import { audio } from './engine/audio';
import { Game, DEFAULT_CONFIG, SUSHI, type Order, type TurnEvent } from './game/rules';
import { buildPlate, ICONS, SUSHI_INFO } from './game/sushiArt';
import { lookahead } from './game/bots';
import { buildOtter, setHappy, type Otter } from './game/otter';

const CFG = DEFAULT_CONFIG;
const N = CFG.ring;
const R = 4.2;
/** Each otter's colour: cushion, placemat, belt-spot frame and bubble border. */
const SEAT_COLORS = ['#e9849a', '#6fa8dc', '#7cc07a', '#e9b44c'];
const STEP = (Math.PI * 2) / N;

// ------------------------------------------------------------------ shell & stage
const shell = new Shell({ title: 'Sushi Otter', ns: 'sushi-otter' });
shell.stat('score', 'Score', 0);
shell.stat('served', 'Served', 0);
shell.stat('hungry', 'Hungry', `0/${CFG.maxMissed}`);
shell.stat('best', 'Best', shell.store.get('best', 0));

const dirs = document.createElement('div');
dirs.className = 'dirs';
dirs.innerHTML = `
  <button class="btn" id="btn-ccw" aria-label="Turn the belt counter-clockwise (Left arrow / A)"><span class="row"><svg viewBox="0 0 24 24"><path d="M5 12a7 7 0 1 0 2.1-5" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M4 3.5v5h5" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>Left</span><small id="pv-ccw"></small></button>
  <button class="btn" id="btn-cw" aria-label="Turn the belt clockwise (Right arrow / D)"><span class="row">Right<svg viewBox="0 0 24 24"><path d="M19 12a7 7 0 1 1-2.1-5" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M20 3.5v5h-5" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></span><small id="pv-cw"></small></button>`;
shell.root.appendChild(dirs);
const bubbleLayer = document.createElement('div');
bubbleLayer.className = 'bubbles';
shell.root.insertBefore(bubbleLayer, shell.root.firstChild);
const popLayer = document.createElement('div');
popLayer.className = 'pops';
shell.root.appendChild(popLayer);
const kitchenLabel = document.createElement('div');
kitchenLabel.className = 'kitchen-label';
kitchenLabel.textContent = 'Kitchen · next';
bubbleLayer.appendChild(kitchenLabel);
const kitchenLabel2 = document.createElement('div');
kitchenLabel2.className = 'kitchen-label';
kitchenLabel2.textContent = 'Kitchen 2 · next';
bubbleLayer.appendChild(kitchenLabel2);

const stage = new Stage(document.getElementById('app')!, { background: '#f1e3d3', pitch: 52, sunIntensity: 2.0, hemiIntensity: 1.6, shadowSize: 10 });
const insetsFor = () => { stage.insets.bottom = 128; stage.insets.left = stage.insets.right = 16; };
insetsFor();
stage.onResize(() => insetsFor());
// leave room above the top otters for their order bubbles
stage.setFocus(new THREE.Box3(new THREE.Vector3(-7.0, 0, -7.6), new THREE.Vector3(7.0, 2.6, 7.4)));
const tweens = new Tweens();
const fx = new Particles(stage.scene);
const applyMotion = (r: boolean) => { tweens.reduced = r; fx.reduced = r; };
applyMotion(shell.reducedMotion);
shell.onMotionChange = applyMotion;

// ------------------------------------------------------------------ static scene
const slotPos = (i: number, r = R) => new THREE.Vector3(Math.sin(i * STEP) * r, 0, -Math.cos(i * STEP) * r);
const mat = (c: string, r = 0.85) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), mat('#e9d7c1', 1));
floor.rotation.x = -Math.PI / 2; floor.position.y = -0.6; floor.receiveShadow = true;
stage.scene.add(floor);
const counter = new THREE.Mesh(new THREE.CylinderGeometry(7.9, 8.0, 0.5, 64), mat('#c99a6b'));
counter.position.y = -0.25; counter.receiveShadow = true;
stage.scene.add(counter);
const counterTop = new THREE.Mesh(new THREE.TorusGeometry(7.9, 0.12, 8, 64), mat('#b07f50'));
counterTop.rotation.x = Math.PI / 2; counterTop.position.y = 0;
stage.scene.add(counterTop);
// belt
const belt = new THREE.Mesh(new THREE.RingGeometry(R - 0.78, R + 0.78, 72), mat('#7b8794', 0.7));
belt.rotation.x = -Math.PI / 2; belt.position.y = 0.04; belt.receiveShadow = true;
stage.scene.add(belt);
for (const rr of [R - 0.8, R + 0.8]) {
  const rail = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.07, 8, 72), mat('#d8dde2', 0.4));
  rail.rotation.x = Math.PI / 2; rail.position.y = 0.1;
  stage.scene.add(rail);
}
const beltGroup = new THREE.Group();
stage.scene.add(beltGroup);
for (let i = 0; i < N; i++) {
  const seam = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.01, 1.5), mat('#66717d'));
  seam.position.copy(slotPos(i + 0.5)).setY(0.05);
  seam.rotation.y = -(i + 0.5) * STEP;
  beltGroup.add(seam);
}
// centre island: tea pot, soy dish, a little lantern
const island = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.85, R - 0.8, 0.22, 48), mat('#d8b48a'));
island.position.y = 0.06; island.receiveShadow = true;
stage.scene.add(island);
const pot = new THREE.Group();
const potBody = new THREE.Mesh(new THREE.SphereGeometry(0.55, 18, 14), mat('#5e8a7c', 0.6));
potBody.scale.y = 0.8; potBody.position.y = 0.6; potBody.castShadow = true;
const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 0.12, 14), mat('#4d7468', 0.6)); lid.position.y = 1.05;
const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 0.5, 8), mat('#5e8a7c', 0.6)); spout.position.set(0.55, 0.65, 0); spout.rotation.z = -0.9;
const handle = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.04, 6, 16, Math.PI), mat('#a2784f')); handle.position.y = 1.0; handle.rotation.y = Math.PI / 2;
pot.add(potBody, lid, spout, handle);
pot.position.set(-0.7, 0, 0.3);
stage.scene.add(pot);
for (const [x, z] of [[0.8, -0.4], [0.9, 0.7]] as [number, number][]) {
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.17, 0.3, 14), mat('#f4efe6', 0.5));
  cup.position.set(x, 0.32, z); cup.castShadow = true;
  stage.scene.add(cup);
}
// kitchen hatch behind the inlet with a noren curtain
const kitchen = new THREE.Group();
const hatch = new THREE.Mesh(new RoundedBoxGeometry(4.6, 0.5, 1.5, 2, 0.15), mat('#a8794c'));
hatch.position.y = 0.05; hatch.castShadow = true; hatch.receiveShadow = true;
kitchen.add(hatch);
const noren = new THREE.Group();
['#2f4a6a', '#2f4a6a', '#2f4a6a'].forEach((c, i) => {
  const p = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.2, 0.05), mat(c, 0.95));
  p.position.set((i - 1) * 1.48, 1.05, -0.7); p.castShadow = true;
  noren.add(p);
});
const dot = new THREE.Mesh(new THREE.CircleGeometry(0.26, 20), mat('#f4ead8'));
dot.position.set(0, 1.15, -0.67);
noren.add(dot);
kitchen.add(noren);
kitchen.position.set(0, 0, -(R + 2.05));
stage.scene.add(kitchen);
const kitchenSlots = [-1.45, 0, 1.45].map((x) => new THREE.Vector3(x, 0.3, -(R + 2.0)));
// second kitchen: a low counter at the front of the belt (no curtain, so it never hides the belt)
const kitchen2 = new THREE.Group();
const hatch2 = new THREE.Mesh(new RoundedBoxGeometry(3.5, 0.45, 1.25, 2, 0.15), mat('#a8794c'));
hatch2.position.y = 0.05; hatch2.castShadow = true; hatch2.receiveShadow = true;
kitchen2.add(hatch2);
const trim2 = new THREE.Mesh(new RoundedBoxGeometry(3.6, 0.12, 0.18, 2, 0.05), mat('#2f4a6a', 0.95));
trim2.position.set(0, 0.24, 0.62);
kitchen2.add(trim2);
kitchen2.position.set(0, 0, R + 1.95);
stage.scene.add(kitchen2);
const kitchenSlots2 = [-1.1, 0, 1.1].map((x) => new THREE.Vector3(x, 0.3, R + 1.9));

// seats: cushions + otters
const spotFrames: THREE.Mesh[] = [];
const seatPos = CFG.seats.map((s) => slotPos(s, R + 2.05));
CFG.seats.forEach((slot, i) => {
  const p = seatPos[i];
  const color = SEAT_COLORS[i];
  const cushion = new THREE.Mesh(new RoundedBoxGeometry(1.25, 0.2, 1.25, 3, 0.08), mat(color, 1));
  cushion.position.copy(p).setY(0.1); cushion.rotation.y = Math.atan2(p.x, p.z);
  cushion.receiveShadow = true; cushion.castShadow = true;
  stage.scene.add(cushion);
  // this otter's spot on the belt: a coloured frame around the slot (it stays put while the belt turns)
  const frame = new THREE.Mesh(new THREE.RingGeometry(0.66, 0.8, 40), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95 }));
  frame.rotation.x = -Math.PI / 2;
  frame.position.copy(slotPos(slot)).setY(0.055);
  stage.scene.add(frame);
  spotFrames.push(frame);
  // a placemat with chopsticks on the counter, joining the otter to its spot
  const mid = slotPos(slot, R + 1.05);
  const matMesh = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.05, 0.5, 2, 0.04), mat(color, 0.9));
  matMesh.position.copy(mid).setY(0.03); matMesh.rotation.y = -slot * STEP;
  matMesh.receiveShadow = true;
  stage.scene.add(matMesh);
  const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.3, 3), mat('#fffaf0', 0.8));
  arrow.rotation.set(Math.PI / 2, 0, 0); // point along -z, then turn toward the belt centre
  const holder = new THREE.Group(); holder.add(arrow);
  holder.position.copy(mid).setY(0.1); holder.rotation.y = Math.PI - slot * STEP;
  arrow.scale.set(1, 1, 0.35);
  stage.scene.add(holder);
});

// ------------------------------------------------------------------ otters
const otterFur = ['#8a5a3c', '#a06b45', '#7a5240', '#94603f'];
const otterSlots: { root: THREE.Group; model: THREE.Object3D | null; otter: Otter; bob: number; mood: number; scale: number; joy: number; full: number }[] = seatPos.map((p, i) => {
  const root = new THREE.Group();
  root.position.copy(p).setY(0.2);
  root.rotation.y = -Math.sign(p.x) * 0.7; // face the viewer, turned toward its spot on the belt
  stage.scene.add(root);
  const otter = buildOtter(otterFur[i]);
  otter.root.scale.setScalar(1.4);
  const model = new THREE.Group();
  model.add(otter.root);
  root.add(model);
  return { root, model, otter, bob: 0, mood: 0, scale: 1, joy: 0, full: 0 };
});

// ------------------------------------------------------------------ game & views
let game: Game;
let busy = false;
let plates: (THREE.Group | null)[] = [];
let kitchenPlates: THREE.Group[] = [];
let kitchenPlates2: THREE.Group[] = [];
let seedForRetry = 0;
/** How often the safety net had to repair the belt view (the smoke test requires 0). */
let beltFixes = 0;
const bubbles: HTMLDivElement[] = [];
for (let i = 0; i < CFG.seats.length; i++) {
  const b = document.createElement('div');
  b.className = 'bubble';
  b.id = `bubble-${i}`;
  b.style.setProperty('--seat', SEAT_COLORS[i]);
  bubbleLayer.appendChild(b);
  bubbles.push(b);
}

/** What each bubble shows: follows the animation, not the already-finished turn. */
let shown: (Order | null)[] = [];
const copyOrder = (o: Order | null): Order | null => o && { ...o, items: o.items.slice(), eaten: o.eaten.slice() };
function syncShown(): void { shown = game.seats.map(copyOrder); }

function renderBubble(seat: number): void {
  const o: Order | null = shown[seat] ?? null;
  const b = bubbles[seat];
  if (!o) { b.classList.add('gone'); b.innerHTML = ''; return; }
  b.classList.remove('gone');
  const p = Math.max(0, o.patience);
  b.classList.toggle('hurry', p <= 2 && !game.over);
  b.innerHTML = `<div class="items">${o.items.map((it, i) => `<div class="it${o.eaten[i] ? ' done' : ''}" title="${SUSHI_INFO[it].name}">${ICONS[it]}</div>`).join('')}</div>
    <div class="pat" aria-label="patience ${p}">${Array.from({ length: Math.max(CFG.patience, p) }, (_, i) => `<i class="${i < p ? 'on' : ''}"></i>`).join('')}</div>`;
}

function placePlates(): void {
  plates.forEach((p, i) => { if (p) { p.position.copy(slotPos(i)).setY(0.06); p.rotation.y = 0; } });
}

function renderKitchen(): void {
  kitchenPlates.forEach((p) => stage.scene.remove(p));
  kitchenPlates2.forEach((p) => stage.scene.remove(p));
  const make = (q: typeof game.kitchen, slots: THREE.Vector3[]) => q.slice(0, 3).map((t, i) => {
    const p = buildPlate(t);
    p.position.copy(slots[i]);
    stage.scene.add(p);
    return p;
  });
  kitchenPlates = make(game.kitchen, kitchenSlots);
  kitchenPlates2 = make(game.kitchen2, kitchenSlots2);
}

function newGame(seed = urlSeed() ?? randomSeed()): void {
  seedForRetry = seed;
  game = new Game(seed);
  busy = false;
  plates.forEach((p) => p && beltGroup.remove(p));
  plates = game.ring.map((t, i) => {
    if (!t) return null;
    const p = buildPlate(t);
    p.position.copy(slotPos(i)).setY(0.06);
    beltGroup.add(p);
    return p;
  });
  renderKitchen();
  syncShown();
  otterSlots.forEach((o, i) => { o.mood = 0; o.joy = 0; o.full = 0; o.scale = game.seats[i] ? 1 : 0; o.model?.scale.setScalar(o.scale); });
  for (let i = 0; i < bubbles.length; i++) renderBubble(i);
  updateHud();
}

function updateHud(): void {
  shell.stat('score', 'Score', game.score.total);
  shell.stat('served', 'Served', game.served);
  shell.stat('hungry', 'Hungry', `${game.missed}/${CFG.maxMissed}`);
  document.getElementById('stat-hungry')?.classList.toggle('danger', game.missed >= CFG.maxMissed - 2);
  const cw = game.preview(1), ccw = game.preview(-1);
  const label = (n: number) => (n > 0 ? `${n} bite${n > 1 ? 's' : ''}` : '');
  const pc = document.getElementById('pv-cw')!, pa = document.getElementById('pv-ccw')!;
  pc.textContent = label(cw); pc.classList.toggle('good', cw > 0);
  pa.textContent = label(ccw); pa.classList.toggle('good', ccw > 0);
  shell.setHint(game.over ? '' : game.turns === 0 ? 'Turn the belt so otters can grab what they ordered. Feed several at once for a bonus!' : '');
}

const YUM = ['Yum! +10', 'Mmm! +10', 'Tasty! +10'];

function hearts(at: THREE.Vector3, n: number, small = false): void {
  for (let i = 0; i < n; i++) {
    const p = stage.toScreen(at.clone().setY(1.7));
    const el = document.createElement('div');
    el.className = small ? 'heart small' : 'heart'; el.textContent = '♥';
    el.style.left = `${p.x + (small ? Math.sign(at.x || 1) * (40 + i * 13) : (i - (n - 1) / 2) * 22)}px`; el.style.top = `${p.y}px`;
    el.style.animationDelay = `${i * 70}ms`;
    popLayer.appendChild(el);
    setTimeout(() => el.remove(), 1300 + i * 70);
  }
}

function pop(at: THREE.Vector3, text: string, big = false): void {
  const p = stage.toScreen(at);
  const el = document.createElement('div');
  el.className = big ? 'pop big' : 'pop'; el.textContent = text;
  el.style.left = `${p.x}px`; el.style.top = `${p.y}px`;
  popLayer.appendChild(el);
  setTimeout(() => el.remove(), 900);
}

async function doTurn(dir: 1 | -1): Promise<void> {
  if (busy || game.over || shell.modalOpen) return;
  busy = true;
  syncShown();
  const events = game.turn(dir);
  await play(events);
  syncShown();
  for (let i = 0; i < bubbles.length; i++) renderBubble(i);
  busy = false;
  updateHud();
  if (game.over) endGame();
}

async function play(events: TurnEvent[]): Promise<void> {
  await playRotate(events);
  await playRest(events);
}

async function playRotate(events: TurnEvent[]): Promise<void> {
  for (const e of events.filter((x) => x.kind === 'rotate')) {
    if (e.kind !== 'rotate') continue;
    audio.swish();
    await tweens.add(0.3, (k) => { beltGroup.rotation.y = -e.dir * STEP * k; }, { ease: ease.inOutSine });
    beltGroup.rotation.y = 0;
    const next: (THREE.Group | null)[] = new Array(N).fill(null);
    plates.forEach((p, i) => { next[((i + e.dir) % N + N) % N] = p; });
    plates = next;
    placePlates();
    audio.tap(0.7);
  }
  // simultaneous eating
  await eatPlates(events.filter((x) => x.kind === 'eat' && !x.late));
}

async function eatPlates(eats: TurnEvent[]): Promise<void> {
  await Promise.all(eats.map(async (e, idx) => {
    if (e.kind !== 'eat') return;
    const plate = plates[e.slot];
    plates[e.slot] = null;
    if (!plate) return;
    const o = otterSlots[e.seat];
    const from = plate.position.clone();
    const to = o.root.position.clone().add(new THREE.Vector3(0, 1.5, 0.3)).lerp(from, 0.2);
    beltGroup.remove(plate); stage.scene.add(plate);
    plate.position.copy(from);
    await tweens.add(0.32, (k) => {
      plate.position.lerpVectors(from, to, k);
      plate.position.y += Math.sin(k * Math.PI) * 0.8;
      plate.scale.setScalar(1 - 0.7 * k);
    }, { delay: idx * 0.04 });
    stage.scene.remove(plate);
    audio.pop(1 + e.seat * 0.12);
    o.bob = 1;
    fx.burst(to, { count: 6, colors: [SUSHI_INFO[e.sushi].rim, '#fff3c8'], speed: 1.4, up: 2, size: 0.1, life: 0.5 });
    pop(from.clone().setY(0.9), YUM[(e.seat + game.turns) % YUM.length]);
    const so = shown[e.seat];
    if (so) { const k = Game.needs(so, e.sushi); if (k >= 0) so.eaten[k] = true; }
    renderBubble(e.seat);
    o.joy = 1;
    o.bob = 1.6;
    hearts(o.root.position, 3, true);
    audio.chirp(1.3 + e.seat * 0.1, 2);
  }));
}

async function playRest(events: TurnEvent[]): Promise<void> {
  for (const e of events) {
    if (e.kind === 'together') {
      audio.chime(e.count + 2, e.count);
      shell.toast(`${e.count} otters at once! +${e.points}`);
      pop(new THREE.Vector3(0, 1.5, 0), `+${e.points}`, true);
    }
  }
  const leaving = events.filter((x) => x.kind === 'done' || x.kind === 'leave');
  if (leaving.length) {
    await Promise.all(leaving.map(async (e) => {
      if (e.kind !== 'done' && e.kind !== 'leave') return;
      const o = otterSlots[e.seat];
      if (e.kind === 'done') {
        audio.chime(5, 2); audio.chirp(1.2, 3);
        fx.burst(o.root.position.clone().setY(1.6), { count: 14, colors: ['#f7a6b5', '#ffd27a', '#fff'], speed: 2, up: 3.5, size: 0.14, shape: 'star', life: 0.9 });
        bubbles[e.seat].classList.remove('hurry');
        bubbles[e.seat].innerHTML = `<div class="full-msg">So full! <b>+${e.points}</b></div>`;
        hearts(o.root.position, 5);
        o.joy = 1;
        await tweens.add(0.45, (k) => { o.full = k; }, { ease: ease.outBack });
        await tweens.wait(tweens.reduced ? 0.1 : 0.7);
      } else {
        audio.invalid();
        shell.toast('An otter got tired of waiting');
        o.mood = 1;
        await tweens.wait(0.35);
      }
      await tweens.add(0.3, (k) => { o.scale = 1 - k; o.model?.scale.setScalar(o.scale); });
      o.mood = 0; o.full = 0; o.joy = 0;
      if (o.model) o.model.rotation.y = 0;
    }));
  }
  for (const e of events) {
    if (e.kind === 'arrive') {
      const o = otterSlots[e.seat];
      shown[e.seat] = { ...e.order, items: e.order.items.slice(), eaten: e.order.items.map(() => false) };
      renderBubble(e.seat);
      audio.chirp(1, 2);
      tweens.add(0.35, (k) => { o.scale = k; o.model?.scale.setScalar(k); }, { ease: ease.outBack });
    } else if (e.kind === 'done' || e.kind === 'leave') {
      if (!game.seats[e.seat]) { shown[e.seat] = null; renderBubble(e.seat); }
    }
  }
  const late = events.filter((x) => x.kind === 'eat' && x.late);
  if (late.length) { await tweens.wait(0.3); await eatPlates(late); }
  for (const e of events) {
    if (e.kind !== 'refill') continue;
    const p = (e.kitchen === 1 ? kitchenPlates2 : kitchenPlates).shift();
    if (!p) continue;
    const from = p.position.clone(), to = slotPos(e.slot).setY(0.06);
    await tweens.add(0.28, (k) => { p.position.lerpVectors(from, to, k); p.position.y += Math.sin(k * Math.PI) * 0.4; });
    stage.scene.remove(p);
    beltGroup.add(p);
    plates[e.slot] = p;
    p.position.copy(to);
    audio.tap(1.1);
  }
  renderKitchen();
  // safety net: the belt on screen must always match the rules
  game.ring.forEach((t, i) => {
    if (((plates[i]?.userData.type as string | undefined) ?? null) === t) return;
    beltFixes++;
    if (plates[i]) beltGroup.remove(plates[i]!);
    plates[i] = t ? buildPlate(t) : null;
    if (plates[i]) { plates[i]!.position.copy(slotPos(i)).setY(0.06); beltGroup.add(plates[i]!); }
  });
  // patience dots changed for everyone
  for (let i = 0; i < bubbles.length; i++) renderBubble(i);
}

function endGame(): void {
  const best = shell.store.get('best', 0);
  const total = game.score.total;
  const record = total > best;
  if (record) shell.store.set('best', total);
  shell.stat('best', 'Best', Math.max(best, total));
  if (record) audio.win(); else audio.lose();
  const s = game.score;
  setTimeout(() => {
    shell.card(`<h2>Kitchen closed</h2>
      <div class="big" id="final-score">${total}</div>
      <p>${game.served} otters served in ${game.turns} turns · ${game.missed} left hungry</p>
      <p style="font-size:14px">Bites ${s.eaten} · Full plates ${s.orders} · Together ${s.together}</p>
      ${record ? '<p class="record">New best!</p>' : `<p>Best: ${best}</p>`}
      <p class="seed" style="font-size:12px;opacity:.7">Seed ${game.seed}</p>`, [
      { label: 'Next round', primary: true, id: 'btn-again', onClick: () => newGame(randomSeed()) },
      { label: 'Same round', id: 'btn-retry', onClick: () => newGame(seedForRetry) },
    ]);
  }, tweens.reduced ? 100 : 700);
}

function showRules(first: boolean): void {
  shell.card(`<h2>Sushi Otter</h2>
    <p>Turn the sushi belt left or right. Every otter grabs a plate it ordered when that plate stops on its spot: the ring in the otter's colour.</p>
    <div class="legend">${SUSHI.map((t) => `<span>${ICONS[t]}${SUSHI_INFO[t].name}</span>`).join('')}</div>
    <ul>
      <li>Two kitchens (back and front) put a new plate on the belt whenever their spot is empty.</li>
      <li>Several otters eating in the same turn earn a big bonus.</li>
      <li>The dots show patience. Each bite buys a little more. Otters get pickier as the shop gets busy.</li>
      <li>The shop closes when ${CFG.maxMissed} otters have left hungry. Serve as many as you can!</li>
    </ul>`, [{ label: first ? 'Open the shop' : 'Back to the belt', primary: true, id: 'play', onClick: () => {} }]);
}
shell.onHelp = () => showRules(false);
shell.onRestart = () => newGame(randomSeed());

// ------------------------------------------------------------------ input
(document.getElementById('btn-cw') as HTMLButtonElement).onclick = () => { audio.unlock(); void doTurn(1); };
(document.getElementById('btn-ccw') as HTMLButtonElement).onclick = () => { audio.unlock(); void doTurn(-1); };
window.addEventListener('keydown', (e) => {
  if (shell.modalOpen) return;
  const k = e.key.toLowerCase();
  if (k === 'arrowright' || k === 'd') { e.preventDefault(); void doTurn(1); }
  else if (k === 'arrowleft' || k === 'a') { e.preventDefault(); void doTurn(-1); }
  else if (k === 'r') newGame(randomSeed());
});
let swipe: { x: number; y: number } | null = null;
stage.canvas.addEventListener('pointerdown', (e) => { swipe = { x: e.clientX, y: e.clientY }; });
window.addEventListener('pointerup', (e) => {
  if (!swipe) return;
  const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y;
  swipe = null;
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3) void doTurn(dx > 0 ? 1 : -1);
});

exposeTestHook({
  state: () => ({
    score: game.score.total, turns: game.turns, served: game.served, missed: game.missed, over: game.over,
    busy, ring: game.ring.slice(), seats: game.seats.map((o) => o && { items: o.items, eaten: o.eaten, patience: o.patience }),
    preview: { cw: game.preview(1), ccw: game.preview(-1) }, seed: game.seed, modal: shell.modalOpen,
  }),
  suggest: () => lookahead(game, 5),
  /** Belt slots whose 3D plate differs from the rules' ring (should always be empty). */
  beltFixes: () => beltFixes,
  beltMismatch: () => game.ring.map((t, i) => ((plates[i]?.userData.type as string | undefined) ?? null) === t ? -1 : i).filter((i) => i >= 0),
});

// ------------------------------------------------------------------ loop
newGame();
showRules(true);
const tmp = new THREE.Vector3();
runLoop((dt, time) => {
  tweens.update(dt);
  fx.update(dt);
  otterSlots.forEach((o, i) => {
    if (!o.model) return;
    o.bob = Math.max(0, o.bob - dt * 4);
    const idle = tweens.reduced ? 0 : Math.sin(time * 2 + i) * 0.03;
    o.model.position.y = Math.abs(Math.sin(o.bob * Math.PI)) * 0.25 * Math.min(1, o.bob);
    o.model.scale.set(o.scale * (1 + idle * 0.5), o.scale * (1 - idle + 0.08 * o.bob), o.scale * (1 + idle * 0.5));
    o.joy = Math.max(0, o.joy - dt * 0.6);
    const still = tweens.reduced ? 0 : 1;
    o.otter.head.rotation.z = still * (Math.sin(time * 1.3 + i * 2) * 0.08 + Math.sin(time * 14) * 0.14 * o.joy);
    o.otter.head.rotation.x = -0.35 * Math.max(o.joy, o.full); // look up at the viewer, beaming
    setHappy(o.otter, o.joy > 0.15 || o.full > 0.1);
    o.otter.cheeks.forEach((c) => c.scale.setScalar(1 + 0.7 * Math.max(o.joy, o.full)));
    // a round, full tummy that the otter pats
    o.otter.belly.scale.set(1 + 0.45 * o.full, 1.2 + 0.25 * o.full, 0.6 + 0.6 * o.full);
    o.otter.body.scale.set(1 + 0.2 * o.full, 1, 0.92 + 0.2 * o.full);
    if (o.model) o.model.rotation.x = o.mood * 0.4 - 0.22 * o.full;
    o.otter.paws.forEach((pw, k) => {
      const pat = still * Math.abs(Math.sin(time * 9 + k * 1.6)) * 0.06 * o.full;
      const cheer = still * o.joy * (0.3 + Math.abs(Math.sin(time * 12 + k * 1.4)) * 0.12);
      pw.position.y = 0.86 + o.bob * 0.15 * (k ? 1 : 0.7) - 0.28 * o.full * (1 - o.joy) + pat + cheer;
      pw.position.x = (k ? 1 : -1) * (0.17 + 0.12 * o.joy);
      pw.position.z = 0.36 + 0.14 * o.full;
    });
    // bubble above the otter's head
    tmp.copy(o.root.position).setY(2.6);
    const p = stage.toScreen(tmp);
    bubbles[i].style.left = `${p.x}px`; bubbles[i].style.top = `${p.y}px`;
  });
  const kp = stage.toScreen(kitchenSlots[1].clone().add(new THREE.Vector3(0, 0, 0.95)));
  kitchenLabel.style.left = `${kp.x}px`; kitchenLabel.style.top = `${kp.y}px`;
  const kp2 = stage.toScreen(kitchenSlots2[1].clone().add(new THREE.Vector3(0, 0, 0.85)));
  kitchenLabel2.style.left = `${kp2.x}px`; kitchenLabel2.style.top = `${kp2.y}px`;
  [...kitchenPlates, ...kitchenPlates2].forEach((p, i) => { p.rotation.y = tweens.reduced ? 0 : Math.sin(time * 1.5 + i) * 0.15; });
  stage.render();
});
