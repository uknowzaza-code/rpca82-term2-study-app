import type { CardProgress, ReviewRating } from '../types/study';

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const DEFAULT_EASE_FACTOR = 2.5;
const MIN_EASE_FACTOR = 1.3;

const RATING_QUALITY: Record<ReviewRating, number> = {
  again: 1,
  hard: 3,
  good: 4,
  easy: 5,
};

function computeNextEaseFactor(currentEf: number, rating: ReviewRating): number {
  const q = RATING_QUALITY[rating];
  const delta = 0.1 - (5 - q) * (0.08 + (5 - q) * 0.02);
  const nextEf = Math.max(MIN_EASE_FACTOR, currentEf + delta);
  return Math.round(nextEf * 100) / 100;
}

/**
 * Creates the initial SM-2 progress record for an unreviewed flashcard.
 */
export function createInitialCardProgress(
  cardId: string,
  now: number = Date.now(),
): CardProgress {
  return {
    cardId,
    repetitions: 0,
    intervalDays: 0,
    easeFactor: DEFAULT_EASE_FACTOR,
    dueAt: now,
    lastReviewedAt: 0,
  };
}

/**
 * Applies an SM-2 review rating to a flashcard and returns the updated progress.
 */
export function reviewCard(
  current: CardProgress | undefined,
  cardId: string,
  rating: ReviewRating,
  now: number = Date.now(),
): CardProgress {
  const base = current ?? createInitialCardProgress(cardId, now);
  const easeFactor = computeNextEaseFactor(base.easeFactor, rating);

  let repetitions: number;
  let intervalDays: number;

  switch (rating) {
    case 'again': {
      repetitions = 0;
      intervalDays = 0;
      break;
    }
    case 'hard': {
      repetitions = Math.max(1, base.repetitions);
      intervalDays =
        base.repetitions === 0 || base.intervalDays <= 1
          ? 1
          : Math.max(1, Math.round(base.intervalDays * 1.2));
      break;
    }
    case 'good': {
      repetitions = base.repetitions + 1;
      if (repetitions === 1) {
        intervalDays = 1;
      } else if (repetitions === 2) {
        intervalDays = 6;
      } else {
        intervalDays = Math.max(1, Math.round(base.intervalDays * easeFactor));
      }
      break;
    }
    case 'easy': {
      repetitions = base.repetitions + 1;
      if (repetitions === 1) {
        intervalDays = 4;
      } else if (repetitions === 2) {
        intervalDays = Math.max(4, Math.round(6 * 1.3));
      } else {
        intervalDays = Math.max(
          4,
          Math.round(base.intervalDays * easeFactor * 1.3),
        );
      }
      break;
    }
  }

  return {
    cardId,
    repetitions,
    intervalDays,
    easeFactor,
    dueAt: now + intervalDays * MS_PER_DAY,
    lastReviewedAt: now,
  };
}

/**
 * Returns true if the flashcard has never been reviewed or its due time has passed.
 */
export function isCardDue(
  progress: CardProgress | undefined,
  now: number = Date.now(),
): boolean {
  if (!progress) {
    return true;
  }
  return progress.dueAt <= now;
}
