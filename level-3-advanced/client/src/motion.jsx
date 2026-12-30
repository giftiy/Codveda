import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

/** True when the visitor asked their system to reduce animation. The CSS follows the same setting. */
export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Runs a state update and lets elements with a view-transition-name glide to their new place.
 * Browsers without view transitions simply show the result.
 */
export function animateUpdate(update) {
  const skip = !document.startViewTransition || document.hidden || prefersReducedMotion() || document.querySelector('dialog[open]');
  if (skip) {
    update();
    return;
  }
  const transition = document.startViewTransition(() => flushSync(update));
  transition.ready.catch(() => {}); // rejected when a newer transition replaces this one
}

/** Tells when an element first scrolls into view. */
export function useInView(threshold = 0.2) {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setInView(true);
      observer.disconnect();
    }, { threshold });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [threshold]);

  return [ref, inView];
}

/** Fades its content in when it scrolls into view. */
export function Reveal({ as: Tag = 'div', className = '', children, ...props }) {
  const [ref, inView] = useInView();
  return <Tag ref={ref} className={`reveal ${inView ? 'in' : ''} ${className}`} {...props}>{children}</Tag>;
}

/** Counts from the previous value to the new one. */
export function CountUp({ value }) {
  const [shown, setShown] = useState(() => (prefersReducedMotion() || document.hidden ? value : 0));
  const current = useRef(shown);

  useEffect(() => {
    const from = current.current;
    if (from === value) return undefined;
    const duration = prefersReducedMotion() || document.hidden ? 0 : 700;
    const start = performance.now();
    let frame;
    function step(now) {
      const progress = duration ? Math.min(1, Math.max(0, (now - start) / duration)) : 1;
      current.current = Math.round(from + (value - from) * (1 - (1 - progress) ** 3));
      setShown(current.current);
      if (progress < 1) frame = requestAnimationFrame(step);
    }
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return shown;
}
