import type { GlobalSearchResult, SubjectData } from '../types/study';
import { normalizeThaiLegalText } from '../utils/thaiText';
import { crimInvestSubject } from './subjects/crimInvest';
import { crimProc2Subject } from './subjects/crimProc2';
import { crimRecordsSubject } from './subjects/crimRecords';
import { cybercrimeSubject } from './subjects/cybercrime';
import { legalHistorySubject } from './subjects/legalHistory';
import { noborSubject } from './subjects/nobor';
import { psychologySubject } from './subjects/psychology';
import { specialCrimSubject } from './subjects/specialCrim';
import { sufficiencyEconSubject } from './subjects/sufficiencyEcon';
import { tortsSubject } from './subjects/torts';
import { traffic2Subject } from './subjects/traffic2';

export const LAW_SUBJECTS: SubjectData[] = [
  crimProc2Subject,
  specialCrimSubject,
  tortsSubject,
  noborSubject,
  crimInvestSubject,
  traffic2Subject,
  cybercrimeSubject,
];

export const THEORY_SUBJECTS: SubjectData[] = [
  crimRecordsSubject,
  legalHistorySubject,
  psychologySubject,
  sufficiencyEconSubject,
];

export const ALL_SUBJECTS: SubjectData[] = [
  ...LAW_SUBJECTS,
  ...THEORY_SUBJECTS,
];

export function getSubjectById(id: string): SubjectData | undefined {
  return ALL_SUBJECTS.find((subject) => subject.id === id);
}

function buildSnippet(text: string, normalizedQuery: string): string {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (cleaned.length <= 160) {
    return cleaned;
  }

  const lowerCleaned = cleaned.toLowerCase();
  const matchIdx = lowerCleaned.indexOf(normalizedQuery);
  if (matchIdx === -1) {
    return `${cleaned.slice(0, 157)}...`;
  }

  const start = Math.max(0, matchIdx - 50);
  const end = Math.min(cleaned.length, matchIdx + 110);
  const prefix = start > 0 ? '...' : '';
  const suffix = end < cleaned.length ? '...' : '';
  return `${prefix}${cleaned.slice(start, end)}${suffix}`;
}

export function searchAllContent(query: string): GlobalSearchResult[] {
  const normalizedQuery = normalizeThaiLegalText(query);
  if (!normalizedQuery) {
    return [];
  }

  const results: GlobalSearchResult[] = [];

  for (const subject of ALL_SUBJECTS) {
    for (const provision of subject.provisions) {
      const searchable = normalizeThaiLegalText(
        [
          provision.code,
          provision.title,
          provision.topic,
          provision.shortText,
          provision.fullText,
          provision.mnemonic ?? '',
          ...provision.elements,
          ...provision.examTips,
        ].join(' '),
      );

      if (searchable.includes(normalizedQuery)) {
        results.push({
          id: provision.id,
          subjectId: subject.id,
          subjectName: subject.shortName,
          kind: 'provision',
          title: `${provision.code} — ${provision.title}`,
          subtitle: provision.topic,
          snippet: buildSnippet(provision.shortText || provision.fullText, normalizedQuery),
        });
      }
    }

    for (const dika of subject.dikas) {
      const searchable = normalizeThaiLegalText(
        [
          dika.caseNumber,
          dika.title,
          dika.facts,
          dika.ruling,
          dika.keyTakeaway,
          ...dika.relatedProvisions,
          ...dika.tags,
        ].join(' '),
      );

      if (searchable.includes(normalizedQuery)) {
        results.push({
          id: dika.id,
          subjectId: subject.id,
          subjectName: subject.shortName,
          kind: 'dika',
          title: `${dika.caseNumber} — ${dika.title}`,
          subtitle: dika.relatedProvisions.join(', '),
          snippet: buildSnippet(dika.keyTakeaway || dika.ruling, normalizedQuery),
        });
      }
    }

    for (const question of subject.questions) {
      const searchable = normalizeThaiLegalText(
        [
          question.title,
          question.prompt,
          question.modelAnswer,
          ...question.relatedProvisions,
          ...(question.choices ?? []),
        ].join(' '),
      );

      if (searchable.includes(normalizedQuery)) {
        results.push({
          id: question.id,
          subjectId: subject.id,
          subjectName: subject.shortName,
          kind: 'question',
          title: question.title,
          subtitle: question.type === 'mcq' ? 'ข้อสอบปรนัย (MCQ)' : 'ข้อสอบอัตนัย (Essay)',
          snippet: buildSnippet(question.prompt, normalizedQuery),
        });
      }
    }

    for (const section of subject.conceptSummary?.sections ?? []) {
      const searchable = normalizeThaiLegalText(
        [
          section.title,
          section.summary,
          ...section.keyPoints,
          ...(section.flowSteps?.map((step) => `${step.label} ${step.detail}`) ?? []),
          ...(section.examTraps ?? []),
          ...(section.relatedProvisions ?? []),
        ].join(' '),
      );

      if (searchable.includes(normalizedQuery)) {
        results.push({
          id: section.id,
          subjectId: subject.id,
          subjectName: subject.shortName,
          kind: 'summary',
          title: section.title,
          subtitle: 'สรุปแนวคิด (Concept Summary)',
          snippet: buildSnippet(section.summary, normalizedQuery),
        });
      }
    }

    for (const topic of subject.po82Guide?.hotTopics ?? []) {
      const searchable = normalizeThaiLegalText(
        [
          topic.title,
          topic.summary,
          ...topic.keyPoints,
          topic.answerFramework ?? '',
          ...topic.relatedProvisions,
          ...topic.sourceFiles,
        ].join(' '),
      );

      if (searchable.includes(normalizedQuery)) {
        results.push({
          id: topic.id,
          subjectId: subject.id,
          subjectName: subject.shortName,
          kind: 'po82',
          title: topic.title,
          subtitle: 'แนวข้อสอบ นรต.82 (PO-82)',
          snippet: buildSnippet(topic.summary, normalizedQuery),
        });
      }
    }
  }

  return results;
}
