import { byId, sayer } from '../../shared/dom';
import { TAU } from '../../shared/maths';
import { record } from '../../shared/scores';
import { FIRST_SEATS, granted, swap, WISHES, type Guest } from './rules';

export function start() {
  const say = sayer('table-says');
  const table = byId('table');
  const chairs = [...table.querySelectorAll<HTMLButtonElement>('button[data-guest]')];
  const wishes = [...byId('wishes').children];
  let seats = FIRST_SEATS;
  let picked: Guest | null = null;

  function show() {
    for (const chair of chairs) {
      const guest = chair.dataset.guest as Guest;
      const angle = (seats.indexOf(guest) / seats.length) * TAU - Math.PI / 2;
      chair.style.left = `${50 + Math.cos(angle) * 38}%`;
      chair.style.top = `${50 + Math.sin(angle) * 40}%`;
      chair.setAttribute('aria-pressed', String(guest === picked));
    }
    WISHES.forEach((wish, i) => {
      const happy = granted(wish, seats);
      wishes[i].classList.toggle('granted', happy);
      wishes[i].querySelector('svg')!.setAttribute('aria-label', happy ? 'Sorted' : 'Not yet');
    });
    const tied = WISHES.every((wish) => granted(wish, seats));
    table.classList.toggle('tied', tied);
    if (tied) record('knotwork', 'Guests: all happy', true);
    if (picked) say(`Now tap who ${picked} should swap with.`);
    else say(tied ? 'Everyone is happy. That never happens.' : 'Tap two people to swap them.');
  }

  for (const chair of chairs) {
    chair.addEventListener('click', () => {
      const guest = chair.dataset.guest as Guest;
      if (picked) {
        seats = swap(seats, picked, guest);
        picked = null;
      } else {
        picked = guest;
      }
      show();
    });
  }
  show();
}
