import { flushSync } from 'react-dom';
import { useSettings, type ThemePref } from '@/stores';
import { applyTheme, resolveTheme, systemTheme } from './theme';

/** Where the reveal starts: a click/pointer event or the element that was activated. */
export type RevealOrigin = { clientX: number; clientY: number; currentTarget?: EventTarget | null } | Element | null;

const DURATION = 650;

function prefersReducedMotion() {
  return (
    document.documentElement.classList.contains('a11y-reduce-motion') ||
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  );
}

/** Centre of the reveal: the pointer, or the middle of the control for keyboard activation. */
function originPoint(origin: RevealOrigin): { x: number; y: number } {
  const fallback = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  if (!origin) return fallback;
  if (origin instanceof Element) {
    const r = origin.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }
  // Keyboard "clicks" report 0,0 — use the control itself instead.
  if (origin.clientX === 0 && origin.clientY === 0 && origin.currentTarget instanceof Element) {
    return originPoint(origin.currentTarget);
  }
  return { x: origin.clientX, y: origin.clientY };
}

/**
 * Switches the theme with a circular reveal that grows out of the control the
 * user pressed (View Transitions API). Falls back to the plain colour fade when
 * the browser lacks support or the user asked for reduced motion.
 */
export function switchTheme(next: ThemePref, origin: RevealOrigin = null) {
  const { theme: current, setTheme } = useSettings.getState();
  const system = systemTheme();
  const from = resolveTheme(current, system);
  const to = resolveTheme(next, system);

  if (from === to || typeof document.startViewTransition !== 'function' || prefersReducedMotion()) {
    setTheme(next);
    return;
  }

  const { x, y } = originPoint(origin);
  const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  const root = document.documentElement;
  root.classList.add('theme-switching');

  const transition = document.startViewTransition(() => {
    flushSync(() => setTheme(next));
    applyTheme(to);
  });

  transition.ready
    .then(() => {
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: DURATION, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', pseudoElement: '::view-transition-new(root)' },
      );
    })
    .catch(() => {
      /* transition skipped (e.g. tab hidden) — the theme is already applied */
    });

  const cleanup = () => root.classList.remove('theme-switching');
  transition.finished.then(cleanup, cleanup);
}
