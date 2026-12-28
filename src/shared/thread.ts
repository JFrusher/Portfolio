import { calm } from './dom';
import { clamp, TAU, type Point } from './maths';
import { onSign, readSignature } from './signature';

const SVG = 'http://www.w3.org/2000/svg';
const WIDE = 860;
const SEAM_Y = 78;

/** The squiggle used until the visitor signs. */
const LOOPS: Point[] = Array.from({ length: 40 }, (_, i) => {
  const t = i / 39;
  return [t + 0.16 * Math.sin(t * TAU * 2), 0.5 - 0.45 * Math.sin(t * TAU * 2 - 1.2)];
});

interface Strand {
  section: HTMLElement;
  path: SVGPathElement;
  length: number;
  /** How far down the section the strand goes. */
  reach: number;
}

const strands: Strand[] = [...document.querySelectorAll<HTMLElement>('section[data-thread]')].map((section) => {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('class', 'thread');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(SVG, 'path');
  svg.append(path);
  section.append(svg);
  return { section, path, length: 0, reach: 0 };
});

/** Where the line runs down a section: between the columns, or along the edge when they are stacked. */
function laneX(section: HTMLElement, index: number) {
  const grid = section.querySelector('.in');
  if (!grid) throw new Error(`Section #${section.id} has no .in grid`);
  const [first, second] = [...grid.children].map((child) => child.getBoundingClientRect());
  if (first.bottom <= second.top || second.bottom <= first.top) return index % 2 ? innerWidth - 9 : 9;
  if (first.left > second.left) return (second.right + first.left) / 2;
  return second.left - first.right > 160 ? second.left - 34 : (first.right + second.left) / 2;
}

/** Cross from the last section's lane to this one, tying the squiggle in on the way. */
function seam(from: number, to: number, index: number, squiggle: Point[]): Point[] {
  const wide = innerWidth >= WIDE;
  const [width, height] = wide ? [120, 54] : [92, 54];
  const middle = wide ? (to + innerWidth * (index % 2 ? 0.78 : 0.22)) / 2 : innerWidth / 2;
  const direction = from < middle ? 1 : -1;
  return [
    [from, 0],
    [from, SEAM_Y - 18],
    ...squiggle.map(([x, y]): Point => [middle + direction * (x - 0.5) * width, SEAM_Y + (y - 0.5) * height]),
    [to, SEAM_Y + 30],
  ];
}

function smooth(points: Point[]) {
  let d = `M${points[0]}`;
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = points[i];
    const [nextX, nextY] = points[i + 1];
    d += `Q${x} ${y} ${(x + nextX) / 2} ${(y + nextY) / 2}`;
  }
  return `${d}L${points[points.length - 1]}`;
}

function weave() {
  const squiggle = readSignature()?.outline ?? LOOPS;
  const wobble = innerWidth >= WIDE ? 7 : 3;
  let from = 0;
  strands.forEach((strand, i) => {
    const height = strand.section.offsetHeight;
    const x = laneX(strand.section, i);
    const points: Point[] = i ? seam(from, x, i, squiggle) : [[x, innerWidth >= WIDE ? height * 0.2 : height - 90]];
    if (i < strands.length - 1) {
      for (let y = points[points.length - 1][1] + 40; y < height; y += 60) points.push([x + Math.sin(y * 0.021 + i) * wobble, y]);
      points.push([x, height]);
    } else {
      points.pop();
    }
    strand.path.setAttribute('d', smooth(points));
    strand.reach = points[points.length - 1][1];
    strand.length = strand.path.getTotalLength();
    strand.path.style.strokeDasharray = String(strand.length);
    from = x;
  });
  pull();
}

const drawnShare = ({ section, reach }: Strand) =>
  calm.matches ? 1 : clamp(((innerHeight * 0.72 - section.getBoundingClientRect().top) / reach) * 1.15);

/** Draw as much of each strand as the visitor has scrolled to. */
function pull() {
  for (const strand of strands) strand.path.style.strokeDashoffset = String(strand.length * (1 - drawnShare(strand)));
}

/** Where the drawn line ends right now, in window coordinates. */
export function tip(): Point {
  const strand = strands.findLast((each) => drawnShare(each) > 0) ?? strands[0];
  const { x, y } = strand.path.getPointAtLength(strand.length * drawnShare(strand));
  const { left, top } = strand.section.getBoundingClientRect();
  return [left + x, top + y];
}

addEventListener('scroll', pull, { passive: true });
new ResizeObserver(weave).observe(document.body);
onSign(weave);
