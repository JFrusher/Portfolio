import { byId } from '../../shared/dom';
import { onScore } from '../../shared/scores';

const slots = [...byId('tests').querySelectorAll<HTMLAnchorElement>('a[data-test]')];

onScore((test, words) => {
  const slot = slots.find((each) => each.dataset.test === test);
  if (!slot) throw new Error(`No stamp for ${test}`);
  slot.textContent = words;
  slot.classList.add('stamped');
  const done = slots.filter((each) => each.classList.contains('stamped')).length;
  byId('verdict').textContent = done === slots.length ? 'You. All of it. Thank you.' : `You, ${done} of ${slots.length} so far`;
});

// The stamps land one after another when the sheet comes into view.
new IntersectionObserver(([sheet]) => {
  byId('tests').classList.toggle('landed', sheet.isIntersecting);
}, { threshold: 0.35 }).observe(byId('tests'));
