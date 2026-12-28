import { byId, sayer } from '../../shared/dom';
import { clamp, ease, mix, TAU, type Point } from '../../shared/maths';
import { record } from '../../shared/scores';
import { createStage } from '../../shared/stage';
import { advance, CLINIC, DAY_SECONDS, ENOUGH, handOver, HOSPITAL, inRange, isBroken, newMail, PIECES, RANGE, type Kind, type Vehicle } from './rules';

const INK = '#1c2a57';
const PAPER = '#eef6fb';
const RED = '#d3202e';
const STAMP_COLOURS = [RED, '#1c4fa0', '#0f7a5a', '#b5620a'];
const STAMP = 40;
const NAMES: Record<Kind, string> = { ambulance: 'ambulance', van: 'van', motorbike: 'motorbike' };

type G = CanvasRenderingContext2D;

export function start() {
  const say = sayer('mail-says');
  const button = byId<HTMLButtonElement>('hand-over');
  // Phones get the same map stood on its end.
  const tall = matchMedia('(max-width: 859px)').matches;
  const [width, height] = tall ? [520, 760] : [1200, 520];
  const place = (along: number, across: number): Point => (tall ? [across * width, along * height] : [along * width, across * height]);
  const road = (which: number, along: number): Point => {
    const t = clamp((along - CLINIC - RANGE) / (HOSPITAL - CLINIC - RANGE));
    const bow = Math.sin(t * Math.PI) * [-0.3, 0.04, 0.32][which] + Math.sin(t * TAU * 2) * 0.03;
    return place(along, 0.5 + bow);
  };
  const clinic = place(CLINIC, 0.5);
  const hospital = place(HOSPITAL, 0.5);
  const ring = RANGE * (tall ? height : width);

  const sheet = (i: number): Point => (tall ? [330 + (i % 4) * 46, 34 + Math.floor(i / 4) * 48] : [40 + (i % 6) * 48, 424 + Math.floor(i / 6) * 50]);
  const tray = (i: number): Point => (tall ? [36 + i * 46, 698] : [972 + i * 48, 424]);

  /** Where each stamp is drawn. It slides towards wherever the piece really is. */
  const stamps = Array.from({ length: PIECES }, (_, i): Point => [...sheet(i)]);
  let mail = newMail();
  let night = 0;

  const stage = createStage('mail', width, height, (g, dt, time) => {
    const before = mail;
    mail = advance(mail, dt, Math.random);
    announce(before.outcome, before.vehicles);
    slide(dt);
    night = mix(night, mail.outcome === 'opened' ? 0 : clamp(mail.day / DAY_SECONDS) ** 2, ease(dt, 0.4));

    drawLand(g);
    for (const which of [0, 1, 2]) drawRoad(g, which);
    g.strokeStyle = RED;
    g.lineWidth = 3;
    g.setLineDash([9, 9]);
    g.lineDashOffset = -time * 14;
    disc(g, clinic, ring, mail.vehicles.some(inRange) ? '#d3202e26' : '#d3202e0d');
    g.stroke();
    g.setLineDash([]);
    house(g, tall ? [clinic[0] - 92, clinic[1]] : [clinic[0], clinic[1] - 88], 'clinic', 54);
    house(g, tall ? hospital : [hospital[0] + 34, hospital[1]], 'hospital', 84);
    for (const vehicle of mail.vehicles) drawVehicle(g, vehicle, time);
    g.fillStyle = `rgb(28 42 87 / ${night * 0.45})`;
    g.fillRect(0, 0, width, height);
    drawTray(g);
    for (let i = PIECES; i > 0; i--) drawStamp(g, stamps[i - 1], i);
    if (mail.outcome !== 'waiting') postmark(g);
  });

  function announce(outcome: string, vehicles: Vehicle[]) {
    if (mail.outcome !== outcome) {
      button.textContent = 'Write another message';
      record('satchel', mail.outcome === 'opened' ? 'Message: opened' : 'Message: flagged', mail.outcome === 'opened');
      say(
        mail.outcome === 'opened'
          ? `Opened at the hospital. ${mail.arrived.length} pieces got there, and four were enough.`
          : "Not delivered, and the clinic knows it. They'll pick up another way to call. Try spreading the pieces out.",
      );
      return;
    }
    if (outcome !== 'waiting') return;
    const stopped = mail.vehicles.find((v) => isBroken(v) && vehicles.some((old) => old.breaksAt === v.breaksAt && !isBroken(old)));
    if (stopped) say(`The ${NAMES[stopped.kind]} broke down with ${count(stopped.pieces.length)} on board. ${progress()}`);
    else if (vehicles.some((old) => old.pieces.length && !mail.vehicles.some((v) => v.breaksAt === old.breaksAt && v.pieces[0] === old.pieces[0]))) say(progress());
  }
  const count = (pieces: number) => (pieces === 1 ? '1 piece' : `${pieces} pieces`);
  const progress = () => `${mail.arrived.length} of ${ENOUGH} at the hospital, ${mail.left.length} left to send.`;

  function slide(dt: number) {
    const share = ease(dt, 0.12);
    const go = (piece: number, [x, y]: Point) => {
      const at = stamps[piece - 1];
      at[0] = mix(at[0], x, share);
      at[1] = mix(at[1], y, share);
    };
    for (const piece of mail.left) go(piece, sheet(piece - 1));
    mail.arrived.forEach((piece, i) => go(piece, tray(i % ENOUGH)));
    for (const vehicle of mail.vehicles) {
      const [x, y] = road(vehicle.road, vehicle.at);
      vehicle.pieces.forEach((piece, i) => go(piece, [x + (i - (vehicle.pieces.length - 1) / 2) * 42, y - 52]));
    }
  }

  function press() {
    stage.wake();
    if (mail.outcome !== 'waiting') {
      mail = newMail();
      button.textContent = 'Hand over a piece';
      say('New message, 12 fresh pieces.');
      return;
    }
    const given = handOver(mail);
    if (!given) {
      say(mail.left.length ? 'Nobody in range can take it. Wait for one to enter the ring.' : 'All 12 are on their way. Fingers crossed.');
      return;
    }
    mail = given.mail;
    say(`The ${NAMES[given.to.kind]} has ${count(given.to.pieces.length)}. ${mail.left.length} left to send.`);
  }
  button.addEventListener('click', press);
  stage.canvas.addEventListener('click', press);

  function drawLand(g: G) {
    g.fillStyle = PAPER;
    g.fillRect(0, 0, width, height);
    g.strokeStyle = '#1c2a5722';
    g.lineWidth = 2;
    // A mountain in contour lines.
    const [x, y] = place(0.56, 0.3);
    for (let ringNo = 1; ringNo < 9; ringNo++) {
      g.beginPath();
      for (let a = 0; a < TAU; a += 0.12) {
        const r = ringNo * 26 * (1 + 0.16 * Math.sin(a * 3 + 1) + 0.08 * Math.sin(a * 5 + ringNo * 0.5));
        g.lineTo(x + Math.cos(a) * r * 1.3, y + Math.sin(a) * r);
      }
      g.closePath();
      g.stroke();
    }
  }

  function drawRoad(g: G, which: number) {
    g.lineJoin = 'round';
    for (const [colour, thickness] of [[INK, 26], ['#fff', 20]] as const) {
      g.strokeStyle = colour;
      g.lineWidth = thickness;
      g.beginPath();
      for (let along = -0.1; along <= HOSPITAL; along += 0.02) g.lineTo(...road(which, along));
      g.stroke();
    }
  }

  function drawVehicle(g: G, vehicle: Vehicle, time: number) {
    const broken = isBroken(vehicle);
    const [x, y] = road(vehicle.road, vehicle.at);
    g.save();
    g.translate(x, y - (broken ? 0 : Math.abs(Math.sin(time * 14)) * 1.5));
    if (broken) g.rotate(0.14);
    g.strokeStyle = INK;
    g.lineWidth = 3;
    g.lineJoin = 'round';
    if (vehicle.kind === 'motorbike') {
      g.beginPath();
      for (const point of [[-15, 6], [-4, -8], [9, -8], [16, 6]]) g.lineTo(point[0], point[1]);
      g.stroke();
      disc(g, [2, -21], 7, '#0f7a5a');
      g.stroke();
    } else {
      g.fillStyle = vehicle.kind === 'van' ? '#ffc62e' : '#fff';
      g.beginPath();
      for (const point of [[-30, 7], [-30, -22], [14, -22], [28, -8], [28, 7]]) g.lineTo(point[0], point[1]);
      g.closePath();
      g.fill();
      g.stroke();
      if (vehicle.kind === 'ambulance') {
        g.fillStyle = RED;
        g.fillRect(-29, -10, 56, 6);
        g.fillStyle = Math.sin(time * 9) > 0 ? '#1c4fa0' : '#8fc4ff';
        g.fillRect(-8, -29, 12, 6);
      }
    }
    for (const wheel of [-16, 16]) disc(g, [wheel, 8], 7, INK);
    g.restore();
    if (!broken) return;
    for (let puff = 0; puff < 3; puff++) {
      const rise = (time * 0.6 + puff / 3) % 1;
      disc(g, [x + 24 + rise * 14, y - 16 - rise * 34], 5 + rise * 9, `rgb(28 42 87 / ${0.45 * (1 - rise)})`);
    }
  }

  function drawTray(g: G) {
    for (let i = 0; i < ENOUGH; i++) {
      const [x, y] = tray(i);
      g.fillStyle = '#fff';
      g.fillRect(x - STAMP / 2, y - STAMP / 2, STAMP, STAMP);
      g.strokeStyle = INK;
      g.lineWidth = 2;
      g.setLineDash([5, 5]);
      g.strokeRect(x - STAMP / 2, y - STAMP / 2, STAMP, STAMP);
      g.setLineDash([]);
    }
  }

  function postmark(g: G) {
    const opened = mail.outcome === 'opened';
    g.save();
    g.translate(width / 2, height / 2);
    g.rotate(-0.16);
    disc(g, [0, 0], 118, '#fffffff2');
    g.strokeStyle = g.fillStyle = opened ? '#0f7a5a' : RED;
    g.lineWidth = 7;
    g.stroke();
    g.lineWidth = 3;
    g.beginPath();
    g.arc(0, 0, 104, 0, TAU);
    g.stroke();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '700 42px "Stardos Stencil", serif';
    if (opened) {
      g.fillText('Opened', 0, 0);
    } else {
      g.fillText('Not', 0, -22);
      g.fillText('delivered', 0, 22);
    }
    g.restore();
  }
}

function disc(g: G, [x, y]: Point, radius: number, colour: string) {
  g.fillStyle = colour;
  g.beginPath();
  g.arc(x, y, radius, 0, TAU);
  g.fill();
}

function house(g: G, [x, y]: Point, name: string, size: number) {
  g.fillStyle = '#fff';
  g.strokeStyle = INK;
  g.lineWidth = 4;
  g.lineJoin = 'round';
  g.beginPath();
  for (const [dx, dy] of [[-0.5, 0.35], [-0.5, -0.2], [0, -0.6], [0.5, -0.2], [0.5, 0.35]]) g.lineTo(x + dx * size, y + dy * size);
  g.closePath();
  g.fill();
  g.stroke();
  g.fillStyle = INK;
  g.fillRect(x - size * 0.1, y, size * 0.2, size * 0.35);
  g.font = '700 22px "Stardos Stencil", serif';
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  g.fillText(name, x, y + size * 0.35 + 24);
}

function drawStamp(g: G, [x, y]: Point, piece: number) {
  const half = STAMP / 2;
  g.fillStyle = '#fff';
  g.fillRect(x - half, y - half, STAMP, STAMP);
  // Punched holes along the edge.
  g.strokeStyle = INK;
  g.lineCap = 'round';
  g.lineWidth = 3;
  g.setLineDash([0, 6.65]);
  g.strokeRect(x - half, y - half, STAMP, STAMP);
  g.setLineDash([]);
  g.lineCap = 'butt';
  g.fillStyle = STAMP_COLOURS[piece % STAMP_COLOURS.length];
  g.fillRect(x - half + 5, y - half + 5, STAMP - 10, STAMP - 10);
  g.fillStyle = '#fff';
  g.font = '700 20px "Stardos Stencil", serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(String(piece), x, y + 1);
}
