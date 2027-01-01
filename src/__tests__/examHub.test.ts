import { describe, expect, it } from 'vitest';
import { ALL_SUBJECTS } from '../data/index';
import { chunkThaiSpeechText } from '../hooks/useThaiTts';
import type { UserStudyState } from '../types/study';
import {
  buildDailyReviewQueue,
  buildMockExamQuestions,
  buildWeakTopicsList,
  computeExamCountdownList,
  getDaysUntilIsoDate,
  getNextUpcomingExam,
  resolveExamUrgency,
} from '../utils/examHub';
import {
  importStudyStateJson,
  loadStudyState,
  resetStudyState,
  saveStudyState,
} from '../utils/storage';

function makeEmptyState(overrides: Partial<UserStudyState> = {}): UserStudyState {
  return {
    masteredIds: [],
    starredIds: [],
    notes: {},
    customHighlights: {},
    cardProgress: {},
    quizScores: {},
    topicConfidence: {},
    examChecklistIds: [],
    examDates: {},
    mockExamHistory: [],
    ...overrides,
  };
}

describe('Phase 1 Exam Hub logic', () => {
  it('computes calendar days and urgency levels accurately', () => {
    const fixedNow = new Date(2027, 0, 10, 12, 0, 0).getTime(); // 2027-01-10
    expect(getDaysUntilIsoDate('2027-01-10', fixedNow)).toBe(0);
    expect(getDaysUntilIsoDate('2027-01-15', fixedNow)).toBe(5);
    expect(getDaysUntilIsoDate('2027-01-08', fixedNow)).toBe(-2);
    expect(getDaysUntilIsoDate('invalid', fixedNow)).toBeNull();

    expect(resolveExamUrgency(0)).toBe('today');
    expect(resolveExamUrgency(5)).toBe('urgent');
    expect(resolveExamUrgency(14)).toBe('soon');
    expect(resolveExamUrgency(30)).toBe('planned');
    expect(resolveExamUrgency(-1)).toBe('past');
    expect(resolveExamUrgency(null)).toBe('unset');
  });

  it('sorts exam countdowns by upcoming date soonest-first and finds next upcoming exam', () => {
    const fixedNow = new Date(2027, 0, 10, 12, 0, 0).getTime();
    const state = makeEmptyState({
      examDates: {
        torts: '2027-01-25',
        'crim-proc-2': '2027-01-14',
        psychology: '2027-01-05',
      },
    });

    const list = computeExamCountdownList(ALL_SUBJECTS, state, fixedNow);
    expect(list[0].subject.id).toBe('crim-proc-2');
    expect(list[0].daysLeft).toBe(4);
    expect(list[1].subject.id).toBe('torts');
    expect(list[1].daysLeft).toBe(15);
    expect(list[list.length - 1].subject.id).toBe('psychology');

    const nextExam = getNextUpcomingExam(ALL_SUBJECTS, state, fixedNow);
    expect(nextExam?.subject.id).toBe('crim-proc-2');
  });

  it('prioritizes Daily Review Queue cards for subjects with sooner exam dates', () => {
    const fixedNow = new Date(2027, 0, 10, 12, 0, 0).getTime();
    const state = makeEmptyState({
      examDates: {
        nobor: '2027-01-12',
      },
    });

    const queue = buildDailyReviewQueue(ALL_SUBJECTS, state, fixedNow);
    expect(queue.length).toBeGreaterThan(50);
    expect(queue[0].subjectId).toBe('nobor');
    expect(queue[0].daysUntilExam).toBe(2);
  });

  it('builds weak topics list from unknown/learning confidence and low quiz scores', () => {
    const crimProc = ALL_SUBJECTS.find((s) => s.id === 'crim-proc-2')!;
    const firstSectionId = crimProc.conceptSummary!.sections[0].id;
    const firstQuestionId = crimProc.questions[0].id;

    const state = makeEmptyState({
      topicConfidence: { [firstSectionId]: 'unknown' },
      quizScores: { [firstQuestionId]: 40 },
    });

    const weak = buildWeakTopicsList(ALL_SUBJECTS, state);
    expect(weak.some((w) => w.kind === 'quiz' && w.itemId === firstQuestionId)).toBe(true);
    expect(weak.some((w) => w.kind === 'confidence' && w.itemId === firstSectionId)).toBe(true);
    // Low quiz score (<50%) has severity 0, before 'unknown' (severity 1)
    expect(weak[0].kind).toBe('quiz');
  });

  it('builds both Full Exam Paper (MCQ before Essay) and Quick Mixed Drill pools', () => {
    const fullPaper = buildMockExamQuestions(ALL_SUBJECTS, {
      mode: 'full-paper',
      subjectId: 'crim-proc-2',
      filter: 'all',
      questionCount: 0,
    });
    expect(fullPaper.length).toBeGreaterThan(5);
    const firstEssayIdx = fullPaper.findIndex((e) => e.question.type === 'essay');
    const lastMcqIdx = fullPaper.map((e) => e.question.type).lastIndexOf('mcq');
    if (firstEssayIdx !== -1 && lastMcqIdx !== -1) {
      expect(lastMcqIdx).toBeLessThan(firstEssayIdx);
    }

    const quickDrill = buildMockExamQuestions(ALL_SUBJECTS, {
      mode: 'quick-drill',
      subjectId: 'mixed',
      filter: 'all',
      questionCount: 15,
      randomFn: () => 0.42,
    });
    expect(quickDrill.length).toBe(15);
    const uniqueSubjects = new Set(quickDrill.map((e) => e.subjectId));
    expect(uniqueSubjects.size).toBeGreaterThan(1);
  });

  it('chunks long Thai legal text cleanly for Web Speech API without losing content', () => {
    const longThai = `${'มาตรา 134 เมื่อผู้ต้องหาถูกเรียกหรือส่งตัวมา หรือเข้าหาพนักงานสอบสวนเอง '.repeat(6)}\nวรรคสอง ให้แจ้งข้อหาให้ทราบ`;
    const chunks = chunkThaiSpeechText(longThai, 120);
    expect(chunks.length).toBeGreaterThan(2);
    for (const chunk of chunks) {
      expect(chunk.length).toBeLessThanOrEqual(120);
    }
    expect(chunks.join(' ')).toContain('วรรคสอง ให้แจ้งข้อหาให้ทราบ');
  });

  it('persists and normalizes examDates and mockExamHistory in storage', () => {
    resetStudyState();
    const state = makeEmptyState({
      examDates: { 'crim-proc-2': '2027-03-01' },
      mockExamHistory: [
        {
          id: 'mock-1',
          mode: 'full-paper',
          subjectId: 'crim-proc-2',
          subjectLabel: 'วิ.อาญา 2',
          completedAt: 1700000000000,
          durationSeconds: 320,
          totalQuestions: 12,
          scorePercent: 85,
          correctMcqCount: 5,
          totalMcqCount: 5,
          essayAvgPercent: 78,
        },
      ],
    });
    saveStudyState(state);
    const loaded = loadStudyState();
    expect(loaded.examDates?.['crim-proc-2']).toBe('2027-03-01');
    expect(loaded.mockExamHistory).toHaveLength(1);
    expect(loaded.mockExamHistory?.[0].scorePercent).toBe(85);

    // Invalid date values should be stripped cleanly during import
    const sanitized = importStudyStateJson(
      JSON.stringify({
        examDates: { 'crim-proc-2': 'not-a-date', torts: '2027-03-05' },
      }),
    );
    expect(sanitized.examDates?.['crim-proc-2']).toBeUndefined();
    expect(sanitized.examDates?.torts).toBe('2027-03-05');
    resetStudyState();
  });
});
