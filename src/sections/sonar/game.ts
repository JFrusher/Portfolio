import { sayer } from '../../shared/dom';
import { clamp } from '../../shared/maths';
import { record } from '../../shared/scores';
import { createStage } from '../../shared/stage';
import { bearing, contactAt, fleet, WIDTH } from './rules';

const HEIGHT = 400;
const PICTURE_HEIGHT = 374;
const PIXEL = 3;
const COLUMNS = WIDTH / PIXEL;
const LINES = 134;
const LINES_PER_SECOND = 14;
const MARK_SECONDS = 1.6;
const GREEN = '#8dffb0';

export function start() {
  const say = sayer('sonar-says');
  const ships = fleet();
  const picture = document.createElement('canvas');
  picture.width = COLUMNS;
  picture.height = LINES;
  const pen = picture.getContext('2d')!;
  let time = 0;
  let owed = LINES / LINES_PER_SECOND;
  let marks: { x: number; y: number; left: number; hit: boolean }[] = [];
  let cursor: number | null = null;

  /** One sweep of noise, slightly brighter where a ship is, pushed in at the top. */
  function sweep() {
    pen.drawImage(picture, 0, 1);
    const line = pen.createImageData(COLUMNS, 1);
    for (let column = 0; column < COLUMNS; column++) {
      let level = Math.random() ** 3 * 0.55;
      for (const ship of ships) {
        const off = Math.abs(column - bearing(ship, time) / PIXEL);
        if (off < 1.6) level += (ship.found ? 0.75 : 0.24) * (1 - off / 1.8) * (Math.random() + 0.35);
      }
      line.data.set([level * 110, level * 255, level * 150, 255], column * 4);
    }
    pen.putImageData(line, 0, 0);
  }

  const stage = createStage('sonar', WIDTH, HEIGHT, (g, dt) => {
    for (owed += dt; owed > 1 / LINES_PER_SECOND; owed -= 1 / LINES_PER_SECOND) {
      time += 1 / LINES_PER_SECOND;
      sweep();
    }
    g.imageSmoothingEnabled = false;
    g.drawImage(picture, 0, 0, WIDTH, PICTURE_HEIGHT);
    g.fillStyle = GREEN;
    g.font = '15px "Courier Prime", monospace';
    g.textAlign = 'center';
    for (const degrees of [45, 135, 225, 315]) g.fillText(String(degrees).padStart(3, '0'), degrees, HEIGHT - 6);
    if (cursor !== null) g.fillRect(cursor - 1, 0, 2, PICTURE_HEIGHT);
    g.lineWidth = 2;
    for (const mark of marks) {
      mark.left -= dt;
      g.globalAlpha = clamp(mark.left);
      g.strokeStyle = mark.hit ? GREEN : '#ff7a5c';
      g.strokeRect(mark.x - 13, mark.y - 13, 26, 26);
    }
    g.globalAlpha = 1;
    marks = marks.filter((mark) => mark.left > 0);
  });

  function listenAt(x: number, y: number) {
    // Lower on the picture is further back in time.
    const ship = contactAt(ships, x, time - (y / PICTURE_HEIGHT) * (LINES / LINES_PER_SECOND));
    marks.push({ x, y, left: MARK_SECONDS, hit: Boolean(ship) });
    if (!ship) return say('Nothing there. Probably whales.');
    ship.found = true;
    const hidden = ships.filter(({ found }) => !found).length;
    record('sonar', `Ships found: ${ships.length - hidden} of ${ships.length}`, true);
    say(hidden ? `Contact, bearing ${String(Math.round(x)).padStart(3, '0')}. ${hidden} left.` : 'All three found. They still have no idea you are here.');
  }

  stage.canvas.addEventListener('click', (event) => listenAt(...stage.at(event)));
  stage.canvas.addEventListener('keydown', (event) => {
    const step = { ArrowLeft: -6, ArrowRight: 6 }[event.key];
    if (step) {
      event.preventDefault();
      cursor = clamp((cursor ?? WIDTH / 2) + step, 0, WIDTH);
    } else if (event.key === 'Enter') {
      listenAt(cursor ?? WIDTH / 2, 20);
    }
  });
}
