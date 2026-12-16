/**
 * Sushi Otter — pure rules.
 *
 * A ring of RING slots turns one step clockwise or counter-clockwise per turn. Then every seated
 * otter whose order still needs the sushi on the plate in front of it eats it (one per otter per
 * turn, all at once). Then each of the two kitchen hatches refills its plate, if empty, from its
 * own visible queue.
 * A finished otter leaves and the next otter from the endless seeded order queue sits down.
 * An otter whose patience runs out leaves hungry; the round ends when maxMissed otters have.
 * Patience slowly shrinks as more otters are served.
 */
import { Rng } from '../engine/rng';

export const SUSHI = ['salmon', 'tamago', 'maki', 'onigiri'] as const;
export type Sushi = (typeof SUSHI)[number];

export interface Config {
  ring: number;
  seats: number[];
  inlet: number;
  /** Second kitchen hatch on the far side of the belt (null = one kitchen). */
  inlet2: number | null;
  /** The round ends when this many otters have left hungry. */
  maxMissed: number;
  startFill: number;
  decoyRate: number;
  /** Turns an otter will wait; each bite adds patiencePerBite. 0 = infinite. */
  patience: number;
  patiencePerBite: number;
  /** Starting patience drops by 1 every rampEvery otters served, down to patienceMin. */
  rampEvery: number;
  patienceMin: number;
}
export const DEFAULT_CONFIG: Config = {
  ring: 12,
  seats: [2, 5, 8, 11],
  inlet: 0,
  inlet2: 6,
  maxMissed: 10,
  startFill: 8,
  decoyRate: 0.12,
  patience: 8,
  patiencePerBite: 2,
  rampEvery: 8,
  patienceMin: 4,
};

export interface Order { id: number; items: Sushi[]; eaten: boolean[]; patience: number }
export interface Score { eaten: number; orders: number; together: number; total: number }

export type TurnEvent =
  | { kind: 'rotate'; dir: 1 | -1 }
  | { kind: 'eat'; seat: number; slot: number; sushi: Sushi; orderId: number; /** a newly seated otter grabbing the plate already in front of it */ late?: boolean }
  | { kind: 'together'; count: number; points: number }
  | { kind: 'done'; seat: number; orderId: number; points: number }
  | { kind: 'leave'; seat: number; orderId: number }
  | { kind: 'arrive'; seat: number; order: Order }
  | { kind: 'refill'; slot: number; sushi: Sushi; kitchen: 0 | 1 }
  | { kind: 'end' };

export const POINTS = { eat: 10, order: 30, perItem: 10 };
/** Bonus for several otters eating in the same turn (index = how many ate). */
export const TOGETHER = [0, 0, 30, 90, 200];

export class Game {
  ring: (Sushi | null)[];
  seats: (Order | null)[];
  kitchen: Sushi[] = [];
  /** Queue of the second kitchen (feeds cfg.inlet2). */
  kitchen2: Sushi[] = [];
  orderQueue: Order[] = [];
  /** Turns played so far. */
  turns = 0;
  served = 0;
  missed = 0;
  score: Score = { eaten: 0, orders: 0, together: 0, total: 0 };
  over = false;
  private rng: Rng;
  private nextId = 1;

  constructor(public readonly seed: number, public readonly cfg: Config = DEFAULT_CONFIG) {
    this.rng = new Rng(seed);
    const first: Order[] = [];
    for (let i = 0; i < 10; i++) first.push(this.makeOrder(i));
    const supply = this.supplyFor(first);
    this.orderQueue = first;
    this.seats = cfg.seats.map(() => this.orderQueue.shift()!);
    this.ring = new Array(cfg.ring).fill(null);
    // start with some plates already on the belt, away from the seats and hatches
    const free = [...Array(cfg.ring).keys()].filter((i) => !cfg.seats.includes(i) && i !== cfg.inlet && i !== cfg.inlet2);
    this.rng.shuffle(free);
    for (const i of free.slice(0, cfg.startFill)) this.ring[i] = supply.shift() ?? null;
    this.deal(supply);
  }

  /** Sushi the given orders need, lightly shuffled within a window, plus decoys. */
  private supplyFor(orders: Order[]): Sushi[] {
    const demand = orders.flatMap((o) => o.items);
    const supply: Sushi[] = [];
    for (let i = 0; i < demand.length; i += 6) {
      const win = demand.slice(i, i + 6);
      this.rng.shuffle(win);
      for (const s of win) {
        supply.push(s);
        if (this.rng.float() < this.cfg.decoyRate) supply.push(this.rng.pick(SUSHI));
      }
    }
    return supply;
  }

  /** Deal plates alternately to the two kitchens (the shorter queue first). */
  private deal(supply: Sushi[]): void {
    if (this.cfg.inlet2 === null) { this.kitchen.push(...supply); return; }
    for (const s of supply) (this.kitchen.length <= this.kitchen2.length ? this.kitchen : this.kitchen2).push(s);
  }

  /** Keep the endless order queue (and the kitchens that feed it) topped up. */
  private topUp(): void {
    if (this.orderQueue.length >= 4) return;
    const more: Order[] = [];
    for (let i = 0; i < 6; i++) more.push(this.makeOrder(this.nextId));
    this.orderQueue.push(...more);
    this.deal(this.supplyFor(more));
  }

  /** Starting patience for a newly seated otter: shrinks as more otters are served. */
  patienceNow(): number {
    const c = this.cfg;
    return Math.max(c.patienceMin, c.patience - Math.floor(this.served / c.rampEvery));
  }

  private makeOrder(i: number): Order {
    const size = i < 4 ? 2 : this.rng.float() < 0.55 ? 3 : 2;
    const items: Sushi[] = [];
    for (let k = 0; k < size; k++) items.push(this.rng.pick(SUSHI));
    return { id: this.nextId++, items, eaten: items.map(() => false), patience: this.cfg.patience };
  }

  /** Seat the next otter (with the current patience) at a seat. */
  private seatNext(seat: number, ev: TurnEvent[]): void {
    this.topUp();
    const o = this.orderQueue.shift() ?? null;
    if (o) o.patience = this.patienceNow();
    this.seats[seat] = o;
    if (o) ev.push({ kind: 'arrive', seat, order: o });
  }

  /** Which ring slot sits in front of seat s after the ring moves. Slot contents move; seats stay. */
  static wrap(i: number, n: number): number { return ((i % n) + n) % n; }

  /** The sushi an order still needs. */
  static needs(o: Order, s: Sushi): number { return o.items.findIndex((it, i) => it === s && !o.eaten[i]); }

  /** Play one turn. dir 1 = clockwise (each plate moves to slot index + 1). */
  turn(dir: 1 | -1): TurnEvent[] {
    if (this.over) return [];
    const n = this.cfg.ring;
    const ev: TurnEvent[] = [{ kind: 'rotate', dir }];
    const next: (Sushi | null)[] = new Array(n).fill(null);
    for (let i = 0; i < n; i++) next[Game.wrap(i + dir, n)] = this.ring[i];
    this.ring = next;
    this.turns++;

    // all otters eat simultaneously
    let eatenNow = 0;
    this.cfg.seats.forEach((slot, seat) => {
      const o = this.seats[seat];
      const s = this.ring[slot];
      if (!o || !s) return;
      const k = Game.needs(o, s);
      if (k < 0) return;
      o.eaten[k] = true;
      o.patience += this.cfg.patiencePerBite;
      this.ring[slot] = null;
      eatenNow++;
      this.score.eaten += POINTS.eat;
      ev.push({ kind: 'eat', seat, slot, sushi: s, orderId: o.id });
    });
    if (eatenNow >= 2) {
      const pts = TOGETHER[Math.min(eatenNow, TOGETHER.length - 1)];
      this.score.together += pts;
      ev.push({ kind: 'together', count: eatenNow, points: pts });
    }
    // finished otters leave, the next one sits down
    this.seats.forEach((o, seat) => {
      if (!o || !o.eaten.every(Boolean)) return;
      const pts = POINTS.order + POINTS.perItem * o.items.length;
      this.score.orders += pts;
      this.served++;
      ev.push({ kind: 'done', seat, orderId: o.id, points: pts });
      this.seatNext(seat, ev);
    });
    // impatient otters who waited too long leave without finishing
    if (this.cfg.patience > 0) this.seats.forEach((o, seat) => {
      if (!o) return;
      o.patience--;
      if (o.patience > 0) return;
      this.missed++;
      ev.push({ kind: 'leave', seat, orderId: o.id });
      if (this.missed >= this.cfg.maxMissed) { this.seats[seat] = null; return; }
      this.seatNext(seat, ev);
    });
    // a newly seated otter eats a matching plate that is already in front of it
    for (const e of ev.slice()) {
      if (e.kind !== 'arrive') continue;
      const o = this.seats[e.seat];
      const slot = this.cfg.seats[e.seat];
      const s = this.ring[slot];
      if (!o || o.id !== e.order.id || !s) continue;
      const k = Game.needs(o, s);
      if (k < 0) continue;
      o.eaten[k] = true;
      o.patience += this.cfg.patiencePerBite;
      this.ring[slot] = null;
      this.score.eaten += POINTS.eat;
      ev.push({ kind: 'eat', seat: e.seat, slot, sushi: s, orderId: o.id, late: true });
    }
    // each kitchen refills its hatch plate if it is empty
    for (const [slot, q, k] of [[this.cfg.inlet, this.kitchen, 0], [this.cfg.inlet2, this.kitchen2, 1]] as const) {
      if (slot === null || this.ring[slot] !== null || !q.length) continue;
      const s = q.shift()!;
      this.ring[slot] = s;
      ev.push({ kind: 'refill', slot, sushi: s, kitchen: k });
    }
    if (this.missed >= this.cfg.maxMissed) {
      this.over = true;
      ev.push({ kind: 'end' });
    }
    this.score.total = this.score.eaten + this.score.orders + this.score.together;
    return ev;
  }

  clone(): Game {
    const g = Object.create(Game.prototype) as Game;
    Object.assign(g, this);
    g.ring = this.ring.slice();
    g.seats = this.seats.map((o) => o && { ...o, items: o.items.slice(), eaten: o.eaten.slice() });
    g.kitchen = this.kitchen.slice();
    g.kitchen2 = this.kitchen2.slice();
    g.orderQueue = this.orderQueue.map((o) => ({ ...o, items: o.items.slice(), eaten: o.eaten.slice() }));
    g.score = { ...this.score };
    return g;
  }

  /** Items each direction would serve right now (used for the arrow preview). */
  preview(dir: 1 | -1): number {
    const n = this.cfg.ring;
    let c = 0;
    this.cfg.seats.forEach((slot, seat) => {
      const o = this.seats[seat];
      const s = this.ring[Game.wrap(slot - dir, n)];
      if (o && s && Game.needs(o, s) >= 0) c++;
    });
    return c;
  }
}
