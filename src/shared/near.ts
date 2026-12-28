import { byId } from './dom';

/** Fetch a game's code just before its canvas scrolls into view. */
export function whenNear(id: string, load: () => Promise<{ start: () => void }>) {
  const observer = new IntersectionObserver(
    async ([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      const game = await load();
      game.start();
    },
    { rootMargin: '100% 0px' },
  );
  observer.observe(byId(id));
}
