import { byId, sayer } from '../../shared/dom';
import { record } from '../../shared/scores';
import { createStage } from '../../shared/stage';
import { FULL_LOAD, land, type Span } from './rules';

const INK = '#111';
const COLOURS = ['#d8201f', '#1a4fa3', '#f5c400', '#fff'];
const BOX_HEIGHT = 44;
const HOOK_Y = 112;
const DECK: Block = { x: 180, w: 230, y: 486, colour: INK };
const GRAVITY = 1500;

interface Block extends Span {
  y: number;
  colour: string;
}
type Falling = Block & { speed: number };
type G = CanvasRenderingContext2D;

export function start() {
  const say = sayer('crane-says');
  let stack: Block[];
  let hanging: Falling | null;
  let dropped: boolean;
  let offcuts: Falling[] = [];
  let swing: number;

  const loaded = () => stack.length - 1;
  const top = () => stack[stack.length - 1];

  function hang() {
    hanging = { x: 0, y: HOOK_Y, w: top().w, colour: COLOURS[loaded() % COLOURS.length], speed: 0 };
    dropped = false;
    swing = 0;
  }
  function newShip() {
    stack = [DECK];
    offcuts = [];
    hang();
  }

  function settle(box: Falling) {
    const y = top().y - BOX_HEIGHT;
    const result = land(top(), box);
    if (!result) {
      offcuts.push(box);
      hanging = null;
      record('port', `Boxes loaded: ${loaded()} of ${FULL_LOAD}`, false);
      say(`In the sea. You loaded ${loaded()}. Press the button for another ship.`);
      return;
    }
    offcuts.push(...result.overhang.map((span) => ({ ...span, y, colour: box.colour, speed: 0 })));
    stack.push({ ...result.kept, y, colour: box.colour });
    if (loaded() === FULL_LOAD) {
      hanging = null;
      record('port', `Boxes loaded: ${FULL_LOAD} of ${FULL_LOAD}`, true);
      say('Seven aboard. The port manager may smile today. Press again for another ship.');
      return;
    }
    say(`${loaded()} aboard, ${FULL_LOAD - loaded()} to go.`);
    hang();
  }

  const fall = (block: Falling, dt: number) => {
    block.speed += GRAVITY * dt;
    block.y += block.speed * dt;
  };

  newShip();
  const stage = createStage('crane', 600, 600, (g, dt) => {
    if (hanging && dropped) {
      fall(hanging, dt);
      if (hanging.y >= top().y - BOX_HEIGHT) settle(hanging);
    } else if (hanging) {
      swing += dt;
      hanging.x = 300 - hanging.w / 2 + Math.sin(swing * (1.5 + loaded() * 0.16) - 1.4) * 190;
    }
    for (const offcut of offcuts) fall(offcut, dt);
    offcuts = offcuts.filter((offcut) => offcut.y < 640);

    drawHarbour(g);
    for (const offcut of offcuts) drawBox(g, offcut);
    for (const box of stack.slice(1)) drawContainer(g, box);
    drawShip(g);
    drawCrane(g, hanging, dropped);
  });

  const press = () => {
    stage.wake();
    if (hanging) {
      dropped = true;
    } else {
      newShip();
      say('New ship.');
    }
  };
  byId('drop').addEventListener('click', press);
  stage.canvas.addEventListener('click', press);
}

function block(g: G, x: number, y: number, w: number, h: number, colour: string, border = 6) {
  g.fillStyle = colour;
  g.fillRect(x, y, w, h);
  g.strokeStyle = INK;
  g.lineWidth = border;
  g.strokeRect(x, y, w, h);
}

const drawBox = (g: G, { x, y, w, colour }: Block) => block(g, x, y, w, BOX_HEIGHT, colour);

function drawContainer(g: G, box: Block) {
  drawBox(g, box);
  g.lineWidth = 2;
  for (let x = box.x + 18; x < box.x + box.w - 8; x += 18) {
    g.beginPath();
    g.moveTo(x, box.y + 9);
    g.lineTo(x, box.y + 35);
    g.stroke();
  }
}

function drawHarbour(g: G) {
  g.fillStyle = '#fff';
  g.fillRect(0, 0, 600, 600);
  block(g, -10, -10, 100, 250, '#f5c400', 8);
  block(g, 470, 60, 140, 190, '#fff', 8);
  block(g, 520, 250, 90, 210, '#d8201f', 8);
  block(g, -10, 240, 60, 230, '#fff', 8);
  block(g, -10, 520, 620, 100, '#1a4fa3', 8);
}

function drawShip(g: G) {
  g.fillStyle = INK;
  g.beginPath();
  for (const [x, y] of [[110, 486], [500, 486], [460, 556], [140, 556]]) g.lineTo(x, y);
  g.fill();
  block(g, 118, 420, 46, 66, '#fff');
}

function drawCrane(g: G, hanging: Block | null, dropped: boolean) {
  g.fillStyle = INK;
  g.fillRect(0, 52, 600, 14);
  if (!hanging) return;
  if (!dropped) {
    const middle = hanging.x + hanging.w / 2;
    g.fillRect(middle - 34, 46, 68, 26);
    g.strokeStyle = INK;
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(middle - 24, 72);
    g.lineTo(hanging.x + 10, hanging.y);
    g.moveTo(middle + 24, 72);
    g.lineTo(hanging.x + hanging.w - 10, hanging.y);
    g.stroke();
  }
  drawBox(g, hanging);
}
