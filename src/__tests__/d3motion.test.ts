import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  clamp,
  mix,
  seg,
  spring,
  soft,
  expo,
  io,
  SPRING_PRESETS,
  createSpring,
  prefersReducedMotion,
  type SpringPresetName,
} from '../utils/d3motion';

describe('d3motion', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('math and curve helpers', () => {
    it('clamps values to [a, b] with default [0, 1]', () => {
      expect(clamp(-0.5)).toBe(0);
      expect(clamp(0.4)).toBe(0.4);
      expect(clamp(1.5)).toBe(1);
      expect(clamp(5, 10, 20)).toBe(10);
      expect(clamp(15, 10, 20)).toBe(15);
      expect(clamp(25, 10, 20)).toBe(20);
    });

    it('linearly interpolates with mix(a, b, p)', () => {
      expect(mix(10, 20, 0)).toBe(10);
      expect(mix(10, 20, 0.5)).toBe(15);
      expect(mix(10, 20, 1)).toBe(20);
      expect(mix(-10, 10, 0.25)).toBe(-5);
    });

    it('maps segment progress cleanly with seg(t, a, b)', () => {
      expect(seg(0, 2, 6)).toBe(0);
      expect(seg(2, 2, 6)).toBe(0);
      expect(seg(4, 2, 6)).toBe(0.5);
      expect(seg(6, 2, 6)).toBe(1);
      expect(seg(10, 2, 6)).toBe(1);

      expect(seg(4, 5, 5)).toBe(0);
      expect(seg(5, 5, 5)).toBe(1);
      expect(seg(6, 5, 5)).toBe(1);
    });

    it('normalizes spring, soft, expo, and io boundary values to exact 0 and 1', () => {
      expect(spring(0)).toBe(0);
      expect(spring(1)).toBe(1);
      expect(spring(-0.2)).toBe(0);
      expect(spring(1.2)).toBe(1);
      expect(spring(0.5)).toBeGreaterThan(0);

      expect(soft(0)).toBe(0);
      expect(soft(1)).toBe(1);
      expect(soft(-0.2)).toBe(0);
      expect(soft(1.2)).toBe(1);
      expect(soft(0.5)).toBeGreaterThan(0);
      expect(soft(0.5)).toBeLessThan(1);

      expect(expo(0)).toBe(0);
      expect(expo(1)).toBe(1);
      expect(io(0)).toBe(0);
      expect(io(0.5)).toBe(0.5);
      expect(io(1)).toBe(1);
    });
  });

  describe('SPRING_PRESETS', () => {
    it('defines all 7 required D3 Motion presets with positive stiffness and damping', () => {
      const expectedPresets: SpringPresetName[] = [
        'follow',
        'settle',
        'soft',
        'lead',
        'trail',
        'pop',
        'fade',
      ];

      expect(Object.keys(SPRING_PRESETS).sort()).toEqual([...expectedPresets].sort());

      for (const name of expectedPresets) {
        const cfg = SPRING_PRESETS[name];
        expect(cfg.stiffness).toBeGreaterThan(0);
        expect(cfg.damping).toBeGreaterThan(0);
      }
    });
  });

  describe('createSpring', () => {
    it('converges to target and becomes settled after stepping', () => {
      const s = createSpring(0, 'settle');
      expect(s.value).toBe(0);
      expect(s.target).toBe(0);
      expect(s.velocity).toBe(0);
      expect(s.isSettled()).toBe(true);

      s.setTarget(100);
      expect(s.target).toBe(100);
      expect(s.isSettled()).toBe(false);

      for (let i = 0; i < 300; i += 1) {
        s.step(1 / 60);
      }

      expect(s.isSettled()).toBe(true);
      expect(Math.abs(s.value - 100)).toBeLessThan(0.001);
    });

    it('jumps immediately on snap() and ignores non-positive dt steps', () => {
      const s = createSpring(10, 'pop');
      s.setTarget(250, 'lead');
      s.step(1 / 60);
      expect(s.value).not.toBe(250);

      s.snap(250);
      expect(s.value).toBe(250);
      expect(s.target).toBe(250);
      expect(s.velocity).toBe(0);
      expect(s.isSettled()).toBe(true);

      s.setTarget(300, { stiffness: 400, damping: 28 });
      expect(s.step(0)).toBe(250);
      expect(s.step(-0.016)).toBe(250);

      for (let i = 0; i < 300; i += 1) {
        s.step(1 / 60);
      }
      expect(s.isSettled()).toBe(true);
      expect(Math.abs(s.value - 300)).toBeLessThan(0.001);
    });
  });

  describe('prefersReducedMotion', () => {
    it('returns a boolean safely in jsdom with or without matchMedia', () => {
      expect(typeof prefersReducedMotion()).toBe('boolean');

      const originalMatchMedia = window.matchMedia;
      Object.defineProperty(window, 'matchMedia', {
        configurable: true,
        writable: true,
        value: vi.fn().mockReturnValue({ matches: true }),
      });

      expect(prefersReducedMotion()).toBe(true);

      Object.defineProperty(window, 'matchMedia', {
        configurable: true,
        writable: true,
        value: originalMatchMedia,
      });
    });
  });
});
