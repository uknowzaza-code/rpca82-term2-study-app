import { describe, expect, it } from 'vitest';
import { getSubjectById } from '../data/index';
import type { PracticeQuestion } from '../types/study';
import {
  buildAnnotatedPromptSegments,
  evaluateStatuteSpottingOffline,
  parseStatuteTokens,
} from '../utils/statuteSpotter';
import {
  loadStudyState,
  resetStudyState,
  saveStudyState,
} from '../utils/storage';
import { mergeStudyStates } from '../utils/syncMerge';

describe('Phase 3 Statute Spotting & Custom AI Hypothetical Cases', () => {
  it('parses Thai and Arabic statute numbers with sub-sections and ignores Buddhist years and paragraph numbers', () => {
    const tokens = parseStatuteTokens(
      'ป.วิ.อาญา ม.๑๕๘(๕), ม.163, ม.172 ทวิ/1 และ ม.182 วรรค 3 (พ.ศ. 2568)',
    );
    expect(tokens.map((t) => t.canonical)).toEqual([
      '158(5)',
      '163',
      '172ทวิ/1',
      '182',
    ]);
    expect(tokens[0].baseNumber).toBe('158');
  });

  it('evaluates matched, missed, and extra statutes and maps fact quotes inline', () => {
    const crimProc2 = getSubjectById('crim-proc-2')!;
    const aiQuestion: PracticeQuestion = {
      id: 'ai-case-test-1',
      subjectId: 'crim-proc-2',
      type: 'essay',
      title: 'ทดสอบจับมาตราในโจทย์ตุ๊กตา',
      prompt:
        'นาย ก. ถูกทำร้ายร่างกายบาดเจ็บสาหัสและเสียชีวิตก่อนยื่นฟ้อง ภริยาโดยชอบด้วยกฎหมายจึงเข้ายื่นฟ้องคดีอาญาแทน และยื่นคำร้องขอเรียกค่าสินไหมทดแทนในคดีอาญานั้นด้วย',
      relatedProvisions: ['ป.วิ.อาญา ม.29', 'ป.วิ.อาญา ม.44/1'],
      modelAnswer: 'วางหลัก ป.วิ.อาญา ม.29 และ ม.44/1...',
      rubric: [],
      sourceFile: 'AI Hypothetical Case Generator (Gemini)',
      isCustomAi: true,
      statuteMappings: [
        {
          provisionCode: 'ป.วิ.อาญา ม.29',
          factQuote: 'ภริยาโดยชอบด้วยกฎหมายจึงเข้ายื่นฟ้องคดีอาญาแทน',
          reason: 'ผู้เสียหายตายสามารถดำเนินคดีต่างผู้ตายได้ตาม ม.29',
          isCore: true,
        },
        {
          provisionCode: 'ป.วิ.อาญา ม.44/1',
          factQuote: 'ยื่นคำร้องขอเรียกค่าสินไหมทดแทนในคดีอาญานั้นด้วย',
          reason: 'ผู้เสียหายมีสิทธิยื่นคำร้องขอให้จำเลยชดใช้ค่าสินไหมทดแทนในคดีอาญาตาม ม.44/1',
          isCore: true,
        },
      ],
    };

    // Student enters 29 (correct) and 134 (extra), missing 44/1
    const res = evaluateStatuteSpottingOffline(
      'ม.๒๙, ม.134',
      aiQuestion,
      crimProc2.provisions,
    );
    expect(res.matched).toHaveLength(1);
    expect(res.matched[0].code).toContain('29');
    expect(res.matched[0].factQuote).toBe(
      'ภริยาโดยชอบด้วยกฎหมายจึงเข้ายื่นฟ้องคดีอาญาแทน',
    );
    expect(res.missed).toHaveLength(1);
    expect(res.missed[0].code).toContain('44/1');
    expect(res.extra).toHaveLength(1);
    expect(res.extra[0].normalizedNumber).toBe('134');
    expect(res.completenessPercent).toBe(50);
    expect(res.isComplete).toBe(false);

    // Annotated prompt segments should highlight BOTH the matched and missed quotes
    const segments = buildAnnotatedPromptSegments(aiQuestion.prompt, res);
    expect(segments.some((s) => s.status === 'matched' && s.text.includes('ภริยา'))).toBe(true);
    expect(segments.some((s) => s.status === 'missed' && s.text.includes('ค่าสินไหมทดแทน'))).toBe(true);
  });

  it('works offline on built-in essay questions even without pre-baked statuteMappings', () => {
    const crimProc2 = getSubjectById('crim-proc-2')!;
    const essay = crimProc2.questions.find((q) => q.type === 'essay')!;
    const res = evaluateStatuteSpottingOffline(
      essay.relatedProvisions.join(', '),
      essay,
      crimProc2.provisions,
    );
    expect(res.matched.length).toBeGreaterThan(0);
    expect(res.completenessPercent).toBe(100);
    expect(res.isComplete).toBe(true);
    expect(res.matched[0].factQuote.length).toBeGreaterThan(5);
  });

  it('persists and cloud-merges custom AI questions cleanly', () => {
    resetStudyState();
    const q1: PracticeQuestion = {
      id: 'ai-case-torts-1',
      subjectId: 'torts',
      type: 'essay',
      title: 'โจทย์ละเมิด AI 1',
      prompt: 'นาย ก. ขับรถชนนาย ข.',
      relatedProvisions: ['ป.พ.พ. ม.420'],
      modelAnswer: 'ผิด ม.420',
      rubric: [],
      sourceFile: 'AI',
      isCustomAi: true,
    };
    const q2: PracticeQuestion = {
      ...q1,
      id: 'ai-case-torts-2',
      title: 'โจทย์ละเมิด AI 2',
    };

    const base = loadStudyState();
    saveStudyState({ ...base, customQuestions: [q1] });
    const reloaded = loadStudyState();
    expect(reloaded.customQuestions).toHaveLength(1);
    expect(reloaded.customQuestions?.[0].id).toBe('ai-case-torts-1');

    const merged = mergeStudyStates(
      { ...reloaded, customQuestions: [q1] },
      { ...reloaded, customQuestions: [q2] },
    );
    expect(merged.customQuestions?.map((q) => q.id)).toEqual(
      expect.arrayContaining(['ai-case-torts-1', 'ai-case-torts-2']),
    );
    resetStudyState();
  });
});
