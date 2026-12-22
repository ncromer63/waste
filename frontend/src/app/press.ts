/**
 * Basilan noktadan yayilan dalga. Tek dinleyici butun tuslara yeter; DOM'a eleman eklenmez,
 * yalniz ::after uzerinde transform ve opacity oynar.
 */
const TARGETS = ':is(a, button).rounded-action, .press';
const DURATION_MS = 520;

export function listenForPress(): void {
  if (!('animate' in Element.prototype)) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let last: Animation | undefined;

  document.addEventListener(
    'pointerdown',
    (event) => {
      if (reduced.matches || event.button !== 0 || !(event.target instanceof Element)) return;
      const el = event.target.closest<HTMLElement>(TARGETS);
      if (!el || el.matches(':disabled, [aria-disabled="true"]')) return;

      const box = el.getBoundingClientRect();
      const x = event.clientX - box.left;
      const y = event.clientY - box.top;
      const radius = Math.hypot(Math.max(x, box.width - x), Math.max(y, box.height - y));
      el.style.setProperty('--press-x', `${x - radius}px`);
      el.style.setProperty('--press-y', `${y - radius}px`);
      el.style.setProperty('--press-size', `${radius * 2}px`);
      last = el.animate(
        [
          { transform: 'scale(0.15)', opacity: 0.2 },
          { transform: 'scale(1)', opacity: 0.14, offset: 0.55 },
          { transform: 'scale(1)', opacity: 0 },
        ],
        { duration: DURATION_MS, easing: 'cubic-bezier(0.23, 1, 0.32, 1)', pseudoElement: '::after' },
      );
    },
    { passive: true },
  );
  // Parmak kaydirmaya basladiysa bu bir basma degildir.
  document.addEventListener('pointercancel', () => last?.cancel(), { passive: true });
}
