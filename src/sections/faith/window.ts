import { between, ease, mix, seeded, type Point } from '../../shared/maths';
import { createStage } from '../../shared/stage';

const WIDTH = 600;
const HEIGHT = 720;
const COLUMNS = 9;
const ROWS = 11;
const LEAD = '#0b0912';
const GOLD = [[246, 197, 69], [255, 226, 150], [240, 150, 50]];
const GLASS = [[24, 58, 160], [14, 104, 150], [92, 30, 130], [170, 24, 52], [20, 112, 92]];

interface Pane {
  corners: Point[];
  centre: Point;
  colour: number[];
  clarity: number;
}

/** A wobbly grid cut into triangles. The gold panes make the cross. */
function glaze(): Pane[] {
  const random = seeded(33);
  const pick = <T>(list: T[]) => list[Math.floor(random() * list.length)];
  const nudge = (i: number, count: number) => (i > 0 && i < count ? between(random, -0.32, 0.32) : 0);
  const grid = Array.from({ length: ROWS + 1 }, (_, row) =>
    Array.from({ length: COLUMNS + 1 }, (_, column): Point => [
      ((column + nudge(column, COLUMNS)) / COLUMNS) * WIDTH,
      ((row + nudge(row, ROWS)) / ROWS) * HEIGHT,
    ]),
  );
  const panes: Pane[] = [];
  for (let row = 0; row < ROWS; row++) {
    for (let column = 0; column < COLUMNS; column++) {
      const [a, b] = [grid[row][column], grid[row][column + 1]];
      const [c, d] = [grid[row + 1][column], grid[row + 1][column + 1]];
      const inCross = column === 4 || (row === 3 && column > 1 && column < 7);
      const halves = random() < 0.5 ? [[a, b, c], [b, d, c]] : [[a, b, d], [a, d, c]];
      for (const corners of halves) {
        panes.push({
          corners,
          centre: [(corners[0][0] + corners[1][0] + corners[2][0]) / 3, (corners[0][1] + corners[1][1] + corners[2][1]) / 3],
          colour: pick(inCross ? GOLD : GLASS),
          clarity: between(random, 0.75, 1.1),
        });
      }
    }
  }
  return panes;
}

function arch(g: CanvasRenderingContext2D) {
  g.beginPath();
  g.moveTo(10, 710);
  g.lineTo(10, 300);
  g.bezierCurveTo(10, 130, 180, 40, 300, 10);
  g.bezierCurveTo(420, 40, 590, 130, 590, 300);
  g.lineTo(590, 710);
  g.closePath();
}

export function start() {
  const panes = glaze();
  let pointer: Point | null = null;
  let light: Point = [300, 250];

  const { canvas, at } = createStage('glass', WIDTH, HEIGHT, (g, dt, time) => {
    const target = pointer ?? [300 + Math.sin(time * 0.35) * 190, 300 + Math.cos(time * 0.27) * 170];
    const share = ease(dt, 0.25);
    light = [mix(light[0], target[0], share), mix(light[1], target[1], share)];

    g.save();
    arch(g);
    g.clip();
    g.lineJoin = 'round';
    g.strokeStyle = LEAD;
    g.lineWidth = 5;
    for (const { corners, centre, colour, clarity } of panes) {
      const away = (centre[0] - light[0]) ** 2 + (centre[1] - light[1]) ** 2;
      const glow = clarity * (0.42 + 1.05 * Math.exp(-away / 42000));
      const bloom = Math.max(0, glow - 1) * 70;
      g.fillStyle = `rgb(${colour.map((channel) => Math.min(255, Math.round(channel * glow + bloom)))})`;
      g.beginPath();
      for (const corner of corners) g.lineTo(...corner);
      g.closePath();
      g.fill();
      g.stroke();
    }
    g.restore();

    arch(g);
    g.strokeStyle = LEAD;
    g.lineWidth = 16;
    g.stroke();
    g.strokeStyle = '#5a536e';
    g.lineWidth = 3;
    g.stroke();
  });

  canvas.addEventListener('pointermove', (event) => {
    pointer = at(event);
  });
  canvas.addEventListener('pointerleave', () => {
    pointer = null;
  });
}
