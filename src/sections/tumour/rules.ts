import { between, clamp, TAU, type Random } from '../../shared/maths';

/** A paper toy, not the dissertation model: rates are chosen to be playable, not fitted to data. */
export const FIELD = { left: 18, right: 582, top: 18, bottom: 462 };
const CENTRE = { x: 300, y: 240 };
const DRUG_CLEARANCE_SECONDS = 2.2;
/** Chance of dying per second. Tumour cells respond less and less to more drug, healthy ones suffer more and more. */
const KILL_RATE: Record<Kind, (drug: number) => number> = {
  tumour: (drug) => (0.75 * drug) / (1 + drug / 2),
  healthy: (drug) => 0.05 * drug ** 2,
};
const DIVIDE = { tumour: { after: 5, rate: 0.34, max: 120 }, healthy: { after: 9, rate: 0.05, max: 74 } };
const TOO_MANY_TUMOUR = 118;
const TOO_FEW_HEALTHY = 26;

export type Kind = 'tumour' | 'healthy';
export interface Cell {
  x: number;
  y: number;
  kind: Kind;
  radius: number;
  /** Radius multipliers around the edge, so each cell is its own cut-out. */
  edge: number[];
  turn: number;
  size: number;
  age: number;
  /** 0 while alive, then rises to 1 as it curls away. */
  dying: number;
}
export type Outcome = 'running' | 'cured' | 'toxic' | 'grown';

export class Tumour {
  cells: Cell[] = [];
  drug = 0;
  outcome: Outcome = 'running';
  #random: Random;

  constructor(random: Random) {
    this.#random = random;
    while (this.cells.length < 78) {
      const x = between(random, 40, 560);
      const y = between(random, 40, 450);
      if (Math.hypot(x - CENTRE.x, y - CENTRE.y) > 95) this.cells.push(this.#cell(x, y, 'healthy', 1));
    }
    for (let i = 0; i < 14; i++) {
      this.cells.push(this.#cell(CENTRE.x + between(random, -40, 40), CENTRE.y + between(random, -40, 40), 'tumour', 1));
    }
  }

  count(kind: Kind) {
    return this.cells.filter((cell) => cell.kind === kind && !cell.dying).length;
  }

  dose() {
    if (this.outcome === 'running') this.drug += 1;
  }

  step(dt: number) {
    if (this.outcome !== 'running') return;
    this.drug *= Math.exp(-dt / DRUG_CLEARANCE_SECONDS);
    this.#liveAndDie(dt);
    this.#makeRoom();
    if (this.count('tumour') === 0) this.outcome = 'cured';
    else if (this.count('healthy') < TOO_FEW_HEALTHY) this.outcome = 'toxic';
    else if (this.count('tumour') >= TOO_MANY_TUMOUR) this.outcome = 'grown';
  }

  #cell(x: number, y: number, kind: Kind, size: number): Cell {
    const random = this.#random;
    const edge = Array.from({ length: 9 }, () => between(random, 0.78, 1.18));
    return { x, y, kind, size, edge, radius: kind === 'tumour' ? 14 : 17, turn: random() * TAU, age: random() * 6, dying: 0 };
  }

  #liveAndDie(dt: number) {
    const count = { tumour: this.count('tumour'), healthy: this.count('healthy') };
    const born: Cell[] = [];
    for (const cell of this.cells) {
      if (cell.dying) {
        cell.dying += dt * 1.6;
        continue;
      }
      cell.size = Math.min(1, cell.size + dt * 2);
      cell.age += dt;
      if (this.#random() < dt * KILL_RATE[cell.kind](this.drug)) {
        cell.dying = 0.01;
        continue;
      }
      const { after, rate, max } = DIVIDE[cell.kind];
      if (cell.age > after && count[cell.kind] < max && this.#random() < dt * rate) {
        const angle = this.#random() * TAU;
        cell.age = 0;
        count[cell.kind]++;
        const child = this.#cell(cell.x + Math.cos(angle) * 10, cell.y + Math.sin(angle) * 10, cell.kind, 0.2);
        born.push({ ...child, age: 0 });
      }
    }
    this.cells = this.cells.filter((cell) => cell.dying < 1).concat(born);
  }

  #makeRoom() {
    const { cells } = this;
    for (let i = 0; i < cells.length; i++) {
      for (let j = i + 1; j < cells.length; j++) {
        const [a, b] = [cells[i], cells[j]];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const distance = Math.hypot(dx, dy);
        const wanted = a.radius + b.radius;
        if (distance === 0 || distance >= wanted) continue;
        const push = ((wanted - distance) * 0.18) / distance;
        a.x -= dx * push;
        a.y -= dy * push;
        b.x += dx * push;
        b.y += dy * push;
      }
    }
    for (const cell of cells) {
      cell.x = clamp(cell.x, FIELD.left, FIELD.right);
      cell.y = clamp(cell.y, FIELD.top, FIELD.bottom);
    }
  }
}
