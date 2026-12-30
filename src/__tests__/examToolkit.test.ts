import { describe, expect, it } from 'vitest';
import {
  COMMAND_TERMS,
  EXAM_SURVIVAL_CHECKLIST,
  FIDS_METHOD_GUIDE,
} from '../data/examToolkit';
import {
  loadStudyState,
  resetStudyState,
  saveStudyState,
} from '../utils/storage';

describe('examToolkit dataset and topicConfidence storage', () => {
  it('contains all 17 command terms, 12 survival checklist items, and 4 FIDS steps', () => {
    expect(COMMAND_TERMS).toHaveLength(17);
    expect(EXAM_SURVIVAL_CHECKLIST).toHaveLength(12);
    expect(FIDS_METHOD_GUIDE.map((s) => s.letter)).toEqual(['F', 'I', 'D', 'S']);

    const ids = new Set<string>();
    for (const term of COMMAND_TERMS) {
      expect(ids.has(term.id)).toBe(false);
      ids.add(term.id);
      expect([1, 2, 3]).toContain(term.difficulty);
      expect(term.thai.trim().length).toBeGreaterThan(0);
      expect(term.meaning.trim().length).toBeGreaterThan(0);
    }

    for (const item of EXAM_SURVIVAL_CHECKLIST) {
      expect(ids.has(item.id)).toBe(false);
      ids.add(item.id);
      expect(item.label.trim().length).toBeGreaterThan(0);
    }
  });

  it('persists and normalizes topicConfidence and examChecklistIds safely', () => {
    const base = resetStudyState();
    expect(base.topicConfidence).toEqual({});
    expect(base.examChecklistIds).toEqual([]);

    saveStudyState({
      ...base,
      topicConfidence: {
        'cp2-cs-1': 'teachable',
        'cp2-cs-2': 'unknown',
      },
      examChecklistIds: ['chk-syllabus', 'chk-fids-notes'],
      lastVisited: {
        subjectId: 'crim-proc-2',
        tab: 'statutes',
        updatedAt: 1700000000000,
      },
    });

    const loaded = loadStudyState();
    expect(loaded.topicConfidence).toEqual({
      'cp2-cs-1': 'teachable',
      'cp2-cs-2': 'unknown',
    });
    expect(loaded.examChecklistIds).toEqual(['chk-syllabus', 'chk-fids-notes']);
    expect(loaded.lastVisited).toEqual({
      subjectId: 'crim-proc-2',
      tab: 'statutes',
      updatedAt: 1700000000000,
    });
    resetStudyState();
  });
});
