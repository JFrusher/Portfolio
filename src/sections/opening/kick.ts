import { clamp, mix } from '../../shared/maths';
import { tip } from '../../shared/thread';

const SECONDS = 2.3;
/** Shares of the flight: up off the boot, down on the end of the line, then away. */
const CAUGHT = 0.32;
const LOOSE = 0.86;
/** How wide the canvas looks once the ball is off the page. The ball is two thirds of it. */
const FLIGHT_WIDTH = 190;
const smooth = (t: number) => t * t * (3 - 2 * t);

/** Kick the ball off its page. It drags the line down to the target section, and the visitor with it. */
export function kick(ball: HTMLElement, target: HTMLElement, landed: () => void) {
  const from = scrollY;
  const to = from + target.getBoundingClientRect().top;
  const home = ball.getBoundingClientRect();
  const homeX = home.left + home.width / 2;
  const homeY = home.top + home.height / 2;
  const began = performance.now();
  const page = ball.closest('section')!;
  page.classList.add('kicked');

  let stopped = false;
  const stop = () => {
    stopped = true;
  };
  // The visitor's own scroll always wins.
  addEventListener('wheel', stop, { passive: true });
  addEventListener('touchmove', stop, { passive: true });

  function frame(now: number) {
    const t = clamp((now - began) / 1000 / SECONDS);
    if (stopped || t === 1) {
      removeEventListener('wheel', stop);
      removeEventListener('touchmove', stop);
      ball.style.transform = '';
      page.classList.remove('kicked');
      landed();
      if (!stopped) location.hash = target.id;
      return;
    }
    scrollTo({ top: mix(from, to, smooth(clamp((t - 0.14) / (LOOSE - 0.14)))), behavior: 'instant' });
    const [lineX, lineY] = tip();
    const caught = smooth(clamp(t / CAUGHT));
    const loose = clamp((t - LOOSE) / (1 - LOOSE));
    const hop = Math.sin(clamp(t / CAUGHT) * Math.PI) * innerHeight * 0.3;
    const x = mix(homeX, lineX, caught) + loose * innerWidth * 0.5;
    const y = mix(homeY, lineY, caught) - hop + loose * loose * innerHeight;
    // The ball sits in the page, so undo the scrolling to place it on the screen.
    const scale = mix(1, FLIGHT_WIDTH / home.width, caught);
    ball.style.transform = `translate(${x - homeX}px, ${y - homeY + scrollY - from}px) rotate(${t * 1100}deg) scale(${scale})`;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
