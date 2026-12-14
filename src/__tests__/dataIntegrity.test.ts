import { describe, it, expect } from 'vitest';
import {
  ALL_SUBJECTS,
  LAW_SUBJECTS,
  THEORY_SUBJECTS,
  getSubjectById,
  searchAllContent,
} from '../data/index';
import { parseHighlightedText } from '../utils/highlightParser';
import { normalizeThaiLegalText } from '../utils/thaiText';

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

  it('ensures every subject has a valid conceptSummary with unique section IDs', () => {
    for (const subject of ALL_SUBJECTS) {
      const summary = subject.conceptSummary;
      expect(summary, `${subject.id} conceptSummary`).toBeDefined();
      if (!summary) continue;

      expect(
        summary.overview.trim().length,
        `${subject.id} conceptSummary.overview`,
      ).toBeGreaterThan(0);
      expect(
        summary.mentalModel.trim().length,
        `${subject.id} conceptSummary.mentalModel`,
      ).toBeGreaterThan(0);
      expect(
        summary.readingTimeMinutes,
        `${subject.id} conceptSummary.readingTimeMinutes`,
      ).toBeGreaterThan(0);
      expect(
        summary.sections.length,
        `${subject.id} conceptSummary.sections`,
      ).toBeGreaterThanOrEqual(3);
      expect(
        summary.quickChecklist.length,
        `${subject.id} conceptSummary.quickChecklist`,
      ).toBeGreaterThanOrEqual(3);

      for (const item of summary.quickChecklist) {
        expect(item.trim().length, `${subject.id} quickChecklist item`).toBeGreaterThan(0);
      }

      const sectionIds = new Set<string>();
      for (const section of summary.sections) {
        expect(section.id.trim().length, `${subject.id} section.id`).toBeGreaterThan(0);
        expect(
          sectionIds.has(section.id),
          `${subject.id} duplicate section.id: ${section.id}`,
        ).toBe(false);
        sectionIds.add(section.id);
        expect(
          section.title.trim().length,
          `${subject.id} ${section.id} title`,
        ).toBeGreaterThan(0);
        expect(
          section.summary.trim().length,
          `${subject.id} ${section.id} summary`,
        ).toBeGreaterThan(0);
        expect(
          section.keyPoints.length,
          `${subject.id} ${section.id} keyPoints`,
        ).toBeGreaterThan(0);
      }
    }
  });

  it('ensures every subject has a valid po82Guide with unique hotTopic IDs', () => {
    for (const subject of ALL_SUBJECTS) {
      const guide = subject.po82Guide;
      expect(guide, `${subject.id} po82Guide`).toBeDefined();
      if (!guide) continue;

      expect(guide.overview.trim().length, `${subject.id} po82Guide.overview`).toBeGreaterThan(0);
      expect(
        guide.examPattern.trim().length,
        `${subject.id} po82Guide.examPattern`,
      ).toBeGreaterThan(0);
      expect(
        guide.studyPriority.length,
        `${subject.id} po82Guide.studyPriority`,
      ).toBeGreaterThanOrEqual(2);
      expect(
        guide.hotTopics.length,
        `${subject.id} po82Guide.hotTopics`,
      ).toBeGreaterThanOrEqual(3);
      expect(
        guide.sourceFiles.length,
        `${subject.id} po82Guide.sourceFiles`,
      ).toBeGreaterThanOrEqual(1);

      const hotTopicIds = new Set<string>();
      for (const topic of guide.hotTopics) {
        expect(topic.id.trim().length, `${subject.id} hotTopic.id`).toBeGreaterThan(0);
        expect(
          hotTopicIds.has(topic.id),
          `${subject.id} duplicate hotTopic.id: ${topic.id}`,
        ).toBe(false);
        hotTopicIds.add(topic.id);
        expect(topic.title.trim().length, `${subject.id} ${topic.id} title`).toBeGreaterThan(0);
        expect(topic.summary.trim().length, `${subject.id} ${topic.id} summary`).toBeGreaterThan(
          0,
        );
        expect(topic.keyPoints.length, `${subject.id} ${topic.id} keyPoints`).toBeGreaterThan(0);
        expect(
          topic.sourceFiles.length,
          `${subject.id} ${topic.id} sourceFiles`,
        ).toBeGreaterThanOrEqual(1);
      }
    }
  });

  it('keeps nobor conceptSummary and po82Guide strictly separate from torts and focused on ม.438-452', () => {
    const torts = getSubjectById('torts');
    const nobor = getSubjectById('nobor');

    expect(torts?.conceptSummary).toBeDefined();
    expect(torts?.po82Guide).toBeDefined();
    expect(nobor?.conceptSummary).toBeDefined();
    expect(nobor?.po82Guide).toBeDefined();

    if (
      !torts?.conceptSummary ||
      !torts.po82Guide ||
      !nobor?.conceptSummary ||
      !nobor.po82Guide
    ) {
      return;
    }

    expect(nobor.conceptSummary.overview).not.toBe(torts.conceptSummary.overview);
    expect(nobor.po82Guide.overview).not.toBe(torts.po82Guide.overview);

    const noborSummaryText = normalizeThaiLegalText(
      [
        nobor.conceptSummary.overview,
        nobor.conceptSummary.mentalModel,
        ...nobor.conceptSummary.sections.flatMap((s) => [
          s.title,
          s.summary,
          ...s.keyPoints,
          ...(s.relatedProvisions ?? []),
        ]),
        ...nobor.conceptSummary.quickChecklist,
      ].join(' '),
    );
    const noborGuideText = normalizeThaiLegalText(
      [
        nobor.po82Guide.overview,
        nobor.po82Guide.examPattern,
        ...nobor.po82Guide.studyPriority,
        ...nobor.po82Guide.hotTopics.flatMap((ht) => [
          ht.title,
          ht.summary,
          ...ht.keyPoints,
          ...ht.relatedProvisions,
        ]),
      ].join(' '),
    );

    expect(noborSummaryText).toContain('ค่าสินไหมทดแทน');
    expect(noborSummaryText).toContain('นิรโทษกรรม');
    expect(noborSummaryText).toMatch(/43[89]|44[0-8]/);
    expect(noborSummaryText).toMatch(/449|45[0-2]/);

    expect(noborGuideText).toContain('ค่าสินไหมทดแทน');
    expect(noborGuideText).toContain('นิรโทษกรรม');
    expect(noborGuideText).toMatch(/43[89]|44[0-8]/);
    expect(noborGuideText).toMatch(/449|45[0-2]/);

    const tortsSummaryText = normalizeThaiLegalText(
      [
        torts.conceptSummary.overview,
        torts.conceptSummary.mentalModel,
        ...torts.conceptSummary.sections.flatMap((s) => [
          s.title,
          s.summary,
          ...s.keyPoints,
          ...(s.relatedProvisions ?? []),
        ]),
      ].join(' '),
    );
    const tortsGuideText = normalizeThaiLegalText(
      [
        torts.po82Guide.overview,
        ...torts.po82Guide.hotTopics.flatMap((ht) => [
          ht.title,
          ht.summary,
          ...ht.keyPoints,
          ...ht.relatedProvisions,
        ]),
      ].join(' '),
    );

    expect(tortsSummaryText).toContain('ละเมิด');
    expect(tortsSummaryText).toContain('420');
    expect(tortsGuideText).toContain('ละเมิด');
    expect(tortsGuideText).toContain('420');
    expect(torts.conceptSummary.sections.every((s) => !s.title.includes('นอบอ'))).toBe(true);
    expect(torts.po82Guide.hotTopics.every((ht) => !ht.title.includes('นอบอ'))).toBe(true);
  });

  it('returns summary and po82 searchAllContent results for Thai conceptual and exam queries', () => {
    const tortsConceptResults = searchAllContent('ละเมิด');
    expect(tortsConceptResults.some((r) => r.kind === 'summary' && r.subjectId === 'torts')).toBe(
      true,
    );
    expect(tortsConceptResults.some((r) => r.kind === 'po82' && r.subjectId === 'torts')).toBe(
      true,
    );

    const noborConceptResults = searchAllContent('ค่าสินไหมทดแทน');
    expect(noborConceptResults.some((r) => r.kind === 'summary' && r.subjectId === 'nobor')).toBe(
      true,
    );
    expect(noborConceptResults.some((r) => r.kind === 'po82' && r.subjectId === 'nobor')).toBe(
      true,
    );

    const sufficiencyResults = searchAllContent('เศรษฐกิจพอเพียง');
    expect(
      sufficiencyResults.some(
        (r) => r.kind === 'summary' && r.subjectId === 'sufficiency-econ',
      ),
    ).toBe(true);
    expect(
      sufficiencyResults.some((r) => r.kind === 'po82' && r.subjectId === 'sufficiency-econ'),
    ).toBe(true);
  });
});
