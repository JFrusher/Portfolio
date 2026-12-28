import { sayer } from '../../shared/dom';
import { clamp, TAU, type Point } from '../../shared/maths';
import { record } from '../../shared/scores';
import { createStage } from '../../shared/stage';
import { advance, centimetres, HEART, isOver, LIVES, newRun, vesselCentre, vesselHalfWidth } from './rules';

const WIDTH = 360;
const HEIGHT = 400;
const TIP_Y = 290;
const BELOW_TIP = HEIGHT - TIP_Y;

export function start() {
  const say = sayer('catheter-says');
  let run = newRun();
  let playing = false;
  let aim = run.x;
  let wire: Point[] = [];

  function begin() {
    run = newRun();
    aim = run.x;
    wire = [];
    playing = true;
    say('Going in.');
  }

  function step(dt: number) {
    const before = run;
    run = advance(run, aim, dt);
    wire = [...wire, [run.x, run.distance] as Point].filter(([, distance]) => distance > run.distance - BELOW_TIP);
    if (isOver(run)) {
      playing = false;
      const won = run.touches < LIVES;
      record('catheter', won ? 'Catheter: in the heart' : `Catheter: ${centimetres(run)} cm in`, won);
      if (won) say(`In the heart, 100 cm up, with ${run.touches || 'no'} ${run.touches === 1 ? 'touch' : 'touches'}. Steady hands. Touch to go again.`);
      else       say(`Out after ${centimetres(run)} of 100 cm. Touch to go again.`);
    } else if (run.touches > before.touches) {
      say(`That was a wall. ${LIVES - run.touches} left.`);
    } else if (run.numb === 0 && centimetres(run) % 25 === 0) {
      say(`${centimetres(run)} cm in.`);
    }
  }

  const stage = createStage('catheter', WIDTH, HEIGHT, (g, dt, time) => {
    if (playing) step(dt);
    drawRibs(g, run.distance);
    drawVessel(g, run.distance);
    drawHeart(g, TIP_Y + run.distance - HEART, time);
    g.strokeStyle = '#fff';
    g.lineWidth = 4;
    g.lineCap = 'round';
    g.beginPath();
    if (!wire.length) g.moveTo(vesselCentre(-BELOW_TIP), HEIGHT);
    for (const [x, distance] of wire) g.lineTo(x, TIP_Y + run.distance - distance);
    g.lineTo(run.x, TIP_Y);
    g.stroke();
    g.fillStyle = run.touches && run.numb ? '#ff5a3c' : '#fff';
    g.beginPath();
    g.arc(run.x, TIP_Y, 7, 0, TAU);
    g.fill();
  });

  stage.canvas.addEventListener('pointerdown', (event) => {
    if (!playing) begin();
    aim = stage.at(event)[0];
  });
  stage.canvas.addEventListener('pointermove', (event) => {
    aim = stage.at(event)[0];
  });
  stage.canvas.addEventListener('keydown', (event) => {
    const nudge = { ArrowLeft: -26, ArrowRight: 26 }[event.key];
    if (nudge) {
      event.preventDefault();
      aim = clamp(aim + nudge, 20, WIDTH - 20);
    } else if (event.key === 'Enter' && !playing) {
      begin();
    }
  });
}

function drawRibs(g: CanvasRenderingContext2D, distance: number) {
  g.fillStyle = '#b9bec2';
  g.fillRect(0, 0, WIDTH, HEIGHT);
  g.strokeStyle = '#dfe3e5';
  g.lineWidth = 34;
  for (let rib = -1; rib < 5; rib++) {
    const y = rib * 110 + ((distance * 0.5) % 110);
    g.beginPath();
    g.moveTo(-20, y);
    g.quadraticCurveTo(180, y - 70, 380, y + 10);
    g.stroke();
  }
}

/** A chamber at the end of the vessel, beating. */
function drawHeart(g: CanvasRenderingContext2D, y: number, time: number) {
  if (y < -200) return;
  const beat = 1 + 0.05 * Math.max(0, Math.sin(time * 7)) ** 3;
  g.save();
  g.translate(vesselCentre(HEART), y);
  g.scale(beat, beat);
  g.fillStyle = '#4c5358';
  g.beginPath();
  g.moveTo(0, 60);
  g.bezierCurveTo(-190, -30, -120, -190, 0, -100);
  g.bezierCurveTo(120, -190, 190, -30, 0, 60);
  g.fill();
  g.restore();
}

function drawVessel(g: CanvasRenderingContext2D, distance: number) {
  const at = (y: number) => distance + TIP_Y - y;
  g.fillStyle = '#4c5358';
  g.beginPath();
  // The vessel stops where the heart begins.
  const end = Math.max(0, TIP_Y + distance - HEART);
  for (let y = end; y <= HEIGHT; y += 8) g.lineTo(vesselCentre(at(y)) - vesselHalfWidth(at(y)), y);
  for (let y = HEIGHT; y >= end; y -= 8) g.lineTo(vesselCentre(at(y)) + vesselHalfWidth(at(y)), y);
  g.fill();
}
