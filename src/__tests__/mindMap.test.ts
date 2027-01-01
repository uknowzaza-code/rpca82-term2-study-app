import { describe, expect, it } from 'vitest';
import { ALL_SUBJECTS, getSubjectById } from '../data/index';
import {
  buildSubjectMindMap,
  extractStatuteNumbers,
} from '../utils/mindMapBuilder';

describe('Subject Mind Map builder', () => {
  it('extracts normalized Thai/Arabic statute numbers while ignoring Buddhist years', () => {
    expect(extractStatuteNumbers('ป.วิ.อาญา ม.๑๓๔/๑ และ ม.134/4 (ฎีกา 479/2555)')).toEqual(
      expect.arrayContaining(['134/1', '134/4', '479/2555']),
    );
    expect(extractStatuteNumbers('พ.ร.บ. พ.ศ. 2568 มาตรา 420 ทวิ')).toEqual(
      expect.arrayContaining(['420ทวิ']),
    );
    expect(extractStatuteNumbers('พ.ร.บ. พ.ศ. 2568')).toEqual([]);
  });

  it('builds a valid Mind Map graph for every single one of the 11 subjects', () => {
    for (const subject of ALL_SUBJECTS) {
      const graph = buildSubjectMindMap(subject);
      expect(graph.sections.length).toBeGreaterThan(0);
      expect(graph.leaves.length).toBe(subject.provisions.length);
      expect(graph.branchEdges.length).toBe(
        graph.sections.length + graph.leaves.length,
      );
      expect(graph.canvasWidth).toBeGreaterThan(800);
      expect(graph.canvasHeight).toBeGreaterThanOrEqual(360);
    }
  });

  it('discovers meaningful cross-statute links in law subjects like crim-proc-2 and torts', () => {
    const crimProc2 = getSubjectById('crim-proc-2')!;
    const graphCp2 = buildSubjectMindMap(crimProc2);
    expect(graphCp2.hasStatutes).toBe(true);
    expect(graphCp2.crossLinks.length).toBeGreaterThan(0);
    for (const link of graphCp2.crossLinks) {
      expect(link.sourceId).not.toBe(link.targetId);
      expect(link.reasons.length).toBeGreaterThan(0);
    }

    const torts = getSubjectById('torts')!;
    const graphTorts = buildSubjectMindMap(torts);
    expect(graphTorts.hasStatutes).toBe(true);
    expect(graphTorts.crossLinks.length).toBeGreaterThan(0);
  });

  it('marks non-statute subjects accurately without statute mode', () => {
    const psychology = getSubjectById('psychology')!;
    const graphPsy = buildSubjectMindMap(psychology);
    expect(graphPsy.hasStatutes).toBe(false);
    expect(graphPsy.leaves.every((l) => l.isStatute === false)).toBe(true);
  });
});
