import { byId, sayer } from '../../shared/dom';
import { clamp, mix, TAU, type Point } from '../../shared/maths';
import { record } from '../../shared/scores';
import { createStage } from '../../shared/stage';
import { describe, GREEN, newGrip, squeeze, TOUCH } from './rules';

const INK = '#14110f';
const SKIN = '#ffd23e';
const RED = '#ff5a3c';
const SAMPLES = 150;
const SAMPLE_SECONDS = 1 / 50;
const EGG = { x: 345, y: 400 };
const GAUGE = { x: 540, top: 200, height: 370, width: 34 };

export function start() {
  const say = sayer('hand-says');
  let grip = newGrip();
  let flexing = false;
  let shake = 0;
  let unsampled = 0;
  const raw = Array<number>(SAMPLES).fill(0);
  const envelope = Array<number>(SAMPLES).fill(0);

  function sample(dt: number, time: number) {
    for (unsampled += dt; unsampled > SAMPLE_SECONDS; unsampled -= SAMPLE_SECONDS) {
      const noise = (Math.random() - 0.5) * 2 * (grip.strength * 0.95 + 0.06);
      raw.push(noise + Math.sin(time * 40) * 0.05);
      envelope.push(grip.strength);
      raw.shift();
      envelope.shift();
    }
  }

  const stage = createStage('hand', 600, 600, (g, dt, time) => {
    const before = grip.egg;
    grip = squeeze(grip, flexing, dt);
    if (before === 'whole' && grip.egg === 'broken') shake = 1;
    if (before !== grip.egg && grip.egg !== 'whole') record('emgine', grip.egg === 'held' ? 'Egg: intact' : 'Egg: scrambled', grip.egg === 'held');
    say(describe(grip));
    sample(dt, time);
    shake *= 0.9;

    g.save();
    g.translate((Math.random() - 0.5) * 16 * shake, (Math.random() - 0.5) * 16 * shake);
    g.lineCap = g.lineJoin = 'round';
    drawSignal(g, raw, envelope);
    drawGauge(g, grip.strength);
    const closed = Math.min(grip.strength / TOUCH, 1);
    drawFinger(g, 3, closed);
    drawFinger(g, 2, closed);
    if (grip.egg === 'broken') drawBrokenEgg(g);
    else drawEgg(g, clamp((grip.strength - TOUCH) / 0.4), grip.strength, grip.egg === 'held');
    limb(g, [[-40, 520], [95, 440]], 92, '#fff');
    limb(g, [[120, 420], [180, 370]], 112, SKIN);
    drawFinger(g, 1, closed);
    drawFinger(g, 0, closed);
    limb(g, joints(190, 436, mix(0.75, 0.42, closed), [0, mix(-0.25, -0.72, closed)], [98, 72]), 38, SKIN);
    g.restore();
  });

  const button = byId<HTMLButtonElement>('flex');
  const flex = (on: boolean) => {
    flexing = on;
    if (on) stage.wake();
  };
  button.addEventListener('pointerdown', () => flex(true));
  for (const end of ['pointerup', 'pointercancel', 'pointerleave', 'blur', 'keyup']) button.addEventListener(end, () => flex(false));
  button.addEventListener('keydown', (event) => {
    if (event.key !== ' ' && event.key !== 'Enter') return;
    event.preventDefault();
    flex(true);
  });
  button.addEventListener('contextmenu', (event) => event.preventDefault());
}

type G = CanvasRenderingContext2D;

function trace(g: G, points: Point[]) {
  g.beginPath();
  for (const point of points) g.lineTo(...point);
}

/** A fat outlined stroke: ink first, then the colour on top. */
function limb(g: G, points: Point[], width: number, colour: string) {
  for (const [strokeStyle, lineWidth] of [[INK, width + 13], [colour, width]] as const) {
    g.strokeStyle = strokeStyle;
    g.lineWidth = lineWidth;
    trace(g, points);
    g.stroke();
  }
}

function joints(x: number, y: number, angle: number, bends: number[], lengths: number[]): Point[] {
  const points: Point[] = [[x, y]];
  lengths.forEach((length, i) => {
    angle += bends[i];
    x += Math.cos(angle) * length;
    y += Math.sin(angle) * length;
    points.push([x, y]);
  });
  return points;
}

function drawFinger(g: G, i: number, closed: number) {
  const angle = mix(-0.75, -0.42, closed) + i * 0.05;
  const bends = [0, mix(0.12, 0.78, closed), mix(0.12, 0.95, closed)];
  limb(g, joints(208 + i * 11, 300 + i * 5, angle, bends, [92, 66 + i * 3, 50]), 34, SKIN);
}

function drawSignal(g: G, raw: number[], envelope: number[]) {
  g.fillStyle = '#fff';
  g.fillRect(0, 0, 600, 170);
  g.strokeStyle = INK;
  g.lineWidth = 5;
  trace(g, [[0, 170], [600, 170]]);
  g.stroke();
  g.lineWidth = 2.5;
  trace(g, raw.map((v, i) => [i * 4, 85 + v * 62]));
  g.stroke();
  g.strokeStyle = RED;
  g.lineWidth = 8;
  trace(g, envelope.map((v, i) => [i * 4, 150 - v * 122]));
  g.stroke();
  g.fillStyle = INK;
  g.font = '600 20px "Hanken Grotesk Variable", sans-serif';
  g.fillText('muscle signal, cleaned up in red', 14, 28);
}

function drawGauge(g: G, strength: number) {
  const { x, top, height, width } = GAUGE;
  const level = (value: number) => top + height * (1 - value);
  g.fillStyle = RED;
  g.fillRect(x, top, width, height);
  g.fillStyle = '#fff';
  g.fillRect(x, level(GREEN.high), width, height * (GREEN.high - GREEN.low));
  g.strokeStyle = INK;
  g.lineWidth = 5;
  g.strokeRect(x, top, width, height);
  g.fillStyle = INK;
  const y = level(strength);
  trace(g, [[x + 4, y], [x - 24, y - 13], [x - 24, y + 13]]);
  g.fill();
}

function drawEgg(g: G, squash: number, strength: number, happy: boolean) {
  const { x, y } = EGG;
  g.strokeStyle = INK;
  g.lineWidth = 6;
  g.fillStyle = '#fff';
  g.beginPath();
  g.ellipse(x, y, 64 + squash * 7, 84 - squash * 8, 0, 0, TAU);
  g.fill();
  g.stroke();
  g.fillStyle = INK;
  g.lineWidth = 5;
  for (const side of [-1, 1]) {
    g.beginPath();
    if (happy) {
      g.arc(x + side * 20, y - 8, 8, Math.PI, TAU);
      g.stroke();
    } else {
      g.arc(x + side * 20, y - 10, 5 + squash * 4, 0, TAU);
      g.fill();
    }
  }
  g.beginPath();
  if (happy) g.arc(x, y + 12, 16, 0.2, Math.PI - 0.2);
  else if (squash > 0.5) g.ellipse(x, y + 24, 9, 12, 0, 0, TAU);
  else g.arc(x, y + 14, 10, 0.3, Math.PI - 0.3);
  g.stroke();
  if (strength > GREEN.high) {
    g.lineWidth = 4;
    trace(g, [[x - 14, y - 78], [x - 4, y - 56], [x - 18, y - 44], [x - 4, y - 30]]);
    g.stroke();
  }
}

function drawBrokenEgg(g: G) {
  const { x, y } = EGG;
  g.strokeStyle = INK;
  g.lineWidth = 6;
  const puddles = [['#fff', x, y + 92, 120, 26], ['#ffb400', x + 8, y + 82, 38, 22]] as const;
  for (const [colour, cx, cy, rx, ry] of puddles) {
    g.fillStyle = colour;
    g.beginPath();
    g.ellipse(cx, cy, rx, ry, 0, 0, TAU);
    g.fill();
    g.stroke();
  }
  g.fillStyle = '#fff';
  for (const side of [-1, 1]) {
    trace(g, [[20, -30], [66, -48], [76, 16], [46, 2], [36, 24]].map(([dx, dy]) => [x + side * dx, y + dy]));
    g.closePath();
    g.fill();
    g.stroke();
  }
}
