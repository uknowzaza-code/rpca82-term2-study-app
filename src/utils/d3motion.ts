/**
 * Strictly typed TypeScript port of d3motion-core.js for interactive spring physics
 * and deterministic easing functions.
 */

export interface SpringConfig {
  stiffness: number;
  damping: number;
}

export type SpringPresetName =
  | 'follow'
  | 'settle'
  | 'soft'
  | 'lead'
  | 'trail'
  | 'pop'
  | 'fade';

export type SpringPreset = SpringPresetName | SpringConfig;

export interface SpringInstance {
  readonly value: number;
  readonly velocity: number;
  readonly target: number;
  setTarget(next: number, overridePreset?: SpringPreset): void;
  snap(next: number): void;
  step(dt?: number): number;
  isSettled(eps?: number): boolean;
}

/** Clamps `x` to the inclusive range `[a, b]`. */
export const clamp = (x: number, a = 0, b = 1): number =>
  Math.min(b, Math.max(a, x));

/** Linearly interpolates between `a` and `b` at progress `p`. */
export const mix = (a: number, b: number, p: number): number =>
  a + (b - a) * p;

/** Maps `t` in `[a, b]` to a clamped `[0, 1]` segment progress. */
export const seg = (t: number, a: number, b: number): number => {
  if (b === a) {
    return t >= b ? 1 : 0;
  }
  return clamp((t - a) / (b - a));
};

const sprRaw = (p: number): number =>
  1 -
  Math.exp(-6.5 * p) *
    (Math.cos(9.86 * p) + (6.5 / 9.86) * Math.sin(9.86 * p));

const SPR_NORM = sprRaw(1);

/** From-rest damped spring curve (~12% overshoot, normalized to 1 at p = 1). */
export const spring = (p: number): number =>
  p <= 0 ? 0 : p >= 1 ? 1 : sprRaw(p) / SPR_NORM;

const softRaw = (q: number): number => 1 - Math.exp(-7 * q) * (1 + 7 * q);

const SOFT_NORM = softRaw(1);

/** Critically damped curve (zero overshoot, zero initial velocity). */
export const soft = (p: number): number =>
  p <= 0 ? 0 : p >= 1 ? 1 : softRaw(p) / SOFT_NORM;

const EXPO_NORM = 1 - Math.pow(2, -10);

/** Ease-out exponential curve for small opacity reveals. */
export const expo = (p: number): number =>
  p <= 0 ? 0 : p >= 1 ? 1 : (1 - Math.pow(2, -10 * p)) / EXPO_NORM;

/** Quintic in-out easing curve for smooth camera/panel travel. */
export const io = (p: number): number => {
  const t = clamp(p);
  return t < 0.5 ? 16 * t ** 5 : 1 - Math.pow(-2 * t + 2, 5) / 2;
};

/** Interactive spring physics presets from D3 Motion Engine. */
export const SPRING_PRESETS: Record<SpringPresetName, Readonly<SpringConfig>> = {
  follow: { stiffness: 900, damping: 50 },
  settle: { stiffness: 280, damping: 22 },
  soft: { stiffness: 260, damping: 24 },
  lead: { stiffness: 620, damping: 36 },
  trail: { stiffness: 190, damping: 19 },
  pop: { stiffness: 520, damping: 16 },
  fade: { stiffness: 420, damping: 32 },
};

function resolvePreset(preset: SpringPreset): SpringConfig {
  const source =
    typeof preset === 'string'
      ? (SPRING_PRESETS[preset] ?? SPRING_PRESETS.settle)
      : preset;
  return {
    stiffness: source.stiffness,
    damping: source.damping,
  };
}

/**
 * Creates a semi-implicit Euler spring integrator with sub-stepping at <= 1/120s
 * for frame-rate independent UI motion.
 */
export function createSpring(
  initial = 0,
  preset: SpringPreset = 'settle',
): SpringInstance {
  const cfg = resolvePreset(preset);
  let x = initial;
  let v = 0;
  let target = initial;

  return {
    get value(): number {
      return x;
    },
    get velocity(): number {
      return v;
    },
    get target(): number {
      return target;
    },
    setTarget(next: number, overridePreset?: SpringPreset): void {
      target = next;
      if (overridePreset !== undefined) {
        const nextCfg = resolvePreset(overridePreset);
        cfg.stiffness = nextCfg.stiffness;
        cfg.damping = nextCfg.damping;
      }
    },
    snap(next: number): void {
      x = next;
      target = next;
      v = 0;
    },
    step(dt = 1 / 60): number {
      if (dt <= 0) {
        return x;
      }
      const safeDt = Math.min(dt, 0.1);
      const steps = Math.max(1, Math.ceil(safeDt / (1 / 120)));
      const h = safeDt / steps;
      for (let i = 0; i < steps; i++) {
        const force = -cfg.stiffness * (x - target) - cfg.damping * v;
        v += force * h;
        x += v * h;
      }
      return x;
    },
    isSettled(eps = 0.001): boolean {
      return Math.abs(x - target) < eps && Math.abs(v) < eps;
    },
  };
}

/**
 * Returns true when the user agent requests reduced motion.
 * Safe in SSR and jsdom environments where matchMedia may be absent.
 */
export function prefersReducedMotion(): boolean {
  if (
    typeof window === 'undefined' ||
    typeof window.matchMedia !== 'function'
  ) {
    return false;
  }
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}
