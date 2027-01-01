import { describe, expect, it } from 'vitest';
import { ALL_SUBJECTS } from '../data/index';
import { MUST_MEMORIZE_STATUTES } from '../data/mustMemorize';
import {
  MUST_MEMORIZE_COUNT,
  SUBJECT_CATALOG,
} from '../data/subjectCatalog';
import type { UserStudyState } from '../types/study';
import { buildRoutePath, parseRoute } from '../utils/router';
import { mergeStudyStates } from '../utils/syncMerge';

describe('Phase 2 URL Router, Subject Catalog integrity & Cloud Smart Merge', () => {
  it('parses and serializes all global and subject deep-link routes cleanly', () => {
    expect(parseRoute('/')).toEqual({ kind: 'global', view: 'dashboard' });
    expect(parseRoute('/exam-hub')).toEqual({ kind: 'global', view: 'exam-hub' });
    expect(parseRoute('/po82')).toEqual({ kind: 'global', view: 'po82-hub' });
    expect(parseRoute('/must-memorize')).toEqual({
      kind: 'global',
      view: 'must-memorize',
    });
    expect(parseRoute('/toolkit')).toEqual({
      kind: 'global',
      view: 'exam-toolkit',
    });

    const deep = parseRoute('/subject/crim-proc-2/statutes/cp2-p1');
    expect(deep).toEqual({
      kind: 'subject',
      subjectId: 'crim-proc-2',
      tab: 'statutes',
      itemId: 'cp2-p1',
    });
    expect(buildRoutePath(deep)).toBe('/subject/crim-proc-2/statutes/cp2-p1');

    // Invalid paths fall back safely to dashboard
    expect(parseRoute('/subject/unknown-id/statutes')).toEqual({
      kind: 'global',
      view: 'dashboard',
    });
    expect(parseRoute('/subject/torts/invalid-tab')).toEqual({
      kind: 'subject',
      subjectId: 'torts',
      tab: 'summary',
    });
  });

  it('keeps lightweight SUBJECT_CATALOG 100% synchronized with ALL_SUBJECTS and MUST_MEMORIZE_STATUTES', () => {
    expect(MUST_MEMORIZE_COUNT).toBe(MUST_MEMORIZE_STATUTES.length);
    expect(SUBJECT_CATALOG).toHaveLength(ALL_SUBJECTS.length);

    for (let i = 0; i < ALL_SUBJECTS.length; i += 1) {
      const full = ALL_SUBJECTS[i];
      const meta = SUBJECT_CATALOG[i];
      expect(meta.id).toBe(full.id);
      expect(meta.provisionIds).toEqual(full.provisions.map((p) => p.id));
      expect(meta.flashcardIds).toEqual(full.flashcards.map((c) => c.id));
      expect(meta.questionCount).toBe(full.questions.length);
      expect(meta.po82Count).toBe(full.po82Guide?.hotTopics.length ?? 0);
    }
  });

  it('merges local and remote UserStudyState without losing offline progress', () => {
    const local: UserStudyState = {
      masteredIds: ['cp2-p1'],
      starredIds: ['torts-p1'],
      notes: { 'cp2-p1': 'โน้ตจากมือถือ' },
      customHighlights: { 'cp2-p1': ['พนักงานสอบสวน'] },
      cardProgress: {
        c1: {
          cardId: 'c1',
          repetitions: 1,
          intervalDays: 1,
          easeFactor: 2.5,
          dueAt: 2000,
          lastReviewedAt: 1000,
        },
        c2: {
          cardId: 'c2',
          repetitions: 2,
          intervalDays: 6,
          easeFactor: 2.6,
          dueAt: 9000,
          lastReviewedAt: 5000,
        },
      },
      quizScores: { q1: 60, q2: 90 },
      topicConfidence: { sec1: 'learning' },
      examChecklistIds: ['chk-1'],
      examDates: { 'crim-proc-2': '2027-02-01' },
      mockExamHistory: [
        {
          id: 'm1',
          mode: 'full-paper',
          subjectId: 'crim-proc-2',
          subjectLabel: 'วิ.อาญา 2',
          completedAt: 1000,
          durationSeconds: 300,
          totalQuestions: 10,
          scorePercent: 75,
          correctMcqCount: 4,
          totalMcqCount: 5,
          essayAvgPercent: 70,
        },
      ],
      lastVisited: { subjectId: 'crim-proc-2', tab: 'statutes', updatedAt: 4000 },
      updatedAt: 4000,
    };

    const remote: UserStudyState = {
      masteredIds: ['torts-p1'],
      starredIds: ['nobor-p1'],
      notes: { 'cp2-p1': 'โน้ตใหม่จากคอม', 'torts-p1': 'โน้ตละเมิด' },
      customHighlights: { 'cp2-p1': ['ผู้ต้องหา'] },
      cardProgress: {
        c1: {
          cardId: 'c1',
          repetitions: 3,
          intervalDays: 12,
          easeFactor: 2.7,
          dueAt: 12000,
          lastReviewedAt: 6000,
        },
      },
      quizScores: { q1: 85, q3: 70 },
      topicConfidence: { sec1: 'teachable', sec2: 'unknown' },
      examChecklistIds: ['chk-2'],
      examDates: { 'crim-proc-2': '2027-02-05', torts: '2027-02-10' },
      mockExamHistory: [
        {
          id: 'm2',
          mode: 'quick-drill',
          subjectId: 'mixed',
          subjectLabel: 'คละทุกวิชา',
          completedAt: 6000,
          durationSeconds: 200,
          totalQuestions: 10,
          scorePercent: 90,
          correctMcqCount: 8,
          totalMcqCount: 10,
          essayAvgPercent: null,
        },
      ],
      lastVisited: { subjectId: 'torts', tab: 'summary', updatedAt: 6000 },
      updatedAt: 6000,
    };

    const merged = mergeStudyStates(local, remote);

    // Unions preserve both devices
    expect(merged.masteredIds).toEqual(expect.arrayContaining(['cp2-p1', 'torts-p1']));
    expect(merged.starredIds).toEqual(expect.arrayContaining(['torts-p1', 'nobor-p1']));
    expect(merged.examChecklistIds).toEqual(expect.arrayContaining(['chk-1', 'chk-2']));
    expect(merged.customHighlights['cp2-p1']).toEqual(
      expect.arrayContaining(['พนักงานสอบสวน', 'ผู้ต้องหา']),
    );

    // Per-card latest review wins (c1 from remote @6000, c2 kept from local @5000)
    expect(merged.cardProgress.c1.lastReviewedAt).toBe(6000);
    expect(merged.cardProgress.c2.lastReviewedAt).toBe(5000);

    // Highest quiz score per question wins
    expect(merged.quizScores).toEqual({ q1: 85, q2: 90, q3: 70 });

    // Newer timestamp resolves note & examDate conflicts while keeping unique keys
    expect(merged.notes['cp2-p1']).toBe('โน้ตใหม่จากคอม');
    expect(merged.notes['torts-p1']).toBe('โน้ตละเมิด');
    expect(merged.examDates?.['crim-proc-2']).toBe('2027-02-05');
    expect(merged.examDates?.torts).toBe('2027-02-10');

    // History deduplicated and sorted newest first
    expect(merged.mockExamHistory?.map((m) => m.id)).toEqual(['m2', 'm1']);
    expect(merged.lastVisited?.subjectId).toBe('torts');
  });
});
