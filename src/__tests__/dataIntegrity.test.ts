import { describe, it, expect } from 'vitest';
import {
  ALL_SUBJECTS,
  LAW_SUBJECTS,
  THEORY_SUBJECTS,
  getSubjectById,
  searchAllContent,
} from '../data/index';
import { parseHighlightedText } from '../utils/highlightParser';

describe('dataIntegrity across all 11 RPCA 82 subjects', () => {
  it('contains exactly 11 subjects split into 7 law and 4 theory subjects', () => {
    expect(ALL_SUBJECTS).toHaveLength(11);
    expect(LAW_SUBJECTS).toHaveLength(7);
    expect(THEORY_SUBJECTS).toHaveLength(4);

    const lawIds = LAW_SUBJECTS.map((s) => s.id);
    const theoryIds = THEORY_SUBJECTS.map((s) => s.id);
    expect(new Set([...lawIds, ...theoryIds]).size).toBe(11);
    expect(LAW_SUBJECTS.every((s) => s.group === 'law')).toBe(true);
    expect(THEORY_SUBJECTS.every((s) => s.group === 'theory')).toBe(true);
  });

  it('keeps nobor as a distinct law subject separate from torts', () => {
    const torts = getSubjectById('torts');
    const nobor = getSubjectById('nobor');

    expect(torts).toBeDefined();
    expect(nobor).toBeDefined();
    expect(nobor?.id).toBe('nobor');
    expect(torts?.id).toBe('torts');
    expect(nobor?.id).not.toBe(torts?.id);
    expect(nobor?.group).toBe('law');
    expect(getSubjectById('does-not-exist')).toBeUndefined();
  });

  it('meets minimum content counts for every subject', () => {
    for (const subject of ALL_SUBJECTS) {
      expect(subject.provisions.length, `${subject.id} provisions`).toBeGreaterThanOrEqual(6);
      expect(subject.dikas.length, `${subject.id} dikas`).toBeGreaterThanOrEqual(3);
      expect(subject.questions.length, `${subject.id} questions`).toBeGreaterThanOrEqual(5);
      expect(subject.flashcards.length, `${subject.id} flashcards`).toBeGreaterThanOrEqual(8);
      expect(subject.sourceFiles.length, `${subject.id} sourceFiles`).toBeGreaterThanOrEqual(1);
    }
  });

  it('ensures every provision has non-empty core fields and exact highlight substrings', () => {
    for (const subject of ALL_SUBJECTS) {
      for (const provision of subject.provisions) {
        expect(provision.subjectId).toBe(subject.id);
        expect(provision.fullText.trim().length, `${provision.id} fullText`).toBeGreaterThan(0);
        expect(provision.shortText.trim().length, `${provision.id} shortText`).toBeGreaterThan(0);
        expect(provision.elements.length, `${provision.id} elements`).toBeGreaterThan(0);

        for (const h of provision.highlights) {
          expect(
            h.phrase.length,
            `${provision.id} empty highlight phrase`,
          ).toBeGreaterThan(0);
          expect(
            provision.fullText.includes(h.phrase),
            `${provision.id} highlight "${h.phrase}" not found in fullText`,
          ).toBe(true);
        }

        const segments = parseHighlightedText(provision.fullText, provision.highlights);
        expect(
          segments.map((s) => s.text).join(''),
          `${provision.id} parseHighlightedText character preservation`,
        ).toBe(provision.fullText);
      }
    }
  });

  it('has zero duplicate IDs across provisions, dikas, questions, and flashcards', () => {
    const provisionIds = new Set<string>();
    const dikaIds = new Set<string>();
    const questionIds = new Set<string>();
    const flashcardIds = new Set<string>();
    const allItemIds = new Set<string>();

    for (const subject of ALL_SUBJECTS) {
      for (const p of subject.provisions) {
        expect(provisionIds.has(p.id), `duplicate provision id: ${p.id}`).toBe(false);
        expect(allItemIds.has(p.id), `globally duplicate id: ${p.id}`).toBe(false);
        provisionIds.add(p.id);
        allItemIds.add(p.id);
      }

      for (const d of subject.dikas) {
        expect(dikaIds.has(d.id), `duplicate dika id: ${d.id}`).toBe(false);
        expect(allItemIds.has(d.id), `globally duplicate id: ${d.id}`).toBe(false);
        dikaIds.add(d.id);
        allItemIds.add(d.id);
      }

      for (const q of subject.questions) {
        expect(questionIds.has(q.id), `duplicate question id: ${q.id}`).toBe(false);
        expect(allItemIds.has(q.id), `globally duplicate id: ${q.id}`).toBe(false);
        questionIds.add(q.id);
        allItemIds.add(q.id);
      }

      for (const fc of subject.flashcards) {
        expect(flashcardIds.has(fc.id), `duplicate flashcard id: ${fc.id}`).toBe(false);
        expect(allItemIds.has(fc.id), `globally duplicate id: ${fc.id}`).toBe(false);
        flashcardIds.add(fc.id);
        allItemIds.add(fc.id);
      }
    }
  });

  it('returns relevant searchAllContent results for Thai legal queries across subjects', () => {
    expect(searchAllContent('')).toEqual([]);
    expect(searchAllContent('   ')).toEqual([]);

    const tortsResults = searchAllContent('ม.๔๒๐');
    expect(tortsResults.length).toBeGreaterThan(0);
    expect(tortsResults.some((r) => r.subjectId === 'torts')).toBe(true);

    const noborResults = searchAllContent('นิรโทษกรรม');
    expect(noborResults.length).toBeGreaterThan(0);
    expect(noborResults.some((r) => r.subjectId === 'nobor')).toBe(true);

    const crimRecordsResults = searchAllContent('ฎ.479/2555');
    expect(crimRecordsResults.length).toBeGreaterThan(0);
    expect(crimRecordsResults.some((r) => r.subjectId === 'crim-records')).toBe(true);

    const psychologyResults = searchAllContent('ความจำพยาน');
    expect(psychologyResults.length).toBeGreaterThan(0);
    expect(psychologyResults.some((r) => r.subjectId === 'psychology')).toBe(true);

    const cyberResults = searchAllContent('คอมพิวเตอร์');
    expect(cyberResults.length).toBeGreaterThan(0);
    expect(cyberResults.some((r) => r.subjectId === 'cybercrime')).toBe(true);

    const sufficiencyResults = searchAllContent('เศรษฐกิจพอเพียง');
    expect(sufficiencyResults.length).toBeGreaterThan(0);
    expect(sufficiencyResults.some((r) => r.subjectId === 'sufficiency-econ')).toBe(true);
  });
});
