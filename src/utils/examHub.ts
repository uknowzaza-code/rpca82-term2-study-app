import type {
  FlashcardItem,
  MockExamMode,
  PracticeQuestion,
  SubjectData,
  SubjectId,
  TopicConfidence,
  UserStudyState,
} from '../types/study';
import { isCardDue } from './spacedRepetition';

export interface CrossSubjectFlashcard {
  card: FlashcardItem;
  subjectId: SubjectId;
  subjectShortName: string;
  subjectGroup: SubjectData['group'];
  isNew: boolean;
  daysUntilExam: number | null;
}

export interface WeakTopicItem {
  id: string;
  subjectId: SubjectId;
  subjectShortName: string;
  title: string;
  kind: 'confidence' | 'quiz';
  detail: string;
  severity: number; // lower = more urgent
  targetTab: 'summary' | 'practice';
  itemId: string;
}

export type ExamUrgency = 'past' | 'today' | 'urgent' | 'soon' | 'planned' | 'unset';

export interface SubjectExamCountdown {
  subject: SubjectData;
  examDate: string | null;
  daysLeft: number | null;
  urgency: ExamUrgency;
  dueCards: number;
  masteredProvisions: number;
  totalProvisions: number;
  masteryPercent: number;
  dailyCardTarget: number;
}

export type MockQuestionFilter = 'all' | 'mcq' | 'essay' | 'po82';

export interface MockExamBuildConfig {
  mode: MockExamMode;
  subjectId: SubjectId | 'mixed';
  filter: MockQuestionFilter;
  questionCount: number;
  randomFn?: () => number;
}

export interface MockQuestionEntry {
  question: PracticeQuestion;
  subjectId: SubjectId;
  subjectShortName: string;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Calculates calendar-day difference between a local ISO date ('YYYY-MM-DD')
 * and the current timestamp `now`.
 */
export function getDaysUntilIsoDate(isoDate: string, now = Date.now()): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const targetStart = new Date(year, month - 1, day).setHours(0, 0, 0, 0);
  if (!Number.isFinite(targetStart)) return null;

  const todayDate = new Date(now);
  const todayStart = new Date(
    todayDate.getFullYear(),
    todayDate.getMonth(),
    todayDate.getDate(),
  ).getTime();

  return Math.round((targetStart - todayStart) / MS_PER_DAY);
}

export function resolveExamUrgency(daysLeft: number | null): ExamUrgency {
  if (daysLeft === null) return 'unset';
  if (daysLeft < 0) return 'past';
  if (daysLeft === 0) return 'today';
  if (daysLeft <= 7) return 'urgent';
  if (daysLeft <= 21) return 'soon';
  return 'planned';
}

export function computeExamCountdownList(
  subjects: SubjectData[],
  studyState: UserStudyState,
  now = Date.now(),
): SubjectExamCountdown[] {
  const examDates = studyState.examDates ?? {};
  const masteredSet = new Set(studyState.masteredIds);

  const items: SubjectExamCountdown[] = subjects.map((subject) => {
    const rawDate = examDates[subject.id] ?? null;
    const daysLeft = rawDate ? getDaysUntilIsoDate(rawDate, now) : null;
    const urgency = resolveExamUrgency(daysLeft);
    const dueCards = subject.flashcards.filter((card) =>
      isCardDue(studyState.cardProgress[card.id], now),
    ).length;
    const totalProvisions = subject.provisions.length;
    const masteredProvisions = subject.provisions.filter((p) =>
      masteredSet.has(p.id),
    ).length;
    const masteryPercent =
      totalProvisions > 0
        ? Math.round((masteredProvisions / totalProvisions) * 100)
        : 0;
    const effectiveDays =
      daysLeft !== null && daysLeft > 0 ? daysLeft : 1;
    const dailyCardTarget =
      dueCards > 0 ? Math.max(1, Math.ceil(dueCards / effectiveDays)) : 0;

    return {
      subject,
      examDate: rawDate,
      daysLeft,
      urgency,
      dueCards,
      masteredProvisions,
      totalProvisions,
      masteryPercent,
      dailyCardTarget,
    };
  });

  // Sort: upcoming dates (soonest first), then unset dates, then past dates
  return items.sort((a, b) => {
    const rank = (entry: SubjectExamCountdown): number => {
      if (entry.daysLeft !== null && entry.daysLeft >= 0) return 0;
      if (entry.daysLeft === null) return 1;
      return 2;
    };
    const rA = rank(a);
    const rB = rank(b);
    if (rA !== rB) return rA - rB;
    if (a.daysLeft !== null && b.daysLeft !== null && a.daysLeft !== b.daysLeft) {
      return a.daysLeft - b.daysLeft;
    }
    return b.dueCards - a.dueCards;
  });
}

export function getNextUpcomingExam(
  subjects: SubjectData[],
  studyState: UserStudyState,
  now = Date.now(),
): SubjectExamCountdown | null {
  const list = computeExamCountdownList(subjects, studyState, now);
  return list.find((entry) => entry.daysLeft !== null && entry.daysLeft >= 0) ?? null;
}

/**
 * Builds the global Daily Review Queue of due flashcards across all subjects,
 * prioritizing subjects with sooner upcoming exam dates and overdue cards first.
 */
export function buildDailyReviewQueue(
  subjects: SubjectData[],
  studyState: UserStudyState,
  now = Date.now(),
): CrossSubjectFlashcard[] {
  const examDates = studyState.examDates ?? {};
  const queue: CrossSubjectFlashcard[] = [];

  for (const subject of subjects) {
    const rawDate = examDates[subject.id];
    const daysLeft = rawDate ? getDaysUntilIsoDate(rawDate, now) : null;
    const effectiveUpcomingDays =
      daysLeft !== null && daysLeft >= 0 ? daysLeft : null;

    for (const card of subject.flashcards) {
      const progress = studyState.cardProgress[card.id];
      if (!isCardDue(progress, now)) continue;
      queue.push({
        card,
        subjectId: subject.id,
        subjectShortName: subject.shortName,
        subjectGroup: subject.group,
        isNew: !progress,
        daysUntilExam: effectiveUpcomingDays,
      });
    }
  }

  return queue.sort((a, b) => {
    // 1. Subjects with an upcoming exam date come first
    const examA = a.daysUntilExam ?? Number.POSITIVE_INFINITY;
    const examB = b.daysUntilExam ?? Number.POSITIVE_INFINITY;
    if (examA !== examB) return examA - examB;

    // 2. Previously reviewed overdue cards before unseen cards
    if (a.isNew !== b.isNew) return a.isNew ? 1 : -1;

    const dueA = studyState.cardProgress[a.card.id]?.dueAt ?? Number.MAX_SAFE_INTEGER;
    const dueB = studyState.cardProgress[b.card.id]?.dueAt ?? Number.MAX_SAFE_INTEGER;
    return dueA - dueB;
  });
}

/**
 * Collects weak topics across all 11 subjects based on low topicConfidence
 * ('unknown' / 'learning') and low quizScores (< 70%).
 */
export function buildWeakTopicsList(
  subjects: SubjectData[],
  studyState: UserStudyState,
): WeakTopicItem[] {
  const confidenceMap: Record<string, TopicConfidence> =
    studyState.topicConfidence ?? {};
  const items: WeakTopicItem[] = [];

  for (const subject of subjects) {
    for (const section of subject.conceptSummary?.sections ?? []) {
      const level = confidenceMap[section.id];
      if (level === 'unknown' || level === 'learning') {
        items.push({
          id: `conf-${section.id}`,
          subjectId: subject.id,
          subjectShortName: subject.shortName,
          title: section.title,
          kind: 'confidence',
          detail: level === 'unknown' ? 'ประเมินว่า: ยังไม่เข้าใจ' : 'ประเมินว่า: พอเข้าใจ',
          severity: level === 'unknown' ? 1 : 2,
          targetTab: 'summary',
          itemId: section.id,
        });
      }
    }

    for (const question of subject.questions) {
      const score = studyState.quizScores[question.id];
      if (typeof score === 'number' && score < 70) {
        items.push({
          id: `quiz-${question.id}`,
          subjectId: subject.id,
          subjectShortName: subject.shortName,
          title: question.title,
          kind: 'quiz',
          detail: `คะแนนล่าสุด ${score}%`,
          severity: score < 50 ? 0 : 1,
          targetTab: 'practice',
          itemId: question.id,
        });
      }
    }
  }

  return items.sort((a, b) => a.severity - b.severity);
}

function shuffleItems<T>(items: T[], randomFn: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(randomFn() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

/**
 * Selects questions for either Full Exam Paper (per subject) or Quick Mixed Drill.
 */
export function buildMockExamQuestions(
  subjects: SubjectData[],
  config: MockExamBuildConfig,
): MockQuestionEntry[] {
  const randomFn = config.randomFn ?? Math.random;
  const scopedSubjects =
    config.subjectId === 'mixed'
      ? subjects
      : subjects.filter((s) => s.id === config.subjectId);

  const pool: MockQuestionEntry[] = [];
  for (const subject of scopedSubjects) {
    for (const question of subject.questions) {
      if (config.filter === 'mcq' && question.type !== 'mcq') continue;
      if (config.filter === 'essay' && question.type !== 'essay') continue;
      if (config.filter === 'po82' && question.examTag !== 'po82') continue;
      pool.push({
        question,
        subjectId: subject.id,
        subjectShortName: subject.shortName,
      });
    }
  }

  if (config.mode === 'full-paper') {
    // Keep MCQ first then Essay like a real RPCA exam paper
    const mcqs = pool.filter((e) => e.question.type === 'mcq');
    const essays = pool.filter((e) => e.question.type === 'essay');
    const ordered = [...mcqs, ...essays];
    return config.questionCount > 0
      ? ordered.slice(0, config.questionCount)
      : ordered;
  }

  const shuffled = shuffleItems(pool, randomFn);
  return config.questionCount > 0
    ? shuffled.slice(0, config.questionCount)
    : shuffled;
}
