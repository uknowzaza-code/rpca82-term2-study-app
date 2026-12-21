import { describe, expect, it } from 'vitest';
import {
  MUST_MEMORIZE_GROUPS,
  MUST_MEMORIZE_STATUTES,
} from '../data/mustMemorize';

describe('mustMemorize exam statutes dataset (วิ.อาญา 2 By จ่าริว)', () => {
  it('contains all 32 must-memorize statutes grouped into 13 (q1), 6 (q2), and 13 (q3)', () => {
    expect(MUST_MEMORIZE_GROUPS).toHaveLength(3);
    expect(MUST_MEMORIZE_STATUTES).toHaveLength(32);
    expect(MUST_MEMORIZE_STATUTES.filter((s) => s.groupId === 'q1')).toHaveLength(13);
    expect(MUST_MEMORIZE_STATUTES.filter((s) => s.groupId === 'q2')).toHaveLength(6);
    expect(MUST_MEMORIZE_STATUTES.filter((s) => s.groupId === 'q3')).toHaveLength(13);
  });

  it('has zero duplicate IDs and every keyPhrase is an exact substring of text', () => {
    const ids = new Set<string>();
    for (const s of MUST_MEMORIZE_STATUTES) {
      expect(ids.has(s.id), `duplicate id: ${s.id}`).toBe(false);
      ids.add(s.id);
      expect(s.text.trim().length, `${s.id} empty text`).toBeGreaterThan(0);
      expect(s.shortCue.trim().length, `${s.id} empty shortCue`).toBeGreaterThan(0);
      expect(s.keyPhrases.length, `${s.id} keyPhrases`).toBeGreaterThan(0);

      for (const phrase of s.keyPhrases) {
        expect(phrase.length, `${s.id} empty keyPhrase`).toBeGreaterThan(0);
        expect(
          s.text.includes(phrase),
          `${s.id} keyPhrase "${phrase}" not found in text`,
        ).toBe(true);
      }
    }
  });

  it('uses legally accurate wording for มาตรา ๑๙๓ ทวิ (๓) รอการกำหนดโทษไว้', () => {
    const m193Bis = MUST_MEMORIZE_STATUTES.find((s) => s.id === 'mm-cp2-193-bis');
    expect(m193Bis).toBeDefined();
    expect(m193Bis?.text).toContain('รอการกำหนดโทษไว้');
  });
});
