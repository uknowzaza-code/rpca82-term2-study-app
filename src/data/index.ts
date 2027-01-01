import type { GlobalSearchResult, SubjectData } from '../types/study';
import { searchSubjectsContent } from '../utils/searchContent';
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

export function searchAllContent(query: string): GlobalSearchResult[] {
  return searchSubjectsContent(ALL_SUBJECTS, query);
}
