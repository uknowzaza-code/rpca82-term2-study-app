export type SubjectGroup = 'law' | 'theory';

export type SubjectId =
  | 'crim-proc-2'
  | 'special-crim'
  | 'torts'
  | 'nobor'
  | 'crim-invest'
  | 'traffic-2'
  | 'cybercrime'
  | 'crim-records'
  | 'legal-history'
  | 'psychology'
  | 'sufficiency-econ';

export type HighlightCategory = 'element' | 'condition' | 'penalty' | 'keyword';

export interface HighlightSpan {
  phrase: string;
  category: HighlightCategory;
  note?: string;
}

export interface LegalProvision {
  id: string;
  subjectId: SubjectId;
  code: string;
  title: string;
  topic: string;
  fullText: string;
  shortText: string;
  mnemonic?: string;
  highlights: HighlightSpan[];
  elements: string[];
  examTips: string[];
  relatedDikaIds: string[];
  sourceFile: string;
}

export interface DikaCase {
  id: string;
  subjectId: SubjectId;
  caseNumber: string;
  title: string;
  relatedProvisions: string[];
  facts: string;
  ruling: string;
  keyTakeaway: string;
  tags: string[];
  sourceFile: string;
}

export interface RubricPoint {
  id: string;
  label: string;
  keywords: string[];
  weight: number;
  explanation: string;
}

export interface PracticeQuestion {
  id: string;
  subjectId: SubjectId;
  type: 'essay' | 'mcq';
  title: string;
  prompt: string;
  relatedProvisions: string[];
  choices?: string[];
  correctChoiceIndex?: number;
  modelAnswer: string;
  rubric: RubricPoint[];
  sourceFile: string;
}

export interface FlashcardItem {
  id: string;
  subjectId: SubjectId;
  cardType: 'statute' | 'short-form' | 'dika' | 'concept';
  front: string;
  frontHint?: string;
  back: string;
  backHighlights?: string[];
  relatedId?: string;
}

export interface SubjectData {
  id: SubjectId;
  name: string;
  shortName: string;
  group: SubjectGroup;
  description: string;
  accentColor: string;
  icon: string;
  provisions: LegalProvision[];
  dikas: DikaCase[];
  questions: PracticeQuestion[];
  flashcards: FlashcardItem[];
  sourceFiles: string[];
}

export interface GlobalSearchResult {
  id: string;
  subjectId: SubjectId;
  subjectName: string;
  kind: 'provision' | 'dika' | 'question';
  title: string;
  subtitle: string;
  snippet: string;
}

export interface RubricMatchResult {
  point: RubricPoint;
  matched: boolean;
  overridden: boolean;
  matchedKeywords: string[];
}

export interface GradeResult {
  scorePercent: number;
  earnedWeight: number;
  totalWeight: number;
  tier: 'excellent' | 'pass' | 'review';
  results: RubricMatchResult[];
}

export interface AiGradeResult {
  lawPrincipleScore: number;
  applicationScore: number;
  conclusionScore: number;
  totalScore: number;
  strengths: string[];
  missingPoints: string[];
  improvedSample: string;
  feedback: string;
}

export type ReviewRating = 'again' | 'hard' | 'good' | 'easy';

export interface CardProgress {
  cardId: string;
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
  dueAt: number;
  lastReviewedAt: number;
}

export interface UserStudyState {
  masteredIds: string[];
  starredIds: string[];
  notes: Record<string, string>;
  customHighlights: Record<string, string[]>;
  cardProgress: Record<string, CardProgress>;
  quizScores: Record<string, number>;
}
