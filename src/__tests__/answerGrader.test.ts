import { afterEach, describe, it, expect, vi } from 'vitest';
import type { PracticeQuestion } from '../types/study';
import {
  gradeEssayOffline,
  gradeMcq,
  gradeWithGemini,
} from '../utils/answerGrader';
import { normalizeThaiLegalText, thaiDigitsToArabic } from '../utils/thaiText';

const sampleEssayQuestion: PracticeQuestion = {
  id: 'cp2-q-test',
  subjectId: 'crim-proc-2',
  type: 'essay',
  title: 'ความผิดฐานลักทรัพย์ในกรณีมีเหตุฉกรรจ์และมาตรา 158',
  prompt: 'จงอธิบายหลักคำพิพากษาตาม ป.วิ.อาญา ม.158 และองค์ประกอบ',
  relatedProvisions: ['ป.วิ.อาญา มาตรา 158', 'ป.อ. มาตรา 335'],
  modelAnswer:
    'ตาม ป.วิ.อาญา มาตรา 158 คำพิพากษาต้องทำเป็นหนังสือและระบุข้อเท็จจริงและเหตุผลแห่งคำวินิจฉัย',
  rubric: [
    {
      id: 'r1',
      label: 'อ้างอิง ป.วิ.อาญา มาตรา 158',
      keywords: ['ป.วิ.อาญา มาตรา 158', 'มาตรา 158'],
      weight: 40,
      explanation: 'ระบุเลขมาตรา 158 แห่ง ป.วิ.อาญา',
    },
    {
      id: 'r2',
      label: 'ทำเป็นหนังสือ',
      keywords: ['ทำเป็นหนังสือ'],
      weight: 30,
      explanation: 'คำพิพากษาต้องทำเป็นหนังสือ',
    },
    {
      id: 'r3',
      label: 'ระบุเหตุผลแห่งคำวินิจฉัย',
      keywords: ['เหตุผลแห่งคำวินิจฉัย', 'ข้อเท็จจริง'],
      weight: 30,
      explanation: 'ต้องแสดงข้อเท็จจริงและเหตุผลประกอบคำวินิจฉัย',
    },
  ],
  sourceFile: 'test-source.txt',
};

const sampleMcqQuestion: PracticeQuestion = {
  id: 'tr2-q-test',
  subjectId: 'traffic-2',
  type: 'mcq',
  title: 'อำนาจเจ้าพนักงานจราจร',
  prompt: 'ข้อใดกล่าวถูกต้องเกี่ยวกับเจ้าพนักงานจราจร',
  relatedProvisions: ['พ.ร.บ.จราจรทางบก'],
  choices: ['ตัวเลือก ก', 'ตัวเลือก ข', 'ตัวเลือก ค', 'ตัวเลือก ง'],
  correctChoiceIndex: 2,
  modelAnswer: 'ข้อ ค ถูกต้องตาม พ.ร.บ.จราจรทางบก',
  rubric: [
    {
      id: 'm1',
      label: 'คำอธิบาย',
      keywords: ['จราจร'],
      weight: 10,
      explanation: 'คำอธิบายสำรอง',
    },
  ],
  sourceFile: 'traffic-source.txt',
};

describe('thaiText helpers', () => {
  it('converts Thai digits ๐-๙ to Arabic 0-9 while preserving surrounding text', () => {
    expect(thaiDigitsToArabic('๐๑๒๓๔๕๖๗๘๙')).toBe('0123456789');
    expect(thaiDigitsToArabic('มาตรา ๑๕๘ ฎีกาที่ ๔๗๙/๒๕๕๕')).toBe(
      'มาตรา 158 ฎีกาที่ 479/2555',
    );
  });

  it('normalizes Thai legal abbreviations, numerals, whitespace, and casing', () => {
    expect(normalizeThaiLegalText('')).toBe('');

    const raw =
      'ประมวลกฎหมายวิธีพิจารณาความอาญา ม.๑๕๘ และ คำพิพากษาฎีกาที่ ๔๗๙/๒๕๕๕ ป.พ.พ. พ.ร.บ.  Test\u200B';
    const normalized = normalizeThaiLegalText(raw);

    expect(normalized).toContain('ป.วิ.อาญา มาตรา 158');
    expect(normalized).toContain('ฎีกา 479/2555');
    expect(normalized).toContain('ป.พ.พ.');
    expect(normalized).toContain('พ.ร.บ.');
    expect(normalized).toContain('test');
    expect(normalized).not.toContain('\u200B');

    expect(normalizeThaiLegalText('ป.วิ.อ. ม. 161')).toBe(
      normalizeThaiLegalText('วิ.อาญา มาตรา ๑๖๑'),
    );
  });
});

describe('gradeEssayOffline', () => {
  it('scores 100% and returns excellent tier on full rubric match', () => {
    const answer =
      'ตาม ป.วิ.อาญา มาตรา 158 คำพิพากษาต้องทำเป็นหนังสือและแสดงข้อเท็จจริงและเหตุผลแห่งคำวินิจฉัย';
    const result = gradeEssayOffline(answer, sampleEssayQuestion);

    expect(result.scorePercent).toBe(100);
    expect(result.earnedWeight).toBe(100);
    expect(result.totalWeight).toBe(100);
    expect(result.tier).toBe('excellent');
    expect(result.results.every((r) => r.matched && !r.overridden)).toBe(true);
  });

  it('matches Thai numerals like ม.๑๕๘ against Arabic rubric keyword 158', () => {
    const answer = 'ป.วิ.อ. ม.๑๕๘ กำหนดให้คำพิพากษาต้องทำเป็นหนังสือ';
    const result = gradeEssayOffline(answer, sampleEssayQuestion);

    expect(result.results[0].matched).toBe(true);
    expect(result.results[0].matchedKeywords).toContain('ป.วิ.อาญา มาตรา 158');
    expect(result.results[1].matched).toBe(true);
    expect(result.results[2].matched).toBe(false);
    expect(result.earnedWeight).toBe(70);
    expect(result.scorePercent).toBe(70);
    expect(result.tier).toBe('pass');
  });

  it('returns 0% and review tier when answer is empty or unrelated', () => {
    const emptyResult = gradeEssayOffline('', sampleEssayQuestion);
    expect(emptyResult.scorePercent).toBe(0);
    expect(emptyResult.earnedWeight).toBe(0);
    expect(emptyResult.tier).toBe('review');

    const partialLow = gradeEssayOffline('ทำเป็นหนังสือเท่านั้น', sampleEssayQuestion);
    expect(partialLow.scorePercent).toBe(30);
    expect(partialLow.tier).toBe('review');
  });

  it('supports self-check overrides both to credit missed points and uncheck matched points', () => {
    const answer = 'ทำเป็นหนังสือ';
    const result = gradeEssayOffline(answer, sampleEssayQuestion, {
      r1: true,
      r2: false,
    });

    expect(result.results[0].matched).toBe(true);
    expect(result.results[0].overridden).toBe(true);
    expect(result.results[1].matched).toBe(false);
    expect(result.results[1].overridden).toBe(true);
    expect(result.results[2].matched).toBe(false);
    expect(result.results[2].overridden).toBe(false);
    expect(result.earnedWeight).toBe(40);
    expect(result.scorePercent).toBe(40);
  });
});

describe('gradeMcq', () => {
  it('grades correct and incorrect selections with explanation', () => {
    const correct = gradeMcq(2, sampleMcqQuestion);
    expect(correct).toEqual({
      isCorrect: true,
      correctIndex: 2,
      explanation: 'ข้อ ค ถูกต้องตาม พ.ร.บ.จราจรทางบก',
    });

    const wrong = gradeMcq(0, sampleMcqQuestion);
    expect(wrong.isCorrect).toBe(false);
    expect(wrong.correctIndex).toBe(2);
  });

  it('falls back to rubric explanation if modelAnswer is empty and handles missing index', () => {
    const noModelAnswer: PracticeQuestion = {
      ...sampleMcqQuestion,
      modelAnswer: '',
      correctChoiceIndex: undefined,
    };

    const result = gradeMcq(0, noModelAnswer);
    expect(result).toEqual({
      isCorrect: false,
      correctIndex: -1,
      explanation: 'คำอธิบายสำรอง',
    });
  });
});

describe('gradeWithGemini', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('throws a contextual error when the API key is missing or whitespace', async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);

    await expect(
      gradeWithGemini('คำตอบตัวอย่าง', sampleEssayQuestion, ''),
    ).rejects.toThrow('Gemini API key is required for AI grading.');

    await expect(
      gradeWithGemini('คำตอบตัวอย่าง', sampleEssayQuestion, '   '),
    ).rejects.toThrow('Gemini API key is required for AI grading.');

    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('throws a contextual error when answer text is empty', async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);

    await expect(
      gradeWithGemini('   ', sampleEssayQuestion, 'user-provided-key'),
    ).rejects.toThrow('Answer text is required for AI grading.');

    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('throws on non-OK HTTP responses and parses valid fenced JSON responses', async () => {
    const failFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      statusText: 'Unauthorized',
      text: async () => 'Invalid API key',
    });
    vi.stubGlobal('fetch', failFetch);

    await expect(
      gradeWithGemini('คำตอบ', sampleEssayQuestion, 'bad-key'),
    ).rejects.toThrow('Gemini API request failed (401 Unauthorized): Invalid API key');

    const okPayload = {
      lawPrincipleScore: 35,
      applicationScore: 32,
      conclusionScore: 18,
      totalScore: 85,
      strengths: ['อ้างมาตรา 158 ถูกต้อง'],
      missingPoints: ['ควรขยายความเหตุผลแห่งคำวินิจฉัย'],
      improvedSample: 'ตัวอย่างคำตอบที่สมบูรณ์',
      feedback: 'ดีมาก',
    };

    const okFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: `\`\`\`json\n${JSON.stringify(okPayload)}\n\`\`\``,
                },
              ],
            },
          },
        ],
      }),
    });
    vi.stubGlobal('fetch', okFetch);

    const graded = await gradeWithGemini('คำตอบ', sampleEssayQuestion, 'test-key');
    expect(graded).toEqual(okPayload);
    expect(okFetch).toHaveBeenCalledTimes(1);
  });
});
