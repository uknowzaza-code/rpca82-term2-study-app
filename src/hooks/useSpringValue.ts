import { useEffect, useRef, useState } from 'react';
import {
  SPRING_PRESETS,
  createSpring,
  prefersReducedMotion,
  type SpringInstance,
  type SpringPreset,
} from '../utils/d3motion';

/**
 * Drives a numeric value toward `target` using D3 Motion spring physics and
 * requestAnimationFrame. Snaps immediately when `prefersReducedMotion()` is
 * true and cancels pending animation frames on unmount.
 */
export function useSpringValue(
  target: number,
  preset: SpringPreset = 'settle',
): number {
  const resolved =
    typeof preset === 'string'
      ? (SPRING_PRESETS[preset] ?? SPRING_PRESETS.settle)
      : preset;
  const stiffness = resolved.stiffness;
  const damping = resolved.damping;

  const [value, setValue] = useState<number>(target);
  const springRef = useRef<SpringInstance | null>(null);

  if (springRef.current === null) {
    springRef.current = createSpring(target, { stiffness, damping });
  }

  useEffect(() => {
    const spring = springRef.current;
    if (!spring) {
      return;
    }

    if (
      prefersReducedMotion() ||
      typeof requestAnimationFrame !== 'function' ||
      typeof cancelAnimationFrame !== 'function'
    ) {
      spring.snap(target);
      setValue(target);
      return;
    }

    spring.setTarget(target, { stiffness, damping });

    if (spring.isSettled()) {
      spring.snap(target);
      setValue(target);
      return;
    }

    let rafId: number | null = null;
    let lastTime: number | null = null;

    const tick = (now: number) => {
      if (prefersReducedMotion()) {
        spring.snap(target);
        setValue(target);
        rafId = null;
        return;
      }

      const rawDt = lastTime === null ? 1 / 60 : (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(Math.max(rawDt, 1 / 240), 0.05);

      const next = spring.step(dt);
      if (spring.isSettled()) {
        spring.snap(target);
        setValue(target);
        rafId = null;
        return;
      }

      setValue(next);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
      }
    };
  }, [target, stiffness, damping]);

  return value;
}
