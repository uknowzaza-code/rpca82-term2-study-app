import { describe, it, expect } from 'vitest';
import type { HighlightSpan } from '../types/study';
import { parseHighlightedText } from '../utils/highlightParser';

describe('parseHighlightedText', () => {
  it('returns an empty array for empty text', () => {
    const highlights: HighlightSpan[] = [
      { phrase: 'ผู้ใด', category: 'element' },
    ];
    expect(parseHighlightedText('', highlights)).toEqual([]);
  });

  it('returns a single unhighlighted segment when no highlights match', () => {
    const fullText = 'มาตรา 420 ผู้ใดจงใจหรือประมาทเลินเล่อ ทำต่อบุคคลอื่นโดยผิดกฎหมาย';
    const segments = parseHighlightedText(fullText, [
      { phrase: 'คำที่ไม่มีในตัวบท', category: 'keyword' },
    ]);

    expect(segments).toEqual([{ text: fullText, index: 0 }]);
    expect(segments.map((s) => s.text).join('')).toBe(fullText);
  });

  it('preserves 100% of characters and sequential indices across mixed segments', () => {
    const fullText =
      'มาตรา 158 คำพิพากษาต้องทำเป็นหนังสือและต้องกล่าวถึงข้อเท็จจริงและเหตุผลแห่งคำวินิจฉัย';
    const highlights: HighlightSpan[] = [
      { phrase: 'ต้องทำเป็นหนังสือ', category: 'condition', note: 'แบบของคำพิพากษา' },
      { phrase: 'ข้อเท็จจริง', category: 'element' },
      { phrase: 'เหตุผลแห่งคำวินิจฉัย', category: 'keyword' },
    ];

    const segments = parseHighlightedText(fullText, highlights);

    expect(segments.map((s) => s.text).join('')).toBe(fullText);
    expect(segments.map((s) => s.index)).toEqual(segments.map((_, i) => i));

    const highlighted = segments.filter((s) => s.highlight !== undefined);
    expect(highlighted).toHaveLength(3);
    expect(highlighted[0].highlight).toEqual({
      phrase: 'ต้องทำเป็นหนังสือ',
      category: 'condition',
      note: 'แบบของคำพิพากษา',
    });
    expect(highlighted[1].highlight?.category).toBe('element');
    expect(highlighted[2].highlight?.category).toBe('keyword');
    expect(highlighted.every((s) => s.isCustom === undefined)).toBe(true);
  });

  it('resolves overlapping highlight spans without duplicating or dropping characters', () => {
    const fullText = 'ผู้ใดจงใจหรือประมาทเลินเล่อ ทำต่อบุคคลอื่นโดยผิดกฎหมาย';
    const highlights: HighlightSpan[] = [
      { phrase: 'ประมาทเลินเล่อ', category: 'keyword' },
      { phrase: 'ผู้ใดจงใจหรือประมาทเลินเล่อ', category: 'element' },
      { phrase: 'โดยผิดกฎหมาย', category: 'condition' },
      { phrase: 'ผิดกฎหมาย', category: 'penalty' },
    ];

    const segments = parseHighlightedText(fullText, highlights);

    expect(segments.map((s) => s.text).join('')).toBe(fullText);

    const highlightedPhrases = segments
      .filter((s) => s.highlight)
      .map((s) => ({
        text: s.text,
        category: s.highlight?.category,
      }));

    expect(highlightedPhrases).toEqual([
      { text: 'ผู้ใดจงใจหรือประมาทเลินเล่อ', category: 'element' },
      { text: 'โดยผิดกฎหมาย', category: 'condition' },
    ]);
  });

  it('prefers earlier occurrence when overlapping spans have equal length', () => {
    const fullText = 'abcdef';
    const highlights: HighlightSpan[] = [
      { phrase: 'bcd', category: 'condition' },
      { phrase: 'abc', category: 'element' },
    ];

    const segments = parseHighlightedText(fullText, highlights);

    expect(segments.map((s) => s.text).join('')).toBe(fullText);
    expect(segments).toEqual([
      {
        text: 'abc',
        highlight: { phrase: 'abc', category: 'element' },
        index: 0,
      },
      {
        text: 'def',
        index: 1,
      },
    ]);
  });

  it('highlights all non-overlapping occurrences of repeated phrases', () => {
    const fullText = 'ค่าสินไหมทดแทนย่อมได้แก่ค่าสินไหมทดแทนเพื่อความเสียหาย';
    const highlights: HighlightSpan[] = [
      { phrase: 'ค่าสินไหมทดแทน', category: 'penalty' },
    ];

    const segments = parseHighlightedText(fullText, highlights);

    expect(segments.map((s) => s.text).join('')).toBe(fullText);
    const matches = segments.filter((s) => s.highlight !== undefined);
    expect(matches).toHaveLength(2);
    expect(matches.every((m) => m.highlight?.category === 'penalty')).toBe(true);
  });

  it('supports custom phrases with keyword category and prioritizes built-in highlights on tie', () => {
    const fullText = 'เจ้าพนักงานมีอำนาจจับกุมผู้ต้องหาตามหมายจับ';
    const highlights: HighlightSpan[] = [
      { phrase: 'เจ้าพนักงาน', category: 'element', note: 'ผู้ใช้อำนาจ' },
    ];
    const customPhrases = ['เจ้าพนักงาน', 'หมายจับ', ''];

    const segments = parseHighlightedText(fullText, highlights, customPhrases);

    expect(segments.map((s) => s.text).join('')).toBe(fullText);

    const officerSegment = segments.find((s) => s.text === 'เจ้าพนักงาน');
    expect(officerSegment?.highlight?.category).toBe('element');
    expect(officerSegment?.highlight?.note).toBe('ผู้ใช้อำนาจ');
    expect(officerSegment?.isCustom).toBeUndefined();

    const warrantSegment = segments.find((s) => s.text === 'หมายจับ');
    expect(warrantSegment?.highlight).toEqual({
      phrase: 'หมายจับ',
      category: 'keyword',
    });
    expect(warrantSegment?.isCustom).toBe(true);
  });

  it('ignores empty highlight phrases without error', () => {
    const fullText = 'ข้อความตัวอย่าง';
    const highlights: HighlightSpan[] = [
      { phrase: '', category: 'keyword' },
      { phrase: 'ตัวอย่าง', category: 'element' },
    ];

    const segments = parseHighlightedText(fullText, highlights, ['']);
    expect(segments.map((s) => s.text).join('')).toBe(fullText);
    expect(segments.filter((s) => s.highlight)).toHaveLength(1);
  });
});
