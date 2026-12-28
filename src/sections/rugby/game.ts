import { sayer } from '../../shared/dom';
import { mix, TAU, type Point } from '../../shared/maths';
import { record } from '../../shared/scores';
import { createStage } from '../../shared/stage';
import { commentary, isTry, readMove, TRY_LINE, type Action } from './rules';

const WIDTH = 360;
const HEIGHT = 400;
/** The ball sits here. A line has to start on it, so a swipe anywhere else still scrolls the page. */
const BALL: Point = [90, 350];
const REACH = 46;
const COLOURS: Record<Action, string> = { carry: '#ffb400', pass: '#8fd3ff', kick: '#ff6b57' };
const EXAMPLE: Point[] = [BALL, [110, 270], [190, 284], [215, 205], [300, 222], [290, 40]];
const EXAMPLE_LABELS: [Action, number, number][] = [['carry', 48, 300], ['pass', 135, 310], ['kick', 306, 130]];

const exampleLine = () =>
  EXAMPLE.slice(1).flatMap((to, i) =>
    Array.from({ length: 13 }, (_, k): Point => [mix(EXAMPLE[i][0], to[0], k / 12), mix(EXAMPLE[i][1], to[1], k / 12)]),
  );

export function start() {
  const say = sayer('rugby-says');
  const example = readMove(exampleLine());
  let legs = example;
  let drawing: Point[] | null = null;

  const { canvas, at } = createStage('rugby', WIDTH, HEIGHT, (g) => {
    drawPitch(g);
    g.lineCap = g.lineJoin = 'round';
    if (drawing) {
      trace(g, drawing, '#fff', 5);
      drawBall(g, drawing[drawing.length - 1]);
      return;
    }
    for (const leg of legs) trace(g, leg.points, COLOURS[leg.action], 7);
    g.fillStyle = '#fff';
    for (const leg of legs) {
      g.beginPath();
      g.arc(...leg.points[0], 5, 0, TAU);
      g.fill();
    }
    drawBall(g, BALL);
    if (legs !== example) return;
    g.font = '19px "Architects Daughter", cursive';
    for (const [action, x, y] of EXAMPLE_LABELS) {
      g.fillStyle = COLOURS[action];
      g.fillText(action, x, y);
    }
  });

  const onBall = (touch: Pick<MouseEvent, 'clientX' | 'clientY'>) => {
    const [x, y] = at(touch);
    return Math.hypot(x - BALL[0], y - BALL[1]) < REACH;
  };
  canvas.addEventListener('touchstart', (event) => {
    if (onBall(event.touches[0])) event.preventDefault();
  }, { passive: false });
  canvas.addEventListener('pointerdown', (event) => {
    if (!onBall(event)) return;
    drawing = [at(event)];
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    drawing?.push(at(event));
  });
  const finish = () => {
    if (!drawing) return;
    const move = readMove(drawing);
    drawing = null;
    legs = move.length ? move : example;
    if (move.length) record('rugby', isTry(move) ? 'Rugby: try scored' : 'Rugby: held up', isTry(move));
    say(move.length ? commentary(move) : 'Too short to read. Try one long line.');
  };
  canvas.addEventListener('pointerup', finish);
  canvas.addEventListener('pointercancel', finish);
}

function drawBall(g: CanvasRenderingContext2D, [x, y]: Point) {
  g.fillStyle = '#fff';
  g.strokeStyle = '#16191c';
  g.lineWidth = 2.5;
  g.beginPath();
  g.ellipse(x, y, 20, 13, -0.6, 0, TAU);
  g.fill();
  g.stroke();
  g.beginPath();
  g.moveTo(x - 7, y + 5);
  g.lineTo(x + 7, y - 5);
  g.stroke();
}

function trace(g: CanvasRenderingContext2D, points: Point[], colour: string, width: number) {
  g.strokeStyle = colour;
  g.lineWidth = width;
  g.beginPath();
  for (const point of points) g.lineTo(...point);
  g.stroke();
}

function drawPitch(g: CanvasRenderingContext2D) {
  const edge = 8;
  const line = (x1: number, y1: number, x2: number, y2: number) => {
    g.beginPath();
    g.moveTo(x1, y1);
    g.lineTo(x2, y2);
    g.stroke();
  };
  g.fillStyle = '#ffffff14';
  for (let stripe = 0; stripe < 5; stripe++) g.fillRect(0, stripe * 88, WIDTH, 44);
  g.strokeStyle = '#fff';
  g.lineWidth = 2.5;
  g.strokeRect(edge, edge, WIDTH - edge * 2, HEIGHT - edge * 2);
  for (const y of [TRY_LINE, 150, 230, 320]) {
    g.setLineDash(y === 230 ? [10, 10] : []);
    line(edge, y, WIDTH - edge, y);
  }
  g.setLineDash([]);
  g.lineWidth = 4;
  line(162, 22, 162, TRY_LINE);
  line(198, 22, 198, TRY_LINE);
  line(162, 46, 198, 46);
}
