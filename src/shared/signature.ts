import type { Point } from './maths';

const KEY = 'signature';
/** Pen strokes this close together belong to one signature. */
const SAME_SIGNATURE_MS = 2500;

type Stroke = Point[];

let strokes: Stroke[] = load();
let lastStrokeAt = 0;
const listeners: (() => void)[] = [];
const pads = [...document.querySelectorAll<HTMLCanvasElement>('canvas[data-sign]')];

function load(): Stroke[] {
  // Storage throws when a visitor blocks site data. They can still sign, it just is not remembered.
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]');
  } catch {
    return [];
  }
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(strokes));
  } catch {
    // Nothing to do: see load().
  }
}

export const onSign = (listener: () => void) => void listeners.push(listener);

/** The signature scaled to fit a unit box, or null when nobody has signed. */
export function readSignature(): { outline: Point[] } | null {
  const points = strokes.flat();
  if (points.length < 6) return null;
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const left = Math.min(...xs);
  const top = Math.min(...ys);
  const size = Math.max(Math.max(...xs) - left, (Math.max(...ys) - top) * 2);
  return { outline: points.map(([x, y]) => [(x - left) / size, ((y - top) / size) * 2]) };
}

function paint() {
  for (const pad of pads) {
    const density = Math.min(devicePixelRatio, 2);
    const height = pad.clientHeight;
    pad.width = pad.clientWidth * density;
    pad.height = height * density;
    const g = pad.getContext('2d')!;
    g.scale(density, density);
    g.strokeStyle = '#fff';
    g.lineWidth = 2.6;
    g.lineCap = g.lineJoin = 'round';
    for (const stroke of strokes) {
      g.beginPath();
      for (const [x, y] of stroke) g.lineTo(x * height, y * height);
      g.stroke();
    }
    pad.parentElement!.classList.toggle('signed', strokes.length > 0);
  }
}

for (const pad of pads) {
  let drawing = false;
  const at = (event: PointerEvent): Point => {
    const box = pad.getBoundingClientRect();
    return [(event.clientX - box.left) / box.height, (event.clientY - box.top) / box.height];
  };
  pad.addEventListener('pointerdown', (event) => {
    if (Date.now() - lastStrokeAt > SAME_SIGNATURE_MS) strokes = [];
    drawing = true;
    strokes.push([at(event)]);
    pad.setPointerCapture(event.pointerId);
    paint();
  });
  pad.addEventListener('pointermove', (event) => {
    if (!drawing) return;
    strokes[strokes.length - 1].push(at(event));
    paint();
  });
  const lift = () => {
    if (!drawing) return;
    drawing = false;
    lastStrokeAt = Date.now();
    save();
    for (const listener of listeners) listener();
  };
  pad.addEventListener('pointerup', lift);
  pad.addEventListener('pointercancel', lift);
  new ResizeObserver(paint).observe(pad);
}
