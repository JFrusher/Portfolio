export const WIDTH = 360;
const REACH = 18;

export interface Ship {
  home: number;
  sway: number;
  phase: number;
  found: boolean;
}

export const fleet = (): Ship[] => [
  { home: 72, sway: 0.126, phase: 0, found: false },
  { home: 186, sway: -0.09, phase: 2, found: false },
  { home: 294, sway: 0.072, phase: 4, found: false },
];

/** Bearing in degrees, which is also the distance across the display. */
export const bearing = (ship: Ship, time: number) => ship.home + Math.sin(time * ship.sway + ship.phase) * 21;

export const contactAt = (ships: Ship[], x: number, time: number) =>
  ships.find((ship) => Math.abs(bearing(ship, time) - x) < REACH);
