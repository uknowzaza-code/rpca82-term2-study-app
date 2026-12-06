import { describe, it, expect } from 'vitest';
import {
  createInitialCardProgress,
  isCardDue,
  reviewCard,
} from '../utils/spacedRepetition';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

describe('spacedRepetition', () => {
  const baseNow = 1_700_000_000_000;

  describe('createInitialCardProgress', () => {
    it('creates default SM-2 state for a new flashcard', () => {
      const progress = createInitialCardProgress('cp2-fc1', baseNow);

      expect(progress).toEqual({
        cardId: 'cp2-fc1',
        repetitions: 0,
        intervalDays: 0,
        easeFactor: 2.5,
        dueAt: baseNow,
        lastReviewedAt: 0,
      });
    });
  });

  describe('isCardDue', () => {
    it('returns true when progress is undefined', () => {
      expect(isCardDue(undefined, baseNow)).toBe(true);
    });

    it('returns true when dueAt is less than or equal to now', () => {
      const dueExact = createInitialCardProgress('c1', baseNow);
      const duePast = { ...dueExact, dueAt: baseNow - 1000 };

      expect(isCardDue(dueExact, baseNow)).toBe(true);
      expect(isCardDue(duePast, baseNow)).toBe(true);
    });

    it('returns false when dueAt is in the future', () => {
      const future = {
        ...createInitialCardProgress('c1', baseNow),
        dueAt: baseNow + MS_PER_DAY,
      };

      expect(isCardDue(future, baseNow)).toBe(false);
    });
  });

  describe('reviewCard', () => {
    it('handles "again" rating by resetting repetitions and interval to 0', () => {
      const prior = reviewCard(
        reviewCard(undefined, 'c-again', 'good', baseNow),
        'c-again',
        'good',
        baseNow + MS_PER_DAY,
      );
      expect(prior.repetitions).toBe(2);
      expect(prior.intervalDays).toBe(6);

      const reviewTime = baseNow + 7 * MS_PER_DAY;
      const afterAgain = reviewCard(prior, 'c-again', 'again', reviewTime);

      expect(afterAgain.repetitions).toBe(0);
      expect(afterAgain.intervalDays).toBe(0);
      expect(afterAgain.dueAt).toBe(reviewTime);
      expect(afterAgain.lastReviewedAt).toBe(reviewTime);
      expect(afterAgain.easeFactor).toBeLessThan(prior.easeFactor);
      expect(afterAgain.easeFactor).toBeGreaterThanOrEqual(1.3);
    });

    it('handles "hard" rating with 1 day initial interval and 1.2x scaling thereafter', () => {
      const firstHard = reviewCard(undefined, 'c-hard', 'hard', baseNow);
      expect(firstHard.repetitions).toBe(1);
      expect(firstHard.intervalDays).toBe(1);
      expect(firstHard.dueAt).toBe(baseNow + 1 * MS_PER_DAY);
      expect(firstHard.easeFactor).toBe(2.36);

      const established = {
        ...firstHard,
        repetitions: 3,
        intervalDays: 10,
      };
      const nextTime = baseNow + 10 * MS_PER_DAY;
      const scaledHard = reviewCard(established, 'c-hard', 'hard', nextTime);

      expect(scaledHard.repetitions).toBe(3);
      expect(scaledHard.intervalDays).toBe(12);
      expect(scaledHard.dueAt).toBe(nextTime + 12 * MS_PER_DAY);
    });

    it('handles "good" rating with 1 -> 6 -> interval * EF progression', () => {
      const t1 = baseNow;
      const r1 = reviewCard(undefined, 'c-good', 'good', t1);
      expect(r1.repetitions).toBe(1);
      expect(r1.intervalDays).toBe(1);
      expect(r1.easeFactor).toBe(2.5);
      expect(r1.dueAt).toBe(t1 + 1 * MS_PER_DAY);

      const t2 = t1 + 1 * MS_PER_DAY;
      const r2 = reviewCard(r1, 'c-good', 'good', t2);
      expect(r2.repetitions).toBe(2);
      expect(r2.intervalDays).toBe(6);
      expect(r2.easeFactor).toBe(2.5);
      expect(r2.dueAt).toBe(t2 + 6 * MS_PER_DAY);

      const t3 = t2 + 6 * MS_PER_DAY;
      const r3 = reviewCard(r2, 'c-good', 'good', t3);
      expect(r3.repetitions).toBe(3);
      expect(r3.intervalDays).toBe(15); // Math.round(6 * 2.5)
      expect(r3.dueAt).toBe(t3 + 15 * MS_PER_DAY);
    });

    it('handles "easy" rating with boosted intervals and increased easeFactor', () => {
      const t1 = baseNow;
      const r1 = reviewCard(undefined, 'c-easy', 'easy', t1);
      expect(r1.repetitions).toBe(1);
      expect(r1.intervalDays).toBe(4);
      expect(r1.easeFactor).toBe(2.6);
      expect(r1.dueAt).toBe(t1 + 4 * MS_PER_DAY);

      const t2 = t1 + 4 * MS_PER_DAY;
      const r2 = reviewCard(r1, 'c-easy', 'easy', t2);
      expect(r2.repetitions).toBe(2);
      expect(r2.intervalDays).toBe(8); // Math.round(6 * 1.3)
      expect(r2.easeFactor).toBe(2.7);

      const t3 = t2 + 8 * MS_PER_DAY;
      const r3 = reviewCard(r2, 'c-easy', 'easy', t3);
      expect(r3.repetitions).toBe(3);
      expect(r3.intervalDays).toBe(Math.round(8 * 2.8 * 1.3)); // 29
      expect(r3.easeFactor).toBe(2.8);
    });

    it('never drops easeFactor below the 1.3 floor after repeated "again" ratings', () => {
      let progress = createInitialCardProgress('c-floor', baseNow);

      for (let i = 0; i < 10; i += 1) {
        progress = reviewCard(progress, 'c-floor', 'again', baseNow + i * 1000);
        expect(progress.easeFactor).toBeGreaterThanOrEqual(1.3);
      }

      expect(progress.easeFactor).toBe(1.3);
      expect(progress.repetitions).toBe(0);
      expect(progress.intervalDays).toBe(0);
    });
  });
});
