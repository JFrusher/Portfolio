import { calm } from '../../shared/dom';
import { clamp, mix, TAU, type Point } from '../../shared/maths';
import { createStage } from '../../shared/stage';

const LONG = 200;
const SHORT = 132;
const CX = 300;
const CY = 250;
const LENGTH_MM = 290;
const DRAW_SECONDS = 1.8;
const REST_YAW = 0.25;
const REST_SPIN = 0.35;

export function start() {
  let roll = 0.5;
  let yaw = REST_YAW;
  let spin = REST_SPIN;
  let turn = 0;
  let grabbed: Point | null = null;
  let drawn = calm.matches ? 1 : 0;

  const { canvas } = createStage('ball', 600, 520, (g, dt) => {
    drawn = Math.min(1, drawn + dt / DRAW_SECONDS);
    if (!grabbed) {
      roll += spin * dt;
      yaw += turn * dt;
      spin = mix(spin, REST_SPIN, dt);
      turn *= 1 - dt;
      yaw = mix(yaw, REST_YAW, dt * 0.6);
    }
    const cos = Math.cos(yaw);
    const sin = Math.sin(yaw);
    /** A point on the skin: how far along the ball, and how far around it. */
    const skin = (along: number, around: number) => {
      const x = LONG * Math.cos(along);
      const r = SHORT * Math.sin(along);
      const z = r * Math.sin(around + roll);
      return { x: CX + x * cos + z * sin, y: CY + r * Math.cos(around + roll), front: z * cos - x * sin > 0 };
    };
    const line = (x1: number, y1: number, x2: number, y2: number) => {
      g.beginPath();
      g.moveTo(x1, y1);
      g.lineTo(x2, y2);
      g.stroke();
    };

    g.strokeStyle = g.fillStyle = '#fff';
    g.lineCap = 'round';
    const half = Math.hypot(LONG * cos, SHORT * sin);
    g.lineWidth = 3;
    g.beginPath();
    g.ellipse(CX, CY, half, SHORT, 0, -Math.PI / 2, -Math.PI / 2 + TAU * drawn);
    g.stroke();

    for (let seam = 0; seam < 4; seam++) {
      for (let i = 0; i < 48 * drawn; i++) {
        const a = skin((i / 48) * Math.PI, (seam * TAU) / 4);
        const b = skin(((i + 1) / 48) * Math.PI, (seam * TAU) / 4);
        g.globalAlpha = a.front ? 1 : 0.22;
        g.lineWidth = a.front ? 2.2 : 1.2;
        line(a.x, a.y, b.x, b.y);
      }
    }
    g.lineWidth = 3;
    for (let lace = -3; lace <= 3; lace++) {
      const a = skin(Math.PI / 2 + lace * 0.1, -0.07);
      const b = skin(Math.PI / 2 + lace * 0.1, 0.07);
      g.globalAlpha = (a.front ? 1 : 0.2) * drawn;
      line(a.x, a.y, b.x, b.y);
    }

    // The dimension follows the ball as it turns.
    g.globalAlpha = clamp(drawn * 3 - 2);
    g.lineWidth = 1.2;
    const left = CX - half;
    const right = CX + half;
    const y = 430;
    line(left, CY + 8, left, y + 10);
    line(right, CY + 8, right, y + 10);
    line(left, y, right, y);
    for (const [x, inward] of [[left, 9], [right, -9]]) {
      line(x, y, x + inward, y - 4);
      line(x, y, x + inward, y + 4);
    }
    g.textAlign = 'center';
    g.font = '24px "Courier Prime", monospace';
    g.fillText(`${Math.round((half / LONG) * LENGTH_MM)} mm`, CX, y - 8);
    g.font = '27px "Architects Daughter", cursive';
    g.fillText('size 5 ball, as seen by a loosehead (rarely)', CX, 480);
    g.globalAlpha = 1;
  });

  canvas.addEventListener('pointerdown', (event) => {
    grabbed = [event.clientX, event.clientY];
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!grabbed) return;
    const dx = event.clientX - grabbed[0];
    const dy = event.clientY - grabbed[1];
    yaw += dx * 0.008;
    roll += dy * 0.01;
    turn = dx * 0.4;
    spin = dy * 0.5 + dx * 0.2;
    grabbed = [event.clientX, event.clientY];
  });
  const release = () => {
    grabbed = null;
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
}
