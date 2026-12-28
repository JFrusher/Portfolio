import { byId, sayer } from '../../shared/dom';
import { TAU, type Point } from '../../shared/maths';
import { record } from '../../shared/scores';
import { createStage } from '../../shared/stage';
import { Tumour, type Cell, type Kind } from './rules';

const PAPER: Point[] = [[6, 12], [300, 3], [594, 10], [597, 300], [592, 476], [280, 482], [4, 474]];
const COLOURS: Record<Kind, [string, string]> = { tumour: ['#e0173f', '#c40d55'], healthy: ['#1f8a5b', '#2aa876'] };
const NAVY = '#1b1f5e';
const CHART_POINTS = 520;
const SAY_EVERY_SECONDS = 1;

const STAMPS = { cured: 'Tumour: gone', toxic: 'Tumour: overdosed', grown: 'Tumour: still here' };

function summary(model: Tumour) {
  const healthy = model.count('healthy');
  switch (model.outcome) {
    case 'cured':
      return `Tumour gone with ${healthy} healthy cells left. Best poster in cohort.`;
    case 'toxic':
      return 'Too much, too fast. The healthy cells went first. Try spacing the doses.';
    case 'grown':
      return 'The tumour won this one. Start again and dose sooner.';
    case 'running':
      return `${model.count('tumour')} tumour cells, ${healthy} healthy ones.`;
  }
}

export function start() {
  const say = sayer('cells-say');
  let model = new Tumour(Math.random);
  let levels: number[] = [];
  let sinceSaid = 0;

  const stage = createStage('cells', 600, 600, (g, dt) => {
    const wasRunning = model.outcome === 'running';
    model.step(dt);
    if (wasRunning) levels = [...levels, model.drug].slice(-CHART_POINTS);
    sinceSaid += dt;
    if (sinceSaid > SAY_EVERY_SECONDS || (wasRunning && model.outcome !== 'running')) {
      sinceSaid = 0;
      say(summary(model));
    }
    if (wasRunning && model.outcome !== 'running') record('tumour', STAMPS[model.outcome], model.outcome === 'cured');

    g.fillStyle = '#fbe9a9';
    g.beginPath();
    for (const point of PAPER) g.lineTo(...point);
    g.fill();
    for (const kind of ['healthy', 'tumour'] as const) {
      for (const cell of model.cells) if (cell.kind === kind) drawCell(g, cell);
    }
    drawChart(g, levels);
  });

  byId('dose').addEventListener('click', () => {
    stage.wake();
    model.dose();
  });
  byId('regrow').addEventListener('click', () => {
    stage.wake();
    model = new Tumour(Math.random);
    levels = [];
    say('Growing. Dose when you are ready.');
  });
}

function drawCell(g: CanvasRenderingContext2D, cell: Cell) {
  const { edge, kind } = cell;
  const radius = cell.radius * 1.22 * cell.size * (1 - cell.dying);
  const flatten = kind === 'tumour' ? 1 : 0.72;
  const corner = (i: number): Point => {
    const angle = (i / edge.length) * TAU;
    const reach = radius * edge[i % edge.length];
    return [Math.cos(angle) * reach, Math.sin(angle) * reach * flatten];
  };
  g.save();
  g.translate(cell.x, cell.y);
  g.rotate(cell.turn + cell.dying * 2);
  g.fillStyle = COLOURS[kind][edge[0] > 1 ? 0 : 1];
  g.beginPath();
  for (let i = 0; i <= edge.length; i++) {
    const [x, y] = corner(i);
    const [nextX, nextY] = corner(i + 1);
    g.quadraticCurveTo(x, y, (x + nextX) / 2, (y + nextY) / 2);
  }
  g.fill();
  // Pale and dark centres, so the two kinds differ by more than red and green.
  g.fillStyle = kind === 'tumour' ? '#fff' : NAVY;
  g.beginPath();
  g.ellipse(0, 0, radius * 0.26, radius * 0.18, 0.4, 0, TAU);
  g.fill();
  g.restore();
}

function drawChart(g: CanvasRenderingContext2D, levels: number[]) {
  g.fillStyle = NAVY;
  g.fillRect(4, 492, 592, 104);
  g.fillStyle = '#f7a8c4';
  g.beginPath();
  g.moveTo(14, 588);
  levels.forEach((level, i) => g.lineTo(14 + i * 1.1, 588 - Math.min(level, 3) * 24));
  g.lineTo(14 + levels.length * 1.1, 588);
  g.fill();
  g.fillStyle = '#fff';
  g.font = '600 20px "Hanken Grotesk Variable", sans-serif';
  g.fillText('drug in the blood', 18, 518);
}
