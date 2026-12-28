import { byId } from '../../shared/dom';
import { between, ease, mix, seeded, type Point } from '../../shared/maths';
import { createStage } from '../../shared/stage';

/** Steps of brightness. More are smoother and slower. */
const SHADES = 30;
const LEAD = '#0b0912';
const GOLD = [[246, 197, 69], [255, 226, 150], [240, 150, 50]];
const GLASS = [[24, 58, 160], [14, 104, 150], [92, 30, 130], [170, 24, 52], [20, 112, 92]];

interface Pane {
  corners: Point[];
  centre: Point;
  colour: number[];
  clarity: number;
  /** The brightness it was last painted at. */
  shade: number;
}

interface Plan {
  width: number;
  height: number;
  columns: number;
  rows: number;
  /** The cross: its column, its crossbar's row, the reach of each arm and the row it ends at. */
  upright: number;
  crossbar: number;
  arm: number;
  foot: number;
}

/** A wobbly grid cut into triangles. The gold panes make the cross. */
function glaze({ width, height, columns, rows, upright, crossbar, arm, foot }: Plan): Pane[] {
  const random = seeded(33);
  const pick = <T>(list: T[]) => list[Math.floor(random() * list.length)];
  const nudge = (i: number, count: number) => (i > 0 && i < count ? between(random, -0.32, 0.32) : 0);
  const grid = Array.from({ length: rows + 1 }, (_, row) =>
    Array.from({ length: columns + 1 }, (_, column): Point => [
      ((column + nudge(column, columns)) / columns) * width,
      ((row + nudge(row, rows)) / rows) * height,
    ]),
  );
  const panes: Pane[] = [];
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const [a, b] = [grid[row][column], grid[row][column + 1]];
      const [c, d] = [grid[row + 1][column], grid[row + 1][column + 1]];
      const inCross = (column === upright && row > 0 && row < foot) || (row === crossbar && Math.abs(column - upright) <= arm);
      const halves = random() < 0.5 ? [[a, b, c], [b, d, c]] : [[a, b, d], [a, d, c]];
      for (const corners of halves) {
        panes.push({
          corners,
          centre: [(corners[0][0] + corners[1][0] + corners[2][0]) / 3, (corners[0][1] + corners[1][1] + corners[2][1]) / 3],
          colour: pick(inCross ? GOLD : GLASS),
          clarity: between(random, 0.75, 1.1) * (inCross ? 1.5 : 1.1),
          shade: -1,
        });
      }
    }
  }
  return panes;
}

export function start() {
  // The same window, cut for a wide wall or a tall one.
  const plan = matchMedia('(max-width: 859px)').matches
    ? { width: 600, height: 1240, columns: 9, rows: 18, upright: 4, crossbar: 4, arm: 2, foot: 10 }
    : { width: 1320, height: 860, columns: 19, rows: 12, upright: 13, crossbar: 4, arm: 3, foot: 12 };
  const { width, height } = plan;
  const panes = glaze(plan);
  const wall = document.createElement('canvas');
  const paint = wall.getContext('2d')!;
  let pointer: Point | null = null;
  let light: Point = [width / 2, height / 3];

  const { canvas, at } = createStage('glass', width, height, (g, dt, time) => {
    if (wall.width !== canvas.width || wall.height !== canvas.height) {
      wall.width = canvas.width;
      wall.height = canvas.height;
      paint.scale(wall.width / width, wall.width / width);
      paint.lineJoin = 'round';
      paint.strokeStyle = LEAD;
      paint.lineWidth = 5;
      for (const pane of panes) pane.shade = -1;
    }
    const target = pointer ?? [width * (0.5 + 0.34 * Math.sin(time * 0.35)), height * (0.42 + 0.26 * Math.cos(time * 0.27))];
    const share = ease(dt, 0.25);
    light = [mix(light[0], target[0], share), mix(light[1], target[1], share)];

    // Painting is the slow part, so only panes whose light has visibly changed are painted again.
    for (const pane of panes) {
      const away = (pane.centre[0] - light[0]) ** 2 + (pane.centre[1] - light[1]) ** 2;
      const shade = Math.round((0.42 + 1.05 * Math.exp(-away / 52000)) * SHADES);
      if (shade === pane.shade) continue;
      pane.shade = shade;
      const glow = (pane.clarity * shade) / SHADES;
      const bloom = Math.max(0, glow - 1) * 70;
      paint.fillStyle = `rgb(${pane.colour.map((channel) => Math.min(255, Math.round(channel * glow + bloom)))})`;
      paint.beginPath();
      for (const corner of pane.corners) paint.lineTo(...corner);
      paint.closePath();
      paint.fill();
      paint.stroke();
    }
    g.drawImage(wall, 0, 0, width, (wall.height * width) / wall.width);
  });

  const section = byId('faith');
  section.addEventListener('pointermove', (event) => {
    pointer = at(event);
  });
  section.addEventListener('pointerleave', () => {
    pointer = null;
  });
}
