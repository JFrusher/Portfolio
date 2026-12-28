import { byId, calm } from './dom';
import type { Point } from './maths';

type Draw = (g: CanvasRenderingContext2D, dt: number, time: number) => void;

interface Entry {
  canvas: HTMLCanvasElement;
  g: CanvasRenderingContext2D;
  width: number;
  draw: Draw;
  visible: boolean;
  awake: boolean;
  stale: boolean;
}

export interface Stage {
  canvas: HTMLCanvasElement;
  /** Start moving even when the visitor asked for less motion, because they just acted. */
  wake(): void;
  /** Pointer position in the game's own units. */
  at(event: Pick<MouseEvent, 'clientX' | 'clientY'>): Point;
}

const entries: Entry[] = [];
let last = 0;

function tick(now: number) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  for (const entry of entries) {
    const { canvas, g } = entry;
    const moving = !calm.matches || entry.awake;
    if (!entry.visible || !canvas.width || !(moving || entry.stale)) continue;
    entry.stale = false;
    const scale = canvas.width / entry.width;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.setTransform(scale, 0, 0, scale, 0, 0);
    entry.draw(g, dt, now / 1000);
  }
  requestAnimationFrame(tick);
}

/** Every game draws in fixed units. One loop runs whatever is on screen and pauses the rest. */
export function createStage(id: string, width: number, height: number, draw: Draw): Stage {
  const canvas = byId<HTMLCanvasElement>(id);
  const g = canvas.getContext('2d');
  if (!g) throw new Error('Canvas 2D is not available');
  const entry: Entry = { canvas, g, width, draw, visible: false, awake: false, stale: true };

  new ResizeObserver(() => {
    const density = Math.min(devicePixelRatio, 2);
    canvas.width = Math.round(canvas.clientWidth * density);
    canvas.height = Math.round((canvas.width * height) / width);
    entry.stale = true;
  }).observe(canvas);
  new IntersectionObserver((changes) => {
    entry.visible = changes[changes.length - 1].isIntersecting;
  }).observe(canvas);

  const wake = () => {
    entry.awake = true;
  };
  canvas.addEventListener('pointerdown', wake);
  canvas.addEventListener('keydown', wake);
  if (entries.push(entry) === 1) requestAnimationFrame(tick);

  return {
    canvas,
    wake,
    at(event) {
      const box = canvas.getBoundingClientRect();
      // The same sum as object-fit: cover, which leaves an uncropped canvas as it is.
      const scale = Math.max(box.width / width, box.height / height);
      return [(event.clientX - box.left - box.width / 2) / scale + width / 2, (event.clientY - box.top - box.height / 2) / scale + height / 2];
    },
  };
}
